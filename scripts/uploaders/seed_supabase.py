import os
import json
import argparse
from supabase import create_client, Client
from dotenv import load_dotenv, find_dotenv

# Carrega o .env.local
load_dotenv(find_dotenv(".env.local"))

def seed_database(json_path: str):
    print("Iniciando injeção de dados no Supabase...")
    
    # 1. Puxa a URL e a chave-mestra (Service Role)
    url: str = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")
    key: str = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "") # A MÁGICA ESTÁ AQUI
    
    if not url or not key:
        print("❌ ERRO: A chave SUPABASE_SERVICE_ROLE_KEY não foi encontrada no .env.local.")
        print("Ela é obrigatória para ter permissão de escrita no banco de dados.")
        return
        
    # Inicializa o cliente como Super Usuário (Admin)
    supabase: Client = create_client(url, key)
    
    with open(json_path, 'r', encoding='utf-8') as f:
        data = json.load(f)
        
    concurso_data = data.get('concurso')
    textos_de_apoio = data.get('textos_de_apoio', [])
    questoes = data.get('questoes', [])
    
    # 1. INSERE O CONCURSO
    print(f"Inserindo Concurso: {concurso_data.get('orgao')} {concurso_data.get('ano')}...")
    c_res = supabase.table('concursos').insert(concurso_data).execute()
    concurso_id = c_res.data[0]['id']
    
    # 2. INSERE OS TEXTOS DE APOIO (E mapeia os IDs reais)
    mapa_textos = {} # Dicionário para guardar: {'texto_01': 'uuid-real-do-supabase'}
    if textos_de_apoio:
        print(f"Inserindo {len(textos_de_apoio)} textos de apoio...")
        for texto in textos_de_apoio:
            id_temporario = texto.pop('id') # Remove o ID fake gerado pelo Gemini
            texto['chave_extracao'] = id_temporario
            texto['concurso_id'] = concurso_id
            
            t_res = supabase.table('textos_de_apoio').insert(texto).execute()
            mapa_textos[id_temporario] = t_res.data[0]['id']
    
    # 3. INSERE AS QUESTÕES E OPÇÕES
    print(f"Inserindo {len(questoes)} questões e opções...")
    for q in questoes:
        opcoes = q.pop('opcoes')
        q['concurso_id'] = concurso_id
        
        # Linka com o texto de apoio, se existir
        texto_associado_id = q.get('texto_associado_id')
        if texto_associado_id and texto_associado_id in mapa_textos:
            q['texto_apoio_id'] = mapa_textos[texto_associado_id]
        
        # Remove a chave temporária para não quebrar o insert
        if 'texto_associado_id' in q:
            del q['texto_associado_id']
            
        # Insert questao
        q_res = supabase.table('questoes').insert(q).execute()
        questao_id = q_res.data[0]['id']
        
        # Prepara as opções com o ID da questão real
        for op in opcoes:
            op['questao_id'] = questao_id
            
        # Insert opcoes em lote (mais rápido)
        supabase.table('opcoes').insert(opcoes).execute()
        
    print("✅ Sucesso! Prova injetada no banco de dados.")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, help="Input JSON path")
    args = parser.parse_args()
    
    try:
        seed_database(args.input)
    except Exception as e:
        print(f"❌ Falha ao injetar no banco: {e}")

if __name__ == "__main__":
    main()