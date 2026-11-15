import { chamarApi } from "./cliente.js";

export async function login(email, senha) {
    const corpo = new URLSearchParams({ 
        username: email, 
        password: senha 
    })

    const response = await chamarApi("/auth/login", { 
        method: "POST", 
        body: corpo,
    });
    return response.access_token;
}
