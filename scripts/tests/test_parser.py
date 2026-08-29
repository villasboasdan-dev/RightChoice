import pytest
from unittest.mock import patch

from scripts.extractors.parse_exam import (
    parse_exam,
    render_pdf,
    build_chunks,
    sanitize_option_text,
    guess_year_from_filename,
    PageContent,
    ExportSchema,
    ChunkExtraction,
    ConcursoExtraido,
    Question,
    Option,
)
from scripts.extractors.llm_providers import get_provider, ContentFilterBlocked


# --------------------------------------------------------------------------
# Helpers deterministas
# --------------------------------------------------------------------------
@pytest.mark.parametrize(
    "raw,expected",
    [
        ("(A) etimologia e história pessoal.", "etimologia e história pessoal."),
        ("(C)mutabilidade", "mutabilidade"),
        ("B) foo bar", "foo bar"),
        ("d. resposta", "resposta"),
        ("E - o campo", "o campo"),
        ("P = C_F * q", "P = C_F * q"),          # fórmula: não mexe
        ("a-5 não é letra", "a-5 não é letra"),  # sem espaço após: não mexe
    ],
)
def test_sanitize_option_text(raw, expected):
    assert sanitize_option_text(raw) == expected


@pytest.mark.parametrize(
    "name,expected",
    [
        ("2014_PROVA17_PROFISSIONAL.pdf", 2014),
        ("2018_PROVA21_ENGENHEIRO_JUNIOR_AUTOMACAO.pdf", 2018),
        ("2021_658_PETROBRAS.pdf", 2021),
        ("prova_sem_ano.pdf", None),
    ],
)
def test_guess_year_from_filename(name, expected):
    assert guess_year_from_filename(f"questions_base/{name}") == expected


# --------------------------------------------------------------------------
# Fábrica de providers
# --------------------------------------------------------------------------
def test_get_provider_unknown():
    with pytest.raises(ValueError):
        get_provider("openai")


def test_get_provider_missing_key(monkeypatch):
    for var in ("GEMINI_API_KEY", "GOOGLE_API_KEY", "EXTRACTOR_PROVIDER"):
        monkeypatch.delenv(var, raising=False)
    with pytest.raises(RuntimeError):
        get_provider("gemini")

    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    with pytest.raises(RuntimeError):
        get_provider("claude")


# --------------------------------------------------------------------------
# Orquestração
# --------------------------------------------------------------------------
class FakeProvider:
    name = "fake"
    model = "fake-1"
    max_pages_per_call = 40

    def __init__(self, payload: ChunkExtraction):
        self._payload = payload

    def extract(self, prompt, page_images, schema):
        return self._payload


def _fake_pages():
    return [PageContent(numero=1, texto="Questão 1 ...", png=b"\x89PNG")]


def _payload_com_concurso():
    return ChunkExtraction(
        concurso=ConcursoExtraido(banca="CESGRANRIO", orgao="PETROBRAS", ano=2018),
        textos_de_apoio=[],
        questoes=[
            Question(
                numero=1,
                enunciado="Qual a capital do Brasil?",
                disciplina="Geografia",
                possui_imagem=False,
                opcoes=[
                    Option(texto="(A) Brasília", is_correta=True),
                    Option(texto="(B) Rio de Janeiro", is_correta=False),
                ],
            )
        ],
    )


@patch("scripts.extractors.parse_exam.render_pdf")
def test_parse_exam_usa_concurso_extraido(mock_render):
    mock_render.return_value = _fake_pages()
    result = parse_exam("2018_PROVA21.pdf", provider=FakeProvider(_payload_com_concurso()))

    assert isinstance(result, ExportSchema)
    assert result.concurso.orgao == "PETROBRAS"
    assert result.concurso.ano == 2018
    # letras removidas das alternativas
    assert [o.texto for o in result.questoes[0].opcoes] == ["Brasília", "Rio de Janeiro"]


@patch("scripts.extractors.parse_exam.render_pdf")
def test_parse_exam_cli_sobrescreve(mock_render):
    mock_render.return_value = _fake_pages()
    result = parse_exam(
        "2018_PROVA21.pdf",
        provider=FakeProvider(_payload_com_concurso()),
        orgao="TRANSPETRO",
        ano=2014,
    )
    assert result.concurso.orgao == "TRANSPETRO"
    assert result.concurso.ano == 2014


@patch("scripts.extractors.parse_exam.render_pdf")
def test_parse_exam_sem_questoes_falha(mock_render):
    mock_render.return_value = _fake_pages()
    payload = ChunkExtraction(concurso=None, questoes=[])
    with pytest.raises(RuntimeError):
        parse_exam("prova.pdf", provider=FakeProvider(payload))


def test_build_chunks_com_sobreposicao():
    pages = [PageContent(numero=i + 1, texto="x", png=b"") for i in range(12)]
    chunks = build_chunks(pages, max_pages=5)
    assert len(chunks) > 1
    # overlap de 1 página entre trechos consecutivos
    assert chunks[0][-1].numero == chunks[1][0].numero
    # todas as páginas cobertas
    cobertas = {p.numero for c in chunks for p in c}
    assert cobertas == {i + 1 for i in range(12)}


class FilterThenDegradedProvider:
    """1ª chamada (prompt completo) é bloqueada; a 2ª (modo reduzido) passa."""

    name = "fake"
    model = "fake-1"
    max_pages_per_call = 40

    def extract(self, prompt, page_images, schema):
        if "MODO REDUZIDO" not in prompt:
            raise ContentFilterBlocked("Output blocked by content filtering policy")
        return schema(
            concurso=ConcursoExtraido(orgao="PETROBRAS", ano=2018),
            questoes=[
                Question(numero=1, enunciado="q", disciplina="X",
                         opcoes=[Option(texto="a", is_correta=True)])
            ],
        )


@patch("scripts.extractors.parse_exam.render_pdf")
def test_parse_exam_cai_para_modo_reduzido_quando_bloqueado(mock_render):
    mock_render.return_value = _fake_pages()
    result = parse_exam("2018_x.pdf", provider=FilterThenDegradedProvider())
    assert len(result.questoes) == 1
    assert result.concurso.orgao == "PETROBRAS"
