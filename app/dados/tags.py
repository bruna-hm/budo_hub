import sqlite3
from app.db import connect_db

LIGACOES = {
    "aluno": ("aluno_tag", "aluno_id"),
    "aula": ("aula_tag", "aula_id"),
    "pagamento": ("pagamento_tag", "pagamento_id"),
}

def criar_categoria(nome, usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("INSERT INTO categorias_tag (nome, usuario_id) VALUES (?, ?)", (nome, usuario_id))
        con.commit()
        return cursor.lastrowid
    except sqlite3.IntegrityError:
        raise ValueError("Você já tem uma categoria com esse nome")
    finally:
        con.close()

def listar_categorias(usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("SELECT id, nome FROM categorias_tag WHERE usuario_id = ? ORDER BY nome", (usuario_id,))
        return cursor.fetchall()
    finally:
        con.close()

def buscar_categoria(categoria_id, usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("SELECT id, nome FROM categorias_tag WHERE id = ? AND usuario_id = ?", (categoria_id, usuario_id))
        return cursor.fetchone()
    finally:
        con.close()

def editar_nome_categoria(categoria_id, nome, usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("UPDATE categorias_tag SET nome = ? WHERE id = ? AND usuario_id = ?", (nome, categoria_id, usuario_id))
        con.commit()
    except sqlite3.IntegrityError:
        raise ValueError("Você já tem uma categoria com esse nome")
    finally:
        con.close()

def excluir_categoria(categoria_id, usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("DELETE FROM categorias_tag WHERE id = ? AND usuario_id = ?", (categoria_id, usuario_id))
        con.commit()
    finally:
        con.close()

def criar_tag(nome, descricao, cor, categoria_id, usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute(
            "INSERT INTO tags (nome, descricao, cor, categoria_id, usuario_id) VALUES (?, ?, ?, ?, ?)",
            (nome, descricao, cor, categoria_id, usuario_id),
        )
        con.commit()
        return cursor.lastrowid
    except sqlite3.IntegrityError:
        raise ValueError("Você já tem uma tag com esse nome")
    finally:
        con.close()

def listar_tags(usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("SELECT id, nome, descricao, cor, categoria_id FROM tags WHERE usuario_id = ? ORDER BY nome", (usuario_id,))
        return cursor.fetchall()
    finally:
        con.close()

def buscar_tag(tag_id, usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("SELECT id, nome, descricao, cor, categoria_id FROM tags WHERE id = ? AND usuario_id = ?", (tag_id, usuario_id))
        return cursor.fetchone()
    finally:
        con.close()

def editar_nome_tag(tag_id, nome, usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("UPDATE tags SET nome = ? WHERE id = ? AND usuario_id = ?", (nome, tag_id, usuario_id))
        con.commit()
    except sqlite3.IntegrityError:
        raise ValueError("Você já tem uma tag com esse nome")
    finally:
        con.close()

def editar_descricao_tag(tag_id, descricao, usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("UPDATE tags SET descricao = ? WHERE id = ? AND usuario_id = ?", (descricao, tag_id, usuario_id))
        con.commit()
    finally:
        con.close()

def editar_cor_tag(tag_id, cor, usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("UPDATE tags SET cor = ? WHERE id = ? AND usuario_id = ?", (cor, tag_id, usuario_id))
        con.commit()
    finally:
        con.close()

def editar_categoria_tag(tag_id, categoria_id, usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("UPDATE tags SET categoria_id = ? WHERE id = ? AND usuario_id = ?", (categoria_id, tag_id, usuario_id))
        con.commit()
    finally:
        con.close()

def excluir_tag(tag_id, usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute("DELETE FROM tags WHERE id = ? AND usuario_id = ?", (tag_id, usuario_id))
        con.commit()
    finally:
        con.close()

def mapa_de_tags(tipo, usuario_id):
    tabela, coluna = LIGACOES[tipo]
    con = connect_db()
    try:
        cursor = con.cursor()
        cursor.execute(
            f"SELECT {tabela}.{coluna}, tags.id, tags.nome, tags.cor "
            f"FROM {tabela} JOIN tags ON tags.id = {tabela}.tag_id "
            f"WHERE tags.usuario_id = ? ORDER BY tags.nome",
            (usuario_id,),
        )
        mapa = {}
        for objeto_id, tag_id, nome, cor in cursor.fetchall():
            mapa.setdefault(objeto_id, []).append((tag_id, nome, cor))
        return mapa
    finally:
        con.close()

def definir_tags_do_objeto(tipo, objeto_id, usuario_id, tag_ids):
    tabela, coluna = LIGACOES[tipo]
    ids = set(tag_ids)
    con = connect_db()
    try:
        with con:
            if ids:
                marcadores = ",".join("?" * len(ids))
                cursor = con.execute(
                    f"SELECT COUNT(*) FROM tags WHERE usuario_id = ? AND id IN ({marcadores})",
                    (usuario_id, *ids),
                )
                if cursor.fetchone()[0] != len(ids):
                    raise ValueError("Tag não encontrada")

            con.execute(f"DELETE FROM {tabela} WHERE {coluna} = ?", (objeto_id,))
            con.executemany(
                f"INSERT INTO {tabela} ({coluna}, tag_id) VALUES (?, ?)",
                [(objeto_id, tag_id) for tag_id in ids],
            )
    finally:
        con.close()