import time
from app.db import connect_db

def criar_redefinicao(usuario_id, token_hash, validade_segundos):
    agora = int(time.time())
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute(
            "INSERT INTO redefinicoes_senha (usuario_id, token_hash, criado_em, expira_em) VALUES (?, ?, ?, ?)",
            (usuario_id, token_hash, agora, agora + validade_segundos),
        )
        con.commit()
    finally:
        con.close()

def pedido_recente(usuario_id, intervalo_segundos):
    limite = int(time.time()) - intervalo_segundos
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute(
            "SELECT COUNT(*) FROM redefinicoes_senha WHERE usuario_id = ? AND criado_em > ?",
            (usuario_id, limite),
        )
        return cursor.fetchone()[0] > 0
    finally:
        con.close()

def buscar_redefinicao_valida(token_hash):
    agora = int(time.time())
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute(
            "SELECT id, usuario_id FROM redefinicoes_senha WHERE token_hash = ? AND usado = 0 AND expira_em > ?",
            (token_hash, agora),
        )
        return cursor.fetchone()
    finally:
        con.close()

def consumir_redefinicao(usuario_id, senha_hash):
    con = connect_db()
    try:
        with con:
            con.execute("UPDATE usuarios SET senha_hash = ? WHERE id = ?", (senha_hash, usuario_id))
            con.execute("UPDATE redefinicoes_senha SET usado = 1 WHERE usuario_id = ? AND usado = 0", (usuario_id,))
    finally:
        con.close()