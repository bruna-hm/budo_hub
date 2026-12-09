import { chamarApi } from "./cliente.js";

export async function listarTags() {
    return await chamarApi("/tags/");
}

export async function criarTag(dados) {
    return await chamarApi("/tags/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dados),
    });
}

export async function editarTag(id, campos) {
    return await chamarApi(`/tags/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(campos),
    });
}

export async function excluirTag(id) {
    return await chamarApi(`/tags/${id}`, { method: "DELETE" });
}

export async function definirTagsDoObjeto(tipo, objetoId, tagIds) {
    return await chamarApi(`/tags/objetos/${tipo}/${objetoId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tag_ids: tagIds }),
    });
}