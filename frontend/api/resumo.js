import { chamarApi } from "./cliente.js";

export async function buscarResumo(ano) {
    return await chamarApi(`/resumo/?ano=${ano}`);
}