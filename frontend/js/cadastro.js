import { cadastrar, login } from "../api/auth.js";
import { salvarToken } from "../api/token.js";
import { prepararBotaoGoogle } from "./google.js";

const formulario = document.querySelector("#form-cadastro");
const campoEmail = document.querySelector("#email");
const campoSenha = document.querySelector("#senha");
const campoConfirmacao = document.querySelector("#confirmacao");
const mensagem = document.querySelector("#mensagem");
const botao = formulario.querySelector("button");

function entrar(token) {
    salvarToken(token);
    window.location.href = "./inicio.html";
}

function mostrarErro(erro) {
    if (typeof erro.detail === "string") {
        mensagem.textContent = erro.detail;
    } else if (erro.status === 422) {
        mensagem.textContent = "Confira o e-mail e use uma senha de 8 a 128 caracteres.";
    } else if (erro.status) {
        mensagem.textContent = "Não foi possível criar a conta.";
    } else {
        mensagem.textContent = "Não foi possível conectar ao servidor.";
    }
}

formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagem.textContent = "";

    if (campoSenha.value !== campoConfirmacao.value) {
        mensagem.textContent = "A confirmação não confere com a senha.";
        return;
    }

    botao.disabled = true;
    try {
        const email = campoEmail.value.trim();
        await cadastrar(email, campoSenha.value);
        entrar(await login(email, campoSenha.value));
    } catch (erro) {
        mostrarErro(erro);
    } finally {
        botao.disabled = false;
    }
});

prepararBotaoGoogle({
    bloco: document.querySelector("#bloco-google"),
    container: document.querySelector("#botao-google"),
    texto: "signup_with",
    aoEntrar: entrar,
    aoErro: mostrarErro,
});