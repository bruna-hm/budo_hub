from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from app.schemas import Usuario, UsuarioCreate, UsuarioToken, PerfilUpdate, SenhaUpdate
from app.dados import usuarios as usuarios_dados
from app.seguranca import gerar_hash, gerar_token, verificar_senha
from app.dependencias import usuario_atual

router = APIRouter(prefix="/auth", tags=["auth"])

def tupla_perfil(perfil):
    return Usuario(
        id=perfil[0],
        email=perfil[1],
        nome=perfil[2],
        sobrenome=perfil[3],
        nome_exibicao=perfil[4],
        logo=perfil[5],
    )

@router.post("/cadastrar", response_model=Usuario, status_code=201)
def cadastrar_usuario(usuario: UsuarioCreate):
    senha_hash = gerar_hash(usuario.senha)
    email_limpo = usuario.email.strip().lower()
    try:
        usuario_id = usuarios_dados.cadastrar_usuario(email_limpo, senha_hash)
    except ValueError as e:
        raise HTTPException(status_code=409, detail=str(e))
    return Usuario(id=usuario_id, email=email_limpo)

@router.post("/login", response_model=UsuarioToken)
def login_usuario(form: OAuth2PasswordRequestForm = Depends()):
    email_limpo = form.username.strip().lower()
    usuario_encontrado = usuarios_dados.buscar_usuario_por_email(email_limpo)
    if usuario_encontrado is None or not verificar_senha(form.password, usuario_encontrado[2]):
        raise HTTPException(
            status_code=401,
            detail="E-mail ou senha incorretos",
            headers={"WWW-Authenticate": "Bearer"},
            )
    token = gerar_token({"sub": str(usuario_encontrado[0])})
    return UsuarioToken(access_token=token)

@router.get("/me", response_model=Usuario)
def atual(usuario = Depends(usuario_atual)):
    return tupla_perfil(usuarios_dados.buscar_perfil(usuario[0]))

@router.patch("/me", response_model=Usuario)
def editar_perfil(dados: PerfilUpdate, usuario = Depends(usuario_atual)):
    usuario_id = usuario[0]
    enviados = dados.model_dump(exclude_unset=True)
    for campo in ("nome", "sobrenome", "nome_exibicao"):
        if campo in enviados and isinstance(enviados[campo], str):
            enviados[campo] = enviados[campo].strip() or None
    if "nome" in enviados:
        usuarios_dados.editar_nome(usuario_id, enviados["nome"])
    if "sobrenome" in enviados:
        usuarios_dados.editar_sobrenome(usuario_id, enviados["sobrenome"])
    if "nome_exibicao" in enviados:
        usuarios_dados.editar_nome_exibicao(usuario_id, enviados["nome_exibicao"])
    if "logo" in enviados:
        usuarios_dados.editar_logo(usuario_id, enviados["logo"])
    return tupla_perfil(usuarios_dados.buscar_perfil(usuario_id))

@router.put("/senha", status_code=204)
def trocar_senha(dados: SenhaUpdate, usuario = Depends(usuario_atual)):
    if not verificar_senha(dados.senha_atual, usuario[2]):
        raise HTTPException(status_code=400, detail="Senha atual incorreta")
    if dados.nova_senha == dados.senha_atual:
        raise HTTPException(status_code=400, detail="A nova senha deve ser diferente da atual")
    usuarios_dados.atualizar_senha(usuario[0], gerar_hash(dados.nova_senha))
    return None