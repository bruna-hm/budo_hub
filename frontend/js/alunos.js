import { listarAlunos, cadastrarAluno, excluirAluno } from "../api/alunos.js";
import { lerToken, apagarToken } from "../api/token.js";

const lista = document.querySelector("#lista-alunos");
const mensagem = document.querySelector("#mensagem");
const vazio = document.querySelector("#vazio");
const botaoSair = document.querySelector("#botao-sair");
const formAluno = document.querySelector("#form-aluno");
const campoNome = document.querySelector("#nome");
const campoContato = document.querySelector("#contato");
const botaoCadastrar = formAluno.querySelector("button");

function tratarErro(erro, textoPadrao) {
    if (erro.status === 401) {
        apagarToken();
        irParaLogin();
        return;
    }
    mensagem.textContent =
        typeof erro.detail === "string" ? erro.detail : textoPadrao;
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

function irParaLogin() {
    window.location.replace("./login.html");
}

function criarCelula(texto) {
    const celula = document.createElement("td");
    celula.textContent = texto;
    return celula;
}

function montarLinha(aluno) {
    const linha = document.createElement("tr");

    const situacao = document.createElement("span");
    situacao.className = aluno.ativo ? "situacao ativo" : "situacao";
    situacao.textContent = aluno.ativo ? "Ativo" : "Inativo";
    const celulaSituacao = document.createElement("td");
    celulaSituacao.append(situacao);
    const botaoExcluir = document.createElement("button");
    botaoExcluir.type = "button";
    botaoExcluir.className = "botao-excluir";
    botaoExcluir.textContent = "Excluir";
    botaoExcluir.setAttribute("aria-label", `Excluir ${aluno.nome}`);
    botaoExcluir.addEventListener("click", () => confirmarExclusao(aluno));

    const celulaAcoes = document.createElement("td");
    celulaAcoes.append(botaoExcluir);

    linha.append(
        criarCelula(aluno.nome),
        criarCelula(aluno.contato ?? ""),
        celulaSituacao,
        celulaAcoes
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

async function carregarAlunos() {
    try {
        const alunos = await listarAlunos();
        mostrarAlunos(alunos);
    } catch (erro) {
        tratarErro(erro, "Não foi possível carregar os alunos.");
    }
}

formAluno.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagem.textContent = "";
    botaoCadastrar.disabled = true;

    try {
        const nome = campoNome.value.trim();
        const contato = campoContato.value.trim() || null;

        await cadastrarAluno(nome, contato);
        formAluno.reset();
        campoNome.focus();
        await carregarAlunos();
    } catch (erro) {
        tratarErro(erro, "Não foi possível cadastrar o aluno.");
    } finally {
        botaoCadastrar.disabled = false;
    }
});

async function iniciar() {
    if (!lerToken()) {
        irParaLogin();
        return;
    }
    await carregarAlunos();
}

iniciar();