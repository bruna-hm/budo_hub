from app.db import connect_db

LIMITE_NOTAS = 4

def listar_notas(usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("SELECT id, texto FROM notas WHERE usuario_id = ? ORDER BY id", (usuario_id,))
        return cursor.fetchall()
    finally:
        con.close()

def criar_nota(texto, usuario_id):
    con = connect_db()
    try:
        with con:
            cursor = con.execute("SELECT COUNT(*) FROM notas WHERE usuario_id = ?", (usuario_id,))
            if cursor.fetchone()[0] >= LIMITE_NOTAS:
                raise ValueError(f"Limite de {LIMITE_NOTAS} anotações. Exclua uma para adicionar outra.")
            cursor = con.execute("INSERT INTO notas (texto, usuario_id) VALUES (?, ?)", (texto, usuario_id))
            return cursor.lastrowid
    finally:
        con.close()

def buscar_nota(nota_id, usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("SELECT id, texto FROM notas WHERE id = ? AND usuario_id = ?", (nota_id, usuario_id))
        return cursor.fetchone()
    finally:
        con.close()

def excluir_nota(nota_id, usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("DELETE FROM notas WHERE id = ? AND usuario_id = ?", (nota_id, usuario_id))
        con.commit()
    finally:
        con.close()