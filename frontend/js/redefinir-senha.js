import { redefinirSenha } from "../api/auth.js";

const formulario = document.querySelector("#form-redefinir");
const campoNovaSenha = document.querySelector("#nova-senha");
const campoConfirmacao = document.querySelector("#confirmacao");
const mensagem = document.querySelector("#mensagem");
const aviso = document.querySelector("#aviso");
const botao = formulario.querySelector("button");

const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
history.replaceState(null, "", window.location.pathname);

if (!token) {
    mensagem.textContent = "Link inválido. Peça um novo link para redefinir a senha.";
    botao.disabled = true;
}

formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagem.textContent = "";
    aviso.textContent = "";

    if (campoNovaSenha.value !== campoConfirmacao.value) {
        mensagem.textContent = "A confirmação não confere com a nova senha.";
        return;
    }

    botao.disabled = true;
    try {
        await redefinirSenha(token, campoNovaSenha.value);
        formulario.reset();
        aviso.textContent = "Senha alterada. Você será levada ao login em instantes.";
        setTimeout(() => {
            window.location.href = "./login.html";
        }, 2500);
    } catch (erro) {
        if (typeof erro.detail === "string") {
            mensagem.textContent = erro.detail;
        } else if (erro.status === 422) {
            mensagem.textContent = "A nova senha deve ter entre 8 e 128 caracteres.";
        } else if (erro.status) {
            mensagem.textContent = "Não foi possível redefinir a senha.";
        } else {
            mensagem.textContent = "Não foi possível conectar ao servidor.";
        }
        botao.disabled = false;
    }
});