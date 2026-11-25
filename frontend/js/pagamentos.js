import { listarPagamentos, cadastrarPagamento } from "../api/pagamentos.js";
import { listarAlunos } from "../api/alunos.js";
import { lerToken, apagarToken } from "../api/token.js";

const lista = document.querySelector("#lista-pagamentos");
const mensagem = document.querySelector("#mensagem");
const vazio = document.querySelector("#vazio");
const botaoSair = document.querySelector("#botao-sair");
const selectAluno = document.querySelector("#aluno");

const formPagamento = document.querySelector("#form-pagamento");
const campoMes = document.querySelector("#mes");
const campoValor = document.querySelector("#valor");
const campoDataPagamento = document.querySelector("#data-pagamento");
const campoStatus = document.querySelector("#status");
const botaoSalvar = formPagamento.querySelector("button");

function irParaLogin() {
    window.location.replace("./login.html");
}

function tratarErro(erro, textoPadrao) {
    if (erro.status === 401) {
        apagarToken();
        irParaLogin();
        return;
    }
    mensagem.textContent =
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

function criarCelula(texto) {
    const celula = document.createElement("td");
    celula.textContent = texto;
    return celula;
}

function montarLinha(pagamento) {
    const linha = document.createElement("tr");

    const celulaValor = criarCelula(formatarValor(pagamento.valor));
    celulaValor.className = "valor";

    const selo = document.createElement("span");
    selo.className = pagamento.status === "pago" ? "situacao ativo" : "situacao";
    selo.textContent = pagamento.status === "pago" ? "Pago" : "Pendente";
    const celulaStatus = document.createElement("td");
    celulaStatus.append(selo);

    linha.append(
        criarCelula(formatarMes(pagamento.mes_referencia)),
        celulaValor,
        criarCelula(formatarData(pagamento.data_pagamento)),
        celulaStatus,
    );
    return linha;
}

function mostrarPagamentos(pagamentos) {
    lista.replaceChildren();
    vazio.hidden = pagamentos.length > 0;
    for (const pagamento of pagamentos) {
        lista.append(montarLinha(pagamento));
    }
}

function preencherAlunos(alunos) {
    selectAluno.replaceChildren();
    for (const aluno of alunos) {
        const opcao = document.createElement("option");
        opcao.value = aluno.id;
        opcao.textContent = aluno.ativo ? aluno.nome : `${aluno.nome} (inativo)`;
        selectAluno.append(opcao);
    }
}

async function carregarPagamentos() {
    const alunoId = selectAluno.value;
    if (!alunoId) {
        mostrarPagamentos([]);
        return;
    }

    try {
        const pagamentos = await listarPagamentos(alunoId);
        mostrarPagamentos(pagamentos);
    } catch (erro) {
        tratarErro(erro, "Não foi possível carregar os pagamentos.");
    }
}

async function iniciar() {
    if (!lerToken()) {
        irParaLogin();
        return;
    }

    try {
        const alunos = await listarAlunos();
        preencherAlunos(alunos);
    } catch (erro) {
        tratarErro(erro, "Não foi possível carregar os alunos.");
        return;
    }
    await carregarPagamentos();
}

botaoSair.addEventListener("click", () => {
    apagarToken();
    irParaLogin();
});

selectAluno.addEventListener("change", () => {
    mensagem.textContent = "";
    carregarPagamentos();
});

formPagamento.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagem.textContent = "";

    const alunoId = selectAluno.value;
    if (!alunoId) {
        mensagem.textContent = "Escolha um aluno.";
        return;
    }

    const valor = converterParaCentavos(campoValor.value);
    if (valor === null) {
        mensagem.textContent = "Valor inválido. Use o formato 150,00.";
        return;
    }

    botaoSalvar.disabled = true;
    try {
        await cadastrarPagamento({
            aluno_id: Number(alunoId),
            mes_referencia: campoMes.value,
            valor,
            data_pagamento: campoDataPagamento.value || null,
            status: campoStatus.value,
        });
        formPagamento.reset();
        await carregarPagamentos();
    } catch (erro) {
        tratarErro(erro, "Não foi possível cadastrar o pagamento.");
    } finally {
        botaoSalvar.disabled = false;
    }
});

iniciar();