import "./topbar.js";
import {
    listarTags,
    criarTag,
    editarTag,
    excluirTag,
    listarCategorias,
    criarCategoria,
    editarCategoria,
    excluirCategoria,
} from "../api/tags.js";
import { lerToken, apagarToken } from "../api/token.js";
import { criarChip } from "./chips.js";
import { confirmar } from "./confirmar.js";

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

const grupos = document.querySelector("#grupos");
const mensagem = document.querySelector("#mensagem");
const vazio = document.querySelector("#vazio");
const botaoSair = document.querySelector("#botao-sair");
const botaoNova = document.querySelector("#botao-nova");
const botaoNovaCategoria = document.querySelector("#botao-nova-categoria");
const modalTag = document.querySelector("#modal-tag");
const tituloFormulario = document.querySelector("#titulo-formulario");
const mensagemModal = document.querySelector("#mensagem-modal");
const formTag = document.querySelector("#form-tag");
const campoNome = document.querySelector("#nome");
const campoDescricao = document.querySelector("#descricao");
const campoCategoria = document.querySelector("#categoria");
const paleta = document.querySelector("#paleta");
const previa = document.querySelector("#previa");
const botaoSalvar = document.querySelector("#botao-salvar");
const botaoCancelar = document.querySelector("#botao-cancelar");
const modalCategoria = document.querySelector("#modal-categoria");
const tituloCategoria = document.querySelector("#titulo-categoria");
const mensagemCategoria = document.querySelector("#mensagem-categoria");
const formCategoria = document.querySelector("#form-categoria");
const campoNomeCategoria = document.querySelector("#nome-categoria");
const botaoSalvarCategoria = document.querySelector("#botao-salvar-categoria");
const botaoCancelarCategoria = document.querySelector("#botao-cancelar-categoria");

let tags = [];
let categorias = [];
let tagEmEdicao = null;
let categoriaEmEdicao = null;
let categoriaAberta = null;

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

function preencherCategorias(selecionada) {
    campoCategoria.replaceChildren(new Option("Sem categoria", ""));
    for (const categoria of categorias) {
        campoCategoria.append(new Option(categoria.nome, String(categoria.id)));
    }
    campoCategoria.value = selecionada == null ? "" : String(selecionada);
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

function montarLista(tagsDoGrupo) {
    if (tagsDoGrupo.length === 0) {
        const aviso = document.createElement("p");
        aviso.className = "grupo-vazio";
        aviso.textContent = "Nenhuma tag nesta categoria.";
        return aviso;
    }
    const lista = document.createElement("ul");
    lista.className = "lista-tags";
    for (const tag of tagsDoGrupo) {
        lista.append(montarCartao(tag));
    }
    return lista;
}

function textoContador(total) {
    return `${total} ${total === 1 ? "tag" : "tags"}`;
}

function montarCategoria(categoria, tagsDoGrupo) {
    const detalhes = document.createElement("details");
    detalhes.className = "grupo-tags seletor-grupo";

    const resumo = document.createElement("summary");
    const nome = document.createElement("span");
    nome.className = "nome-grupo";
    nome.textContent = categoria.nome;
    const contador = document.createElement("span");
    contador.className = "contador-grupo";
    contador.textContent = textoContador(tagsDoGrupo.length);
    resumo.append(nome, contador);

    const botaoRenomear = document.createElement("button");
    botaoRenomear.type = "button";
    botaoRenomear.className = "botao-secundario";
    botaoRenomear.textContent = "Renomear";
    botaoRenomear.setAttribute("aria-label", `Renomear a categoria ${categoria.nome}`);
    botaoRenomear.addEventListener("click", () => abrirRenomearCategoria(categoria));

    const botaoExcluirCategoria = document.createElement("button");
    botaoExcluirCategoria.type = "button";
    botaoExcluirCategoria.className = "botao-excluir";
    botaoExcluirCategoria.textContent = "Excluir categoria";
    botaoExcluirCategoria.setAttribute("aria-label", `Excluir a categoria ${categoria.nome}`);
    botaoExcluirCategoria.addEventListener("click", () => confirmarExclusaoCategoria(categoria));

    const acoes = document.createElement("div");
    acoes.className = "acoes-grupo";
    acoes.append(botaoRenomear, botaoExcluirCategoria);

    const corpo = document.createElement("div");
    corpo.className = "seletor-grupo-corpo";
    corpo.append(acoes, montarLista(tagsDoGrupo));

    detalhes.open = categoria.id === categoriaAberta;
    detalhes.addEventListener("toggle", () => {
        if (detalhes.open) {
            categoriaAberta = categoria.id;
            for (const outro of grupos.querySelectorAll("details.grupo-tags")) {
                if (outro !== detalhes) {
                    outro.open = false;
                }
            }
        } else if (categoriaAberta === categoria.id) {
            categoriaAberta = null;
        }
    });

    detalhes.append(resumo, corpo);
    return detalhes;
}

function montarSemCategoria(tagsDoGrupo, comTitulo) {
    const secao = document.createElement("section");
    secao.className = "grupo-tags";

    if (comTitulo) {
        secao.setAttribute("aria-label", "Sem categoria");

        const cabecalho = document.createElement("div");
        cabecalho.className = "cabecalho-grupo";

        const titulo = document.createElement("h2");
        titulo.textContent = "Sem categoria";

        const contador = document.createElement("span");
        contador.className = "contador-grupo";
        contador.textContent = textoContador(tagsDoGrupo.length);

        cabecalho.append(titulo, contador);
        secao.append(cabecalho);
    }

    secao.append(montarLista(tagsDoGrupo));
    return secao;
}

function mostrar() {
    grupos.replaceChildren();
    vazio.hidden = tags.length > 0 || categorias.length > 0;

    for (const categoria of categorias) {
        const doGrupo = tags.filter((tag) => tag.categoria_id === categoria.id);
        grupos.append(montarCategoria(categoria, doGrupo));
    }

    const semCategoria = tags.filter((tag) => tag.categoria_id == null);
    if (semCategoria.length > 0) {
        grupos.append(montarSemCategoria(semCategoria, categorias.length > 0));
    }
}

function abrirNova() {
    tagEmEdicao = null;
    formTag.reset();
    preencherCategorias(null);
    selecionarCor(PALETA[0].cor);
    tituloFormulario.textContent = "Nova tag";
    botaoSalvar.textContent = "Salvar tag";
    mensagemModal.textContent = "";
    atualizarPrevia();
    modalTag.showModal();
    campoNome.focus();
}

function abrirEdicao(tag) {
    tagEmEdicao = tag;
    campoNome.value = tag.nome;
    campoDescricao.value = tag.descricao ?? "";
    preencherCategorias(tag.categoria_id);
    selecionarCor(tag.cor);
    tituloFormulario.textContent = "Editar tag";
    botaoSalvar.textContent = "Salvar";
    mensagemModal.textContent = "";
    atualizarPrevia();
    modalTag.showModal();
}

function abrirNovaCategoria() {
    categoriaEmEdicao = null;
    formCategoria.reset();
    tituloCategoria.textContent = "Nova categoria";
    mensagemCategoria.textContent = "";
    modalCategoria.showModal();
    campoNomeCategoria.focus();
}

function abrirRenomearCategoria(categoria) {
    categoriaEmEdicao = categoria;
    campoNomeCategoria.value = categoria.nome;
    tituloCategoria.textContent = "Renomear categoria";
    mensagemCategoria.textContent = "";
    modalCategoria.showModal();
}

async function confirmarExclusao(tag) {
    const confirmado = await confirmar({
        titulo: "Excluir tag?",
        mensagem: `A tag "${tag.nome}" será removida de todos os alunos, aulas e pagamentos. Esta ação não pode ser desfeita.`,
    });
    if (!confirmado) {
        return;
    }

    mensagem.textContent = "";
    try {
        await excluirTag(tag.id);
        await carregar();
    } catch (erro) {
        tratarErro(erro, "Não foi possível excluir a tag.");
    }
}

async function confirmarExclusaoCategoria(categoria) {
    const confirmado = await confirmar({
        titulo: "Excluir categoria?",
        mensagem: `A categoria "${categoria.nome}" será excluída. As tags dela não serão apagadas e ficarão sem categoria.`,
    });
    if (!confirmado) {
        return;
    }

    mensagem.textContent = "";
    try {
        await excluirCategoria(categoria.id);
        await carregar();
    } catch (erro) {
        tratarErro(erro, "Não foi possível excluir a categoria.");
    }
}

async function carregar() {
    try {
        [categorias, tags] = await Promise.all([listarCategorias(), listarTags()]);
        mostrar();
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
    await carregar();
}

botaoSair.addEventListener("click", () => {
    apagarToken();
    irParaLogin();
});

botaoNova.addEventListener("click", abrirNova);
botaoNovaCategoria.addEventListener("click", abrirNovaCategoria);

botaoCancelar.addEventListener("click", () => modalTag.close());
botaoCancelarCategoria.addEventListener("click", () => modalCategoria.close());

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
        categoria_id: campoCategoria.value ? Number(campoCategoria.value) : null,
    };

    try {
        if (tagEmEdicao) {
            await editarTag(tagEmEdicao.id, dados);
        } else {
            await criarTag(dados);
        }
        modalTag.close();
        await carregar();
    } catch (erro) {
        tratarErro(erro, "Não foi possível salvar a tag.", mensagemModal);
    } finally {
        botaoSalvar.disabled = false;
    }
});

formCategoria.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagemCategoria.textContent = "";
    botaoSalvarCategoria.disabled = true;

    const dados = { nome: campoNomeCategoria.value.trim() };

    try {
        if (categoriaEmEdicao) {
            await editarCategoria(categoriaEmEdicao.id, dados);
        } else {
            await criarCategoria(dados);
        }
        modalCategoria.close();
        await carregar();
    } catch (erro) {
        tratarErro(erro, "Não foi possível salvar a categoria.", mensagemCategoria);
    } finally {
        botaoSalvarCategoria.disabled = false;
    }
});

iniciar();