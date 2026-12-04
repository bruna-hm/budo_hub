import { buscarAula, editarAula, definirAlunosDaAula } from "../api/aulas.js";
import { listarAlunos } from "../api/alunos.js";
import { lerToken, apagarToken } from "../api/token.js";
import "./topbar.js";

const aulaId = Number(new URLSearchParams(window.location.search).get("id"));

const botaoSair = document.querySelector("#botao-sair");
const mensagem = document.querySelector("#mensagem");
const tituloAula = document.querySelector("#titulo-aula");

const formAula = document.querySelector("#form-aula");
const campoData = document.querySelector("#data");
const campoStatus = document.querySelector("#status");
const campoAssunto = document.querySelector("#assunto");
const botaoSalvar = document.querySelector("#botao-salvar");
const avisoSalvo = document.querySelector("#aviso-salvo");

const listaAlunos = document.querySelector("#lista-alunos");
const vazioAlunos = document.querySelector("#vazio-alunos");
const botaoVincular = document.querySelector("#botao-vincular");

const modalVinculo = document.querySelector("#modal-vinculo");
const formVinculo = document.querySelector("#form-vinculo");
const checklist = document.querySelector("#checklist");
const vazioChecklist = document.querySelector("#vazio-checklist");
const mensagemVinculo = document.querySelector("#mensagem-vinculo");
const botaoSalvarVinculo = document.querySelector("#botao-salvar-vinculo");
const botaoCancelarVinculo = document.querySelector("#botao-cancelar-vinculo");

let aula = null;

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

function mostrarAlunos() {
    listaAlunos.replaceChildren();
    const alunos = aula.alunos ?? [];
    vazioAlunos.hidden = alunos.length > 0;
    for (const aluno of alunos) {
        const item = document.createElement("li");
        item.textContent = aluno.nome;
        listaAlunos.append(item);
    }
}

function preencherAula() {
    const data = formatarData(aula.data);
    tituloAula.textContent = data;
    document.title = `Aula de ${data}`;
    campoData.value = aula.data;
    campoStatus.value = aula.status;
    campoAssunto.value = aula.assunto ?? "";
    mostrarAlunos();
}

async function carregarAula() {
    try {
        aula = await buscarAula(aulaId);
        preencherAula();
    } catch (erro) {
        tratarErro(erro, "Não foi possível carregar a aula.");
    }
}

async function abrirVinculo() {
    mensagemVinculo.textContent = "";
    try {
        const alunos = await listarAlunos();
        const vinculados = new Set((aula.alunos ?? []).map((aluno) => aluno.id));

        const exibidos = alunos
            .filter((aluno) => aluno.ativo || vinculados.has(aluno.id))
            .sort(
                (a, b) =>
                    Number(vinculados.has(b.id)) - Number(vinculados.has(a.id)) ||
                    a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" })
            );

        checklist.replaceChildren();
        for (const aluno of exibidos) {
            const rotulo = document.createElement("label");

            const caixa = document.createElement("input");
            caixa.type = "checkbox";
            caixa.value = aluno.id;
            caixa.checked = vinculados.has(aluno.id);

            const texto = document.createElement("span");
            texto.textContent = aluno.ativo ? aluno.nome : `${aluno.nome} (inativo)`;

            rotulo.append(caixa, texto);
            checklist.append(rotulo);
        }
        vazioChecklist.hidden = exibidos.length > 0;
        modalVinculo.showModal();
    } catch (erro) {
        tratarErro(erro, "Não foi possível carregar os alunos.");
    }
}

async function iniciar() {
    if (!lerToken()) {
        irParaLogin();
        return;
    }
    if (!Number.isInteger(aulaId) || aulaId <= 0) {
        window.location.replace("./aulas.html");
        return;
    }
    await carregarAula();
}

botaoSair.addEventListener("click", () => {
    apagarToken();
    irParaLogin();
});

formAula.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagem.textContent = "";
    avisoSalvo.textContent = "";
    botaoSalvar.disabled = true;

    try {
        await editarAula(aulaId, {
            data: campoData.value,
            assunto: campoAssunto.value.trim(),
            status: campoStatus.value,
        });
        await carregarAula();
        avisoSalvo.textContent = "Aula salva.";
    } catch (erro) {
        tratarErro(erro, "Não foi possível salvar a aula.");
    } finally {
        botaoSalvar.disabled = false;
    }
});

botaoVincular.addEventListener("click", abrirVinculo);

botaoCancelarVinculo.addEventListener("click", () => modalVinculo.close());

formVinculo.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagemVinculo.textContent = "";
    botaoSalvarVinculo.disabled = true;

    try {
        const ids = [...checklist.querySelectorAll("input:checked")].map(
            (caixa) => Number(caixa.value)
        );
        await definirAlunosDaAula(aulaId, ids);
        modalVinculo.close();
        await carregarAula();
    } catch (erro) {
        tratarErro(erro, "Não foi possível salvar os alunos.", mensagemVinculo);
    } finally {
        botaoSalvarVinculo.disabled = false;
    }
});

iniciar();