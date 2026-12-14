import sqlite3

def connect_db():
    con = sqlite3.connect('bancodedados.db')
    con.cursor().execute("PRAGMA foreign_keys = ON;")
    return con

def criar_tabelas(con):
    tabelas = """CREATE TABLE IF NOT EXISTS usuarios (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        email TEXT NOT NULL COLLATE NOCASE UNIQUE,
                        senha_hash TEXT NOT NULL
                        );
                    CREATE TABLE IF NOT EXISTS alunos (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
                        nome TEXT NOT NULL,
                        contato TEXT,
                        ativo INTEGER DEFAULT 1 CHECK(ativo IN (0, 1)),
                        observacao TEXT
                    );
                    CREATE TABLE IF NOT EXISTS aulas (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
                        data TEXT NOT NULL,
                        assunto TEXT, 
                        status TEXT CHECK(status IN ('agendada', 'realizada', 'cancelada', 'remarcada')) NOT NULL
                    );
                    CREATE TABLE IF NOT EXISTS aula_aluno (
                        aula_id INTEGER NOT NULL REFERENCES aulas(id) ON DELETE CASCADE,
                        aluno_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE CASCADE,
                        PRIMARY KEY (aula_id, aluno_id)
                    );
                    CREATE TABLE IF NOT EXISTS pagamentos (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
                        aluno_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE CASCADE,
                        mes_referencia TEXT NOT NULL,
                        valor INTEGER NOT NULL,
                        data_pagamento TEXT,
                        status TEXT CHECK(status IN ('pago', 'pendente')) NOT NULL,
                        UNIQUE (aluno_id, mes_referencia)
                    );
                    CREATE TABLE IF NOT EXISTS          categorias_tag (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
                        nome TEXT NOT NULL COLLATE NOCASE,
                        UNIQUE (usuario_id, nome)
                    );
                    CREATE TABLE IF NOT EXISTS tags (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
                        nome TEXT NOT NULL COLLATE NOCASE,
                        descricao TEXT,
                        cor TEXT NOT NULL,
                        categoria_id INTEGER REFERENCES categorias_tag(id) ON DELETE SET NULL,
                        UNIQUE (usuario_id, nome)
                    );
                    CREATE TABLE IF NOT EXISTS aluno_tag (
                        aluno_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE CASCADE,
                        tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
                        PRIMARY KEY (aluno_id, tag_id)
                    );
                    CREATE TABLE IF NOT EXISTS aula_tag (
                        aula_id INTEGER NOT NULL REFERENCES aulas(id) ON DELETE CASCADE,
                        tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
                        PRIMARY KEY (aula_id, tag_id)
                    );             
                    CREATE TABLE IF NOT EXISTS pagamento_tag (
                        pagamento_id INTEGER NOT NULL REFERENCES pagamentos(id) ON DELETE CASCADE,
                        tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
                        PRIMARY KEY (pagamento_id, tag_id)
                    );
                    CREATE TABLE IF NOT EXISTS notas (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
                        texto TEXT NOT NULL
                    );
                    CREATE TABLE IF NOT EXISTS redefinicoes_senha (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
                        token_hash TEXT NOT NULL UNIQUE,
                        criado_em INTEGER NOT NULL,
                        expira_em INTEGER NOT NULL,
                        usado INTEGER NOT NULL DEFAULT 0
                    );
                    """
        
    con.cursor().executescript(tabelas)