import "./topbar.js";
import { buscarAula, editarAula, definirAlunosDaAula } from "../api/aulas.js";
import { listarAlunos } from "../api/alunos.js";
import { lerToken, apagarToken } from "../api/token.js";
import { mostrarTags } from "./chips.js";
import { abrirSeletorTags } from "./seletor-tags.js";

const ROTULOS_STATUS = {
    agendada: "Agendada",
    realizada: "Realizada",
    cancelada: "Cancelada",
    remarcada: "Remarcada",
};

const aulaId = Number(new URLSearchParams(window.location.search).get("id"));

const botaoSair = document.querySelector("#botao-sair");
const mensagem = document.querySelector("#mensagem");
const tituloAula = document.querySelector("#titulo-aula");

const fichaStatus = document.querySelector("#ficha-status");
const fichaAssunto = document.querySelector("#ficha-assunto");
const fichaTags = document.querySelector("#ficha-tags");
const botaoEditar = document.querySelector("#botao-editar");
const botaoEditarTags = document.querySelector("#botao-editar-tags");
const avisoSalvo = document.querySelector("#aviso-salvo");

const modalAula = document.querySelector("#modal-aula");
const formAula = document.querySelector("#form-aula");
const mensagemModal = document.querySelector("#mensagem-modal");
const campoData = document.querySelector("#data");
const campoStatus = document.querySelector("#status");
const campoAssunto = document.querySelector("#assunto");
const botaoSalvar = document.querySelector("#botao-salvar");
const botaoCancelar = document.querySelector("#botao-cancelar");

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
let ativosPorId = new Map();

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

function guardarAtivos(alunos) {
    ativosPorId = new Map(alunos.map((aluno) => [aluno.id, aluno.ativo]));
}

function mostrarAlunos() {
    listaAlunos.replaceChildren();
    const alunos = aula?.alunos ?? [];
    vazioAlunos.hidden = alunos.length > 0;

    for (const aluno of alunos) {
        const item = document.createElement("li");

        const nome = document.createElement("span");
        nome.textContent = aluno.nome;
        item.append(nome);

        if (ativosPorId.has(aluno.id)) {
            const ativo = ativosPorId.get(aluno.id);
            const selo = document.createElement("span");
            selo.className = ativo ? "situacao ativo" : "situacao";
            selo.textContent = ativo ? "Ativo" : "Inativo";
            item.append(selo);
        }

        listaAlunos.append(item);
    }
}

function preencherAula(dados) {
    aula = dados;
    const data = formatarData(dados.data);
    tituloAula.textContent = data;
    document.title = `Aula de ${data}`;

    const selo = document.createElement("span");
    selo.className = dados.status === "realizada" ? "situacao ativo" : "situacao";
    selo.textContent = ROTULOS_STATUS[dados.status] ?? dados.status;
    fichaStatus.replaceChildren(selo);

    fichaAssunto.textContent = dados.assunto || "—";
    fichaAssunto.classList.toggle("vazio", !dados.assunto);

    mostrarTags(fichaTags, dados.tags, "");
    mostrarAlunos();
}

async function carregarAula() {
    try {
        preencherAula(await buscarAula(aulaId));
    } catch (erro) {
        tratarErro(erro, "Não foi possível carregar a aula.");
    }
}

async function carregarAlunosCadastrados() {
    try {
        guardarAtivos(await listarAlunos());
        mostrarAlunos();
    } catch (erro) {
        tratarErro(erro, "Não foi possível carregar os alunos.");
    }
}

async function abrirVinculo() {
    mensagemVinculo.textContent = "";
    try {
        const alunos = await listarAlunos();
        guardarAtivos(alunos);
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
    await Promise.all([carregarAula(), carregarAlunosCadastrados()]);
}

botaoSair.addEventListener("click", () => {
    apagarToken();
    irParaLogin();
});

botaoEditar.addEventListener("click", () => {
    if (!aula) {
        return;
    }
    campoData.value = aula.data;
    campoStatus.value = aula.status;
    campoAssunto.value = aula.assunto ?? "";
    mensagemModal.textContent = "";
    avisoSalvo.textContent = "";
    modalAula.showModal();
});

botaoEditarTags.addEventListener("click", () => {
    if (!aula) {
        return;
    }
    avisoSalvo.textContent = "";
    abrirSeletorTags({
        tipo: "aula",
        objetoId: aulaId,
        titulo: "Tags da aula",
        tagsAtuais: aula.tags ?? [],
        aoSalvar: (tags) => {
            aula.tags = tags;
            mostrarTags(fichaTags, tags, "");
        },
    });
});

botaoCancelar.addEventListener("click", () => modalAula.close());

formAula.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagemModal.textContent = "";
    botaoSalvar.disabled = true;

    try {
        await editarAula(aulaId, {
            data: campoData.value,
            assunto: campoAssunto.value.trim(),
            status: campoStatus.value,
        });
        modalAula.close();
        await carregarAula();
        avisoSalvo.textContent = "Aula salva.";
    } catch (erro) {
        tratarErro(erro, "Não foi possível salvar a aula.", mensagemModal);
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