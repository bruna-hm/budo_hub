import { login } from "../api/auth.js";
import { salvarToken } from "../api/token.js";

const formulario = document.querySelector("#form-login");
const campoEmail = document.querySelector("#email");
const campoSenha = document.querySelector("#senha");
const mensagem = document.querySelector("#mensagem");
const botao = formulario.querySelector("button");

formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagem.textContent = "";

    botao.disabled = true;
    try {
        const email = campoEmail.value.trim();
        const senha = campoSenha.value;

        const token = await login(email, senha);
        salvarToken(token);
        window.location.href = "./alunos.html";
    } catch (erro) {
        console.error(erro);
        if (typeof erro.detail === "string") {
            mensagem.textContent = erro.detail;
        } else if (erro.status) {
            mensagem.textContent = "Não foi possível entrar. Confira os dados.";
        } else {
            mensagem.textContent = "Não foi possível conectar ao servidor.";
        }
    } finally {
        botao.disabled = false;
    }
});