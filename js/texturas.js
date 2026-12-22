/* =========================================================================
   TEXTURAS PROCEDURAIS
   Montanhas, nuvens, chão e plantas são pintados UMA vez, pixel a pixel, em
   canvas fora da tela, e depois só carimbados. É o que permite rocha e terra
   com relevo sem baixar imagem nenhuma e sem pesar no celular.
   Todas as faixas emendam nas pontas (o ruído é periódico), então rolam sem
   costura visível.
   ========================================================================= */
const RUIDO_N = 256;
const RUIDO = (() => {
    const N = RUIDO_N, out = new Float32Array(N * N);
    let amp = 1, total = 0;
    for (let o = 0, cel = 4; o < 6; o++, cel *= 2) {
        const g = new Float32Array(cel * cel);
        for (let i = 0; i < g.length; i++) g[i] = hash(i * 1.37 + o * 91.7 + 3);
        const passo = N / cel;
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
            const gx = x / passo, gy = y / passo, x0 = gx | 0, y0 = gy | 0;
            let fx = gx - x0, fy = gy - y0;
            fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
            const x1 = (x0 + 1) % cel, y1 = (y0 + 1) % cel;
            const a = g[y0 * cel + x0] * (1 - fx) + g[y0 * cel + x1] * fx;
            const b = g[y1 * cel + x0] * (1 - fx) + g[y1 * cel + x1] * fx;
            out[y * N + x] += (a * (1 - fy) + b * fy) * amp;
        }
        total += amp; amp *= 0.55;
    }
    // estica o contraste para usar a faixa 0..1 inteira
    let mn = 9, mx = 0;
    for (const v of out) { if (v < mn) mn = v; if (v > mx) mx = v; }
    for (let i = 0; i < out.length; i++) out[i] = (out[i] - mn) / (mx - mn);
    return out;
})();

function ruido(u, v) {
    const N = RUIDO_N;
    u -= Math.floor(u / N) * N; v -= Math.floor(v / N) * N;
    const x0 = u | 0, y0 = v | 0, fx = u - x0, fy = v - y0;
    const x1 = (x0 + 1) & 255, y1 = (y0 + 1) & 255, a = (y0 & 255) * N, b = y1 * N, x = x0 & 255;
    return (RUIDO[a + x] * (1 - fx) + RUIDO[a + x1] * fx) * (1 - fy) + (RUIDO[b + x] * (1 - fx) + RUIDO[b + x1] * fx) * fy;
}

function novaTela(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
}
// pinta cada pixel com cor(x, y, saida) => alfa 0..1
function pintar(w, h, cor) {
    const c = novaTela(w, h), k = c.getContext('2d'), im = k.createImageData(w, h), d = im.data, s = [0, 0, 0];
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
        const a = cor(x, y, s);
        if (a <= 0) continue;
        d[i] = s[0]; d[i + 1] = s[1]; d[i + 2] = s[2]; d[i + 3] = a * 255;   // o array já limita a 0..255
    }
    k.putImageData(im, 0, 0);
    return c;
}
function mistura(s, a, b, t, luz) {
    s[0] = (a.r + (b.r - a.r) * t) * luz;
    s[1] = (a.g + (b.g - a.g) * t) * luz;
    s[2] = (a.b + (b.b - a.b) * t) * luz;
}

const texCache = {};
function textura(chave, criar) { return texCache[chave] || (texCache[chave] = criar()); }

/* ---- perfis de relevo: altura 0..1 em função de u (0..1, periódico) ---- */
const crista = v => 1 - Math.abs(2 * v - 1);
function perfilLonge(fase, u) {
    const n = (f, l) => ruido(u * 256 * f, l);
    if (fase === 2) {           // mesas do deserto: topo chapado e paredão
        const v = n(1, 20) * 0.7 + n(2, 60) * 0.3;
        const degrau = clamp((v - 0.44) * 9, 0, 1) * 0.42 + clamp((v - 0.58) * 11, 0, 1) * 0.24;
        return 0.24 + degrau + n(8, 90) * 0.05;
    }
    if (fase === 4) return 0.2 + n(1, 40) * 0.5 + n(4, 9) * 0.08;             // dunas lunares
    return 0.16 + crista(n(1, 11)) * 0.42 + crista(n(3, 47)) * 0.25 + n(8, 80) * 0.13;
}
function perfilPerto(fase, u) {
    const n = (f, l) => ruido(u * 256 * f, l);
    if (fase === 5) {           // prédios do ciberespaço
        const bloco = Math.floor(u * 40), jan = hash(bloco * 3.1 + 7);
        return 0.22 + jan * jan * 0.74;
    }
    let h = 0.28 + n(1, 130) * 0.42 + n(3, 170) * 0.12;
    if (fase === 3) {           // linha de pinheiros
        const t = u * 64, i = Math.floor(t), f = Math.abs(t - i - 0.5) * 2;
        h += (1 - f) * (0.14 + hash(i % 64 * 5.3) * 0.22);
    } else if (fase === 1) h += Math.abs(Math.sin(u * Math.PI * 90)) * 0.02 + n(24, 33) * 0.05;
    else if (fase === 7) {      // copas da mata, com umas árvores mais altas
        const t = u * 46, i = Math.floor(t), f = t - i;
        h += Math.sqrt(Math.max(0, 1 - Math.pow(f * 2 - 1, 2))) * (0.07 + hash(i % 46 * 7.7) * 0.13);
    } else if (fase === 6) h = 0.2 + crista(n(2, 130)) * 0.45 + crista(n(5, 77)) * 0.26;
    return h;
}

function relevo(fase, longe) {
    return textura(`relevo${fase}${longe}`, () => {
        const W = 1024, H = longe ? 320 : 220, t = THEMES[fase];
        const base = hexToRgb(longe ? t.far : t.mid), nev = hexToRgb(t.horizon), sol = hexToRgb(t.sunColor);
        const topo = new Float32Array(W);
        for (let x = 0; x < W; x++) topo[x] = H - (longe ? perfilLonge(fase, x / W) : perfilPerto(fase, x / W)) * H;
        const lado = t.sunX < 0.5 ? 1 : -1;     // de que lado bate a luz
        const cidade = fase === 5 && !longe;
        return pintar(W, H, (x, y, s) => {
            const d = y - topo[x];
            if (d < -1) return 0;
            const incl = (topo[(x + 26) % W] - topo[(x + W - 26) % W]) / 52;
            // relevo da rocha: diferença do ruído na direção da luz
            const e = longe ? 1 : 1.5;
            // amostra larga = planos de rocha; amostra curta = só um grão leve
            const u = x * e * 0.5, v = y * e * 0.62 + (longe ? 0 : 90), q = longe ? 5 : 4;
            const luz = (ruido(u + q * lado, v + q) - ruido(u - q * lado, v - q)) * 0.62 + (ruido(x * 2, y * 2) - 0.5) * 0.05;
            let l = 0.92 + (cidade ? 0 : luz * (fase === 7 && !longe ? 1.9 : fase === 1 && !longe ? 0.8 : fase === 6 ? 2 : 1.35) + clamp(incl * lado, -1, 1) * -0.34 * Math.exp(-d / 60));
            const nevoa = (longe ? 0.12 + Math.pow(y / H, 1.6) * 0.88 : Math.pow(y / H, 2.2)) * t.fog;
            mistura(s, base, nev, nevoa, 1);
            l = clamp(l, 0.45, 1.5);
            s[0] *= l; s[1] *= l; s[2] *= l;
            if (longe && (fase === 1 || fase === 3)) {      // neve só nos picos, com borda irregular
                const neve = clamp((H * 0.44 - y + (ruido(x * 2, y) - 0.5) * 70) / 14, 0, 1) * (fase === 1 ? 0.8 : 0.3);
                const b = clamp(0.95 + luz * 1.6, 0.7, 1.1);
                s[0] += (246 * b - s[0]) * neve; s[1] += (250 * b - s[1]) * neve; s[2] += (255 * b - s[2]) * neve;
            }
            if (fase === 7 && longe) {                      // cachoeiras escorrendo das serras
                for (const cx of [0.23, 0.71]) {
                    const px = (x / W - cx) * W + (ruido(y * 0.7, cx * 99) - 0.5) * 8, a = clamp(1 - Math.abs(px) / 5, 0, 1) * clamp(d / 30, 0, 1) * 0.85;
                    s[0] += (240 - s[0]) * a; s[1] += (252 - s[1]) * a; s[2] += (255 - s[2]) * a;
                }
            }
            if (fase === 2) {                               // estratos horizontais
                const f = Math.sin(y * 0.33 + ruido(x, y * 0.5) * 7) * 0.07 + 1;
                s[0] *= f; s[1] *= f; s[2] *= f;
            }
            if (cidade && d > 5) {                          // janelas acesas
                const jx = Math.floor(x / 5), jy = Math.floor(y / 7);
                if (x % 5 > 1 && y % 7 > 3 && hash(jx * 7.7 + jy * 13.1) > 0.72) {
                    const c = hash(jx + jy * 3.3) > 0.5 ? [126, 240, 255] : [255, 90, 200];
                    for (let i = 0; i < 3; i++) s[i] += (c[i] - s[i]) * 0.6;
                }
            }
            // contorno iluminado pelo sol
            const fio = clamp(1 - Math.abs(d - 1) / 2.4, 0, 1) * (cidade ? 0.5 : 0.35);
            s[0] += (sol.r - s[0]) * fio; s[1] += (sol.g - s[1]) * fio; s[2] += (sol.b - s[2]) * fio;
            return clamp(d + 1, 0, 1);
        });
    });
}

/* ---- nuvens: ruído recortado por uma elipse, com base sombreada ---- */
function nuvem(fase, i) {
    return textura(`nuvem${fase}${i}`, () => {
        const W = 256, H = 120, t = THEMES[fase], cl = hexToRgb(lerpColor('#ffffff', t.sunColor, 0.5)), sm = hexToRgb(fase === 1 ? '#a9bfd2' : t.skyBottom);
        if (fase === 6) { cl.r = 122; cl.g = 74; cl.b = 66; sm.r = 34; sm.g = 22; sm.b = 28; }
        const oy = 40 + i * 71;
        const dens = (x, y) => {
            const dx = (x - W / 2) / (W * 0.47), dy = (y - H * 0.58) / (H * (y > H * 0.58 ? 0.26 : 0.52));
            return ruido(x * 0.8 + i * 90, y * 1.1 + oy) * 0.95 + 0.42 - (dx * dx + dy * dy) * 0.95;
        };
        return pintar(W, H, (x, y, s) => {
            const a = clamp((dens(x, y) - 0.34) * 3.2, 0, 1);
            if (!a) return 0;
            const l = clamp(0.62 + (dens(x, y) - dens(x - 5, y - 9)) * 1.6 - (y / H - 0.5) * 0.7, 0, 1);
            mistura(s, sm, cl, l, 1);
            return a * a * (3 - 2 * a);
        });
    });
}

/* ---- chão: 512 px lógicos de largura, pintado em 2x ----
   ACIMA é a folga para a grama passar da linha do chão. */
const CHAO_W = 512, CHAO_H = 150, CHAO_ACIMA = 14;
function chaoTex(fase) {
    return textura('chao' + fase, () => {
        const E = 2, W = CHAO_W * E, H = CHAO_H * E, A = CHAO_ACIMA * E, t = THEMES[fase];
        const sup = hexToRgb(t.ground), terra = hexToRgb(t.soil), k0 = { r: 0, g: 0, b: 0 };
        const c = pintar(W, H, (x, y, s) => {
            const d = y - A;
            if (d < 0) return 0;
            const u = x / 4, n = ruido(u, d / 4), fino = ruido(x, d);
            const borda = 20 + ruido(x / 2, 7) * 30;                       // fundo irregular da grama
            const m = clamp((d - borda) / 7, 0, 1);
            const luz = 0.86 + (ruido(x + 2, d + 2) - ruido(x - 2, d - 2)) * 2.2 + (n - 0.5) * 0.35;
            mistura(s, sup, terra, m, luz);
            if (m < 1) { const b = 1 + Math.max(0, 1 - d / 9) * 0.35; s[0] *= b; s[1] *= b; s[2] *= b; }
            else if (d - borda < 16) { const b = 0.72 + (d - borda) / 57; s[0] *= b; s[1] *= b; s[2] *= b; }
            if (fino > 0.8 && m >= 1) { s[0] *= 1.25; s[1] *= 1.25; s[2] *= 1.25; }
            mistura(s, { r: s[0], g: s[1], b: s[2] }, k0, clamp(d / (H - A), 0, 1) * 0.55, 1);
            return 1;
        });
        const k = c.getContext('2d');
        const repete = (x, f) => { [-W, 0, W].forEach(o => { if (x + o > -60 && x + o < W + 60) { k.save(); k.translate(x + o, 0); f(); k.restore(); } }); };
        // pedras enterradas, com luz em cima e sombra embaixo
        for (let i = 0; i < 34; i++) {
            const r = 4 + hash(i * 3.3) * 11, y = A + 56 + hash(i * 7.1) * (H - A - 80), a = hash(i) * 3;
            repete(hash(i * 11.9) * W, () => {
                k.translate(0, y); k.rotate(a * 0.3 - 0.4);
                k.fillStyle = 'rgba(0,0,0,0.35)'; k.beginPath(); k.ellipse(1, 3, r * 1.1, r * 0.75, 0, 0, 7); k.fill();
                const g = k.createLinearGradient(0, -r, 0, r);
                g.addColorStop(0, shadeColor(t.soil, 34)); g.addColorStop(1, shadeColor(t.soil, -10));
                k.fillStyle = g; k.beginPath(); k.ellipse(0, 0, r, r * 0.68, 0, 0, 7); k.fill();
            });
        }
        k.lineCap = 'round';
        if (fase === 1 || fase === 3 || fase === 7) {
            for (let i = 0; i < 520; i++) {
                const h = 6 + hash(i * 2.7) * (hash(i * 9.1) > 0.9 ? 21 : 13), dx = (hash(i * 5.3) - 0.5) * 11, y = A + 3 + hash(i * 1.9) * 9;
                repete(hash(i * 13.7) * W, () => {
                    k.strokeStyle = shadeColor(t.ground, Math.round(hash(i * 4.1) * 44 - 24)); k.lineWidth = 2.2;
                    k.beginPath(); k.moveTo(0, y); k.quadraticCurveTo(0, y - h * 0.6, dx, y - h); k.stroke();
                });
            }
            if (fase === 1) for (let i = 0; i < 16; i++) repete(hash(i * 17.3) * W, () => {   // florzinhas
                const y = A - 5 - hash(i) * 8;
                k.fillStyle = ['#fff', '#ffe066', '#ff9ec4'][i % 3];
                for (let q = 0; q < 5; q++) { k.beginPath(); k.arc(Math.cos(q * 1.257) * 3, y + Math.sin(q * 1.257) * 3, 2.1, 0, 7); k.fill(); }
                k.fillStyle = '#e8a200'; k.beginPath(); k.arc(0, y, 1.8, 0, 7); k.fill();
            });
        } else {
            for (let i = 0; i < 60; i++) repete(hash(i * 13.7) * W, () => {     // pedriscos na superfície
                const r = 2 + hash(i * 3.1) * 4;
                k.fillStyle = shadeColor(t.ground, Math.round(hash(i * 4.1) * 40 - 26));
                k.beginPath(); k.ellipse(0, A + 1, r * 1.5, r, 0, Math.PI, 0); k.fill();
            });
        }
        if (fase === 5) { k.fillStyle = '#3fd8ff'; k.fillRect(0, A, W, 3); for (let x = 0; x < W; x += 64) { k.globalAlpha = 0.35; k.fillRect(x, A, 2, H); } k.globalAlpha = 1; }
        if (fase === 6) for (let i = 0; i < 15; i++) repete(hash(i * 21.1) * W, () => {        // veios de magma
            let x = 0, y = A + 26 + hash(i * 3) * 60;
            k.beginPath(); k.moveTo(x, y);
            for (let q = 0; q < 5; q++) { x += 8 + hash(i * 7 + q) * 15; y += (hash(i * 5 + q * 3) - 0.45) * 32; k.lineTo(x, y); }
            k.strokeStyle = 'rgba(255,80,10,0.28)'; k.lineWidth = 9; k.stroke();
            k.strokeStyle = '#ff9a2e'; k.lineWidth = 2; k.stroke();
        });
        return c;
    });
}
// carimba o chão entre x0 e x1 (tela); mundo = posição da textura
function desenharChao(fase, x0, x1, y, mundo, altura) {
    const tex = chaoTex(fase), E = 2;
    const alt = Math.min(CHAO_H, (altura || CHAO_H) + CHAO_ACIMA);
    let x = x0, u = ((mundo % CHAO_W) + CHAO_W) % CHAO_W;
    while (x < x1) {
        const w = Math.min(CHAO_W - u, x1 - x);
        if (w <= 0) break;
        ctx.drawImage(tex, u * E, 0, w * E, alt * E, x, y - CHAO_ACIMA, w + 0.6, alt);
        x += w; u = 0;
    }
}

/* ---- plantas e pedras do primeiro plano: muitas pinceladas pequenas,
   das escuras (fundo) para as claras (lado do sol) ---- */
const PINTADOS = { tree: [64, 74], bush: [50, 32], pine: [46, 74], rock: [48, 32], moonrock: [48, 32], lavarock: [54, 44], samambaia: [60, 36], palmeira: [84, 108] };
function propTex(kind, fase) {
    return textura(`prop${kind}${fase}`, () => {
        const E = 3, [w, h] = PINTADOS[kind], c = novaTela(w * E, h * E), k = c.getContext('2d');
        k.scale(E, E); k.translate(w / 2, h);
        const cor = THEMES[fase].near, r = i => hash(i * 3.71 + w), tau = 7;
        if (kind === 'tree' || kind === 'bush') {
            const arv = kind === 'tree', cy = arv ? -48 : -12, rx = arv ? 24 : 19, ry = arv ? 20 : 11;
            if (arv) {
                const g = k.createLinearGradient(-5, 0, 5, 0); g.addColorStop(0, '#8a6844'); g.addColorStop(1, '#3f2d1d');
                k.fillStyle = g; k.beginPath(); k.moveTo(-6, 0); k.quadraticCurveTo(-3, -14, -4, -36); k.lineTo(4, -36); k.quadraticCurveTo(3, -12, 7, 0); k.fill();
            }
            for (let i = 0; i < 260; i++) {
                const a = r(i) * tau, d = Math.sqrt(r(i + 500)), x = Math.cos(a) * d * rx, y = cy + Math.sin(a) * d * ry;
                const luz = clamp((-(x / rx) * 0.45 - (y - cy) / ry * 0.65) * 26 + i / 260 * 26 - 16, -34, 38);
                k.fillStyle = shadeColor(cor, Math.round(luz));
                k.beginPath(); k.ellipse(x, y, 2 + r(i + 90) * 2.6, 1.5 + r(i + 40) * 1.5, r(i + 7) * 3, 0, tau); k.fill();
            }
        } else if (kind === 'samambaia' || kind === 'palmeira') {
            const palma = kind === 'palmeira', oy = palma ? -80 : -3;
            if (palma) for (let i = 0; i < 20; i++) {           // tronco em anéis, levemente curvo
                const t = i / 19, x = Math.sin(t * 1.5) * 7;
                k.fillStyle = shadeColor('#7a5c3a', Math.round((i % 2) * 14 - t * 6)); k.beginPath(); k.ellipse(x - 7, -t * 80, 5.2 - t * 2, 3.2, 0, 0, tau); k.fill();
            }
            const n = palma ? 11 : 9;
            for (let q = 0; q < n; q++) {                        // folhas em arco, com folíolos
                const a = palma ? -Math.PI * 1.12 + q / (n - 1) * Math.PI * 1.24 : -Math.PI * 0.94 + q / (n - 1) * Math.PI * 0.88, L = palma ? 34 + r(q) * 7 : 22 + r(q) * 9;
                for (let i = 0; i < 18; i++) {
                    const t = i / 17, x = Math.cos(a) * L * t, y = oy + Math.sin(a) * L * t * 0.8 + t * t * (palma ? 24 : 12), c2 = (1 - Math.abs(t - 0.4)) * (palma ? 9 : 6);
                    k.strokeStyle = shadeColor(cor, Math.round(q % 2 * 20 - 8 + t * 18 - Math.cos(a) * 8)); k.lineWidth = 1.7;
                    k.beginPath(); k.moveTo(x - 3, y + c2); k.lineTo(x, y); k.lineTo(x + 3, y + c2 * 0.9); k.stroke();
                }
            }
        } else if (kind === 'pine') {
            k.fillStyle = '#2a1d18'; k.fillRect(-2.5, -14, 5, 14);
            for (let i = 0; i < 420; i++) {
                const t = i / 420, y = -72 + t * 62, dente = 0.62 + ((t * 7) % 1) * 0.5, larg = (2 + t * 19) * dente, x = (r(i) * 2 - 1) * larg;
                k.strokeStyle = shadeColor(cor, Math.round(-12 + r(i + 9) * 22 - x / larg * 12)); k.lineWidth = 1.5;
                k.beginPath(); k.moveTo(x, y); k.lineTo(x + Math.sign(x) * 3, y + 5); k.stroke();
            }
        } else {
            const pts = []; for (let i = 0; i <= 9; i++) { const a = Math.PI + i / 9 * Math.PI; pts.push([Math.cos(a) * (w / 2 - 2) * (0.85 + r(i) * 0.15), Math.sin(a) * (h - 4) * (0.7 + r(i + 20) * 0.3)]); }
            const traco = () => { k.beginPath(); pts.forEach((p, i) => i ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], 0)); k.closePath(); };
            const g = k.createLinearGradient(-w / 3, -h, w / 3, 0);
            g.addColorStop(0, shadeColor(cor, 28)); g.addColorStop(0.5, cor); g.addColorStop(1, shadeColor(cor, -26));
            traco(); k.fillStyle = g; k.fill(); k.save(); traco(); k.clip();
            for (let i = 0; i < 90; i++) { k.fillStyle = r(i) > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.12)'; k.beginPath(); k.ellipse((r(i + 3) - 0.5) * w, -r(i + 5) * h, 1 + r(i + 8) * 5, 1 + r(i + 2) * 2, r(i) * 3, 0, tau); k.fill(); }
            if (kind === 'lavarock') {
                k.beginPath(); k.moveTo(-15, 0); k.lineTo(-9, -12); k.lineTo(-12, -20); k.moveTo(-9, -12); k.lineTo(3, -18); k.lineTo(8, -30); k.moveTo(3, -18); k.lineTo(13, -8);
                k.strokeStyle = 'rgba(255,70,0,0.4)'; k.lineWidth = 5; k.stroke(); k.strokeStyle = '#ffb04a'; k.lineWidth = 1.3; k.stroke();
            }
            k.restore();
        }
        return c;
    });
}

/* ---- primeiríssimo plano desfocado: desenhado minúsculo e esticado, porque
   ctx.filter = blur() não existe em todos os iPhones ---- */
function frenteTex(fase) {
    return textura('frente' + fase, () => {
        const W = 128, H = 20, c = novaTela(W, H), k = c.getContext('2d');
        k.fillStyle = shadeColor(THEMES[fase].near, -34); k.strokeStyle = k.fillStyle;
        for (let i = 0; i < 6; i++) {
            const x = 10 + i * 21 + hash(i * 3) * 8, folha = fase === 1 || fase === 3 || fase === 7;
            if (folha) for (let q = 0; q < 6; q++) {
                k.lineWidth = 1.8; k.beginPath(); k.moveTo(x, H);
                k.quadraticCurveTo(x + (q - 2.5) * 1.4, H - 8, x + (q - 2.5) * 3.4, H - 8 - hash(i * 9 + q) * 9); k.stroke();
            } else { k.beginPath(); k.ellipse(x, H, 5 + hash(i) * 5, 4 + hash(i * 7) * 8, 0, 0, 7); k.fill(); }
        }
        return c;
    });
}

/* ---- raios de sol ---- */
function raiosTex() {
    return textura('raios', () => pintar(256, 256, (x, y, s) => {
        const dx = x - 128, dy = y - 128, d = Math.hypot(dx, dy) / 128;
        if (d >= 1) return 0;
        const a = Math.atan2(dy, dx) / (Math.PI * 2) + 0.5;
        const f = Math.pow(ruido(a * 256, 5) * 0.6 + ruido(a * 512, 90) * 0.5, 3);
        s[0] = 255; s[1] = 246; s[2] = 214;
        return f * Math.pow(1 - d, 1.4) * 0.9;
    }));
}

// deixa as próximas fases prontas aos poucos, para a troca não engasgar
function preaquecer(fases) {
    const fila = [];
    fases.forEach(f => {
        fila.push(() => relevo(f, true), () => relevo(f, false), () => chaoTex(f), () => { nuvem(f, 0); nuvem(f, 1); nuvem(f, 2); },
            () => { frenteTex(f); THEMES[f].props.forEach(p => { if (PINTADOS[p]) propTex(p, f); });
                if (f === 6) { propTex('lavarock', 6); coneTex(); }
                if (f === 7) { propTex('rock', 2); folhagemTex(); } });
    });
    const passo = () => { const t = fila.shift(); if (!t) return; t(); setTimeout(passo, 60); };
    setTimeout(passo, 300);
}
