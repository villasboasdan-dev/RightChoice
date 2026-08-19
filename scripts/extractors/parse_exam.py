import os
import json
import argparse
import pdfplumber
from google import genai
from google.genai import types
from pydantic import BaseModel, Field
from typing import List, Optional
from dotenv import load_dotenv, find_dotenv  # <-- Adicionamos find_dotenv aqui

# 1. Busca especificamente pelo .env.local na raiz do projeto
load_dotenv(find_dotenv(".env.local"))

# 2. Busca a chave (ajuste o nome se lá no .env.local estiver diferente)
api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
if not api_key:
    raise ValueError(
        "❌ Chave de API não encontrada! \n"
        "Verifique se o nome da variável no .env.local está correto."
    )

# 3. Inicializa o novo cliente do SDK
client = genai.Client(api_key=api_key)

# ==========================================
# DEFINIÇÃO DO SCHEMA (PYDANTIC)
# ==========================================
class Option(BaseModel):
    texto: str
    is_correta: bool

class TextoAssociado(BaseModel):
    id: str = Field(..., description="Um ID único gerado para este texto, ex: 'texto_01'")
    titulo: Optional[str] = Field(None, description="Título do texto, se houver")
    conteudo: str = Field(..., description="O conteúdo completo do texto de apoio")

class Question(BaseModel):
    numero: int = Field(..., description="O número da questão na prova")
    enunciado: str
    disciplina: str
    texto_associado_id: Optional[str] = Field(None, description="ID do texto associado, se houver")
    possui_imagem: bool = Field(False, description="Marque true se a questão depender de uma imagem/diagrama visível na página")
    descricao_imagem: Optional[str] = Field(None, description="Se possui_imagem for true, descreva a imagem brevemente")
    opcoes: List[Option]

class ChunkExtraction(BaseModel):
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
# FUNÇÕES DO PIPELINE ETL
# ==========================================
def extract_chunks_from_pdf(pdf_path: str, pages_per_chunk: int = 2) -> List[str]:
    chunks = []
    current_chunk = ""
    
    with pdfplumber.open(pdf_path) as pdf:
        for i, page in enumerate(pdf.pages):
            text = page.extract_text()
            if text:
                current_chunk += text + "\n\n"
            
            if (i + 1) % pages_per_chunk == 0 or (i + 1) == len(pdf.pages):
                chunks.append(current_chunk)
                current_chunk = ""
                
    return chunks

def process_chunk_with_llm(raw_text: str) -> ChunkExtraction:
    prompt = f"""
    Você é um extrator de dados de concursos. 
    Abaixo está um TRECHO (algumas páginas) de uma prova. 
    
    Sua missão é extrair ABSOLUTAMENTE TODAS as questões e textos de apoio presentes neste trecho.
    NÃO IGNORE NENHUMA QUESTÃO. SE HOUVER 5 QUESTÕES NO TEXTO, O JSON DEVE TER 5 QUESTÕES.
    
    TEXTO DO TRECHO:
    {raw_text}
    """
    
    # Sintaxe atualizada para o novo SDK (google-genai)
    response = client.models.generate_content(
        model='gemini-3.6-flash',
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=ChunkExtraction,
            temperature=0.0, 
        ),
    )
    
    raw_json_dict = json.loads(response.text)
    return ChunkExtraction(**raw_json_dict)

# ==========================================
# ORQUESTRAÇÃO
# ==========================================
def parse_exam(pdf_path: str) -> ExportSchema:
    print(f"Lendo PDF: {pdf_path} e dividindo em lotes...")
    chunks = extract_chunks_from_pdf(pdf_path, pages_per_chunk=2)
    print(f"O PDF foi dividido em {len(chunks)} lotes.")
    
    concurso_info = Concurso(banca="CESGRANRIO", orgao="TRANSPETRO", ano=2018)
    
    todas_questoes = []
    todos_textos = []
    
    for i, chunk in enumerate(chunks):
        print(f"Processando lote {i + 1} de {len(chunks)}...")
        try:
            chunk_data = process_chunk_with_llm(chunk)
            todas_questoes.extend(chunk_data.questoes)
            todos_textos.extend(chunk_data.textos_de_apoio)
            print(f" -> Lote {i + 1} extraído: {len(chunk_data.questoes)} questões encontradas.")
        except Exception as e:
            print(f" -> Erro ao processar o lote {i + 1}: {e}")
            
    final_data = ExportSchema(
        concurso=concurso_info,
        textos_de_apoio=todos_textos,
        questoes=todas_questoes
    )
    
    return final_data

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, help="Caminho do arquivo PDF de entrada")
    parser.add_argument("--output", required=True, help="Caminho do arquivo JSON de saída")
    args = parser.parse_args()
    
    parsed_data = parse_exam(args.input)
    
    with open(args.output, "w", encoding="utf-8") as f:
        json.dump(parsed_data.model_dump(), f, indent=2, ensure_ascii=False)
        
    print(f"\nExtração concluída com sucesso! Total de {len(parsed_data.questoes)} questões estruturadas.")
    print(f"Salvo em {args.output}")

if __name__ == "__main__":
    main()