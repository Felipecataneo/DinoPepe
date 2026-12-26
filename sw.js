/* DinoPepe Service Worker
 *
 * IMPORTANTE — por que não é mais "cache-first" para tudo:
 * a versão anterior respondia sempre do cache e só ia à rede se não achasse
 * nada. Resultado: depois da primeira visita o index.html ficava congelado no
 * aparelho e NENHUM deploy novo chegava no jogador. Correções eram publicadas
 * e ninguém recebia.
 *
 * Agora:
 *   - HTML (navegação): rede primeiro, cache só como reserva pra funcionar
 *     offline. O jogador sempre pega a versão mais nova quando tem internet.
 *   - Código (js/ e css/): também rede primeiro. Com cache-first o HTML novo
 *     rodaria com scripts velhos e o jogo quebraria no primeiro deploy.
 *   - Assets fixos (ícones, música): cache primeiro, com atualização em
 *     segundo plano — são grandes e raramente mudam.
 */

const VERSION = "v21";
const HTML_CACHE = `dinopepe-html-${VERSION}`;
const ASSET_CACHE = `dinopepe-assets-${VERSION}`;

// (o detector de corpo, js/lib/pose, fica de fora: são 15 MB que só entram no cache de quem usar a câmera)
// todo script novo no index.html precisa entrar aqui, ou falta offline
const CODE = [
  "./index.html",
  "./css/style.css",
  "./js/base.js",
  "./js/audio.js",
  "./js/progresso.js",
  "./js/poderes.js",
  "./js/loja.js",
  "./js/cores.js",
  "./js/temas.js",
  "./js/texturas.js",
  "./js/cenario.js",
  "./js/particulas.js",
  "./js/itens.js",
  "./js/dino.js",
  "./js/obstaculos.js",
  "./js/hud.js",
  "./js/desafio.js",
  "./js/nave.js",
  "./js/fogo.js",
  "./js/mundos.js",
  "./js/vulcao.js",
  "./js/vale.js",
  "./js/bichos3d.js",
  "./js/selva.js",
  "./js/selva3d.js",
  "./js/rio.js",
  "./js/rio3d.js",
  "./js/parque.js",
  "./js/parque3d.js",
  "./js/mapa.js",
  "./js/centro.js",
  "./js/centro3d.js",
  "./js/lib/three.js",
  "./js/corpo.js",
  "./js/corpo.worker.js",
  "./js/neve.js",
  "./js/neve3d.js",
  "./js/aviao3d.js",
  "./js/ptero3d.js",
  "./js/ceu.js",
  "./js/ceu3d.js",
  "./js/loop.js",
  "./js/controles.js",
  "./js/foto.js",
  "./js/partida.js",
  "./js/boot.js"
];

const ASSETS = [
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./fundo.mp3"
];

self.addEventListener("install", event => {
  event.waitUntil(
    Promise.all([
      caches.open(ASSET_CACHE).then(cache => cache.addAll(ASSETS)),
      // o HTML entra no cache já na instalação: antes só entrava quando uma
      // navegação passava pelo SW, então offline só funcionava da 2ª visita
      caches.open(HTML_CACHE).then(cache => cache.addAll(CODE))
    ]).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== HTML_CACHE && k !== ASSET_CACHE)
            .map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

function isHTML(request) {
  return request.mode === "navigate" ||
         request.destination === "document" ||
         (request.headers.get("accept") || "").includes("text/html");
}

function isCode(request) {
  const url = new URL(request.url);
  return url.origin === self.location.origin && /\.(js|css)$/.test(url.pathname);
}

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;

  // --- HTML e código: rede primeiro ---
  if (isHTML(req) || isCode(req)) {
    event.respondWith(
      fetch(req)
        .then(res => {
          if (!res.ok) return res;      // um 404/500 não pode virar a cópia offline
          const copy = res.clone();
          caches.open(HTML_CACHE).then(c => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || (isHTML(req) ? caches.match("./index.html") : Response.error())))
    );
    return;
  }

  // --- assets: cache primeiro, revalidando por trás ---
  event.respondWith(
    caches.match(req).then(cached => {
      const network = fetch(req)
        .then(res => {
          if (res && res.status === 200 && res.type === "basic") {
            const copy = res.clone();
            caches.open(ASSET_CACHE).then(c => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
