import { lerToken } from "../api/token.js";
import { buscarPerfil } from "../api/auth.js";
import "./pwa.js";

const NOME_PADRAO = "Controle de aulas";

const MODELO = `
  <a class="marca" href="./inicio.html">
    <img class="marca-logo" alt="" hidden>
    <span class="marca-inicial" aria-hidden="true" hidden></span>
    <span class="marca-nome"></span>
  </a>
  <nav aria-label="Principal">
    <a href="./inicio.html" data-pagina="inicio">Início</a>
    <a href="./alunos.html" data-pagina="alunos">Alunos</a>
    <a href="./aulas.html" data-pagina="aulas">Aulas</a>
    <a href="./tags.html" data-pagina="tags">Tags</a>
  </nav>
  <div class="usuario">
    <a class="perfil-link" href="./perfil.html" data-pagina="perfil" aria-label="Meu perfil" title="Meu perfil">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="8" r="4"></circle>
        <path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"></path>
      </svg>
    </a>
    <button type="button" id="botao-sair">Sair</button>
  </div>
`;

const header = document.querySelector("body > header");
const tituloPagina = header.querySelector("h1")?.textContent ?? "";

header.className = "topbar";
header.innerHTML = MODELO;

if (tituloPagina) {
    const titulo = document.createElement("h1");
    titulo.className = "so-leitor";
    titulo.textContent = tituloPagina;
    header.prepend(titulo);
}

function paginaAtual() {
    const arquivo = window.location.pathname.split("/").pop();
    if (arquivo === "inicio.html") {
        return "inicio";
    }
    if (arquivo === "alunos.html" || arquivo === "aluno.html") {
        return "alunos";
    }
    if (arquivo === "aulas.html" || arquivo === "aula.html") {
        return "aulas";
    }
    if (arquivo === "tags.html") {
        return "tags";
    }
    if (arquivo === "perfil.html") {
        return "perfil";
    }
    return "";
}

for (const link of header.querySelectorAll("[data-pagina]")) {
    if (link.dataset.pagina === paginaAtual()) {
        link.setAttribute("aria-current", "page");
    }
}

const marcaLogo = header.querySelector(".marca-logo");
const marcaInicial = header.querySelector(".marca-inicial");
const marcaNome = header.querySelector(".marca-nome");
const perfilLink = header.querySelector(".perfil-link");

export function atualizarTopbar(perfil) {
    const nome = perfil.nome_exibicao || NOME_PADRAO;
    marcaNome.textContent = nome;
    marcaInicial.textContent = nome.trim().charAt(0).toUpperCase();

    const logoValido =
        typeof perfil.logo === "string" && perfil.logo.startsWith("data:image/");
    marcaLogo.hidden = !logoValido;
    marcaInicial.hidden = logoValido;
    if (logoValido) {
        marcaLogo.src = perfil.logo;
    } else {
        marcaLogo.removeAttribute("src");
    }

    const pessoa = [perfil.nome, perfil.sobrenome].filter(Boolean).join(" ");
    const rotulo = pessoa ? `Perfil de ${pessoa}` : "Meu perfil";
    perfilLink.setAttribute("aria-label", rotulo);
    perfilLink.title = rotulo;
}

async function carregar() {
    if (!lerToken()) {
        return;
    }
    try {
        atualizarTopbar(await buscarPerfil());
    } catch {
        atualizarTopbar({});
    }
}

const rodape = document.createElement("footer");
rodape.className = "rodape-pagina";
rodape.textContent = "Budo Hub 2026";
document.body.append(rodape);

carregar();