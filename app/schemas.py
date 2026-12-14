from pydantic import BaseModel, EmailStr, Field
from typing import Literal

class CategoriaTag(BaseModel):
    id: int
    nome: str

class CategoriaTagCreate(BaseModel):
    nome: str = Field(min_length=1, max_length=40)

class CategoriaTagUpdate(BaseModel):
    nome: str | None = Field(default=None, min_length=1, max_length=40)

class TagResumo(BaseModel):
    id: int
    nome: str
    cor: str

class Tag(TagResumo):
    descricao: str | None = None
    categoria_id: int | None = None

class TagCreate(BaseModel):
    nome: str = Field(min_length=1, max_length=40)
    descricao: str | None = Field(default=None, max_length=200)
    cor: str = Field(pattern=r"^#[0-9A-Fa-f]{6}$")
    categoria_id: int | None = None

class TagUpdate(BaseModel):
    nome: str | None = Field(default=None, min_length=1, max_length=40)
    descricao: str | None = Field(default=None, max_length=200)
    cor: str | None = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")
    categoria_id: int | None = None

class TagsDoObjeto(BaseModel):
    tag_ids: list[int]

class Aluno(BaseModel):
    id: int
    nome: str
    contato: str | None = None
    observacao: str | None = None
    ativo: bool
    tags: list[TagResumo] = []

class AlunoCreate(BaseModel):
    nome: str
    contato: str | None = None
    observacao: str | None = None

class AlunoUpdate(BaseModel):
    nome: str | None = None
    contato: str | None = None
    observacao: str | None = None
    ativo: bool | None = None

class Aula(BaseModel):
    id: int
    data: str
    assunto: str | None = None
    status: str
    tags: list[TagResumo] = []

class AulaCreate(BaseModel):
    data: str
    assunto: str | None = None
    status: Literal["agendada", "remarcada", "cancelada", "realizada"] = "realizada"

class AulaUpdate(BaseModel):
    data: str | None = None
    assunto: str | None = None
    status: Literal["agendada", "remarcada", "cancelada", "realizada"] | None = None

class AlunoResumo(BaseModel):
    id: int
    nome: str

class AulaDetalhe(Aula):
    alunos: list[AlunoResumo]

class AlunosDaAula(BaseModel):
    aluno_ids: list[int]

class Pagamento(BaseModel):
    id : int
    aluno_id : int
    mes_referencia : str
    valor : int
    data_pagamento : str | None = None
    status : Literal["pago", "pendente"]
    tags: list[TagResumo] = []

class PagamentoCreate(BaseModel):
    aluno_id : int
    mes_referencia : str = Field(pattern=r"^\d{4}-(0[1-9]|1[0-2])$")
    valor : int = Field(gt=0)
    data_pagamento : str | None = None
    status : Literal["pago", "pendente"]

class PagamentoUpdate(BaseModel):
    valor : int | None = Field(default = None, gt=0)
    data_pagamento : str | None = None
    status : Literal["pago", "pendente"] | None = None

class Usuario(BaseModel):
    id: int
    email: EmailStr
    nome: str | None = None
    sobrenome: str | None = None
    nome_exibicao: str | None = None
    logo: str | None = None

class UsuarioCreate(BaseModel):
    email: EmailStr
    senha: str = Field(..., min_length=8, max_length=128)

class UsuarioToken(BaseModel):
    access_token: str
    token_type: str = "bearer"

class PerfilUpdate(BaseModel):
    nome: str | None = Field(default=None, max_length=60)
    sobrenome: str | None = Field(default=None, max_length=80)
    nome_exibicao: str | None = Field(default=None, max_length=60)
    logo: str | None = Field(
        default=None,
        max_length=300_000,
        pattern=r"^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$",
    )

class SenhaUpdate(BaseModel):
    senha_atual: str
    nova_senha: str = Field(..., min_length=8, max_length=128)
    
class Nota(BaseModel):
    id: int
    texto: str

class NotaCreate(BaseModel):
    texto: str = Field(min_length=1, max_length=140)

class Resumo(BaseModel):
    ano: int
    total_alunos: int
    alunos_ativos: int
    pagamentos_pendentes: int
    valor_pendente: int
    receita_por_mes: list[int]
    
class GoogleLogin(BaseModel):
    credential: str
    
class EsqueciSenha(BaseModel):
    email: EmailStr

class RedefinirSenha(BaseModel):
    token: str = Field(min_length=20, max_length=200)
    nova_senha: str = Field(..., min_length=8, max_length=128)