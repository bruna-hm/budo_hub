import { esqueciSenha } from "../api/auth.js";

const formulario = document.querySelector("#form-esqueci");
const campoEmail = document.querySelector("#email");
const mensagem = document.querySelector("#mensagem");
const aviso = document.querySelector("#aviso");
const botao = formulario.querySelector("button");

formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagem.textContent = "";
    aviso.textContent = "";
    botao.disabled = true;

    try {
        const resposta = await esqueciSenha(campoEmail.value.trim());
        aviso.textContent =
            resposta?.mensagem ??
            "Se esse e-mail estiver cadastrado, enviaremos as instruções para redefinir a senha.";
        formulario.reset();
    } catch (erro) {
        if (erro.status === 422) {
            mensagem.textContent = "Informe um e-mail válido.";
        } else if (erro.status) {
            mensagem.textContent = "Não foi possível enviar o pedido. Tente de novo.";
        } else {
            mensagem.textContent = "Não foi possível conectar ao servidor.";
        }
    } finally {
        botao.disabled = false;
    }
});