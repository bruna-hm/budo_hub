import "./topbar.js";
import { confirmar } from "./confirmar.js";
import { buscarResumo } from "../api/resumo.js";
import { listarNotas, criarNota, excluirNota } from "../api/notas.js";
import { lerToken, apagarToken } from "../api/token.js";
import { buscarPerfil } from "../api/auth.js";

const NS = "http://www.w3.org/2000/svg";
const LIMITE_NOTAS = 4;
const ANO_MINIMO = 2000;
const ANO_MAXIMO = 2100;
const ALTURA_GRAFICO = 260;
const MARGEM = { topo: 16, direita: 12, base: 30, esquerda: 46 };

const MESES_CURTOS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const MESES_LONGOS = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

const agora = new Date();
const anoReal = agora.getFullYear();
const mesReal = agora.getMonth();

const compacto = new Intl.NumberFormat("pt-BR", {
    notation: "compact",
    maximumFractionDigits: 1,
});

const mensagem = document.querySelector("#mensagem");
const botaoSair = document.querySelector("#botao-sair");
const valorTotal = document.querySelector("#valor-total");
const valorAtivos = document.querySelector("#valor-ativos");
const valorPendentes = document.querySelector("#valor-pendentes");
const detalhePendentes = document.querySelector("#detalhe-pendentes");
const valorReceita = document.querySelector("#valor-receita");
const detalheReceita = document.querySelector("#detalhe-receita");
const grafico = document.querySelector("#grafico");
const dica = document.querySelector("#dica");
const dicaMes = document.querySelector("#dica-mes");
const dicaValor = document.querySelector("#dica-valor");
const anoExibidoTexto = document.querySelector("#ano-exibido");
const botaoAnoAnterior = document.querySelector("#ano-anterior");
const botaoAnoProximo = document.querySelector("#ano-proximo");
const totalAno = document.querySelector("#total-ano");
const formNota = document.querySelector("#form-nota");
const campoNota = document.querySelector("#texto-nota");
const contadorNota = document.querySelector("#contador-nota");
const botaoAdicionarNota = document.querySelector("#botao-adicionar-nota");
const mensagemNota = document.querySelector("#mensagem-nota");
const listaNotas = document.querySelector("#lista-notas");
const vazioNotas = document.querySelector("#vazio-notas");
const limiteNotas = document.querySelector("#limite-notas");
const saudacao = document.querySelector("#saudacao");
const subtituloBoasVindas = document.querySelector("#subtitulo-boas-vindas");
const dataHoje = document.querySelector("#data-hoje");
const cacheAnos = new Map();

let anoExibido = anoReal;
let receitaExibida = new Array(12).fill(0);
let notas = [];
let limparAtivo = () => { };

function irParaLogin() {
    window.location.replace("./login.html");
}

function formatarDataHoje() {
    const texto = new Intl.DateTimeFormat("pt-BR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    }).format(new Date());
    return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function mostrarBoasVindas(perfil) {
    saudacao.textContent = perfil.nome
        ? `Bem-vindo ao BudoHub, ${perfil.nome}.`
        : "Bem-vindo ao BudoHub.";
    subtituloBoasVindas.textContent = perfil.nome_exibicao
        ? `Você está no overview da ${perfil.nome_exibicao}.`
        : "Você está no overview.";
}

dataHoje.textContent = formatarDataHoje();

function tratarErro(erro, textoPadrao, alvo = mensagem) {
    if (erro.status === 401) {
        apagarToken();
        irParaLogin();
        return;
    }
    alvo.textContent =
        typeof erro.detail === "string" ? erro.detail : textoPadrao;
}

function formatarValor(centavos) {
    const reais = Math.floor(centavos / 100);
    const resto = String(centavos % 100).padStart(2, "0");
    return `R$ ${reais.toLocaleString("pt-BR")},${resto}`;
}

async function obterAno(ano) {
    if (!cacheAnos.has(ano)) {
        cacheAnos.set(ano, await buscarResumo(ano));
    }
    return cacheAnos.get(ano);
}

function mostrarCartoes(resumo) {
    valorTotal.textContent = resumo.total_alunos;
    valorAtivos.textContent = resumo.alunos_ativos;
    valorPendentes.textContent = resumo.pagamentos_pendentes;
    detalhePendentes.textContent =
        resumo.pagamentos_pendentes > 0
            ? `${formatarValor(resumo.valor_pendente)} a receber`
            : "Nenhum pagamento pendente";
    valorReceita.textContent = formatarValor(resumo.receita_por_mes[mesReal]);
    detalheReceita.textContent = `${MESES_LONGOS[mesReal]} de ${anoReal}`;
}

function criar(tag, atributos = {}) {
    const elemento = document.createElementNS(NS, tag);
    for (const [nome, valor] of Object.entries(atributos)) {
        elemento.setAttribute(nome, valor);
    }
    return elemento;
}

function passoBonito(maximoEmReais) {
    if (maximoEmReais <= 0) {
        return 250;
    }
    const alvo = maximoEmReais / 4;
    const potencia = 10 ** Math.floor(Math.log10(alvo));
    for (const fator of [1, 2, 2.5, 5, 10]) {
        if (fator * potencia >= alvo) {
            return fator * potencia;
        }
    }
    return 10 * potencia;
}

function desenharGrafico() {
    const largura = grafico.clientWidth;
    if (!largura) {
        return;
    }

    const areaLargura = largura - MARGEM.esquerda - MARGEM.direita;
    const areaAltura = ALTURA_GRAFICO - MARGEM.topo - MARGEM.base;
    const faixa = areaLargura / 12;
    const base = MARGEM.topo + areaAltura;

    const passo = passoBonito(Math.max(...receitaExibida) / 100);
    const escalaMaxima = passo * 4;

    const posX = (indice) => MARGEM.esquerda + faixa * (indice + 0.5);
    const posY = (centavos) =>
        MARGEM.topo + areaAltura * (1 - centavos / 100 / escalaMaxima);

    const svg = criar("svg", {
        width: largura,
        height: ALTURA_GRAFICO,
        viewBox: `0 0 ${largura} ${ALTURA_GRAFICO}`,
        role: "group",
        "aria-label": `Receita mensal de ${anoExibido}`,
    });

    for (let i = 0; i <= 4; i++) {
        const valor = passo * i;
        const y = posY(valor * 100);
        svg.append(
            criar("line", {
                class: "grade",
                x1: MARGEM.esquerda,
                x2: largura - MARGEM.direita,
                y1: y,
                y2: y,
            })
        );
        const rotulo = criar("text", {
            class: "rotulo",
            x: MARGEM.esquerda - 8,
            y: y + 4,
            "text-anchor": "end",
        });
        rotulo.textContent = compacto.format(valor);
        svg.append(rotulo);
    }

    for (let i = 0; i < 12; i++) {
        const rotulo = criar("text", {
            class: "rotulo",
            x: posX(i),
            y: ALTURA_GRAFICO - 8,
            "text-anchor": "middle",
        });
        rotulo.textContent = faixa >= 30 ? MESES_CURTOS[i] : MESES_CURTOS[i][0];
        svg.append(rotulo);
    }

    const pontos = receitaExibida.map((valor, i) => [posX(i), posY(valor)]);
    const linha = pontos
        .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`)
        .join(" ");
    const area = `${linha} L${pontos[11][0].toFixed(1)} ${base} L${pontos[0][0].toFixed(1)} ${base} Z`;
    svg.append(criar("path", { class: "area", d: area }));
    svg.append(criar("path", { class: "linha", d: linha }));

    const guia = criar("line", {
        class: "guia",
        y1: MARGEM.topo,
        y2: base,
        visibility: "hidden",
    });
    svg.append(guia);

    const circulos = pontos.map(([x, y]) =>
        criar("circle", { class: "ponto", cx: x, cy: y, r: 4 })
    );
    svg.append(...circulos);

    function ativar(indice) {
        const [x, y] = pontos[indice];
        guia.setAttribute("x1", x);
        guia.setAttribute("x2", x);
        guia.setAttribute("visibility", "visible");
        circulos.forEach((circulo, j) => circulo.classList.toggle("ativo", j === indice));

        dicaMes.textContent = `${MESES_LONGOS[indice]} de ${anoExibido}`;
        dicaValor.textContent = formatarValor(receitaExibida[indice]);
        dica.hidden = false;
        dica.style.left = `${Math.min(Math.max(x, 75), largura - 75)}px`;
        dica.style.top = `${y}px`;
    }

    function desativar() {
        guia.setAttribute("visibility", "hidden");
        circulos.forEach((circulo) => circulo.classList.remove("ativo"));
        dica.hidden = true;
    }
    limparAtivo = desativar;

    receitaExibida.forEach((valor, i) => {
        const coluna = criar("rect", {
            class: "coluna",
            x: MARGEM.esquerda + faixa * i,
            y: MARGEM.topo,
            width: faixa,
            height: areaAltura,
            tabindex: 0,
            role: "img",
            "aria-label": `${MESES_LONGOS[i]} de ${anoExibido}: ${formatarValor(valor)}`,
        });
        coluna.addEventListener("pointerenter", () => ativar(i));
        coluna.addEventListener("pointermove", () => ativar(i));
        coluna.addEventListener("pointerleave", (evento) => {
            if (evento.pointerType === "mouse") {
                desativar();
            }
        });
        coluna.addEventListener("focus", () => ativar(i));
        coluna.addEventListener("blur", desativar);
        svg.append(coluna);
    });

    grafico.querySelector("svg")?.remove();
    grafico.prepend(svg);
    dica.hidden = true;
}

async function mostrarAno(ano) {
    const dados = await obterAno(ano);
    anoExibido = ano;
    receitaExibida = dados.receita_por_mes;

    anoExibidoTexto.textContent = ano;
    botaoAnoAnterior.disabled = ano <= ANO_MINIMO;
    botaoAnoProximo.disabled = ano >= ANO_MAXIMO;

    const total = receitaExibida.reduce((soma, valor) => soma + valor, 0);
    totalAno.textContent = `Total de ${ano}: ${formatarValor(total)}`;

    limparAtivo();
    desenharGrafico();
}

async function trocarAno(ano) {
    mensagem.textContent = "";
    try {
        await mostrarAno(ano);
    } catch (erro) {
        tratarErro(erro, "Não foi possível carregar a receita desse ano.");
    }
}

function mostrarNotas() {
    listaNotas.replaceChildren();
    vazioNotas.hidden = notas.length > 0;

    for (const nota of notas) {
        const item = document.createElement("li");
        item.className = "nota";

        const texto = document.createElement("p");
        texto.textContent = nota.texto;

        const botaoExcluir = document.createElement("button");
        botaoExcluir.type = "button";
        botaoExcluir.className = "botao-excluir";
        botaoExcluir.textContent = "×";
        botaoExcluir.setAttribute("aria-label", "Excluir anotação");
        botaoExcluir.addEventListener("click", () => confirmarExclusaoNota(nota));

        item.append(texto, botaoExcluir);
        listaNotas.append(item);
    }

    const cheio = notas.length >= LIMITE_NOTAS;
    campoNota.disabled = cheio;
    botaoAdicionarNota.disabled = cheio;
    limiteNotas.textContent = cheio
        ? `Limite de ${LIMITE_NOTAS} anotações atingido. Exclua uma para adicionar outra.`
        : `${notas.length} de ${LIMITE_NOTAS} anotações`;
}

async function confirmarExclusaoNota(nota) {
    const confirmado = await confirmar({
        titulo: "Excluir anotação?",
        mensagem: "Esta anotação será excluída. Esta ação não pode ser desfeita.",
    });
    if (!confirmado) {
        return;
    }

    mensagemNota.textContent = "";
    try {
        await excluirNota(nota.id);
        await carregarNotas();
    } catch (erro) {
        tratarErro(erro, "Não foi possível excluir a anotação.", mensagemNota);
    }
}

async function carregarNotas() {
    notas = await listarNotas();
    mostrarNotas();
}

async function iniciar() {
    if (!lerToken()) {
        irParaLogin();
        return;
    }

    try {
        const resumo = await obterAno(anoReal);
        mostrarCartoes(resumo);
        mostrarBoasVindas(await buscarPerfil());
        await mostrarAno(anoReal);
        await carregarNotas();
    } catch (erro) {
        tratarErro(erro, "Não foi possível carregar o resumo.");
    }
}

botaoSair.addEventListener("click", () => {
    apagarToken();
    irParaLogin();
});

botaoAnoAnterior.addEventListener("click", () => trocarAno(anoExibido - 1));
botaoAnoProximo.addEventListener("click", () => trocarAno(anoExibido + 1));

new ResizeObserver(() => desenharGrafico()).observe(grafico);

document.addEventListener("pointerdown", (evento) => {
    if (!grafico.contains(evento.target)) {
        limparAtivo();
    }
});

campoNota.addEventListener("input", () => {
    contadorNota.textContent = `${campoNota.value.length}/140`;
});

formNota.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagemNota.textContent = "";

    const texto = campoNota.value.trim();
    if (!texto) {
        return;
    }

    botaoAdicionarNota.disabled = true;
    try {
        await criarNota(texto);
        formNota.reset();
        contadorNota.textContent = "0/140";
        await carregarNotas();
    } catch (erro) {
        tratarErro(erro, "Não foi possível salvar a anotação.", mensagemNota);
        botaoAdicionarNota.disabled = notas.length >= LIMITE_NOTAS;
    }
});

iniciar();