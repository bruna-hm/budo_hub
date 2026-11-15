const CHAVE_TOKEN = "token";

export function salvarToken(token) {
    localStorage.setItem(CHAVE_TOKEN, token);
}

export function lerToken() {
    return localStorage.getItem(CHAVE_TOKEN);
}

export function apagarToken() {
    localStorage.removeItem(CHAVE_TOKEN);
}