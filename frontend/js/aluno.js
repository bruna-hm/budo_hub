import "./topbar.js";
import { buscarAluno, editarAluno } from "../api/alunos.js";
import {
    listarPagamentos,
    cadastrarPagamento,
    editarPagamento,
    excluirPagamento,
} from "../api/pagamentos.js";
import { lerToken, apagarToken } from "../api/token.js";
import { criarListaChips, mostrarTags } from "./chips.js";
import { abrirSeletorTags } from "./seletor-tags.js";
import { confirmar } from "./confirmar.js";

const LIMITE_PAGAMENTOS = 5;

const alunoId = Number(new URLSearchParams(window.location.search).get("id"));

const botaoSair = document.querySelector("#botao-sair");
const mensagem = document.querySelector("#mensagem");
const seloAluno = document.querySelector("#selo-aluno");
const fichaNome = document.querySelector("#ficha-nome");
const fichaContato = document.querySelector("#ficha-contato");
const fichaObservacao = document.querySelector("#ficha-observacao");
const fichaTags = document.querySelector("#ficha-tags");
const botaoEditar = document.querySelector("#botao-editar");
const botaoEditarTags = document.querySelector("#botao-editar-tags");
const avisoSalvo = document.querySelector("#aviso-salvo");
const modalAluno = document.querySelector("#modal-aluno");
const formAluno = document.querySelector("#form-aluno");
const mensagemModal = document.querySelector("#mensagem-modal");
const campoNome = document.querySelector("#nome");
const campoContato = document.querySelector("#contato");
const campoObservacao = document.querySelector("#observacao");
const botaoSalvar = document.querySelector("#botao-salvar");
const botaoCancelar = document.querySelector("#botao-cancelar");
const botaoNovoPagamento = document.querySelector("#botao-novo-pagamento");
const campoFiltroMes = document.querySelector("#filtro-mes");
const botaoLimparFiltro = document.querySelector("#botao-limpar-filtro");
const resumoPagamentos = document.querySelector("#resumo-pagamentos");
const listaPagamentos = document.querySelector("#lista-pagamentos");
const vazioPagamentos = document.querySelector("#vazio-pagamentos");
const modalPagamento = document.querySelector("#modal-pagamento");
const formPagamento = document.querySelector("#form-pagamento");
const mensagemPagamento = document.querySelector("#mensagem-pagamento");
const campoMes = document.querySelector("#mes");
const campoValor = document.querySelector("#valor");
const campoDataPagamento = document.querySelector("#data-pagamento");
const campoStatusPagamento = document.querySelector("#status-pagamento");
const botaoSalvarPagamento = document.querySelector("#botao-salvar-pagamento");
const botaoCancelarPagamento = document.querySelector("#botao-cancelar-pagamento");
const modalEdicao = document.querySelector("#modal-editar-pagamento");
const formEdicao = document.querySelector("#form-editar-pagamento");
const mensagemEdicao = document.querySelector("#mensagem-editar-pagamento");
const resumoEdicao = document.querySelector("#resumo-edicao");
const campoEditarStatus = document.querySelector("#editar-status");
const campoEditarData = document.querySelector("#editar-data");
const botaoSalvarEdicao = document.querySelector("#botao-salvar-edicao");
const botaoCancelarEdicao = document.querySelector("#botao-cancelar-edicao");

let aluno = null;
let pagamentos = [];
let pagamentoEmEdicao = null;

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

function formatarData(iso) {
    if (!iso) {
        return "";
    }
    const [ano, mes, dia] = iso.split("-");
    return `${dia}/${mes}/${ano}`;
}

function formatarMes(referencia) {
    if (!referencia) {
        return "";
    }
    const [ano, mes] = referencia.split("-");
    return `${mes}/${ano}`;
}

function formatarValor(centavos) {
    const reais = Math.floor(centavos / 100);
    const resto = String(centavos % 100).padStart(2, "0");
    return `R$ ${reais.toLocaleString("pt-BR")},${resto}`;
}

function converterParaCentavos(texto) {
    const limpo = texto.trim().replace(",", ".");
    if (!/^\d+(\.\d{1,2})?$/.test(limpo)) {
        return null;
    }
    const [reais, centavos = ""] = limpo.split(".");
    return Number(reais) * 100 + Number(centavos.padEnd(2, "0"));
}

function hoje() {
    const agora = new Date();
    const mes = String(agora.getMonth() + 1).padStart(2, "0");
    const dia = String(agora.getDate()).padStart(2, "0");
    return `${agora.getFullYear()}-${mes}-${dia}`;
}

function mostrarCampo(elemento, valor) {
    elemento.textContent = valor || "—";
    elemento.classList.toggle("vazio", !valor);
}

function preencherAluno(dados) {
    aluno = dados;
    document.title = `Aluno: ${dados.nome}`;
    seloAluno.hidden = false;
    seloAluno.className = dados.ativo ? "situacao ativo" : "situacao";
    seloAluno.textContent = dados.ativo ? "Ativo" : "Inativo";
    mostrarCampo(fichaNome, dados.nome);
    mostrarCampo(fichaContato, dados.contato);
    mostrarCampo(fichaObservacao, dados.observacao);
    mostrarTags(fichaTags, dados.tags, "");
}

function abrirTagsPagamento(pagamento) {
    abrirSeletorTags({
        tipo: "pagamento",
        objetoId: pagamento.id,
        titulo: `Tags do pagamento de ${formatarMes(pagamento.mes_referencia)}`,
        tagsAtuais: pagamento.tags ?? [],
        aoSalvar: (tags) => {
            pagamento.tags = tags;
            mostrarPagamentos();
        },
    });
}

function montarItem(pagamento) {
    const item = document.createElement("li");

    const mes = document.createElement("span");
    mes.textContent = formatarMes(pagamento.mes_referencia);

    const valor = document.createElement("span");
    valor.className = "valor";
    valor.textContent = formatarValor(pagamento.valor);

    const selo = document.createElement("span");
    selo.className = pagamento.status === "pago" ? "situacao ativo" : "situacao";
    selo.textContent = pagamento.status === "pago" ? "Pago" : "Pendente";

    const data = document.createElement("span");
    data.className = "data";
    data.textContent = pagamento.data_pagamento
        ? `Pago em ${formatarData(pagamento.data_pagamento)}`
        : "Sem data de pagamento";

    const botaoEditarPagamento = document.createElement("button");
    botaoEditarPagamento.type = "button";
    botaoEditarPagamento.className = "botao-secundario";
    botaoEditarPagamento.textContent = "Editar";
    botaoEditarPagamento.setAttribute(
        "aria-label",
        `Editar o pagamento de ${formatarMes(pagamento.mes_referencia)}`
    );
    botaoEditarPagamento.addEventListener("click", () =>
        abrirEdicaoPagamento(pagamento)
    );

    const botaoTags = document.createElement("button");
    botaoTags.type = "button";
    botaoTags.className = "botao-secundario";
    botaoTags.textContent = "Tags";
    botaoTags.setAttribute(
        "aria-label",
        `Tags do pagamento de ${formatarMes(pagamento.mes_referencia)}`
    );
    botaoTags.addEventListener("click", () => abrirTagsPagamento(pagamento));

    const botaoExcluir = document.createElement("button");
    botaoExcluir.type = "button";
    botaoExcluir.className = "botao-excluir";
    botaoExcluir.textContent = "Excluir";
    botaoExcluir.setAttribute(
        "aria-label",
        `Excluir o pagamento de ${formatarMes(pagamento.mes_referencia)}`
    );
    botaoExcluir.addEventListener("click", () => confirmarExclusao(pagamento));

    const acoes = document.createElement("div");
    acoes.className = "acoes-item";
    acoes.append(botaoEditarPagamento, botaoTags, botaoExcluir);

    item.append(mes, valor, selo, data);
    if (pagamento.tags && pagamento.tags.length > 0) {
        item.append(criarListaChips(pagamento.tags));
    }
    item.append(acoes);
    return item;
}

function mostrarPagamentos() {
    const filtro = campoFiltroMes.value;

    const ordenados = [...pagamentos].sort((a, b) =>
        b.mes_referencia.localeCompare(a.mes_referencia)
    );
    const exibidos = filtro
        ? ordenados.filter((pagamento) => pagamento.mes_referencia === filtro)
        : ordenados.slice(0, LIMITE_PAGAMENTOS);

    listaPagamentos.replaceChildren();
    for (const pagamento of exibidos) {
        listaPagamentos.append(montarItem(pagamento));
    }

    vazioPagamentos.hidden = exibidos.length > 0;
    vazioPagamentos.textContent = filtro
        ? "Nenhum pagamento neste mês."
        : "Nenhum pagamento cadastrado.";

    resumoPagamentos.textContent =
        !filtro && ordenados.length > LIMITE_PAGAMENTOS
            ? `Mostrando os ${LIMITE_PAGAMENTOS} mais recentes de ${ordenados.length}. Use o filtro para ver outro mês.`
            : "";
}

function abrirEdicaoPagamento(pagamento) {
    pagamentoEmEdicao = pagamento;
    resumoEdicao.textContent = `${formatarMes(pagamento.mes_referencia)} · ${formatarValor(pagamento.valor)}`;
    campoEditarStatus.value = pagamento.status;
    campoEditarData.value = pagamento.data_pagamento ?? "";
    mensagemEdicao.textContent = "";
    modalEdicao.showModal();
}

async function confirmarExclusao(pagamento) {
    const confirmado = await confirmar({
        titulo: "Excluir pagamento?",
        mensagem: `O pagamento de ${formatarMes(pagamento.mes_referencia)} (${formatarValor(pagamento.valor)}) será excluído. Esta ação não pode ser desfeita.`,
    });
    if (!confirmado) {
        return;
    }

    mensagem.textContent = "";
    try {
        await excluirPagamento(pagamento.id);
        await carregarPagamentos();
    } catch (erro) {
        tratarErro(erro, "Não foi possível excluir o pagamento.");
    }
}

async function carregarAluno() {
    try {
        preencherAluno(await buscarAluno(alunoId));
    } catch (erro) {
        tratarErro(erro, "Não foi possível carregar o aluno.");
    }
}

async function carregarPagamentos() {
    try {
        pagamentos = await listarPagamentos(alunoId);
        mostrarPagamentos();
    } catch (erro) {
        tratarErro(erro, "Não foi possível carregar os pagamentos.");
    }
}

async function iniciar() {
    if (!lerToken()) {
        irParaLogin();
        return;
    }
    if (!Number.isInteger(alunoId) || alunoId <= 0) {
        window.location.replace("./alunos.html");
        return;
    }
    await Promise.all([carregarAluno(), carregarPagamentos()]);
}

botaoSair.addEventListener("click", () => {
    apagarToken();
    irParaLogin();
});

botaoEditar.addEventListener("click", () => {
    if (!aluno) {
        return;
    }
    campoNome.value = aluno.nome;
    campoContato.value = aluno.contato ?? "";
    campoObservacao.value = aluno.observacao ?? "";
    mensagemModal.textContent = "";
    avisoSalvo.textContent = "";
    modalAluno.showModal();
});

botaoEditarTags.addEventListener("click", () => {
    if (!aluno) {
        return;
    }
    avisoSalvo.textContent = "";
    abrirSeletorTags({
        tipo: "aluno",
        objetoId: alunoId,
        titulo: "Tags do aluno",
        tagsAtuais: aluno.tags ?? [],
        aoSalvar: (tags) => {
            aluno.tags = tags;
            mostrarTags(fichaTags, tags, "");
        },
    });
});

botaoCancelar.addEventListener("click", () => modalAluno.close());

formAluno.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagemModal.textContent = "";
    botaoSalvar.disabled = true;

    try {
        await editarAluno(alunoId, {
            nome: campoNome.value.trim(),
            contato: campoContato.value.trim() || null,
            observacao: campoObservacao.value.trim() || null,
        });
        modalAluno.close();
        await carregarAluno();
        avisoSalvo.textContent = "Aluno salvo.";
    } catch (erro) {
        tratarErro(erro, "Não foi possível salvar o aluno.", mensagemModal);
    } finally {
        botaoSalvar.disabled = false;
    }
});

campoFiltroMes.addEventListener("input", mostrarPagamentos);

botaoLimparFiltro.addEventListener("click", () => {
    campoFiltroMes.value = "";
    mostrarPagamentos();
});

botaoNovoPagamento.addEventListener("click", () => {
    formPagamento.reset();
    mensagemPagamento.textContent = "";
    modalPagamento.showModal();
});

botaoCancelarPagamento.addEventListener("click", () => modalPagamento.close());

formPagamento.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagemPagamento.textContent = "";

    const valor = converterParaCentavos(campoValor.value);
    if (valor === null) {
        mensagemPagamento.textContent = "Valor inválido. Use o formato 150,00.";
        return;
    }

    botaoSalvarPagamento.disabled = true;
    try {
        await cadastrarPagamento({
            aluno_id: alunoId,
            mes_referencia: campoMes.value,
            valor,
            data_pagamento: campoDataPagamento.value || null,
            status: campoStatusPagamento.value,
        });
        modalPagamento.close();
        await carregarPagamentos();
    } catch (erro) {
        tratarErro(erro, "Não foi possível cadastrar o pagamento.", mensagemPagamento);
    } finally {
        botaoSalvarPagamento.disabled = false;
    }
});

campoEditarStatus.addEventListener("change", () => {
    if (campoEditarStatus.value === "pago" && !campoEditarData.value) {
        campoEditarData.value = hoje();
    }
    if (campoEditarStatus.value === "pendente") {
        campoEditarData.value = "";
    }
});

botaoCancelarEdicao.addEventListener("click", () => modalEdicao.close());

formEdicao.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagemEdicao.textContent = "";
    if (!pagamentoEmEdicao) {
        return;
    }

    botaoSalvarEdicao.disabled = true;
    try {
        await editarPagamento(pagamentoEmEdicao.id, {
            status: campoEditarStatus.value,
            data_pagamento: campoEditarData.value || null,
        });
        modalEdicao.close();
        await carregarPagamentos();
    } catch (erro) {
        tratarErro(erro, "Não foi possível salvar o pagamento.", mensagemEdicao);
    } finally {
        botaoSalvarEdicao.disabled = false;
    }
});

iniciar();