import { listarAlunos, cadastrarAluno, excluirAluno, editarAluno } from "../api/alunos.js";
import { lerToken, apagarToken } from "../api/token.js";
import { criarListaChips } from "./chips.js";
import "./topbar.js";
import { confirmar } from "./confirmar.js";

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

let alunoEmEdicao = null;
let todosAlunos = [];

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

    const link = document.createElement("a");
    link.className = "link-aluno";
    link.href = `./aluno.html?id=${encodeURIComponent(aluno.id)}`;
    link.textContent = aluno.nome;
    const celulaNome = document.createElement("td");
    celulaNome.dataset.rotulo = "Nome";
    celulaNome.append(link);

    const selo = document.createElement("span");
    selo.className = aluno.ativo ? "situacao ativo" : "situacao";
    selo.textContent = aluno.ativo ? "Ativo" : "Inativo";
    const celulaSituacao = document.createElement("td");
    celulaSituacao.append(selo);
    celulaSituacao.dataset.rotulo = "Situação";

    const celulaTags = document.createElement("td");
    celulaTags.dataset.rotulo = "Tags";
    if (aluno.tags && aluno.tags.length > 0) {
        celulaTags.append(criarListaChips(aluno.tags));
    } else {
        celulaTags.textContent = "—";
    }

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
    grupoAcoes.append(botaoEditar, botaoAlternar, botaoExcluir);

    const celulaAcoes = document.createElement("td");
    celulaAcoes.append(grupoAcoes);

    linha.append(
        celulaNome,
        criarCelula(aluno.contato ?? "", "Contato"),
        celulaSituacao,
        celulaTags,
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
    const confirmado = await confirmar({
        titulo: "Excluir aluno?",
        mensagem: `"${aluno.nome}" será excluído, junto com os pagamentos e os vínculos com aulas. Esta ação não pode ser desfeita.`,
    });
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

campoBusca.addEventListener("input", aplicarFiltros);
selectOrdem.addEventListener("change", aplicarFiltros);

iniciar();