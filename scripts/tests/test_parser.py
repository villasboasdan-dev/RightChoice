import pytest
from unittest.mock import patch
from scripts.extractors.parse_exam import parse_exam, ExportSchema, Question, Option, ChunkExtraction

# Usamos o @patch para interceptar as funções e substituí-las por "dublês" durante o teste
@patch('scripts.extractors.parse_exam.extract_chunks_from_pdf')
@patch('scripts.extractors.parse_exam.process_chunk_with_llm')
def test_parse_exam_schema(mock_process, mock_extract):
    
    # 1. Simulamos que o pdfplumber abriu um PDF e gerou 1 lote de texto
    mock_extract.return_value = ["Texto bruto simulado do PDF da página 1 e 2..."]
    
    # 2. Simulamos que o Gemini leu o lote e retornou o Pydantic certinho
    mock_process.return_value = ChunkExtraction(
        textos_de_apoio=[],
        questoes=[
            Question(
                numero=1,
                enunciado="Qual a capital do Brasil?",
                disciplina="Geografia",
                possui_imagem=False,
                opcoes=[
                    Option(texto="Brasília", is_correta=False),
                    Option(texto="Rio de Janeiro", is_correta=False)
                ]
            )
        ]
    )
    
    # 3. Rodamos a NOSSA função (que agora vai usar os dublês em vez de ler arquivo/API)
    result = parse_exam("qualquer_arquivo_inventado.pdf")
    
    # 4. Asserts: Verificamos se a orquestração juntou os dados no ExportSchema final
    assert isinstance(result, ExportSchema)
    assert result.concurso.orgao == "TRANSPETRO"
    assert len(result.questoes) == 1
    assert result.questoes[0].enunciado == "Qual a capital do Brasil?"
    assert len(result.questoes[0].opcoes) == 2