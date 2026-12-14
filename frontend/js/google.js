import { GOOGLE_CLIENT_ID } from "./config.js";
import { loginComGoogle } from "../api/auth.js";

const URL_GOOGLE = "https://accounts.google.com/gsi/client";

function carregarScript() {
    return new Promise((resolve, reject) => {
        if (window.google?.accounts?.id) {
            resolve();
            return;
        }
        const script = document.createElement("script");
        script.src = URL_GOOGLE;
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error("Falha ao carregar o Google"));
        document.head.append(script);
    });
}

export async function prepararBotaoGoogle({ bloco, container, texto, aoEntrar, aoErro }) {
    if (!GOOGLE_CLIENT_ID) {
        return;
    }

    try {
        await carregarScript();
    } catch {
        return;
    }

    window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async ({ credential }) => {
            try {
                aoEntrar(await loginComGoogle(credential));
            } catch (erro) {
                aoErro(erro);
            }
        },
    });

    bloco.hidden = false;
    const largura = Math.min(280, Math.max(200, bloco.clientWidth));
    window.google.accounts.id.renderButton(container, {
        theme: "outline",
        size: "large",
        text: texto,
        locale: "pt-BR",
        width: largura,
    });
}