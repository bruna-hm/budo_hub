import { atualizarTopbar } from "./topbar.js";
import { buscarPerfil, editarPerfil, trocarSenha } from "../api/auth.js";
import { lerToken, apagarToken } from "../api/token.js";

const LADO_LOGO = 128;
const LIMITE_LOGO = 300000;
const TAMANHO_MAXIMO = 5 * 1024 * 1024;
const TIPOS_ACEITOS = ["image/png", "image/jpeg", "image/webp"];

const botaoSair = document.querySelector("#botao-sair");
const mensagem = document.querySelector("#mensagem");

const formPerfil = document.querySelector("#form-perfil");
const campoEmail = document.querySelector("#email");
const campoNome = document.querySelector("#nome");
const campoSobrenome = document.querySelector("#sobrenome");
const campoNomeExibicao = document.querySelector("#nome-exibicao");
const campoLogo = document.querySelector("#logo");
const previaLogo = document.querySelector("#previa-logo");
const semLogo = document.querySelector("#sem-logo");
const botaoRemoverLogo = document.querySelector("#botao-remover-logo");
const botaoSalvarPerfil = document.querySelector("#botao-salvar-perfil");
const avisoPerfil = document.querySelector("#aviso-perfil");

const formSenha = document.querySelector("#form-senha");
const mensagemSenha = document.querySelector("#mensagem-senha");
const campoSenhaAtual = document.querySelector("#senha-atual");
const campoNovaSenha = document.querySelector("#nova-senha");
const campoConfirmacao = document.querySelector("#confirmacao");
const botaoSalvarSenha = document.querySelector("#botao-salvar-senha");
const avisoSenha = document.querySelector("#aviso-senha");

let logoAtual = null;
let logoAlterado = false;

function irParaLogin() {
    window.location.replace("./login.html");
}

function tratarErro(erro, textoPadrao, alvo = mensagem) {
    if (erro.status === 401) {
        apagarToken();
        irParaLogin();
        return;
    }
    alvo.textContent =
        typeof erro.detail === "string" ? erro.detail : textoPadrao;
}

function mostrarLogo() {
    const temLogo = Boolean(logoAtual);
    previaLogo.hidden = !temLogo;
    semLogo.hidden = temLogo;
    botaoRemoverLogo.hidden = !temLogo;
    if (temLogo) {
        previaLogo.src = logoAtual;
    } else {
        previaLogo.removeAttribute("src");
    }
}

function preencherPerfil(perfil) {
    campoEmail.value = perfil.email;
    campoNome.value = perfil.nome ?? "";
    campoSobrenome.value = perfil.sobrenome ?? "";
    campoNomeExibicao.value = perfil.nome_exibicao ?? "";
    logoAtual = perfil.logo ?? null;
    logoAlterado = false;
    mostrarLogo();
}

function carregarImagem(arquivo) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(arquivo);
        const imagem = new Image();
        imagem.onload = () => {
            URL.revokeObjectURL(url);
            resolve(imagem);
        };
        imagem.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error("Imagem inválida"));
        };
        imagem.src = url;
    });
}

function reduzirImagem(imagem) {
    const escala = Math.min(1, LADO_LOGO / Math.max(imagem.width, imagem.height));
    const largura = Math.max(1, Math.round(imagem.width * escala));
    const altura = Math.max(1, Math.round(imagem.height * escala));

    const tela = document.createElement("canvas");
    tela.width = largura;
    tela.height = altura;
    tela.getContext("2d").drawImage(imagem, 0, 0, largura, altura);
    return tela.toDataURL("image/png");
}

async function iniciar() {
    if (!lerToken()) {
        irParaLogin();
        return;
    }
    try {
        preencherPerfil(await buscarPerfil());
    } catch (erro) {
        tratarErro(erro, "Não foi possível carregar o perfil.");
    }
}

botaoSair.addEventListener("click", () => {
    apagarToken();
    irParaLogin();
});

campoLogo.addEventListener("change", async () => {
    mensagem.textContent = "";
    const arquivo = campoLogo.files[0];
    if (!arquivo) {
        return;
    }

    if (!TIPOS_ACEITOS.includes(arquivo.type)) {
        mensagem.textContent = "Use uma imagem PNG, JPEG ou WebP.";
        campoLogo.value = "";
        return;
    }
    if (arquivo.size > TAMANHO_MAXIMO) {
        mensagem.textContent = "A imagem é grande demais (máximo de 5 MB).";
        campoLogo.value = "";
        return;
    }

    try {
        const imagem = await carregarImagem(arquivo);
        const reduzida = reduzirImagem(imagem);
        if (reduzida.length > LIMITE_LOGO) {
            mensagem.textContent = "A imagem continua grande demais. Tente uma mais simples.";
        } else {
            logoAtual = reduzida;
            logoAlterado = true;
            mostrarLogo();
        }
    } catch {
        mensagem.textContent = "Não foi possível ler essa imagem.";
    }
    campoLogo.value = "";
});

botaoRemoverLogo.addEventListener("click", () => {
    logoAtual = null;
    logoAlterado = true;
    mostrarLogo();
});

formPerfil.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagem.textContent = "";
    avisoPerfil.textContent = "";
    botaoSalvarPerfil.disabled = true;

    try {
        const campos = {
            nome: campoNome.value.trim() || null,
            sobrenome: campoSobrenome.value.trim() || null,
            nome_exibicao: campoNomeExibicao.value.trim() || null,
        };
        if (logoAlterado) {
            campos.logo = logoAtual;
        }

        const perfil = await editarPerfil(campos);
        preencherPerfil(perfil);
        atualizarTopbar(perfil);
        avisoPerfil.textContent = "Perfil salvo.";
    } catch (erro) {
        tratarErro(erro, "Não foi possível salvar o perfil.");
    } finally {
        botaoSalvarPerfil.disabled = false;
    }
});

formSenha.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagemSenha.textContent = "";
    avisoSenha.textContent = "";

    if (campoNovaSenha.value !== campoConfirmacao.value) {
        mensagemSenha.textContent = "A confirmação não confere com a nova senha.";
        return;
    }

    botaoSalvarSenha.disabled = true;
    try {
        await trocarSenha(campoSenhaAtual.value, campoNovaSenha.value);
        formSenha.reset();
        avisoSenha.textContent = "Senha alterada.";
    } catch (erro) {
        tratarErro(
            erro,
            "A nova senha deve ter entre 8 e 128 caracteres.",
            mensagemSenha
        );
    } finally {
        botaoSalvarSenha.disabled = false;
    }
});

iniciar();