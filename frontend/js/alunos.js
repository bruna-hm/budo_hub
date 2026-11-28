import { listarAlunos, cadastrarAluno, excluirAluno, editarAluno } from "../api/alunos.js";
import { listarPagamentos, cadastrarPagamento } from "../api/pagamentos.js";
import { lerToken, apagarToken } from "../api/token.js";

const lista = document.querySelector("#lista-alunos");
const mensagem = document.querySelector("#mensagem");
const vazio = document.querySelector("#vazio");
const botaoSair = document.querySelector("#botao-sair");
const botaoNovo = document.querySelector("#botao-novo");
const campoBusca = document.querySelector("#busca");
const selectOrdem = document.querySelector("#ordem");

const modal = document.querySelector("#modal-aluno");
const tituloFormulario = document.querySelector("#titulo-formulario");
const mensagemModal = document.querySelector("#mensagem-modal");
const formAluno = document.querySelector("#form-aluno");
const campoNome = document.querySelector("#nome");
const campoContato = document.querySelector("#contato");
const botaoSalvar = document.querySelector("#botao-salvar");
const botaoCancelar = document.querySelector("#botao-cancelar");

const modalPagamentos = document.querySelector("#modal-pagamentos");
const tituloPagamentos = document.querySelector("#titulo-pagamentos");
const mensagemPagamentos = document.querySelector("#mensagem-pagamentos");
const formPagamento = document.querySelector("#form-pagamento");
const campoMes = document.querySelector("#mes");
const campoValor = document.querySelector("#valor");
const campoDataPagamento = document.querySelector("#data-pagamento");
const campoStatusPagamento = document.querySelector("#status-pagamento");
const botaoSalvarPagamento = document.querySelector("#botao-salvar-pagamento");
const botaoFecharPagamentos = document.querySelector("#botao-fechar-pagamentos");
const listaPagamentos = document.querySelector("#lista-pagamentos");
const vazioPagamentos = document.querySelector("#vazio-pagamentos");

let alunoEmEdicao = null;
let todosAlunos = [];
let alunoDosPagamentos = null;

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

function normalizar(texto) {
    return texto
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .toLowerCase();
}

function criarCelula(texto, rotulo) {
    const celula = document.createElement("td");
    celula.textContent = texto;
    celula.dataset.rotulo = rotulo;
    return celula;
}

function montarLinha(aluno) {
    const linha = document.createElement("tr");

    const selo = document.createElement("span");
    selo.className = aluno.ativo ? "situacao ativo" : "situacao";
    selo.textContent = aluno.ativo ? "Ativo" : "Inativo";
    const celulaSituacao = document.createElement("td");
    celulaSituacao.append(selo);
    celulaSituacao.dataset.rotulo = "Situação";

    const botaoPagamentos = document.createElement("button");
    botaoPagamentos.type = "button";
    botaoPagamentos.className = "botao-secundario";
    botaoPagamentos.textContent = "Pagamentos";
    botaoPagamentos.setAttribute("aria-label", `Pagamentos de ${aluno.nome}`);
    botaoPagamentos.addEventListener("click", () => abrirPagamentos(aluno));

    const botaoEditar = document.createElement("button");
    botaoEditar.type = "button";
    botaoEditar.className = "botao-secundario";
    botaoEditar.textContent = "Editar";
    botaoEditar.setAttribute("aria-label", `Editar ${aluno.nome}`);
    botaoEditar.addEventListener("click", () => iniciarEdicao(aluno));

    const botaoAlternar = document.createElement("button");
    botaoAlternar.type = "button";
    botaoAlternar.className = "botao-secundario";
    const acao = aluno.ativo ? "Desativar" : "Ativar";
    botaoAlternar.textContent = acao;
    botaoAlternar.setAttribute("aria-label", `${acao} ${aluno.nome}`);
    botaoAlternar.addEventListener("click", () => alternarAtivo(aluno));

    const botaoExcluir = document.createElement("button");
    botaoExcluir.type = "button";
    botaoExcluir.className = "botao-excluir";
    botaoExcluir.textContent = "Excluir";
    botaoExcluir.setAttribute("aria-label", `Excluir ${aluno.nome}`);
    botaoExcluir.addEventListener("click", () => confirmarExclusao(aluno));

    const grupoAcoes = document.createElement("div");
    grupoAcoes.className = "acoes";
    grupoAcoes.append(botaoPagamentos, botaoEditar, botaoAlternar, botaoExcluir);

    const celulaAcoes = document.createElement("td");
    celulaAcoes.append(grupoAcoes);

    linha.append(
        criarCelula(aluno.nome, "Nome"),
        criarCelula(aluno.contato ?? "", "Contato"),
        celulaSituacao,
        celulaAcoes,
    );
    return linha;
}

function mostrarAlunos(alunos) {
    lista.replaceChildren();
    vazio.hidden = alunos.length > 0;
    for (const aluno of alunos) {
        lista.append(montarLinha(aluno));
    }
}

function aplicarFiltros() {
    const termo = normalizar(campoBusca.value.trim());

    const filtrados = todosAlunos.filter((aluno) =>
        normalizar(aluno.nome).includes(termo)
    );

    filtrados.sort((a, b) =>
        a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" })
    );
    if (selectOrdem.value === "za") {
        filtrados.reverse();
    }

    vazio.textContent =
        todosAlunos.length === 0
            ? "Nenhum aluno cadastrado."
            : "Nenhum aluno encontrado para essa busca.";
    mostrarAlunos(filtrados);
}

async function confirmarExclusao(aluno) {
    const confirmado = window.confirm(
        `Excluir "${aluno.nome}"? Os pagamentos e os vínculos com aulas desse aluno também serão apagados.`
    );
    if (!confirmado) {
        return;
    }

    mensagem.textContent = "";
    try {
        await excluirAluno(aluno.id);
        await carregarAlunos();
    } catch (erro) {
        tratarErro(erro, "Não foi possível excluir o aluno.");
    }
}

async function alternarAtivo(aluno) {
    mensagem.textContent = "";
    try {
        await editarAluno(aluno.id, { ativo: !aluno.ativo });
        await carregarAlunos();
    } catch (erro) {
        tratarErro(erro, "Não foi possível alterar a situação do aluno.");
    }
}

function iniciarEdicao(aluno) {
    alunoEmEdicao = aluno;
    campoNome.value = aluno.nome;
    campoContato.value = aluno.contato ?? "";
    tituloFormulario.textContent = "Editar aluno";
    botaoSalvar.textContent = "Salvar";
    mensagemModal.textContent = "";
    modal.showModal();
}

function sairDaEdicao() {
    alunoEmEdicao = null;
    formAluno.reset();
    tituloFormulario.textContent = "Novo aluno";
    botaoSalvar.textContent = "Cadastrar";
    mensagemModal.textContent = "";
}

function mostrarPagamentos(pagamentos) {
    listaPagamentos.replaceChildren();
    vazioPagamentos.hidden = pagamentos.length > 0;

    const recentesPrimeiro = [...pagamentos].sort((a, b) =>
        b.mes_referencia.localeCompare(a.mes_referencia)
    );

    for (const pagamento of recentesPrimeiro) {
        const item = document.createElement("li");

        const mes = document.createElement("span");
        mes.textContent = formatarMes(pagamento.mes_referencia);

        const valor = document.createElement("span");
        valor.className = "valor";
        valor.textContent = formatarValor(pagamento.valor);

        const data = document.createElement("span");
        data.className = "data";
        data.textContent = pagamento.data_pagamento
            ? `Pago em ${formatarData(pagamento.data_pagamento)}`
            : "Sem data de pagamento";

        const selo = document.createElement("span");
        selo.className = pagamento.status === "pago" ? "situacao ativo" : "situacao";
        selo.textContent = pagamento.status === "pago" ? "Pago" : "Pendente";

        item.append(mes, valor, data, selo);
        listaPagamentos.append(item);
    }
}

async function carregarPagamentos() {
    if (!alunoDosPagamentos) {
        return;
    }
    try {
        const pagamentos = await listarPagamentos(alunoDosPagamentos.id);
        mostrarPagamentos(pagamentos);
    } catch (erro) {
        tratarErro(erro, "Não foi possível carregar os pagamentos.", mensagemPagamentos);
    }
}

async function abrirPagamentos(aluno) {
    alunoDosPagamentos = aluno;
    tituloPagamentos.textContent = `Pagamentos de ${aluno.nome}`;
    mensagemPagamentos.textContent = "";
    formPagamento.reset();
    listaPagamentos.replaceChildren();
    vazioPagamentos.hidden = true;
    modalPagamentos.showModal();
    await carregarPagamentos();
}

async function carregarAlunos() {
    try {
        todosAlunos = await listarAlunos();
        aplicarFiltros();
    } catch (erro) {
        tratarErro(erro, "Não foi possível carregar os alunos.");
    }
}

async function iniciar() {
    if (!lerToken()) {
        irParaLogin();
        return;
    }
    await carregarAlunos();
}

botaoSair.addEventListener("click", () => {
    apagarToken();
    irParaLogin();
});

botaoNovo.addEventListener("click", () => {
    sairDaEdicao();
    modal.showModal();
});

botaoCancelar.addEventListener("click", () => modal.close());

modal.addEventListener("close", sairDaEdicao);

formAluno.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagemModal.textContent = "";
    botaoSalvar.disabled = true;

    try {
        const nome = campoNome.value.trim();
        const contato = campoContato.value.trim() || null;

        if (alunoEmEdicao) {
            await editarAluno(alunoEmEdicao.id, { nome, contato });
        } else {
            await cadastrarAluno(nome, contato);
        }
        modal.close();
        await carregarAlunos();
    } catch (erro) {
        tratarErro(erro, "Não foi possível salvar o aluno.", mensagemModal);
    } finally {
        botaoSalvar.disabled = false;
    }
});

botaoFecharPagamentos.addEventListener("click", () => modalPagamentos.close());

modalPagamentos.addEventListener("close", () => {
    alunoDosPagamentos = null;
    formPagamento.reset();
    mensagemPagamentos.textContent = "";
});

formPagamento.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagemPagamentos.textContent = "";

    const valor = converterParaCentavos(campoValor.value);
    if (valor === null) {
        mensagemPagamentos.textContent = "Valor inválido. Use o formato 150,00.";
        return;
    }

    botaoSalvarPagamento.disabled = true;
    try {
        await cadastrarPagamento({
            aluno_id: alunoDosPagamentos.id,
            mes_referencia: campoMes.value,
            valor,
            data_pagamento: campoDataPagamento.value || null,
            status: campoStatusPagamento.value,
        });
        formPagamento.reset();
        await carregarPagamentos();
    } catch (erro) {
        tratarErro(erro, "Não foi possível cadastrar o pagamento.", mensagemPagamentos);
    } finally {
        botaoSalvarPagamento.disabled = false;
    }
});

campoBusca.addEventListener("input", aplicarFiltros);
selectOrdem.addEventListener("change", aplicarFiltros);

iniciar();