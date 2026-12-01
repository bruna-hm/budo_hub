import { chamarApi } from "./cliente.js";

export async function listarAlunos() {
    return await chamarApi("/alunos/");
}

export async function buscarAluno(id) {
    return await chamarApi(`/alunos/${id}`);
}

export async function cadastrarAluno(nome, contato) {
    return await chamarApi("/alunos/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome, contato }),
    });
}

export async function editarAluno(id, campos) {
    return await chamarApi(`/alunos/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(campos),
    });
}

export async function excluirAluno(id) {
    return await chamarApi(`/alunos/${id}`, { method: "DELETE" });
}