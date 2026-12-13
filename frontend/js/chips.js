const COR_PADRAO = "#64748B";

function corValida(cor) {
    return typeof cor === "string" && /^#[0-9a-fA-F]{6}$/.test(cor);
}

export function criarChip(tag) {
    const chip = document.createElement("span");
    chip.className = "tag";
    chip.textContent = tag.nome;
    chip.style.setProperty("--cor-tag", corValida(tag.cor) ? tag.cor : COR_PADRAO);
    if (tag.descricao) {
        chip.title = tag.descricao;
    }
    return chip;
}

export function criarListaChips(tags) {
    const caixa = document.createElement("div");
    caixa.className = "tags";
    for (const tag of tags) {
        caixa.append(criarChip(tag));
    }
    return caixa;
}

export function mostrarTags(elemento, tags, textoVazio = "—") {
    elemento.replaceChildren();
    if (!tags || tags.length === 0) {
        elemento.textContent = textoVazio;
        elemento.classList.toggle("vazio", textoVazio !== "");
        return;
    }
    elemento.classList.remove("vazio");
    elemento.append(criarListaChips(tags));
}