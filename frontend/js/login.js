import "./pwa.js";
import { login, cadastrar } from "../api/auth.js";
import { salvarToken } from "../api/token.js";
import { prepararBotaoGoogle } from "./google.js";

const formulario = document.querySelector("#form-login");
const campoEmail = document.querySelector("#email");
const campoSenha = document.querySelector("#senha");
const mensagem = document.querySelector("#mensagem");
const botao = formulario.querySelector('button[type="submit"]');

const botaoCriarConta = document.querySelector("#botao-criar-conta");
const modalCadastro = document.querySelector("#modal-cadastro");
const formCadastro = document.querySelector("#form-cadastro");
const mensagemCadastro = document.querySelector("#mensagem-cadastro");
const campoCadastroEmail = document.querySelector("#cadastro-email");
const campoCadastroSenha = document.querySelector("#cadastro-senha");
const campoCadastroConfirmacao = document.querySelector("#cadastro-confirmacao");
const botaoCriar = document.querySelector("#botao-criar");
const botaoCancelarCadastro = document.querySelector("#botao-cancelar-cadastro");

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

function mostrarErroCadastro(erro) {
    if (typeof erro.detail === "string") {
        mensagemCadastro.textContent = erro.detail;
    } else if (erro.status === 422) {
        mensagemCadastro.textContent = "Confira o e-mail e use uma senha de 8 a 128 caracteres.";
    } else if (erro.status) {
        mensagemCadastro.textContent = "Não foi possível criar a conta.";
    } else {
        mensagemCadastro.textContent = "Não foi possível conectar ao servidor.";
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

botaoCriarConta.addEventListener("click", () => {
    formCadastro.reset();
    mensagemCadastro.textContent = "";
    modalCadastro.showModal();
    campoCadastroEmail.focus();
});

botaoCancelarCadastro.addEventListener("click", () => modalCadastro.close());

formCadastro.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagemCadastro.textContent = "";

    if (campoCadastroSenha.value !== campoCadastroConfirmacao.value) {
        mensagemCadastro.textContent = "A confirmação não confere com a senha.";
        return;
    }

    botaoCriar.disabled = true;
    try {
        const email = campoCadastroEmail.value.trim();
        await cadastrar(email, campoCadastroSenha.value);
        entrar(await login(email, campoCadastroSenha.value));
    } catch (erro) {
        mostrarErroCadastro(erro);
    } finally {
        botaoCriar.disabled = false;
    }
});

prepararBotaoGoogle({
    bloco: document.querySelector("#bloco-google"),
    container: document.querySelector("#botao-google"),
    texto: "signin_with",
    aoEntrar: entrar,
    aoErro: mostrarErro,
});