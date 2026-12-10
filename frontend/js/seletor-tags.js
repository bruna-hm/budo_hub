import { listarTags, definirTagsDoObjeto } from "../api/tags.js";
import { apagarToken } from "../api/token.js";
import { criarChip } from "./chips.js";

let dialogo = null;
let titulo;
let mensagemErro;
let lista;
let vazio;
let botaoSalvar;
let contexto = null;

function textoDoErro(falha, textoPadrao) {
    return typeof falha.detail === "string" ? falha.detail : textoPadrao;
}

function sessaoExpirada() {
    apagarToken();
    window.location.replace("./login.html");
}

async function salvar(evento) {
    evento.preventDefault();
    mensagemErro.textContent = "";
    botaoSalvar.disabled = true;

    const ids = [...lista.querySelectorAll("input:checked")].map((caixa) =>
        Number(caixa.value)
    );

    try {
        const tagsSalvas = await definirTagsDoObjeto(
            contexto.tipo,
            contexto.objetoId,
            ids
        );
        dialogo.close();
        contexto.aoSalvar(tagsSalvas);
    } catch (falha) {
        if (falha.status === 401) {
            sessaoExpirada();
            return;
        }
        mensagemErro.textContent = textoDoErro(falha, "Não foi possível salvar as tags.");
    } finally {
        botaoSalvar.disabled = false;
    }
}

function criarDialogo() {
    dialogo = document.createElement("dialog");
    dialogo.className = "seletor-tags";
    dialogo.setAttribute("aria-labelledby", "seletor-titulo");
    dialogo.innerHTML = `
    <h2 id="seletor-titulo"></h2>
    <form>
      <p class="seletor-erro" role="alert"></p>
      <fieldset class="seletor-lista">
        <legend class="so-leitor">Tags disponíveis</legend>
      </fieldset>
      <p class="seletor-vazio" hidden>
        Você ainda não criou nenhuma tag. <a href="./tags.html">Criar tags</a>
      </p>
      <div class="modal-botoes">
        <button type="button" class="botao-secundario" data-acao="cancelar">Cancelar</button>
        <button type="submit" data-acao="salvar">Salvar</button>
      </div>
    </form>
  `;
    document.body.append(dialogo);

    titulo = dialogo.querySelector("h2");
    mensagemErro = dialogo.querySelector(".seletor-erro");
    lista = dialogo.querySelector(".seletor-lista");
    vazio = dialogo.querySelector(".seletor-vazio");
    botaoSalvar = dialogo.querySelector('[data-acao="salvar"]');

    dialogo
        .querySelector('[data-acao="cancelar"]')
        .addEventListener("click", () => dialogo.close());
    dialogo.querySelector("form").addEventListener("submit", salvar);
}

export async function abrirSeletorTags({ tipo, objetoId, titulo: texto, tagsAtuais, aoSalvar }) {
    if (!dialogo) {
        criarDialogo();
    }

    contexto = { tipo, objetoId, aoSalvar };
    titulo.textContent = texto;
    mensagemErro.textContent = "";
    vazio.hidden = true;
    for (const item of lista.querySelectorAll(".seletor-item")) {
        item.remove();
    }

    try {
        const todas = await listarTags();
        const marcadas = new Set((tagsAtuais ?? []).map((tag) => tag.id));

        for (const tag of todas) {
            const rotulo = document.createElement("label");
            rotulo.className = "seletor-item";

            const caixa = document.createElement("input");
            caixa.type = "checkbox";
            caixa.value = tag.id;
            caixa.checked = marcadas.has(tag.id);

            rotulo.append(caixa, criarChip(tag));

            if (tag.descricao) {
                const descricao = document.createElement("span");
                descricao.className = "seletor-descricao";
                descricao.textContent = tag.descricao;
                rotulo.append(descricao);
            }
            lista.append(rotulo);
        }

        vazio.hidden = todas.length > 0;
        botaoSalvar.disabled = todas.length === 0;
    } catch (falha) {
        if (falha.status === 401) {
            sessaoExpirada();
            return;
        }
        mensagemErro.textContent = textoDoErro(falha, "Não foi possível carregar as tags.");
        botaoSalvar.disabled = true;
    }

    dialogo.showModal();
}