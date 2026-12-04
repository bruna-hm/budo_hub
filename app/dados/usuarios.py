import sqlite3
from app.db import connect_db

def cadastrar_usuario(email, senha_hash):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("INSERT INTO usuarios (email, senha_hash) VALUES (?, ?)", (email, senha_hash))
        con.commit()
        return cursor.lastrowid
    except sqlite3.IntegrityError:
        raise ValueError("E-mail inválido ou já cadastrado.")
    finally:
        con.close()

def buscar_usuario_por_email(email):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("SELECT id, email, senha_hash FROM usuarios WHERE email = ?", (email,))
        return cursor.fetchone()
    finally:
        con.close()

def buscar_usuario_por_id(usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("SELECT id, email, senha_hash FROM usuarios WHERE id = ?", (usuario_id,))
        return cursor.fetchone()
    finally:
        con.close()

def buscar_perfil(usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("SELECT id, email, nome, sobrenome, nome_exibicao, logo FROM usuarios WHERE id = ?", (usuario_id,))
        return cursor.fetchone()
    finally:
        con.close()

def editar_nome(usuario_id, nome):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("UPDATE usuarios SET nome = ? WHERE id = ?", (nome, usuario_id))
        con.commit()
    finally:
        con.close()

def editar_sobrenome(usuario_id, sobrenome):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("UPDATE usuarios SET sobrenome = ? WHERE id = ?", (sobrenome, usuario_id))
        con.commit()
    finally:
        con.close()

def editar_nome_exibicao(usuario_id, nome_exibicao):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("UPDATE usuarios SET nome_exibicao = ? WHERE id = ?", (nome_exibicao, usuario_id))
        con.commit()
    finally:
        con.close()

def editar_logo(usuario_id, logo):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("UPDATE usuarios SET logo = ? WHERE id = ?", (logo, usuario_id))
        con.commit()
    finally:
        con.close()

def atualizar_senha(usuario_id, senha_hash):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("UPDATE usuarios SET senha_hash = ? WHERE id = ?", (senha_hash, usuario_id))
        con.commit()
    finally:
        con.close()