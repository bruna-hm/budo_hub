import "./topbar.js";
import { listarTags, criarTag, editarTag, excluirTag } from "../api/tags.js";
import { lerToken, apagarToken } from "../api/token.js";
import { criarChip } from "./chips.js";

const PALETA = [
    { nome: "Índigo", cor: "#6366F1" },
    { nome: "Violeta", cor: "#8B5CF6" },
    { nome: "Azul-céu", cor: "#0EA5E9" },
    { nome: "Turquesa", cor: "#14B8A6" },
    { nome: "Esmeralda", cor: "#10B981" },
    { nome: "Âmbar", cor: "#F59E0B" },
    { nome: "Laranja", cor: "#F97316" },
    { nome: "Rosa-avermelhado", cor: "#F43F5E" },
    { nome: "Rosa", cor: "#EC4899" },
    { nome: "Ardósia", cor: "#64748B" },
];

const lista = document.querySelector("#lista-tags");
const mensagem = document.querySelector("#mensagem");
const vazio = document.querySelector("#vazio");
const botaoSair = document.querySelector("#botao-sair");
const botaoNova = document.querySelector("#botao-nova");

const modal = document.querySelector("#modal-tag");
const tituloFormulario = document.querySelector("#titulo-formulario");
const mensagemModal = document.querySelector("#mensagem-modal");
const formTag = document.querySelector("#form-tag");
const campoNome = document.querySelector("#nome");
const campoDescricao = document.querySelector("#descricao");
const paleta = document.querySelector("#paleta");
const previa = document.querySelector("#previa");
const botaoSalvar = document.querySelector("#botao-salvar");
const botaoCancelar = document.querySelector("#botao-cancelar");

let tags = [];
let tagEmEdicao = null;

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

function montarPaleta() {
    for (const { nome, cor } of PALETA) {
        const rotulo = document.createElement("label");
        rotulo.className = "amostra";

        const opcao = document.createElement("input");
        opcao.type = "radio";
        opcao.name = "cor";
        opcao.value = cor;

        const circulo = document.createElement("span");
        circulo.style.setProperty("--cor-tag", cor);

        const texto = document.createElement("span");
        texto.className = "so-leitor";
        texto.textContent = nome;

        rotulo.append(opcao, circulo, texto);
        paleta.append(rotulo);
    }
}

function corSelecionada() {
    const marcada = formTag.querySelector('input[name="cor"]:checked');
    return marcada ? marcada.value : PALETA[0].cor;
}

function selecionarCor(cor) {
    const opcoes = formTag.querySelectorAll('input[name="cor"]');
    let achou = false;
    for (const opcao of opcoes) {
        opcao.checked = opcao.value.toLowerCase() === cor.toLowerCase();
        achou = achou || opcao.checked;
    }
    if (!achou) {
        opcoes[0].checked = true;
    }
}

function atualizarPrevia() {
    previa.replaceChildren(
        criarChip({
            nome: campoNome.value.trim() || "Nome da tag",
            cor: corSelecionada(),
        })
    );
}

function montarCartao(tag) {
    const item = document.createElement("li");
    item.className = "cartao-tag";

    const chips = document.createElement("div");
    chips.className = "tags";
    chips.append(criarChip(tag));

    const descricao = document.createElement("p");
    descricao.className = "descricao";
    descricao.textContent = tag.descricao || "Sem descrição";
    descricao.classList.toggle("vazio", !tag.descricao);

    const botaoEditar = document.createElement("button");
    botaoEditar.type = "button";
    botaoEditar.className = "botao-secundario";
    botaoEditar.textContent = "Editar";
    botaoEditar.setAttribute("aria-label", `Editar a tag ${tag.nome}`);
    botaoEditar.addEventListener("click", () => abrirEdicao(tag));

    const botaoExcluir = document.createElement("button");
    botaoExcluir.type = "button";
    botaoExcluir.className = "botao-excluir";
    botaoExcluir.textContent = "Excluir";
    botaoExcluir.setAttribute("aria-label", `Excluir a tag ${tag.nome}`);
    botaoExcluir.addEventListener("click", () => confirmarExclusao(tag));

    const acoes = document.createElement("div");
    acoes.className = "acoes";
    acoes.append(botaoEditar, botaoExcluir);

    item.append(chips, descricao, acoes);
    return item;
}

function mostrarTags() {
    lista.replaceChildren();
    vazio.hidden = tags.length > 0;
    for (const tag of tags) {
        lista.append(montarCartao(tag));
    }
}

function abrirNova() {
    tagEmEdicao = null;
    formTag.reset();
    selecionarCor(PALETA[0].cor);
    tituloFormulario.textContent = "Nova tag";
    botaoSalvar.textContent = "Salvar tag";
    mensagemModal.textContent = "";
    atualizarPrevia();
    modal.showModal();
    campoNome.focus();
}

function abrirEdicao(tag) {
    tagEmEdicao = tag;
    campoNome.value = tag.nome;
    campoDescricao.value = tag.descricao ?? "";
    selecionarCor(tag.cor);
    tituloFormulario.textContent = "Editar tag";
    botaoSalvar.textContent = "Salvar";
    mensagemModal.textContent = "";
    atualizarPrevia();
    modal.showModal();
}

async function confirmarExclusao(tag) {
    const confirmado = window.confirm(
        `Excluir a tag "${tag.nome}"? Ela será removida de todos os alunos, aulas e pagamentos.`
    );
    if (!confirmado) {
        return;
    }

    mensagem.textContent = "";
    try {
        await excluirTag(tag.id);
        await carregarTags();
    } catch (erro) {
        tratarErro(erro, "Não foi possível excluir a tag.");
    }
}

async function carregarTags() {
    try {
        tags = await listarTags();
        mostrarTags();
    } catch (erro) {
        tratarErro(erro, "Não foi possível carregar as tags.");
    }
}

async function iniciar() {
    if (!lerToken()) {
        irParaLogin();
        return;
    }
    montarPaleta();
    await carregarTags();
}

botaoSair.addEventListener("click", () => {
    apagarToken();
    irParaLogin();
});

botaoNova.addEventListener("click", abrirNova);

botaoCancelar.addEventListener("click", () => modal.close());

campoNome.addEventListener("input", atualizarPrevia);
paleta.addEventListener("change", atualizarPrevia);

formTag.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagemModal.textContent = "";
    botaoSalvar.disabled = true;

    const dados = {
        nome: campoNome.value.trim(),
        descricao: campoDescricao.value.trim() || null,
        cor: corSelecionada(),
    };

    try {
        if (tagEmEdicao) {
            await editarTag(tagEmEdicao.id, dados);
        } else {
            await criarTag(dados);
        }
        modal.close();
        await carregarTags();
    } catch (erro) {
        tratarErro(erro, "Não foi possível salvar a tag.", mensagemModal);
    } finally {
        botaoSalvar.disabled = false;
    }
});

iniciar();