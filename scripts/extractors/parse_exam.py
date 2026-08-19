import json
import argparse
import pdfplumber
from pydantic import BaseModel, ValidationError
from typing import List

# 1. Definição do Schema (inalterado, pois está excelente)
class Option(BaseModel):
    texto: str
    is_correta: bool

class Question(BaseModel):
    enunciado: str
    disciplina: str
    opcoes: List[Option]

class Concurso(BaseModel):
    banca: str
    orgao: str
    ano: int

class ExportSchema(BaseModel):
    concurso: Concurso
    questoes: List[Question]

# 2. Funções do Pipeline ETL
def extract_text_from_pdf(pdf_path: str) -> str:
    """Extrai o texto bruto do PDF."""
    raw_text = ""
    with pdfplumber.open(pdf_path) as pdf:
        for page in pdf.pages:
            text = page.extract_text()
            if text:
                raw_text += text + "\n"
    return raw_text

def transform_text_with_llm(raw_text: str) -> dict:
    """
    Aqui entra a chamada para a API do LLM (ex: Google Gemini, OpenAI).
    No código de produção real, você enviaria o 'raw_text' pedindo um JSON.
    Para não quebrar a execução agora, retornaremos o JSON de demonstração.
    """
    # Exemplo de Prompt interno:
    # "Atue como um extrator de dados. Leia o texto a seguir e retorne ESTRITAMENTE 
    # um JSON seguindo o schema ExportSchema. Não adicione markdown."
    
    # Mock do retorno da API para fins da estrutura:
    llm_response_json = {
      "concurso": {
        "banca": "FUNDAÇÃO CESGRANRIO",
        "orgao": "TRANSPETRO",
        "ano": 2018
      },
      "questoes": [
        {
          "enunciado": "Com base na leitura do texto, entende-se que o desabafo de Lobo Neves ao longo do texto deve-se à sua insatisfação com a(o)",
          "disciplina": "LÍNGUA PORTUGUESA",
          "opcoes": [
            {"texto": "vida pública", "is_correta": False},
            {"texto": "sua família", "is_correta": False},
            {"texto": "seu casamento", "is_correta": False},
            {"texto": "teatro da época", "is_correta": False},
            {"texto": "glamour da sociedade", "is_correta": False}
          ]
        }
      ]
    }
    return llm_response_json

def parse_exam(pdf_path: str) -> ExportSchema:
    print(f"Lendo PDF: {pdf_path}...")
    raw_text = extract_text_from_pdf(pdf_path)
    
    print("Enviando texto para processamento de IA...")
    raw_json_dict = transform_text_with_llm(raw_text)
    
    print("Validando estrutura dos dados com Pydantic...")
    try:
        # Valida e converte o dict gerado pela IA no seu modelo estruturado
        validated_data = ExportSchema(**raw_json_dict)
        return validated_data
    except ValidationError as e:
        print("Erro de validação! A IA não retornou o formato esperado.")
        print(e)
        raise

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, help="Input PDF path")
    parser.add_argument("--output", required=True, help="Output JSON path")
    args = parser.parse_args()
    
    parsed_data = parse_exam(args.input)
    
    with open(args.output, "w", encoding="utf-8") as f:
        json.dump(parsed_data.model_dump(), f, indent=2, ensure_ascii=False)
    
    print(f"Extraction complete. Saved to {args.output}")

if __name__ == "__main__":
    main()