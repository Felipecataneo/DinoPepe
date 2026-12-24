/* Detector de corpo, fora da linha principal: a conta não segura o jogo.
   Recebe um quadro da câmera e devolve os pontos do corpo. Tudo roda no aparelho. */
// trava de rede: daqui só se busca arquivo do próprio site, e nada é enviado
const buscar = self.fetch.bind(self);
self.fetch = (u, o) => {
    const url = new URL(u && u.url || u, self.location.href);
    if (url.origin !== self.location.origin || (o && o.method && o.method !== 'GET')) return Promise.reject(new Error('rede bloqueada'));
    return buscar(u, o);
};
self.XMLHttpRequest = self.WebSocket = undefined;
if (self.navigator && self.navigator.sendBeacon) self.navigator.sendBeacon = () => false;
importScripts('lib/pose/pose.js');

let det = null;
self.onmessage = async e => {
    const m = e.data;
    if (m.abrir) {
        const base = new URL('lib/pose/', self.location.href).href;
        try {
            const arq = { wasmLoaderPath: base + 'vision_wasm_internal.js', wasmBinaryPath: base + 'vision_wasm_internal.wasm' };
            det = await POSE.PoseLandmarker.createFromOptions(arq, { baseOptions: { modelAssetPath: base + 'pose_landmarker_lite.task', delegate: 'CPU' }, runningMode: 'VIDEO', numPoses: 1 });
            // a primeira conta é lenta: faz agora, com um quadro vazio
            det.detectForVideo(new ImageData(192, 256), 1);
            postMessage({ pronto: true });
        } catch (err) { postMessage({ erro: String(err && err.message || err) }); }
        return;
    }
    if (!det) return;
    const t0 = performance.now();
    let p = null;
    try { const r = det.detectForVideo(m.img, m.t); p = r.landmarks[0] || null; } catch (err) { postMessage({ erro: String(err && err.message || err) }); return; }
    if (m.img.close) m.img.close();
    // só os pontos usados: nariz, ombros, punhos e quadril
    postMessage({ pts: p && [0, 11, 12, 15, 16, 23, 24].map(i => [p[i].x, p[i].y, p[i].visibility]), t: m.t, ms: performance.now() - t0 });
};
