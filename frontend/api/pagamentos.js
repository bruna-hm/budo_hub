import { chamarApi } from "./cliente.js";

export async function listarPagamentos(alunoId) {
    return await chamarApi(`/pagamentos/?aluno_id=${alunoId}`);
}

export async function cadastrarPagamento(dados) {
    return await chamarApi("/pagamentos/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dados),
    });
}

export async function excluirPagamento(id) {
    return await chamarApi(`/pagamentos/${id}`, { method: "DELETE" });
}