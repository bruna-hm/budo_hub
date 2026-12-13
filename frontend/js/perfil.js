import { atualizarTopbar } from "./topbar.js";
import { buscarPerfil, editarPerfil, trocarSenha } from "../api/auth.js";
import { lerToken, apagarToken } from "../api/token.js";

const LADO_LOGO = 128;
const LIMITE_LOGO = 300000;
const TAMANHO_MAXIMO = 5 * 1024 * 1024;
const TIPOS_ACEITOS = ["image/png", "image/jpeg", "image/webp"];

const botaoSair = document.querySelector("#botao-sair");
const mensagem = document.querySelector("#mensagem");
const aviso = document.querySelector("#aviso");

const fichaEmail = document.querySelector("#ficha-email");
const fichaNome = document.querySelector("#ficha-nome");
const fichaSobrenome = document.querySelector("#ficha-sobrenome");
const fichaAcademia = document.querySelector("#ficha-academia");
const previaLogo = document.querySelector("#previa-logo");
const semLogo = document.querySelector("#sem-logo");

const botaoEditarDados = document.querySelector("#botao-editar-dados");
const botaoEditarAcademia = document.querySelector("#botao-editar-academia");
const botaoTrocarSenha = document.querySelector("#botao-trocar-senha");

const modalDados = document.querySelector("#modal-dados");
const formDados = document.querySelector("#form-dados");
const mensagemDados = document.querySelector("#mensagem-dados");
const campoNome = document.querySelector("#nome");
const campoSobrenome = document.querySelector("#sobrenome");
const botaoSalvarDados = document.querySelector("#botao-salvar-dados");
const botaoCancelarDados = document.querySelector("#botao-cancelar-dados");

const modalAcademia = document.querySelector("#modal-academia");
const formAcademia = document.querySelector("#form-academia");
const mensagemAcademia = document.querySelector("#mensagem-academia");
const campoNomeExibicao = document.querySelector("#nome-exibicao");
const campoLogo = document.querySelector("#logo");
const previaModalLogo = document.querySelector("#previa-modal-logo");
const botaoRemoverLogo = document.querySelector("#botao-remover-logo");
const botaoSalvarAcademia = document.querySelector("#botao-salvar-academia");
const botaoCancelarAcademia = document.querySelector("#botao-cancelar-academia");

const modalSenha = document.querySelector("#modal-senha");
const formSenha = document.querySelector("#form-senha");
const mensagemSenha = document.querySelector("#mensagem-senha");
const campoSenhaAtual = document.querySelector("#senha-atual");
const campoNovaSenha = document.querySelector("#nova-senha");
const campoConfirmacao = document.querySelector("#confirmacao");
const botaoSalvarSenha = document.querySelector("#botao-salvar-senha");
const botaoCancelarSenha = document.querySelector("#botao-cancelar-senha");

let perfil = null;
// undefined = logo não mexido, null = remover, texto = novo logo
let logoModal;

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

function mostrarCampo(elemento, valor) {
    elemento.textContent = valor || "—";
    elemento.classList.toggle("vazio", !valor);
}

function preencherPerfil(dados) {
    perfil = dados;
    mostrarCampo(fichaEmail, dados.email);
    mostrarCampo(fichaNome, dados.nome);
    mostrarCampo(fichaSobrenome, dados.sobrenome);
    mostrarCampo(fichaAcademia, dados.nome_exibicao);

    const temLogo = Boolean(dados.logo);
    previaLogo.hidden = !temLogo;
    semLogo.hidden = temLogo;
    if (temLogo) {
        previaLogo.src = dados.logo;
    } else {
        previaLogo.removeAttribute("src");
    }
}

function mostrarLogoModal(origem) {
    previaModalLogo.hidden = !origem;
    botaoRemoverLogo.hidden = !origem;
    if (origem) {
        previaModalLogo.src = origem;
    } else {
        previaModalLogo.removeAttribute("src");
    }
}

async function salvar(campos, { modal, erroAlvo, textoAviso }) {
    erroAlvo.textContent = "";
    try {
        const atualizado = await editarPerfil(campos);
        preencherPerfil(atualizado);
        atualizarTopbar(atualizado);
        if (modal) {
            modal.close();
        }
        aviso.textContent = textoAviso;
        return true;
    } catch (erro) {
        tratarErro(erro, "Não foi possível salvar.", erroAlvo);
        return false;
    }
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

botaoEditarDados.addEventListener("click", () => {
    if (!perfil) {
        return;
    }
    campoNome.value = perfil.nome ?? "";
    campoSobrenome.value = perfil.sobrenome ?? "";
    mensagemDados.textContent = "";
    aviso.textContent = "";
    modalDados.showModal();
});

botaoCancelarDados.addEventListener("click", () => modalDados.close());

formDados.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    botaoSalvarDados.disabled = true;
    await salvar(
        {
            nome: campoNome.value.trim() || null,
            sobrenome: campoSobrenome.value.trim() || null,
        },
        { modal: modalDados, erroAlvo: mensagemDados, textoAviso: "Dados salvos." }
    );
    botaoSalvarDados.disabled = false;
});

botaoEditarAcademia.addEventListener("click", () => {
    if (!perfil) {
        return;
    }
    campoNomeExibicao.value = perfil.nome_exibicao ?? "";
    campoLogo.value = "";
    logoModal = undefined;
    mostrarLogoModal(perfil.logo);
    mensagemAcademia.textContent = "";
    aviso.textContent = "";
    modalAcademia.showModal();
});

botaoCancelarAcademia.addEventListener("click", () => modalAcademia.close());

campoLogo.addEventListener("change", async () => {
    mensagemAcademia.textContent = "";
    const arquivo = campoLogo.files[0];
    if (!arquivo) {
        return;
    }

    if (!TIPOS_ACEITOS.includes(arquivo.type)) {
        mensagemAcademia.textContent = "Use uma imagem PNG, JPEG ou WebP.";
        campoLogo.value = "";
        return;
    }
    if (arquivo.size > TAMANHO_MAXIMO) {
        mensagemAcademia.textContent = "A imagem é grande demais (máximo de 5 MB).";
        campoLogo.value = "";
        return;
    }

    try {
        const imagem = await carregarImagem(arquivo);
        const reduzida = reduzirImagem(imagem);
        if (reduzida.length > LIMITE_LOGO) {
            mensagemAcademia.textContent =
                "A imagem continua grande demais. Tente uma mais simples.";
            campoLogo.value = "";
            return;
        }
        logoModal = reduzida;
        mostrarLogoModal(reduzida);
    } catch {
        mensagemAcademia.textContent = "Não foi possível ler essa imagem.";
        campoLogo.value = "";
    }
});

botaoRemoverLogo.addEventListener("click", () => {
    logoModal = null;
    campoLogo.value = "";
    mostrarLogoModal(null);
});

formAcademia.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    botaoSalvarAcademia.disabled = true;

    const campos = { nome_exibicao: campoNomeExibicao.value.trim() || null };
    if (logoModal !== undefined) {
        campos.logo = logoModal;
    }

    await salvar(campos, {
        modal: modalAcademia,
        erroAlvo: mensagemAcademia,
        textoAviso: "Academia salva.",
    });
    botaoSalvarAcademia.disabled = false;
});

botaoTrocarSenha.addEventListener("click", () => {
    formSenha.reset();
    mensagemSenha.textContent = "";
    aviso.textContent = "";
    modalSenha.showModal();
});

botaoCancelarSenha.addEventListener("click", () => modalSenha.close());

formSenha.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagemSenha.textContent = "";

    if (campoNovaSenha.value !== campoConfirmacao.value) {
        mensagemSenha.textContent = "A confirmação não confere com a nova senha.";
        return;
    }

    botaoSalvarSenha.disabled = true;
    try {
        await trocarSenha(campoSenhaAtual.value, campoNovaSenha.value);
        modalSenha.close();
        aviso.textContent = "Senha alterada.";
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