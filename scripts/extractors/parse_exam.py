"""Pipeline ETL: PDF de prova -> JSON estruturado.

Uso:
    python scripts/extractors/parse_exam.py --input prova.pdf --output out.json \
        [--provider {gemini,claude}] [--banca ...] [--orgao ...] [--ano 2018]

O provider padrão é Gemini (env EXTRACTOR_PROVIDER ou --provider trocam para Claude).
As imagens das páginas são enviadas ao modelo (visão), então questões que dependem
de figuras/diagramas são marcadas com possui_imagem=true e têm o PNG da página
salvo ao lado do JSON de saída.
"""

import argparse
import json
import os
import re
import sys
from pathlib import Path
from typing import List, Optional

# Console do Windows (cp1252) quebra em emojis/acentos; força UTF-8 na saída.
for _stream in (sys.stdout, sys.stderr):
    try:
        _stream.reconfigure(encoding="utf-8", errors="replace")
    except (AttributeError, ValueError):  # pragma: no cover
        pass

import pdfplumber
from pydantic import BaseModel, ConfigDict, Field
from dotenv import load_dotenv, find_dotenv

try:  # roda como script (dir no sys.path) ou como pacote (scripts.extractors.*)
    from llm_providers import ContentFilterBlocked, LLMProvider, get_provider
except ModuleNotFoundError:  # pragma: no cover - depende do modo de import
    from scripts.extractors.llm_providers import ContentFilterBlocked, LLMProvider, get_provider

load_dotenv(find_dotenv(".env.local"))

CHUNK_OVERLAP_PAGES = 1
RENDER_DPI = 150

# ==========================================
# SCHEMA (PYDANTIC)
# ==========================================
class Option(BaseModel):
    texto: str
    is_correta: bool


class TextoAssociado(BaseModel):
    id: str = Field(..., description="ID único do texto, ex.: 'texto_01'")
    titulo: Optional[str] = Field(None, description="Título do texto, se houver")
    conteudo: str = Field(..., description="Conteúdo completo do texto de apoio")


class Question(BaseModel):
    numero: int = Field(..., description="Número da questão na prova")
    enunciado: str
    disciplina: str
    texto_associado_id: Optional[str] = Field(
        None, description="ID do texto de apoio associado, se houver"
    )
    possui_imagem: bool = Field(
        False,
        description="true se a questão depende de uma imagem/diagrama/gráfico para ser respondida",
    )
    descricao_imagem: Optional[str] = Field(
        None, description="Se possui_imagem, descreva a figura em detalhe"
    )
    pagina_imagem: Optional[int] = Field(
        None, description="Se possui_imagem, o número (1-indexado) da página onde a figura aparece"
    )
    imagem_arquivo: Optional[str] = Field(
        None, description="Preenchido pelo pipeline: caminho local do PNG da página"
    )
    opcoes: List[Option]


class ConcursoExtraido(BaseModel):
    banca: Optional[str] = Field(None, description="Banca organizadora, ex.: CESGRANRIO")
    orgao: Optional[str] = Field(None, description="Órgão, ex.: PETROBRAS ou TRANSPETRO")
    ano: Optional[int] = Field(None, description="Ano de aplicação da prova")


class ChunkExtraction(BaseModel):
    concurso: Optional[ConcursoExtraido] = Field(
        None, description="Metadados do concurso lidos da capa/cabeçalho"
    )
    textos_de_apoio: List[TextoAssociado] = Field(default_factory=list)
    questoes: List[Question] = Field(default_factory=list)


class Concurso(BaseModel):
    banca: str
    orgao: str
    ano: int


class ExportSchema(BaseModel):
    concurso: Concurso
    textos_de_apoio: List[TextoAssociado] = Field(default_factory=list)
    questoes: List[Question] = Field(default_factory=list)


# ==========================================
# HELPERS DETERMINÍSTICOS
# ==========================================
# '(A) ', '(A)texto', 'A) ', 'A. ', 'a - ' — mas NÃO 'a-5' (math sem espaço).
_OPTION_LETTER_RE = re.compile(r"^\s*(?:\(\s*[A-Ea-e]\s*\)\s*|[A-Ea-e]\s*[\).\-–:]\s+)")


def sanitize_option_text(texto: str) -> str:
    """Remove o marcador de letra do início da alternativa: '(A) ', 'A) ', 'a. ' ..."""
    cleaned = _OPTION_LETTER_RE.sub("", texto or "", count=1)
    return cleaned.strip()


def guess_year_from_filename(pdf_path: str) -> Optional[int]:
    """Extrai um ano plausível do nome do arquivo (ex.: '2014_PROVA17...' -> 2014)."""
    matches = re.findall(r"(?:19|20)\d{2}", Path(pdf_path).stem)
    return int(matches[0]) if matches else None


def normalize_text_key(conteudo: str) -> str:
    return re.sub(r"\s+", " ", (conteudo or "")).strip().lower()[:400]


def dedupe_textos(textos: List[TextoAssociado]) -> List[TextoAssociado]:
    seen: dict[str, TextoAssociado] = {}
    for texto in textos:
        key = normalize_text_key(texto.conteudo)
        if key and key not in seen:
            seen[key] = texto
    return list(seen.values())


def resolve_concurso(
    llm_concurso: Optional[ConcursoExtraido],
    pdf_path: str,
    cli_banca: Optional[str],
    cli_orgao: Optional[str],
    cli_ano: Optional[int],
) -> Concurso:
    """Precedência: CLI > extração do LLM > nome do arquivo (só ano) > erro."""
    llm = llm_concurso or ConcursoExtraido()

    banca = cli_banca or llm.banca or "CESGRANRIO"
    orgao = cli_orgao or llm.orgao
    ano = cli_ano or llm.ano or guess_year_from_filename(pdf_path)

    faltando = [nome for nome, val in (("--orgao", orgao), ("--ano", ano)) if not val]
    if faltando:
        raise ValueError(
            "Não foi possível determinar "
            + " e ".join(faltando)
            + ". O modelo não achou na capa e não veio pela CLI. "
            "Rode novamente informando, ex.: --orgao PETROBRAS --ano 2018."
        )

    return Concurso(banca=str(banca).upper(), orgao=str(orgao).upper(), ano=int(ano))


# ==========================================
# LEITURA DO PDF (texto + imagem de página)
# ==========================================
class PageContent(BaseModel):
    model_config = ConfigDict(arbitrary_types_allowed=True)

    numero: int
    texto: str
    png: bytes


def render_pdf(pdf_path: str) -> List[PageContent]:
    """Texto via pdfplumber (melhor p/ texto) + PNG da página via PyMuPDF (visão)."""
    import pymupdf  # import tardio para os testes não exigirem a dependência

    pages: List[PageContent] = []
    doc = pymupdf.open(pdf_path)
    try:
        with pdfplumber.open(pdf_path) as pdf:
            for i, page in enumerate(pdf.pages):
                texto = page.extract_text() or ""
                pix = doc.load_page(i).get_pixmap(dpi=RENDER_DPI)
                pages.append(PageContent(numero=i + 1, texto=texto, png=pix.tobytes("png")))
    finally:
        doc.close()
    return pages


def build_chunks(pages: List[PageContent], max_pages: int) -> List[List[PageContent]]:
    if len(pages) <= max_pages:
        return [pages]

    chunks: List[List[PageContent]] = []
    step = max(1, max_pages - CHUNK_OVERLAP_PAGES)
    for start in range(0, len(pages), step):
        chunk = pages[start : start + max_pages]
        if chunk:
            chunks.append(chunk)
        if start + max_pages >= len(pages):
            break
    return chunks


PROMPT_TEMPLATE = """Você é um extrator de dados de provas de concurso (banca Cesgranrio).
Você recebe o TEXTO extraído de {n_paginas} página(s) da prova e as IMAGENS dessas
mesmas páginas.

Extraia ABSOLUTAMENTE TODAS as questões e textos de apoio deste trecho. Se houver
10 questões, o JSON deve ter 10 questões. Não invente questões que não existem.

Regras:
1. Alternativas: NÃO inclua a letra (A, B, C, D, E) no campo `texto` da alternativa.
   Ex.: para "(C) etimologia" o texto correto é "etimologia".
2. Marque `is_correta: true` apenas quando o gabarito estiver visível no material;
   caso contrário deixe todas como false.
3. Textos de apoio: capture o conteúdo COMPLETO (sem cortar) e dê a cada um um
   `id` curto ("texto_01", "texto_02"...). Ligue cada questão ao seu texto via
   `texto_associado_id`.
4. Imagens: se — e somente se — a questão depende de uma figura, diagrama, gráfico,
   circuito ou tabela-imagem para ser respondida, defina `possui_imagem: true`,
   descreva a figura em `descricao_imagem` e informe em `pagina_imagem` o número
   da página (1-indexado dentro DESTE trecho é {primeira_pagina}..{ultima_pagina}).
   Logotipos e cabeçalhos NÃO contam como imagem de questão.
5. `disciplina`: use o nome exato da seção da prova (ex.: "Língua Portuguesa",
   "Língua Inglesa", "Circuitos elétricos", "Instrumentação industrial").
6. `concurso`: se a capa/cabeçalho indicar banca, órgão (Petrobras/Transpetro) e
   ano, preencha; senão deixe nulo.
{regra_textos}
Responda SOMENTE com um objeto JSON neste formato (sem cercas ```):
{{"concurso": {{"banca": "...", "orgao": "...", "ano": 0}} | null,
  "textos_de_apoio": [{{"id": "texto_01", "titulo": "..." | null, "conteudo": "..."}}],
  "questoes": [{{"numero": 0, "enunciado": "...", "disciplina": "...",
    "texto_associado_id": "texto_01" | null, "possui_imagem": false,
    "descricao_imagem": null, "pagina_imagem": null,
    "opcoes": [{{"texto": "...", "is_correta": false}}]}}]}}

TEXTO DO TRECHO:
{texto}
"""

_REGRA_TEXTOS_COMPLETA = (
    "7. Transcreva o `conteudo` de cada texto de apoio NA ÍNTEGRA — ele faz parte do\n"
    "   enunciado e o candidato precisa dele para responder.\n"
)
_REGRA_TEXTOS_DEGRADADA = (
    "7. MODO REDUZIDO: para textos de apoio literários/jornalísticos, coloque em\n"
    "   `conteudo` apenas 'PREENCHER MANUALMENTE — <título/autor/1a linha>'. NÃO\n"
    "   transcreva o texto. Extraia normalmente todas as questões e alternativas.\n"
)


def build_prompt(chunk: List[PageContent], degraded: bool = False) -> str:
    return PROMPT_TEMPLATE.format(
        n_paginas=len(chunk),
        primeira_pagina=chunk[0].numero,
        ultima_pagina=chunk[-1].numero,
        regra_textos=_REGRA_TEXTOS_DEGRADADA if degraded else _REGRA_TEXTOS_COMPLETA,
        texto="\n\n".join(f"[Página {p.numero}]\n{p.texto}" for p in chunk),
    )


# ==========================================
# ORQUESTRAÇÃO
# ==========================================
def _extract_with_retry(
    provider: LLMProvider, chunk: List[PageContent], tentativas: int = 3
) -> ChunkExtraction:
    """Tenta o trecho com retry para erros transitórios; se o conteúdo for bloqueado
    por política (copyright), tenta uma vez em MODO REDUZIDO (sem transcrever os
    textos de apoio) para não perder as questões."""
    import time

    images = [p.png for p in chunk]
    ultimo_erro: Optional[Exception] = None

    for tentativa in range(1, tentativas + 1):
        try:
            return provider.extract(build_prompt(chunk), images, ChunkExtraction)
        except ContentFilterBlocked as exc:
            print(f"    conteúdo bloqueado ({exc}); tentando MODO REDUZIDO (sem textos de apoio)...")
            try:
                return provider.extract(build_prompt(chunk, degraded=True), images, ChunkExtraction)
            except Exception as exc2:  # noqa: BLE001
                raise ContentFilterBlocked(
                    f"bloqueado mesmo em modo reduzido: {exc2}"
                ) from exc2
        except Exception as exc:  # noqa: BLE001
            ultimo_erro = exc
            if tentativa < tentativas:
                espera = 5 * tentativa
                print(f"    tentativa {tentativa} falhou ({exc}); repetindo em {espera}s...")
                time.sleep(espera)

    assert ultimo_erro is not None
    raise ultimo_erro


def parse_exam(
    pdf_path: str,
    provider: Optional[LLMProvider] = None,
    banca: Optional[str] = None,
    orgao: Optional[str] = None,
    ano: Optional[int] = None,
    output_path: Optional[str] = None,
) -> ExportSchema:
    provider = provider or get_provider()
    print(f"Provider: {provider.name} ({provider.model})")

    pages = render_pdf(pdf_path)
    chunks = build_chunks(pages, provider.max_pages_per_call)
    print(f"{len(pages)} páginas -> {len(chunks)} chamada(s) ao modelo.")

    todas_questoes: List[Question] = []
    todos_textos: List[TextoAssociado] = []
    llm_concurso: Optional[ConcursoExtraido] = None
    trechos_falhos: List[str] = []

    for i, chunk in enumerate(chunks):
        faixa = f"páginas {chunk[0].numero}-{chunk[-1].numero}"
        print(f"Processando trecho {i + 1}/{len(chunks)} ({faixa})...")
        try:
            data = _extract_with_retry(provider, chunk)
        except Exception as exc:  # noqa: BLE001 - queremos continuar os demais trechos
            print(f" -> Erro no trecho {i + 1}: {exc}")
            trechos_falhos.append(faixa)
            continue

        for q in data.questoes:
            q.opcoes = [
                Option(texto=sanitize_option_text(o.texto), is_correta=o.is_correta)
                for o in q.opcoes
            ]
        todas_questoes.extend(data.questoes)
        todos_textos.extend(data.textos_de_apoio)
        if data.concurso and llm_concurso is None:
            llm_concurso = data.concurso
        print(f" -> {len(data.questoes)} questões, {len(data.textos_de_apoio)} textos de apoio.")

    if not todas_questoes:
        raise RuntimeError(
            f"Nenhuma questão extraída pelo provider '{provider.name}'. "
            "Verifique a API key / disponibilidade do modelo e tente de novo."
        )
    if trechos_falhos:
        print(f"\n⚠️  {len(trechos_falhos)} trecho(s) falharam: {', '.join(trechos_falhos)}. "
              "O JSON foi gerado com o que deu para extrair — revise essas páginas manualmente.")

    concurso = resolve_concurso(llm_concurso, pdf_path, banca, orgao, ano)
    export = ExportSchema(
        concurso=concurso,
        textos_de_apoio=dedupe_textos(todos_textos),
        questoes=_dedupe_questoes(todas_questoes),
    )
    save_question_images(export, pdf_path, pages, output_path)
    return export


def _dedupe_questoes(questoes: List[Question]) -> List[Question]:
    """Trechos com sobreposição podem repetir questões: mantém a 1ª por `numero`."""
    vistas: dict[int, Question] = {}
    for q in questoes:
        if q.numero not in vistas:
            vistas[q.numero] = q
    return sorted(vistas.values(), key=lambda q: q.numero)


def save_question_images(
    export: ExportSchema, pdf_path: str, pages: List[PageContent], output_path: Optional[str] = None
) -> None:
    """Salva o PNG da página para cada questão com possui_imagem=true."""
    base_dir = Path(output_path).parent if output_path else Path(pdf_path).parent
    assets_dir = base_dir / f"{Path(pdf_path).stem}_assets"
    by_number = {p.numero: p for p in pages}

    created = 0
    for q in export.questoes:
        if not q.possui_imagem:
            continue
        page = by_number.get(q.pagina_imagem or 0)
        if page is None:
            print(f" ⚠️ Questão {q.numero}: possui_imagem mas página {q.pagina_imagem} inválida.")
            continue
        assets_dir.mkdir(parents=True, exist_ok=True)
        fname = assets_dir / f"q{q.numero}_p{page.numero}.png"
        fname.write_bytes(page.png)
        q.imagem_arquivo = str(fname)
        created += 1
    if created:
        print(f"🖼️  {created} imagem(ns) de questão salva(s) em {assets_dir}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Extrai questões de um PDF de prova para JSON.")
    parser.add_argument("--input", required=True, help="Caminho do PDF de entrada")
    parser.add_argument("--output", required=True, help="Caminho do JSON de saída")
    parser.add_argument("--provider", choices=["gemini", "claude"], default=None,
                        help="IA a usar (padrão: env EXTRACTOR_PROVIDER ou 'gemini')")
    parser.add_argument("--banca", default=None, help="Sobrescreve a banca")
    parser.add_argument("--orgao", default=None, help="Sobrescreve o órgão (PETROBRAS/TRANSPETRO)")
    parser.add_argument("--ano", type=int, default=None, help="Sobrescreve o ano")
    args = parser.parse_args()

    provider = get_provider(args.provider)
    parsed = parse_exam(
        args.input, provider, args.banca, args.orgao, args.ano, output_path=args.output
    )

    out_path = Path(args.output)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(parsed.model_dump(), f, indent=2, ensure_ascii=False)

    print(
        f"\n✅ Extração concluída: {parsed.concurso.orgao} {parsed.concurso.ano} — "
        f"{len(parsed.questoes)} questões, {len(parsed.textos_de_apoio)} textos de apoio."
    )
    print(f"Salvo em {args.output}")


if __name__ == "__main__":
    main()
