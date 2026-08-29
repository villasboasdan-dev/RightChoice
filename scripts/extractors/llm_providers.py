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
import re
from abc import ABC, abstractmethod
from typing import List, Type, TypeVar

from pydantic import BaseModel

T = TypeVar("T", bound=BaseModel)

GEMINI_DEFAULT_MODEL = "gemini-3.6-flash"
CLAUDE_DEFAULT_MODEL = "claude-sonnet-5"


class ContentFilterBlocked(RuntimeError):
    """A resposta do modelo foi bloqueada por política de conteúdo (copyright etc.)."""


class LLMProvider(ABC):
    """Contrato comum. `name` identifica o provider na CLI/env."""

    name: str
    model: str
    # Quantas páginas do PDF cabem, com folga, numa única chamada deste provider.
    max_pages_per_call: int = 999

    @abstractmethod
    def extract(self, prompt: str, page_images: List[bytes], schema: Type[T]) -> T:
        """Executa a extração e devolve uma instância de `schema`."""
        raise NotImplementedError


def _loads_lenient(text: str) -> dict:
    """Converte a resposta do modelo em dict, tolerando cercas ```json e texto ao redor."""
    text = text.strip()
    fence = re.search(r"```(?:json)?\s*(.+?)```", text, re.DOTALL)
    if fence:
        text = fence.group(1).strip()
    start, end = text.find("{"), text.rfind("}")
    if start != -1 and end != -1:
        text = text[start : end + 1]
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        # Última tentativa: remove vírgulas sobrando antes de } ou ].
        return json.loads(re.sub(r",(\s*[}\]])", r"\1", text))


class GeminiProvider(LLMProvider):
    name = "gemini"
    max_pages_per_call = 40  # Gemini aguenta a prova inteira numa tacada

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
        from google.genai import errors as genai_errors

        parts: list = [types.Part.from_text(text=prompt)]
        for img in page_images:
            parts.append(types.Part.from_bytes(data=img, mime_type="image/png"))

        try:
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
        except genai_errors.ClientError as exc:
            if "PROHIBITED_CONTENT" in str(exc) or "RECITATION" in str(exc):
                raise ContentFilterBlocked(str(exc)) from exc
            raise

        if not response.text:
            reason = getattr(response, "prompt_feedback", None) or "sem texto na resposta"
            raise ContentFilterBlocked(f"Gemini não retornou conteúdo ({reason}).")
        return schema(**_loads_lenient(response.text))


CLAUDE_SYSTEM = (
    "Você é um extrator de provas de concurso. Sua tarefa é TRANSCREVER fielmente o "
    "conteúdo já publicado da prova para JSON estruturado — incluindo textos de apoio "
    "na íntegra, pois são parte do enunciado e o candidato precisa deles para responder. "
    "Responda somente com um objeto JSON válido, sem comentários nem cercas de código."
)


class ClaudeProvider(LLMProvider):
    name = "claude"
    max_pages_per_call = 5  # trechos menores -> saída menor, menos bloqueios e falhas isoladas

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

        # JSON não-restrito (sem output_format/tools): a decodificação restrita de
        # structured outputs dispara o filtro de conteúdo em provas com textos longos.
        try:
            with self._client.messages.stream(
                model=self.model,
                max_tokens=32000,
                system=CLAUDE_SYSTEM,
                messages=[{"role": "user", "content": content}],
            ) as stream:
                message = stream.get_final_message()
        except Exception as exc:  # noqa: BLE001
            blob = str(exc).lower()
            if "content filter" in blob or "content_filter" in blob or "output blocked" in blob:
                raise ContentFilterBlocked(str(exc)) from exc
            raise

        if message.stop_reason == "refusal":
            raise ContentFilterBlocked("Claude recusou a extração deste trecho.")

        text = "".join(b.text for b in message.content if getattr(b, "type", None) == "text")
        if not text.strip():
            raise ContentFilterBlocked("Claude não retornou texto para este trecho.")
        return schema(**_loads_lenient(text))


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
