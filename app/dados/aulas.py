import sqlite3

from app.db import connect_db

def cadastrar_aula(data, assunto, status, usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("INSERT INTO aulas (data, assunto, status, usuario_id) VALUES (?, ?, ?, ?)", (data, assunto, status, usuario_id,))
        con.commit()
        return cursor.lastrowid
    finally:
        con.close()

def listar_aulas(usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("SELECT id, data, assunto, status FROM aulas WHERE usuario_id = ?", (usuario_id,))
        return cursor.fetchall()
    finally:
        con.close()

def buscar_aula(aula_id, usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("SELECT id, data, assunto, status FROM aulas WHERE id = ? AND usuario_id = ?", (aula_id, usuario_id,))
        return cursor.fetchone()
    finally:
        con.close()

def excluir_aula(aula_id, usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("DELETE FROM aulas WHERE id = ? AND usuario_id = ?", (aula_id, usuario_id,))
        con.commit()
    finally:
        con.close()

def adicionar_alunos(aula_id, aluno_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("INSERT INTO aula_aluno (aula_id, aluno_id) VALUES (?, ?)", (aula_id, aluno_id,))
        con.commit()
    except sqlite3.IntegrityError:
        raise ValueError("Aluno já vinculado a esta aula")
    finally:
        con.close()

def editar_status(aula_id, status, usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("UPDATE aulas SET status = ? WHERE id = ? AND usuario_id = ?", (status, aula_id, usuario_id,))
        con.commit()
    finally:
        con.close()

def editar_data(aula_id, data, usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("UPDATE aulas SET data = ? WHERE id = ? AND usuario_id = ?", (data, aula_id, usuario_id,))
        con.commit()
    finally:
        con.close()

def editar_assunto(aula_id, assunto, usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("UPDATE aulas SET assunto = ? WHERE id = ? AND usuario_id = ?", (assunto, aula_id, usuario_id,))
        con.commit()
    finally:
        con.close()

def listar_alunos_da_aula(aula_id, usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute(
            """
            SELECT alunos.id, alunos.nome
            FROM aula_aluno
            JOIN alunos ON alunos.id = aula_aluno.aluno_id
            JOIN aulas ON aulas.id = aula_aluno.aula_id
            WHERE aula_aluno.aula_id = ?
              AND aulas.usuario_id = ?
              AND alunos.usuario_id = ?
            ORDER BY alunos.nome
            """,
            (aula_id, usuario_id, usuario_id,),
        )
        return cursor.fetchall()
    finally:
        con.close()

def definir_alunos_da_aula(aula_id, usuario_id, aluno_ids):
    ids = set(aluno_ids)
    con = connect_db()
    try:
        with con:
            if ids:
                marcadores = ",".join("?" * len(ids))
                cursor = con.execute(
                    f"SELECT COUNT(*) FROM alunos WHERE usuario_id = ? AND id IN ({marcadores})",
                    (usuario_id, *ids),
                )
                if cursor.fetchone()[0] != len(ids):
                    raise ValueError("Aluno não encontrado")

            con.execute("DELETE FROM aula_aluno WHERE aula_id = ?", (aula_id,))
            con.executemany(
                "INSERT INTO aula_aluno (aula_id, aluno_id) VALUES (?, ?)",
                [(aula_id, aluno_id) for aluno_id in ids],
            )
    finally:
        con.close()