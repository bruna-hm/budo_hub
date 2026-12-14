from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from app.schemas import Usuario, UsuarioCreate, UsuarioToken, PerfilUpdate, SenhaUpdate, GoogleLogin, EsqueciSenha, RedefinirSenha
from app.dados import usuarios as usuarios_dados
from app.seguranca import gerar_hash, gerar_token, verificar_senha, validar_token_google, gerar_token_redefinicao, hash_token
from app.dependencias import usuario_atual
import secrets
import os
from fastapi import BackgroundTasks
from app.dados import redefinicoes as redefinicoes_dados
from app.envio_email import enviar_email

router = APIRouter(prefix="/auth", tags=["auth"])
FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:5500")
VALIDADE_REDEFINICAO = 30 * 60
INTERVALO_ENTRE_PEDIDOS = 60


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

@router.post("/google", response_model=UsuarioToken)
def login_google(corpo: GoogleLogin):
    try:
        info = validar_token_google(corpo.credential)
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=401, detail=str(e))

    email = (info.get("email") or "").strip().lower()
    if not email or not info.get("email_verified"):
        raise HTTPException(status_code=401, detail="O e-mail do Google não está verificado.")

    usuario = usuarios_dados.buscar_usuario_por_email(email)
    if usuario is None:
        senha_aleatoria = gerar_hash(secrets.token_urlsafe(32))
        try:
            usuario_id = usuarios_dados.cadastrar_usuario(email, senha_aleatoria)
        except ValueError as e:
            raise HTTPException(status_code=409, detail=str(e))
        if info.get("given_name"):
            usuarios_dados.editar_nome(usuario_id, info["given_name"][:60])
        if info.get("family_name"):
            usuarios_dados.editar_sobrenome(usuario_id, info["family_name"][:80])
    else:
        usuario_id = usuario[0]

    return UsuarioToken(access_token=gerar_token({"sub": str(usuario_id)}))

@router.post("/esqueci-senha", status_code=202)
def esqueci_senha(corpo: EsqueciSenha, tarefas: BackgroundTasks):
    email = corpo.email.strip().lower()
    usuario = usuarios_dados.buscar_usuario_por_email(email)

    if usuario is not None and not redefinicoes_dados.pedido_recente(usuario[0], INTERVALO_ENTRE_PEDIDOS):
        token, token_hash = gerar_token_redefinicao()
        redefinicoes_dados.criar_redefinicao(usuario[0], token_hash, VALIDADE_REDEFINICAO)
        link = f"{FRONTEND_URL}/html/redefinir-senha.html#token={token}"
        texto = (
            "Olá,\n\n"
            "Recebemos um pedido para redefinir a senha da sua conta no BudoHub.\n"
            "Para criar uma nova senha, abra o link abaixo (ele vale por 30 minutos):\n\n"
            f"{link}\n\n"
            "Se você não fez esse pedido, ignore esta mensagem: sua senha continua a mesma.\n"
        )
        tarefas.add_task(enviar_email, email, "Redefinição de senha - BudoHub", texto)

    return {"mensagem": "Se esse e-mail estiver cadastrado, enviaremos as instruções para redefinir a senha."}

@router.post("/redefinir-senha", status_code=204)
def redefinir_senha(corpo: RedefinirSenha):
    redefinicao = redefinicoes_dados.buscar_redefinicao_valida(hash_token(corpo.token))
    if redefinicao is None:
        raise HTTPException(status_code=400, detail="Link inválido ou expirado. Peça um novo link.")
    redefinicoes_dados.consumir_redefinicao(redefinicao[1], gerar_hash(corpo.nova_senha))
    return None