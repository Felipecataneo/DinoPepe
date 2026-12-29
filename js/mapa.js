/* =========================================================================
   MAPA DA ILHA — o menu das fases
   A ilha é um relevo de verdade: um mapa de alturas pintado uma vez, de trás
   para a frente, com sol, sombra e mata. Fica guardado num canvas; os pinos e
   a fumaça são HTML por cima. Todas as fases ficam sempre abertas.

   Fase nova: uma linha em MAPA_FASES com a posição (0 a 1) no mapa em pé e no
   deitado. As que têm acidente próprio (vulcão, pico…) usam MAPA_FORMAS.
   ========================================================================= */
const MAPA_FASES = {            // em pé [x, y], deitado [x, y]
    vulcao: { nome: 'Vulcão',         cor: '#c8431b', a: [0.25, 0.37], b: [0.13, 0.56] },
    vale:   { nome: 'Vale',           cor: '#5f8f2e', a: [0.21, 0.605], b: [0.28, 0.75] },
    selva:  { nome: 'Selva Real',     cor: '#1f6b3a', a: [0.36, 0.845], b: [0.44, 0.45] },
    parque: { nome: 'Parque Perdido', cor: '#b5652a', a: [0.75, 0.795], b: [0.58, 0.75] },
    centro: { nome: 'Centro',         cor: '#2f6076', a: [0.77, 0.555], b: [0.73, 0.56] },
    neve:   { nome: 'Pico Gelado',    cor: '#3b86bd', a: [0.70, 0.35], b: [0.875, 0.62] },
    ceu:    { nome: 'Céu Perdido',    cor: '#c9621e', a: [0.475, 0.2], b: [0.6, 0.27] }
};
const MAPA_FORMAS = {
    a: { w: 640, h: 800, topo: 90, fogo: [0.24, 0.2], pico: [0.72, 0.185], rio: 0.6 },
    b: { w: 1320, h: 600, topo: 70, fogo: [0.14, 0.32], pico: [0.85, 0.33], rio: 0.66 }
};
const mp = { feito: {}, forma: '', sel: '', dificil: false };

const mapaForma = () => window.innerWidth >= 700 ? 'b' : 'a';
const mapaSuave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ---------------- a ilha ---------------- */
async function mapaPintar(qual) {
    // em fatias de uns 12 ms, e parada enquanto alguém joga: nem o menu nem a partida sentem
    let t0 = performance.now(); const folga = async () => { if (performance.now() - t0 < 12) return; do await new Promise(r => setTimeout(r, gameStarted || sel.carregando ? 400 : 0)); while (gameStarted || sel.carregando); t0 = performance.now(); };
    const F = MAPA_FORMAS[qual], { w, h: H, topo } = F, N = w * H, D = 1.55;       // D: quanto a profundidade é achatada
    const cv = document.createElement('canvas'); cv.width = w; cv.height = H;
    const k = cv.getContext('2d'), img = k.createImageData(w, H), px = img.data, S = 1 / 640;
    const n1 = fbmT(5, 5, 301), n2 = fbmT(14, 4, 320), n3 = fbmT(48, 2, 340), P = id => MAPA_FASES[id][qual];
    const yDe = v => topo + v * (H - topo);
    const alt = new Float32Array(N), bio = new Uint8Array(N), luz = new Float32Array(N);

    // copas das árvores num azulejo que se repete
    const T = 256, C = 11, G = Math.round(T / C), q = T / G, copa = new Float32Array(T * T), tom = new Float32Array(T * T);
    for (let y = 0; y < T; y++, await folga()) for (let x = 0; x < T; x++) {
        const cx = Math.floor(x / q), cy = Math.floor(y / q); let m = 0, t = 0.5;
        for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
            const a = (cx + i + G) % G, b = (cy + j + G) % G, s = a * 13.1 + b * 71.7, R = q * (0.55 + hash(s) * 0.35);
            const dx = (cx + i + 0.2 + hash(s + 5) * 0.6) * q - x, dy = (cy + j + 0.2 + hash(s + 9) * 0.6) * q - y, d = (dx * dx + dy * dy) / (R * R);
            if (d < 1) { const o = Math.sqrt(1 - d) * (0.6 + hash(s + 3) * 0.6); if (o > m) { m = o; t = hash(s + 17); } }
        }
        copa[y * T + x] = m; tom[y * T + x] = t;
    }
    // relevo e tipo de chão: 1 mar 2 areia 3 mata 4 campo 5 clareira 6 rocha do vulcão 7 lava 8 pedra 9 neve 10 rio
    const pV = [F.fogo[0] * w, yDe(F.fogo[1])], pG = [F.pico[0] * w, yDe(F.pico[1])], vale = P('vale'), parque = P('parque'), centro = P('centro');
    const dist = (x, y, p) => Math.hypot(x - p[0] * w, (y - yDe(p[1])) * D);
    for (let y = 0; y < H; y++, await folga()) for (let x = 0; x < w; x++) {
        const i = y * w + x, u = x * S, v = y * D * S, a = n1(u, v), b = n2(u, v), c = n3(u * 1.7, v * 1.7);
        const du = Math.abs((x / w - 0.5) / 0.485), dv = Math.abs(((y - topo) / (H - topo) - 0.5) / 0.46), e = 1 - Math.pow(Math.pow(du, 2.8) + Math.pow(dv, 2.8), 1 / 2.8) + (a - 0.5) * 0.42 + (b - 0.5) * 0.1;
        if (e < 0) { alt[i] = e; bio[i] = 1; continue; }
        const costa = mapaSuave(0, 0.13, e); let h = costa * 11 + mapaSuave(0.05, 0.3, e) * (a * 44 - 8 + b * 12), t = e < 0.035 + (c - 0.5) * 0.02 ? 2 : 3;
        const dv2 = dist(x, y, vale), dp = dist(x, y, parque), dc = dist(x, y, centro);
        const campo = 1 - mapaSuave(105, 165, dv2 + (b - 0.5) * 90), clar = Math.max(1 - mapaSuave(72, 100, dp + (b - 0.5) * 46), 1 - mapaSuave(62, 92, dc + (b - 0.5) * 46));
        h = mix(h, costa * 12 + b * 5, Math.max(campo, clar)); if (t === 3) { if (clar > 0.55) t = 5; else if (campo > 0.5) t = 4; }
        // o rio desce da serra, corta o vale e chega ao mar pela esquerda
        const ry = yDe(F.rio + 0.115) + Math.sin(x * 0.028) * 17 - x * 0.05, dr = Math.abs(y - ry) * 1.2; if (x < vale[0] * w + 150 && t !== 2) { const larg = 7.5 * mapaSuave(vale[0] * w + 150, vale[0] * w + 60, x); if (dr < larg) { t = 10; h = Math.max(2, h - 7); } else h -= 6 * (1 - mapaSuave(larg, larg + 12, dr)) * (larg > 0 ? 1 : 0); }
        // vulcão: cone com sulcos, cratera e lava escorrendo
        { const dx = x - pV[0], dy = (y - pV[1]) * D, an = Math.atan2(dy, dx), sul = n2(an / 6.2832 + 0.5, 0.3) - 0.5, d = Math.hypot(dx, dy) * (1 + sul * 0.35) / 150;
            if (d < 1) { const cone = 178 * Math.pow(1 - d, 1.45), boca = d < 0.13 ? (0.13 - d) * 520 : 0; h += (cone - boca) * costa + (c - 0.5) * 9 * (1 - d); if (d < 0.72 + (b - 0.5) * 0.5) t = 6;
                const vei = Math.abs(n2(an / 6.2832 + 0.5 + d * 0.06, 0.7) - 0.5); if (d < 0.105 || (d > 0.12 && d < 0.55 && dy > -8 && vei < 0.022 * (1.25 - d * 1.7))) t = 7; } }
        // pico: cristas, pedra e neve
        { const dx = x - pG[0], dy = (y - pG[1]) * D, an = Math.atan2(dy, dx) / 6.2832 + 0.5, cr = 1 - Math.abs(n2(an, 0.15 + Math.hypot(dx, dy) / 900) - 0.5) * 3.4, d = Math.hypot(dx * 0.9, dy) * (1.14 - cr * 0.24) / 172;
            if (d < 1) { const m = 212 * Math.pow(1 - d, 1.3) * (0.82 + cr * 0.24) + (b - 0.5) * 30 * (1 - d); h += Math.max(0, m) * costa; const nv = m + (c - 0.5) * 46 + cr * 16; if (nv > 62) t = 9; else if (nv > 40) t = 8; } }
        const tx = (y * D | 0) % T * T + x % T; if (t === 3) h += copa[tx] * 9; else if ((t === 4 && c > 0.68) || (t === 5 && c > 0.76)) { h += copa[tx] * 6; if (copa[tx] > 0.3) t = 3; }
        alt[i] = h; bio[i] = t;
    }
    // sol da esquerda: luz pela inclinação e sombra projetada linha a linha
    for (let y = 0; y < H; y++, await folga()) { let s = -99; for (let x = 0; x < w; x++) { const i = y * w + x, h = Math.max(0, alt[i]), gx = (Math.max(0, alt[y * w + Math.min(w - 1, x + 1)]) - Math.max(0, alt[y * w + Math.max(0, x - 1)])) / 2, gy = (Math.max(0, alt[Math.min(H - 1, y + 1) * w + x]) - Math.max(0, alt[Math.max(0, y - 1) * w + x])) / (2 * D);
        const d = Math.max(0, (gx * 0.62 - gy * 0.3 + 0.72) / Math.sqrt(1 + gx * gx + gy * gy)); s -= 0.72; const somb = h < s - 1.5 ? 0.5 : 1; if (h > s) s = h; luz[i] = 0.34 + d * somb * 0.98; } }

    // pintura: coluna por coluna, de frente para o fundo; o que está na frente tapa o que está atrás
    const cor = [0, 0, 0], put = (i, x, y) => {
        const t = bio[i], u = x * S, v = y * D * S, b = n2(u * 1.3, v * 1.3), c = n3(u * 2.1, v * 2.1), tx = (y * D | 0) % T * T + x % T; let r, g, z, l = luz[i];
        if (t === 1) { const f = clamp(-alt[i] / 0.34, 0, 1), o = 1 + (n3(u * 1.6, v * 3.2) - 0.5) * 0.24 * (0.4 + f); r = mix(92, 11, Math.pow(f, 0.5)) * o; g = mix(208, 72, Math.pow(f, 0.62)) * o; z = mix(196, 112, f) * o; l = 1; const es = -alt[i]; if (es < 0.012 + b * 0.012 || (es > 0.034 && es < 0.041 && c > 0.5)) { r = mix(r, 245, 0.75); g = mix(g, 252, 0.75); z = mix(z, 250, 0.75); } }
        else if (t === 2) { r = 232; g = 208; z = 152; l = 0.55 + l * 0.5; } else if (t === 3) { const q = tom[tx], o = 0.55 + copa[tx] * 0.62; r = mix(34, 92, q * 0.7 + b * 0.4) * o; g = mix(88, 142, q * 0.6 + b * 0.4) * o; z = mix(34, 46, q) * o; }
        else if (t === 4) { r = mix(128, 176, b); g = mix(158, 178, b); z = mix(62, 82, c); } else if (t === 5) { r = mix(142, 178, b); g = mix(128, 142, c); z = mix(72, 92, b); }
        else if (t === 6) { const o = 0.7 + c * 0.6; r = 92 * o; g = 72 * o; z = 66 * o; } else if (t === 7) { r = 255; g = mix(96, 196, c); z = 34; l = 1.05; } else if (t === 8) { const o = 0.7 + c * 0.6; r = 122 * o; g = 122 * o; z = 126 * o; }
        else if (t === 9) { const s = clamp((l - 0.34) / 0.7, 0, 1); r = mix(134, 255, s); g = mix(168, 253, s); z = mix(214, 250, s); l = 1; } else { r = 66; g = 158; z = 178; l = 0.95; }
        const nev = 0.2 * Math.pow(1 - y / H, 2.2); cor[0] = mix(r * l * 1.06, 178, nev); cor[1] = mix(g * l * 1.02, 206, nev); cor[2] = mix(z * l, 222, nev);
    };
    for (let x = 0; x < w; x++, await folga()) { let min = H; for (let y = H - 1; y >= 0; y--) { const i = y * w + x, a = Math.max(0, alt[i]), sy = Math.max(0, Math.round(y - a * 0.86)); if (sy >= min) continue; put(i, x, y); for (let s = sy; s < min; s++) { const j = (s * w + x) * 4; px[j] = cor[0]; px[j + 1] = cor[1]; px[j + 2] = cor[2]; px[j + 3] = 255; } min = sy; }
        put(x, x, 0); for (let s = 0; s < min; s++) { const j = (s * w + x) * 4; px[j] = cor[0]; px[j + 1] = cor[1]; px[j + 2] = cor[2]; px[j + 3] = 255; } }
    k.putImageData(img, 0, 0);

    const tela = (x, y) => [x, y - Math.max(0, alt[clamp(Math.round(y), 0, H - 1) * w + clamp(Math.round(x), 0, w - 1)]) * 0.86];
    mapaEnfeites(k, { w, H, yDe, P, tela, pV, pG });
    cv.boca = [pV[0] / w, (pV[1] - 150 * 0.86) / H];
    cv.pos = {}; for (const id in MAPA_FASES) { const p = P(id), [x, y] = tela(p[0] * w, yDe(p[1])); cv.pos[id] = [x / w, y / H]; }
    return cv;
}
// trilha, manada, cerca do parque e o prédio
function mapaEnfeites(k, { w, H, yDe, P, tela }) {
    const ids = Object.keys(MAPA_FASES), pt = ids.map(id => [P(id)[0] * w, yDe(P(id)[1])]), pts = [];
    for (let i = 0; i < pt.length - 1; i++) { const p0 = pt[Math.max(0, i - 1)], p1 = pt[i], p2 = pt[i + 1], p3 = pt[Math.min(pt.length - 1, i + 2)]; for (let q = 0; q < 40; q++) { const t = q / 40, f = j => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t); pts.push(tela(f(0), f(1))); } }
    const risco = (cor, lar, dy) => { k.strokeStyle = cor; k.lineWidth = lar; k.beginPath(); pts.forEach(([x, y], i) => i ? k.lineTo(x, y + dy) : k.moveTo(x, y + dy)); k.stroke(); };
    k.lineCap = 'round'; k.lineJoin = 'round'; k.setLineDash([9, 13]); risco('rgba(20,16,8,.6)', 8, 2); risco('#fff0c4', 5, 0); k.setLineDash([]);
    // manada no vale
    const v = P('vale'), [vx0, vy0] = tela(v[0] * w, yDe(v[1]));
    for (const [dx, dy, s] of [[-66, -44, 0.24], [104, -34, 0.34], [84, 34, -0.42]]) { const x = vx0 + dx, y = vy0 + dy, e = Math.abs(s); k.fillStyle = 'rgba(20,24,8,.4)'; k.beginPath(); k.ellipse(x + 22 * e, y + 41 * e, 82 * e, 11 * e, 0, 0, 7); k.fill(); k.fillStyle = '#3c3226'; silLongo(k, x, y, s); k.save(); k.translate(-1.2, -1.6); k.fillStyle = '#86765a'; silLongo(k, x, y, s * 0.95); k.restore(); }
    // cerca elétrica em volta do parque
    const c = P('parque'), cx = c[0] * w, cy = yDe(c[1]), po = Array.from({ length: 23 }, (_, i) => { const a = (i / 22 * 1.72 + 0.64) * Math.PI; return tela(cx + Math.cos(a) * 96, cy + Math.sin(a) * 57); });
    for (const [cor, d] of [['rgba(20,14,8,.55)', 2], ['#d8c7a0', 0]]) { k.strokeStyle = cor; k.lineWidth = 1.4; for (const al of [6, 11]) { k.beginPath(); po.forEach(([x, y], i) => i ? k.lineTo(x + d, y - al + d) : k.moveTo(x + d, y - al + d)); k.stroke(); } k.lineWidth = 3; po.forEach(([x, y]) => { k.beginPath(); k.moveTo(x + d, y + d); k.lineTo(x + d, y - 15 + d); k.stroke(); }); }
    // centro de visitantes: duas alas, entrada e telhado de palha
    const o = P('centro'), [ox, oy0] = tela(o[0] * w, yDe(o[1])), oy = oy0 - 24, cx2 = (x, y, l, a, f) => { k.fillStyle = f; k.fillRect(ox + x, oy + y, l, a); };
    k.fillStyle = 'rgba(0,0,0,.35)'; k.beginPath(); k.ellipse(ox + 14, oy + 3, 82, 11, 0, 0, 7); k.fill();
    const palha = (x, y, l, a) => { const g = k.createLinearGradient(ox + x - l, 0, ox + x + l, 0); g.addColorStop(0, '#e0b872'); g.addColorStop(0.5, '#a97a3f'); g.addColorStop(1, '#5f4122'); k.fillStyle = g; k.beginPath(); k.moveTo(ox + x - l, oy + y); k.quadraticCurveTo(ox + x - l * 0.3, oy + y - a * 0.5, ox + x, oy + y - a); k.quadraticCurveTo(ox + x + l * 0.3, oy + y - a * 0.5, ox + x + l, oy + y); k.closePath(); k.fill(); };
    for (const s of [-1, 1]) { cx2(s < 0 ? -72 : 26, -24, 46, 24, s < 0 ? '#d8cba6' : '#9d8f70'); for (let i = 0; i < 4; i++) cx2((s < 0 ? -67 : 31) + i * 10.5, -18, 5, 11, '#22313a'); palha(s * 49, -22, 31, 19); }
    cx2(-29, -36, 58, 36, '#e6dab6'); cx2(12, -36, 17, 36, '#b3a583'); cx2(-9, -21, 18, 21, '#1b2830'); palha(0, -34, 41, 40);
}

/* ---------------- pinos e ficha ---------------- */
function mapaMontar() {
    const ilha = document.getElementById('mapaIlha');
    for (const id in MAPA_FASES) {
        const b = document.createElement('button'), f = MAPA_FASES[id]; b.className = 'pino mundo ' + id; b.style.setProperty('--c', f.cor);
        b.innerHTML = `<span class="pi">${MUNDOS[id].icone}</span><b>${f.nome}</b><span class="ps"></span>`;
        // tocar no pino já escolhido também joga
        b.onclick = () => mp.sel === id ? mapaJogar() : mapaEscolher(id);
        ilha.appendChild(b); f.pino = b;
    }
    const dn = document.createElement('div'); dn.id = 'mapaDino'; dn.textContent = '🦖'; ilha.appendChild(dn);
    mp.fumo = [0, 1, 2].map(i => { const s = document.createElement('div'); s.className = 'fumaca'; s.style.animationDelay = -i * 1.67 + 's'; ilha.appendChild(s); return s; });
    document.getElementById('mapaJogar').onclick = () => mapaJogar();
    document.getElementById('mfComeco').onclick = () => mapaJogar(true);
    document.getElementById('mfNormal').onclick = () => { mp.dificil = false; mapaEscolher(mp.sel); };
    document.getElementById('mfDificil').onclick = () => { if (!dificilAberto(MUNDOS[mp.sel])) return toast('🔒 Vença a fase no Normal para abrir o Difícil'); mp.dificil = true; mapaEscolher(mp.sel); };
    const cb = document.getElementById('classicosBtn'); cb.onclick = () => { const c = document.getElementById('classicos'); c.hidden = !c.hidden; cb.setAttribute('aria-expanded', String(!c.hidden)); if (!c.hidden) c.lastElementChild.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
    window.addEventListener('resize', mapaDesenhar);
    mapaDesenhar();
}
const mapaPor = (el, [x, y]) => { el.style.left = x * 100 + '%'; el.style.top = y * 100 + '%'; };
function mapaDesenhar() {
    const q = mapaForma(); if (mp.forma === q) return; mp.forma = q;
    // os pinos aparecem já; a pintura vem logo depois, sem segurar a abertura
    const F = MAPA_FORMAS[q]; for (const id in MAPA_FASES) { const [x, y] = MAPA_FASES[id][q]; mapaPor(MAPA_FASES[id].pino, [x, (F.topo + y * (F.h - F.topo)) / F.h - 0.02]); }
    if (mp.sel) mapaDinoVai();
    setTimeout(async () => {
        const cv = await (mp.feito[q] || (mp.feito[q] = mapaPintar(q))); if (mp.forma !== q) return;
        const ilha = document.getElementById('mapaIlha'), velho = ilha.querySelector('canvas'); if (velho) velho.remove();
        ilha.prepend(cv); requestAnimationFrame(() => cv.classList.add('on'));
        for (const id in cv.pos) mapaPor(MAPA_FASES[id].pino, cv.pos[id]);
        mp.fumo.forEach(s => mapaPor(s, cv.boca)); mapaDinoVai();
    }, 60);
}
function mapaDinoVai() { const p = MAPA_FASES[mp.sel].pino, d = document.getElementById('mapaDino'); d.style.left = p.style.left; d.style.top = p.style.top; }
function mapaEscolher(id) {
    const m = MUNDOS[id], e = mundoEstrelas(m), dif = mp.dificil && dificilAberto(m), rec = Number(localStorage.getItem(K(m.recordeKey + (dif ? '_dificil' : '')))) || 0; mp.sel = id;
    for (const o in MAPA_FASES) { MAPA_FASES[o].pino.classList.toggle('sel', o === id); MAPA_FASES[o].pino.setAttribute('aria-pressed', String(o === id)); }
    document.getElementById('mfNome').textContent = m.icone + ' ' + m.nome;
    document.getElementById('mfInfo').textContent = (dif ? m.dificil.chamada : m.chamada) + (rec ? ` · 🏆 ${rec.toLocaleString('pt-BR')}` : '');
    const modo = document.getElementById('mfModo'), bn = document.getElementById('mfNormal'), bd = document.getElementById('mfDificil'), abre = dificilAberto(m);
    modo.hidden = !m.dificil; bn.setAttribute('aria-pressed', String(!dif)); bd.setAttribute('aria-pressed', String(dif)); bd.setAttribute('aria-disabled', String(!abre)); bd.textContent = (abre ? '👑' : '🔒') + ' Difícil';
    const ck = dif ? null : ckLer(id); document.getElementById('mapaJogar').textContent = ck ? 'Continuar' : 'Jogar'; document.getElementById('mapaJogar').classList.toggle('ck', !!ck); document.getElementById('mfComeco').hidden = !ck;
    const pct = dif ? dificilLer(m, 'pct') : 0, coroa = dif && dificilLer(m, 'coroa');
    document.getElementById('mfMetas').innerHTML = dif ? `<div class="${coroa ? 'ok' : ''}"><span class="${coroa ? '' : 'off'}">👑</span> ${m.dificil.meta}${pct && !coroa ? ` · melhor: ${pct}%` : ''}</div>` : m.estrelas.map((t, i) => `<div class="${e >> i & 1 ? 'ok' : ''}"><span class="${e >> i & 1 ? '' : 'off'}">⭐</span> ${t}</div>`).join('');
    document.getElementById('mapaFicha').style.setProperty('--c', MAPA_FASES[id].cor);
    mapaDinoVai();
}
// do começo ou, se houver um checkpoint guardado, dele
function mapaJogar(comeco = false) { localStorage.setItem(K('ultima_fase'), mp.sel); startMundo(mp.sel, mp.dificil && dificilAberto(MUNDOS[mp.sel]), !comeco); }
// chamado sempre que o menu aparece ou troca o jogador
function mapaAtualizar() {
    if (!MAPA_FASES.vulcao.pino) mapaMontar();
    // o desafio do dia pode ser de um dos modos clássicos
    const d = desafioDeHoje(); document.querySelector('#classicosBtn small').textContent = ['espaco', 'fogo', 'destruir'].includes(d.id) && localStorage.getItem(K('desafio_' + d.chave)) !== '1' ? '🎯 O desafio de hoje é aqui' : 'Os modos de quando o jogo começou';
    let total = 0, falta = '', coroas = 0, abertas = 0;
    for (const id in MAPA_FASES) { const e = mundoEstrelas(MUNDOS[id]); let s = ''; for (let i = 0; i < 3; i++) { total += e >> i & 1; s += `<span class="${e >> i & 1 ? '' : 'off'}">⭐</span>`; } if (dificilAberto(MUNDOS[id])) { abertas++; if (dificilLer(MUNDOS[id], 'coroa')) { coroas++; s += '👑'; } } MAPA_FASES[id].pino.querySelector('.ps').innerHTML = s; if (!falta && e !== 7) falta = id; }
    document.getElementById('mapaTotal').textContent = `⭐ ${total}/${Object.keys(MAPA_FASES).length * 3}` + (abertas ? ` · 👑 ${coroas}/${abertas}` : '');
    // abre na última fase jogada; sem nenhuma, na primeira com estrela por ganhar
    const u = localStorage.getItem(K('ultima_fase')); mapaEscolher(MAPA_FASES[u] ? u : falta || 'vulcao');
}
