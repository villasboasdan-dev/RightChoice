import os
import json
import argparse
from supabase import create_client, Client
from dotenv import load_dotenv, find_dotenv

# 1. Busca o .env.local na raiz do projeto
load_dotenv(find_dotenv(".env.local"))

def seed_database(json_path: str):
    print("Iniciando injeção de dados no Supabase...")
    url: str = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")
    # Prioriza a Service Role para permissão de escrita
    key: str = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "") or os.environ.get("NEXT_PUBLIC_SUPABASE_ANON_KEY", "")
    
    if not url or not key:
        print("❌ ERRO: Chaves do Supabase não encontradas. Verifique o .env.local")
        return
        
    supabase: Client = create_client(url, key)
    
    with open(json_path, 'r', encoding='utf-8') as f:
        data = json.load(f)
        
    concurso_data = data.get('concurso')
    textos_de_apoio = data.get('textos_de_apoio', [])
    questoes = data.get('questoes', [])
    
    if not concurso_data:
        print("❌ ERRO: Dados do concurso não encontrados no JSON.")
        return

    # 2. INSERE O CONCURSO
    print(f"Inserindo Concurso: {concurso_data.get('orgao')} {concurso_data.get('ano')}...")
    c_res = supabase.table('concursos').insert(concurso_data).execute()
    concurso_id = c_res.data[0]['id']
    
    # 3. INSERE OS TEXTOS DE APOIO
    mapa_textos = {} 
    if textos_de_apoio:
        print(f"Inserindo {len(textos_de_apoio)} textos de apoio...")
        for texto in textos_de_apoio:
            id_temporario = texto.pop('id', None)
            if not id_temporario:
                continue
            texto['chave_extracao'] = id_temporario
            texto['concurso_id'] = concurso_id
            
            t_res = supabase.table('textos_de_apoio').insert(texto).execute()
            mapa_textos[id_temporario] = t_res.data[0]['id']
    
    # 4. INSERE AS QUESTÕES E OPÇÕES
    print(f"Inserindo {len(questoes)} questões e opções...")
    for q in questoes:
        opcoes = q.pop('opcoes', []) # Remove opções com segurança
        q['concurso_id'] = concurso_id
        
        # Linka com o texto de apoio
        texto_associado_id = q.get('texto_associado_id')
        if texto_associado_id and texto_associado_id in mapa_textos:
            q['texto_apoio_id'] = mapa_textos[texto_associado_id]
        
        # Limpa chaves não mapeadas no banco
        if 'texto_associado_id' in q:
            del q['texto_associado_id']
            
        # Insere a questão
        q_res = supabase.table('questoes').insert(q).execute()
        questao_id = q_res.data[0]['id']
        
        # A TRAVA DE SEGURANÇA: Só insere opções se a lista não for vazia
        if opcoes:
            for op in opcoes:
                op['questao_id'] = questao_id
            supabase.table('opcoes').insert(opcoes).execute()
        else:
            print(f"⚠️ Aviso: Questão ignorada nas opções por não conter alternativas (ID: {questao_id}).")
        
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