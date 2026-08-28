"""Abstração de provedores de IA para a extração de provas.

Permite escolher entre Google Gemini e Anthropic Claude sem alterar o
orquestrador (`parse_exam.py`). Cada provider recebe o texto bruto de um trecho
da prova + as imagens das páginas correspondentes e devolve um objeto Pydantic
validado contra o schema informado.
"""

from __future__ import annotations

import base64
import json
import os
from abc import ABC, abstractmethod
from typing import List, Type, TypeVar

from pydantic import BaseModel

T = TypeVar("T", bound=BaseModel)

GEMINI_DEFAULT_MODEL = "gemini-3.6-flash"
CLAUDE_DEFAULT_MODEL = "claude-sonnet-5"


class LLMProvider(ABC):
    """Contrato comum. `name` identifica o provider na CLI/env."""

    name: str
    model: str

    @abstractmethod
    def extract(self, prompt: str, page_images: List[bytes], schema: Type[T]) -> T:
        """Executa a extração e devolve uma instância de `schema`."""
        raise NotImplementedError


class GeminiProvider(LLMProvider):
    name = "gemini"

    def __init__(self, model: str | None = None) -> None:
        from google import genai  # import tardio: só carrega se o provider for usado

        api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
        if not api_key:
            raise RuntimeError(
                "❌ Provider 'gemini': defina GEMINI_API_KEY (ou GOOGLE_API_KEY) no .env.local."
            )
        self._genai = genai
        self._client = genai.Client(api_key=api_key)
        self.model = model or os.getenv("GEMINI_MODEL", GEMINI_DEFAULT_MODEL)

    def extract(self, prompt: str, page_images: List[bytes], schema: Type[T]) -> T:
        from google.genai import types

        parts: list = [types.Part.from_text(text=prompt)]
        for img in page_images:
            parts.append(types.Part.from_bytes(data=img, mime_type="image/png"))

        response = self._client.models.generate_content(
            model=self.model,
            contents=parts,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=schema,
                temperature=0.0,
                automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True),
            ),
        )
        return schema(**json.loads(response.text))


class ClaudeProvider(LLMProvider):
    name = "claude"

    def __init__(self, model: str | None = None) -> None:
        import anthropic  # import tardio

        if not os.getenv("ANTHROPIC_API_KEY"):
            raise RuntimeError(
                "❌ Provider 'claude': defina ANTHROPIC_API_KEY no .env.local."
            )
        self._anthropic = anthropic
        self._client = anthropic.Anthropic()
        self.model = model or os.getenv("ANTHROPIC_MODEL", CLAUDE_DEFAULT_MODEL)

    def extract(self, prompt: str, page_images: List[bytes], schema: Type[T]) -> T:
        content: list = [{"type": "text", "text": prompt}]
        for img in page_images:
            content.append(
                {
                    "type": "image",
                    "source": {
                        "type": "base64",
                        "media_type": "image/png",
                        "data": base64.standard_b64encode(img).decode("ascii"),
                    },
                }
            )

        # Structured outputs validados contra o schema Pydantic. Timeout alto
        # porque a extração de uma prova inteira pode gerar dezenas de milhares
        # de tokens de saída.
        response = self._client.messages.parse(
            model=self.model,
            max_tokens=32000,
            messages=[{"role": "user", "content": content}],
            output_format=schema,
            timeout=900.0,
        )

        parsed = getattr(response, "parsed_output", None)
        if isinstance(parsed, schema):
            return parsed
        # Fallback: reconstrói a partir do primeiro bloco de texto (JSON garantido).
        text = next(b.text for b in response.content if getattr(b, "type", None) == "text")
        return schema(**json.loads(text))


_PROVIDERS: dict[str, type[LLMProvider]] = {
    "gemini": GeminiProvider,
    "claude": ClaudeProvider,
}


def get_provider(name: str | None = None, model: str | None = None) -> LLMProvider:
    """Fábrica. Precedência: argumento explícito > env EXTRACTOR_PROVIDER > 'gemini'."""
    chosen = (name or os.getenv("EXTRACTOR_PROVIDER") or "gemini").strip().lower()
    if chosen not in _PROVIDERS:
        raise ValueError(
            f"Provider desconhecido: {chosen!r}. Opções: {', '.join(sorted(_PROVIDERS))}."
        )
    return _PROVIDERS[chosen](model=model)
