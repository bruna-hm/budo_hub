let dialogo = null;
let titulo;
let texto;
let botaoConfirmar;
let botaoCancelar;
let resolver = null;

function criarDialogo() {
    dialogo = document.createElement("dialog");
    dialogo.className = "dialogo-confirmacao";
    dialogo.setAttribute("role", "alertdialog");
    dialogo.setAttribute("aria-labelledby", "confirmacao-titulo");
    dialogo.setAttribute("aria-describedby", "confirmacao-texto");
    dialogo.innerHTML = `
    <h2 id="confirmacao-titulo"></h2>
    <p id="confirmacao-texto"></p>
    <div class="modal-botoes">
      <button type="button" class="botao-secundario" data-acao="cancelar">Cancelar</button>
      <button type="button" class="botao-perigo" data-acao="confirmar"></button>
    </div>
  `;
    document.body.append(dialogo);

    titulo = dialogo.querySelector("h2");
    texto = dialogo.querySelector("p");
    botaoConfirmar = dialogo.querySelector('[data-acao="confirmar"]');
    botaoCancelar = dialogo.querySelector('[data-acao="cancelar"]');

    botaoConfirmar.addEventListener("click", () => dialogo.close("sim"));
    botaoCancelar.addEventListener("click", () => dialogo.close("nao"));
    dialogo.addEventListener("close", () => {
        if (resolver) {
            resolver(dialogo.returnValue === "sim");
            resolver = null;
        }
    });
}

export function confirmar({ titulo: textoTitulo, mensagem, textoConfirmar = "Excluir" }) {
    if (!dialogo) {
        criarDialogo();
    }

    titulo.textContent = textoTitulo;
    texto.textContent = mensagem;
    botaoConfirmar.textContent = textoConfirmar;

    return new Promise((resolve) => {
        resolver = resolve;
        dialogo.returnValue = "";
        dialogo.showModal();
        botaoCancelar.focus();
    });
}