import {
    listarAulas,
    cadastrarAula,
    editarAula,
    excluirAula,
    vincularAluno,
} from "../api/aulas.js";
import { listarAlunos } from "../api/alunos.js";
import { lerToken, apagarToken } from "../api/token.js";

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

const formVinculo = document.querySelector("#form-vinculo");
const selectVinculoAula = document.querySelector("#vinculo-aula");
const selectVinculoAluno = document.querySelector("#vinculo-aluno");
const avisoVinculo = document.querySelector("#aviso-vinculo");
const botaoVincular = formVinculo.querySelector("button");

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

function criarCelula(texto) {
    const celula = document.createElement("td");
    celula.textContent = texto;
    return celula;
}

function montarLinha(aula) {
    const linha = document.createElement("tr");

    const selo = document.createElement("span");
    selo.className = aula.status === "realizada" ? "situacao ativo" : "situacao";
    selo.textContent = ROTULOS_STATUS[aula.status] ?? aula.status;
    const celulaStatus = document.createElement("td");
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

    linha.append(
        criarCelula(formatarData(aula.data)),
        criarCelula(aula.assunto ?? ""),
        celulaStatus,
        celulaAcoes,
    );
    return linha;
}

function mostrarAulas(aulas) {
    lista.replaceChildren();
    vazio.hidden = aulas.length > 0;
    for (const aula of aulas) {
        lista.append(montarLinha(aula));
    }
}

function preencherOpcoes(select, itens, rotulo) {
    select.replaceChildren();
    for (const item of itens) {
        const opcao = document.createElement("option");
        opcao.value = item.id;
        opcao.textContent = rotulo(item);
        select.append(opcao);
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
        `Excluir a aula "${aula.assunto}" de ${formatarData(aula.data)}?`
    );
    if (!confirmado) {
        return;
    }

    mensagem.textContent = "";
    try {
        await excluirAula(aula.id);
        await carregarDados();
    } catch (erro) {
        tratarErro(erro, "Não foi possível excluir a aula.");
    }
}

async function carregarDados() {
    try {
        const [aulas, alunos] = await Promise.all([listarAulas(), listarAlunos()]);
        mostrarAulas(aulas);
        preencherOpcoes(
            selectVinculoAula,
            aulas,
            (aula) => `${formatarData(aula.data)} - ${aula.assunto}`,
        );
        preencherOpcoes(
            selectVinculoAluno,
            alunos.filter((aluno) => aluno.ativo),
            (aluno) => aluno.nome,
        );
    } catch (erro) {
        tratarErro(erro, "Não foi possível carregar as aulas.");
    }
}

async function iniciar() {
    if (!lerToken()) {
        irParaLogin();
        return;
    }
    await carregarDados();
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
        await carregarDados();
    } catch (erro) {
        tratarErro(erro, "Não foi possível salvar a aula.", mensagemModal);
    } finally {
        botaoSalvar.disabled = false;
    }
});

formVinculo.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagem.textContent = "";
    avisoVinculo.textContent = "";
    botaoVincular.disabled = true;

    try {
        await vincularAluno(selectVinculoAula.value, selectVinculoAluno.value);
        avisoVinculo.textContent = "Aluno vinculado à aula.";
    } catch (erro) {
        tratarErro(erro, "Não foi possível vincular o aluno.");
    } finally {
        botaoVincular.disabled = false;
    }
});

iniciar();