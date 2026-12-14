import os
import smtplib
from email.message import EmailMessage

def enviar_email(destino, assunto, texto):
    host = os.environ.get("SMTP_HOST")
    if not host:
        print(f"\n[E-MAIL NÃO ENVIADO: SMTP não configurado]\nPara: {destino}\nAssunto: {assunto}\n\n{texto}\n")
        return

    porta = int(os.environ.get("SMTP_PORT", "587"))
    usuario = os.environ.get("SMTP_USER")
    senha = os.environ.get("SMTP_PASSWORD")
    remetente = os.environ.get("SMTP_FROM", usuario)

    mensagem = EmailMessage()
    mensagem["From"] = remetente
    mensagem["To"] = destino
    mensagem["Subject"] = assunto
    mensagem.set_content(texto)

    with smtplib.SMTP(host, porta, timeout=15) as servidor:
        servidor.starttls()
        if usuario and senha:
            servidor.login(usuario, senha)
        servidor.send_message(mensagem)