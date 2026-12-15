function registrar() {
    navigator.serviceWorker
        .register(new URL("../sw.js", import.meta.url).href)
        .catch(() => { });
}

if ("serviceWorker" in navigator) {
    if (document.readyState === "complete") {
        registrar();
    } else {
        window.addEventListener("load", registrar);
    }
}