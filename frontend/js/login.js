import { login } from "../api/auth.js";
import { salvarToken } from "../api/token.js";
import { prepararBotaoGoogle } from "./google.js";

const formulario = document.querySelector("#form-login");
const campoEmail = document.querySelector("#email");
const campoSenha = document.querySelector("#senha");
const mensagem = document.querySelector("#mensagem");
const botao = formulario.querySelector("button");

function entrar(token) {
    salvarToken(token);
    window.location.href = "./inicio.html";
}

function mostrarErro(erro) {
    if (typeof erro.detail === "string") {
        mensagem.textContent = erro.detail;
    } else if (erro.status) {
        mensagem.textContent = "Não foi possível entrar. Confira os dados.";
    } else {
        mensagem.textContent = "Não foi possível conectar ao servidor.";
    }
}

formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagem.textContent = "";
    botao.disabled = true;

    try {
        const token = await login(campoEmail.value.trim(), campoSenha.value);
        entrar(token);
    } catch (erro) {
        mostrarErro(erro);
    } finally {
        botao.disabled = false;
    }
});

prepararBotaoGoogle({
    bloco: document.querySelector("#bloco-google"),
    container: document.querySelector("#botao-google"),
    texto: "signin_with",
    aoEntrar: entrar,
    aoErro: mostrarErro,
});