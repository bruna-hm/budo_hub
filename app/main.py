from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import alunos as alunos_router
from app.routers import aulas as aulas_router
from app.routers import auth as auth_router
from app.routers import tags as tags_router
from app.routers import pagamentos as pagamentos_router
from app.db import connect_db, criar_tabelas
from app.routers import resumo as resumo_router
from app.routers import notas as notas_router

con = connect_db()
try:
    criar_tabelas(con)
finally:
    con.close()

app = FastAPI(title="BudoHub")

origins = ["http://localhost:5500",]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-type"],
)

app.include_router(alunos_router.router)
app.include_router(auth_router.router)
app.include_router(aulas_router.router)
app.include_router(pagamentos_router.router)
app.include_router(tags_router.router)
app.include_router(resumo_router.router)
app.include_router(notas_router.router)