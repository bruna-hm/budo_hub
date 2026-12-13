import { chamarApi } from "./cliente.js";

export async function listarNotas() {
    return await chamarApi("/notas/");
}

export async function criarNota(texto) {
    return await chamarApi("/notas/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texto }),
    });
}

export async function excluirNota(id) {
    return await chamarApi(`/notas/${id}`, { method: "DELETE" });
}