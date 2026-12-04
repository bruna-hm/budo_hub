import {
    listarAulas,
    cadastrarAula,
    editarAula,
    excluirAula,
} from "../api/aulas.js";
import { lerToken, apagarToken } from "../api/token.js";
import "./topbar.js";

const ROTULOS_STATUS = {
    agendada: "Agendada",
    realizada: "Realizada",
    cancelada: "Cancelada",
    remarcada: "Remarcada",
};

const lista = document.querySelector("#lista-aulas");
const mensagem = document.querySelector("#mensagem");
const vazio = document.querySelector("#vazio");
const botaoSair = document.querySelector("#botao-sair");
const botaoNova = document.querySelector("#botao-nova");

const modal = document.querySelector("#modal-aula");
const tituloFormulario = document.querySelector("#titulo-formulario");
const mensagemModal = document.querySelector("#mensagem-modal");
const formAula = document.querySelector("#form-aula");
const campoData = document.querySelector("#data");
const campoAssunto = document.querySelector("#assunto");
const campoStatus = document.querySelector("#status");
const botaoSalvar = document.querySelector("#botao-salvar");
const botaoCancelar = document.querySelector("#botao-cancelar");

let aulaEmEdicao = null;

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

function montarLinha(aula) {
    const linha = document.createElement("tr");

    const link = document.createElement("a");
    link.className = "link-aula";
    link.href = `./aula.html?id=${encodeURIComponent(aula.id)}`;
    link.textContent = formatarData(aula.data);
    const celulaData = document.createElement("td");
    celulaData.dataset.rotulo = "Data";
    celulaData.append(link);

    const selo = document.createElement("span");
    selo.className = aula.status === "realizada" ? "situacao ativo" : "situacao";
    selo.textContent = ROTULOS_STATUS[aula.status] ?? aula.status;
    const celulaStatus = document.createElement("td");
    celulaStatus.dataset.rotulo = "Status";
    celulaStatus.append(selo);

    const botaoEditar = document.createElement("button");
    botaoEditar.type = "button";
    botaoEditar.className = "botao-secundario";
    botaoEditar.textContent = "Editar";
    botaoEditar.setAttribute("aria-label", `Editar a aula de ${formatarData(aula.data)}`);
    botaoEditar.addEventListener("click", () => iniciarEdicao(aula));

    const botaoExcluir = document.createElement("button");
    botaoExcluir.type = "button";
    botaoExcluir.className = "botao-excluir";
    botaoExcluir.textContent = "Excluir";
    botaoExcluir.setAttribute("aria-label", `Excluir a aula de ${formatarData(aula.data)}`);
    botaoExcluir.addEventListener("click", () => confirmarExclusao(aula));

    const grupoAcoes = document.createElement("div");
    grupoAcoes.className = "acoes";
    grupoAcoes.append(botaoEditar, botaoExcluir);

    const celulaAcoes = document.createElement("td");
    celulaAcoes.append(grupoAcoes);

    linha.append(celulaData, celulaStatus, celulaAcoes);
    return linha;
}

function mostrarAulas(aulas) {
    lista.replaceChildren();
    vazio.hidden = aulas.length > 0;
    for (const aula of aulas) {
        lista.append(montarLinha(aula));
    }
}

function iniciarEdicao(aula) {
    aulaEmEdicao = aula;
    campoData.value = aula.data;
    campoAssunto.value = aula.assunto ?? "";
    campoStatus.value = aula.status;
    tituloFormulario.textContent = "Editar aula";
    botaoSalvar.textContent = "Salvar";
    mensagemModal.textContent = "";
    modal.showModal();
}

function sairDaEdicao() {
    aulaEmEdicao = null;
    formAula.reset();
    tituloFormulario.textContent = "Nova aula";
    botaoSalvar.textContent = "Cadastrar";
    mensagemModal.textContent = "";
}

async function confirmarExclusao(aula) {
    const confirmado = window.confirm(
        `Excluir a aula de ${formatarData(aula.data)}?`
    );
    if (!confirmado) {
        return;
    }

    mensagem.textContent = "";
    try {
        await excluirAula(aula.id);
        await carregarAulas();
    } catch (erro) {
        tratarErro(erro, "Não foi possível excluir a aula.");
    }
}

async function carregarAulas() {
    try {
        const aulas = await listarAulas();
        mostrarAulas(aulas);
    } catch (erro) {
        tratarErro(erro, "Não foi possível carregar as aulas.");
    }
}

async function iniciar() {
    if (!lerToken()) {
        irParaLogin();
        return;
    }
    await carregarAulas();
}

botaoSair.addEventListener("click", () => {
    apagarToken();
    irParaLogin();
});

botaoNova.addEventListener("click", () => {
    sairDaEdicao();
    modal.showModal();
});

botaoCancelar.addEventListener("click", () => modal.close());

modal.addEventListener("close", sairDaEdicao);

formAula.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagemModal.textContent = "";
    botaoSalvar.disabled = true;

    try {
        const dados = {
            data: campoData.value,
            assunto: campoAssunto.value.trim(),
            status: campoStatus.value,
        };

        if (aulaEmEdicao) {
            await editarAula(aulaEmEdicao.id, dados);
        } else {
            await cadastrarAula(dados);
        }
        modal.close();
        await carregarAulas();
    } catch (erro) {
        tratarErro(erro, "Não foi possível salvar a aula.", mensagemModal);
    } finally {
        botaoSalvar.disabled = false;
    }
});

iniciar();