from datetime import datetime, timedelta, timezone
import os
import jwt
import hashlib
import secrets
from jwt.exceptions import InvalidTokenError
from pwdlib import PasswordHash
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
from google.auth.exceptions import GoogleAuthError

SECRET_KEY = os.environ["SECRET_KEY"]
ALGORITHM = "HS256"
password_hash = PasswordHash.recommended()

def gerar_hash(password):
    return password_hash.hash(password)

def verificar_senha(plain_password, hashed_password):
    return password_hash.verify(plain_password, hashed_password)

def gerar_token(payload, exp_minutes=30):
    payload_copia = payload.copy()
    payload_copia["exp"] = datetime.now(tz=timezone.utc) + timedelta(minutes=exp_minutes)
    return jwt.encode(payload_copia, SECRET_KEY, algorithm=ALGORITHM)

def ler_token(token):
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except InvalidTokenError:
        raise ValueError("Token inválido ou expirado.")
    
GOOGLE_CLIENT_ID = os.environ.get("GOOGLE_CLIENT_ID", "")

def validar_token_google(credential):
    if not GOOGLE_CLIENT_ID:
        raise RuntimeError("Login com Google não configurado")
    try:
        return id_token.verify_oauth2_token(credential, google_requests.Request(), GOOGLE_CLIENT_ID)
    except (ValueError, GoogleAuthError):
        raise ValueError("Não foi possível validar o login com o Google.")
    
def hash_token(token):
    return hashlib.sha256(token.encode()).hexdigest()

def gerar_token_redefinicao():
    token = secrets.token_urlsafe(32)
    return token, hash_token(token)