import { chamarApi } from "./cliente.js";

export async function login(email, senha) {
    const corpo = new URLSearchParams({
        username: email,
        password: senha,
    });

    const dados = await chamarApi("/auth/login", {
        method: "POST",
        body: corpo,
    });
    return dados.access_token;
}

export async function cadastrar(email, senha) {
    return await chamarApi("/auth/cadastrar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, senha }),
    });
}

export async function loginComGoogle(credential) {
    const dados = await chamarApi("/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential }),
    });
    return dados.access_token;
}

export async function esqueciSenha(email) {
    return await chamarApi("/auth/esqueci-senha", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
    });
}

export async function redefinirSenha(token, novaSenha) {
    return await chamarApi("/auth/redefinir-senha", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, nova_senha: novaSenha }),
    });
}

export async function buscarPerfil() {
    return await chamarApi("/auth/me");
}

export async function editarPerfil(campos) {
    return await chamarApi("/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(campos),
    });
}

export async function trocarSenha(senhaAtual, novaSenha) {
    return await chamarApi("/auth/senha", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senha_atual: senhaAtual, nova_senha: novaSenha }),
    });
}