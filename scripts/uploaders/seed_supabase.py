import json
import argparse
from supabase import create_client, Client
import os

def seed_database(json_path: str):
    url: str = os.environ.get("SUPABASE_URL", "")
    key: str = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    
    if not url or not key:
        print("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY")
        return
        
    supabase: Client = create_client(url, key)
    
    with open(json_path, 'r', encoding='utf-8') as f:
        data = json.load(f)
        
    concurso_data = data.get('concurso')
    questoes = data.get('questoes', [])
    
    # Insert concurso
    c_res = supabase.table('concursos').insert(concurso_data).execute()
    concurso_id = c_res.data[0]['id']
    
    for q in questoes:
        opcoes = q.pop('opcoes')
        q['concurso_id'] = concurso_id
        
        # Insert questao
        q_res = supabase.table('questoes').insert(q).execute()
        questao_id = q_res.data[0]['id']
        
        # Insert opcoes
        for opt in opcoes:
            opt['questao_id'] = questao_id
        supabase.table('opcoes').insert(opcoes).execute()

    print("Seed complete.")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, help="Input JSON path")
    args = parser.parse_args()
    seed_database(args.input)

if __name__ == "__main__":
    main()