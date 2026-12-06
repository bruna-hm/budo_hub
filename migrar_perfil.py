from app.db import connect_db

con = connect_db()
con.execute('ALTER TABLE usuarios RENAME COLUMN "Nome" TO nome')
con.execute('ALTER TABLE usuarios RENAME COLUMN "Sobrenome" TO sobrenome')
con.commit()
con.close()
print("Colunas adicionadas.")