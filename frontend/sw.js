const CACHE = "budohub-v1";

const PRE_CACHE = [
    "./html/offline.html",
    "./css/base.css",
    "./css/login.css",
    "./img/logo.png",
    "./img/icon-192.png",
    "./manifest.json",
];

self.addEventListener("install", (evento) => {
    evento.waitUntil(
        caches
            .open(CACHE)
            .then((cache) => Promise.allSettled(PRE_CACHE.map((url) => cache.add(url))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", (evento) => {
    evento.waitUntil(
        caches
            .keys()
            .then((nomes) =>
                Promise.all(
                    nomes
                        .filter((nome) => nome.startsWith("budohub-") && nome !== CACHE)
                        .map((nome) => caches.delete(nome))
                )
            )
            .then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", (evento) => {
    const requisicao = evento.request;
    if (requisicao.method !== "GET") {
        return;
    }

    const url = new URL(requisicao.url);
    if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) {
        return;
    }

    evento.respondWith(
        fetch(requisicao, { cache: "no-cache" })
            .then((resposta) => {
                if (resposta.ok && resposta.type === "basic") {
                    const copia = resposta.clone();
                    caches.open(CACHE).then((cache) => cache.put(requisicao, copia));
                }
                return resposta;
            })
            .catch(async () => {
                const guardada = await caches.match(requisicao);
                if (guardada) {
                    return guardada;
                }
                if (requisicao.mode === "navigate") {
                    const offline = await caches.match("./html/offline.html");
                    if (offline) {
                        return offline;
                    }
                }
                return Response.error();
            })
    );
});