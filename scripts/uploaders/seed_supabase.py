import os
import sys
import json
import mimetypes
import argparse
from pathlib import Path

for _stream in (sys.stdout, sys.stderr):
    try:
        _stream.reconfigure(encoding="utf-8", errors="replace")
    except (AttributeError, ValueError):
        pass

from supabase import create_client, Client
from dotenv import load_dotenv, find_dotenv

load_dotenv(find_dotenv(".env.local"))

BUCKET = "question-images"

# Colunas reais da tabela `questoes` (evita quebrar o insert com chaves extras do JSON).
QUESTAO_COLS = {
    "numero",
    "enunciado",
    "disciplina",
    "possui_imagem",
    "descricao_imagem",
    "imagem_url",
    "concurso_id",
    "texto_apoio_id",
}


def ensure_bucket(supabase: Client) -> None:
    try:
        supabase.storage.create_bucket(BUCKET, options={"public": "true"})
        print(f"Bucket '{BUCKET}' criado.")
    except Exception:
        pass  # já existe (ou foi criado pela migration) — segue o jogo


def upload_imagem(supabase: Client, local_path: str, dest_path: str) -> str | None:
    data = Path(local_path).read_bytes()
    content_type = mimetypes.guess_type(local_path)[0] or "image/png"
    try:
        supabase.storage.from_(BUCKET).upload(
            dest_path, data, {"content-type": content_type, "upsert": "true"}
        )
    except Exception as exc:
        print(f"   ⚠️ Falha ao subir {local_path}: {exc}")
        return None
    return supabase.storage.from_(BUCKET).get_public_url(dest_path)


def seed_database(json_path: str):
    print("Iniciando injeção de dados no Supabase...")
    url = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "") or os.environ.get(
        "NEXT_PUBLIC_SUPABASE_ANON_KEY", ""
    )
    if not url or not key:
        print("❌ ERRO: Chaves do Supabase não encontradas. Verifique o .env.local")
        return

    supabase: Client = create_client(url, key)
    ensure_bucket(supabase)

    with open(json_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    concurso_data = data.get("concurso")
    textos_de_apoio = data.get("textos_de_apoio", [])
    questoes = data.get("questoes", [])
    if not concurso_data:
        print("❌ ERRO: Dados do concurso não encontrados no JSON.")
        return

    # 1. CONCURSO
    print(f"Inserindo Concurso: {concurso_data.get('orgao')} {concurso_data.get('ano')}...")
    c_res = supabase.table("concursos").insert(concurso_data).execute()
    concurso_id = c_res.data[0]["id"]

    # 2. TEXTOS DE APOIO (mapeia id temporário -> uuid real)
    mapa_textos = {}
    if textos_de_apoio:
        print(f"Inserindo {len(textos_de_apoio)} textos de apoio...")
        for texto in textos_de_apoio:
            id_temporario = texto.pop("id", None)
            if not id_temporario:
                continue
            payload = {
                "chave_extracao": id_temporario,
                "concurso_id": concurso_id,
                "titulo": texto.get("titulo"),
                "conteudo": texto.get("conteudo"),
            }
            t_res = supabase.table("textos_de_apoio").insert(payload).execute()
            mapa_textos[id_temporario] = t_res.data[0]["id"]

    # 3. QUESTÕES + OPÇÕES + IMAGENS
    print(f"Inserindo {len(questoes)} questões...")
    for q in questoes:
        opcoes = q.get("opcoes", []) or []
        imagem_arquivo = q.get("imagem_arquivo")

        payload = {k: v for k, v in q.items() if k in QUESTAO_COLS}
        payload["concurso_id"] = concurso_id

        assoc = q.get("texto_associado_id")
        if assoc and assoc in mapa_textos:
            payload["texto_apoio_id"] = mapa_textos[assoc]

        # Sobe a imagem da página, se houver.
        if q.get("possui_imagem") and imagem_arquivo and Path(imagem_arquivo).exists():
            dest = f"{concurso_id}/q{q.get('numero', 'x')}.png"
            public_url = upload_imagem(supabase, imagem_arquivo, dest)
            if public_url:
                payload["imagem_url"] = public_url

        q_res = supabase.table("questoes").insert(payload).execute()
        questao_id = q_res.data[0]["id"]

        if opcoes:
            supabase.table("opcoes").insert(
                [
                    {"questao_id": questao_id, "texto": o["texto"], "is_correta": o["is_correta"]}
                    for o in opcoes
                ]
            ).execute()
        else:
            print(f"   ⚠️ Questão {q.get('numero')} sem alternativas — inserida sem opções.")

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
