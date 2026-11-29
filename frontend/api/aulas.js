import { chamarApi } from "./cliente.js";

export async function listarAulas() {
    return await chamarApi("/aulas/");
}

export async function buscarAula(id) {
    return await chamarApi(`/aulas/${id}`);
}

export async function cadastrarAula(dados) {
    return await chamarApi("/aulas/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dados),
    });
}

export async function editarAula(id, campos) {
    return await chamarApi(`/aulas/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(campos),
    });
}

export async function excluirAula(id) {
    return await chamarApi(`/aulas/${id}`, { method: "DELETE" });
}

export async function definirAlunosDaAula(id, alunoIds) {
    return await chamarApi(`/aulas/${id}/alunos`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aluno_ids: alunoIds }),
    });
}