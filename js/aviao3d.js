/* =========================================================================
   MONOMOTOR — o avião do Céu Perdido, construído peça por peça em código
   Asa baixa, cabine aberta e motor radial de 7 cilindros, no jeito dos aviões
   de treinamento dos anos 1930. Medidas em metros, na escala real.

   Eixos: nariz = +z, cima = +y, asa ESQUERDA do piloto = +x. Vista de trás, a
   asa esquerda fica na esquerda da tela. A origem é perto do centro de peso.

   Nada é colado de imagem: as chapas, os rebites, a tela das asas e a matrícula
   são pintados em canvas; cada pintura tem um relevo (bump) e um mapa de brilho.
   aviaoCriar()     monta o modelo         aviaoPose(A, e)  mexe comandos, hélice e ponteiros
   aviaoVestir(A)   repinta o que é do jogador (foto e estrelas)
   ========================================================================= */
const AV = { meia: 3.3, nariz: 1.2, cauda: -3.02 };      // meia envergadura; onde começa e termina a fuselagem

/* ---------------- fuselagem ----------------
   [z, meia largura, altura acima do eixo, altura abaixo, eixo, expoente] : 2 = elipse, mais = mais quadrada */
const AV_SECOES = [
    [1.2, 0.465, 0.465, 0.465, 0, 2], [0.95, 0.485, 0.49, 0.5, 0, 2.05], [0.5, 0.475, 0.52, 0.53, 0, 2.2], [0.05, 0.45, 0.545, 0.53, 0, 2.3],
    [-0.5, 0.415, 0.55, 0.5, 0, 2.3], [-1.05, 0.36, 0.54, 0.45, 0, 2.25], [-1.65, 0.275, 0.43, 0.36, 0.03, 2.15], [-2.3, 0.17, 0.285, 0.25, 0.08, 2.05], [-2.8, 0.085, 0.17, 0.15, 0.13, 2], [-3.02, 0.02, 0.05, 0.05, 0.16, 2]
];
function avSecao(z, S = AV_SECOES) {
    let i = 0; while (i < S.length - 2 && z < S[i + 1][0]) i++;
    const a = S[Math.max(0, i - 1)], b = S[i], c = S[i + 1], d = S[Math.min(S.length - 1, i + 2)], t = clamp((b[0] - z) / (b[0] - c[0]), 0, 1);
    return b.map((_, q) => q ? 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t) : z);
}
const avTopo = (x, z) => { const s = avSecao(z); return s[4] + s[2] * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / s[1], s[5])), 1 / s[5]); };
// ponto do casco: v = 0 na barriga, 0.25 no lado esquerdo (+x), 0.5 no dorso, 0.75 no direito
function avCasco(z, v, S, folga = 0) {
    const s = avSecao(z, S), a = v * Math.PI * 2, cx = Math.sin(a), cy = -Math.cos(a), e = 2 / s[5], p = q => Math.sign(q) * Math.pow(Math.abs(q), e);
    return [p(cx) * Math.max(0.001, s[1] - folga), s[4] + p(cy) * Math.max(0.001, (cy > 0 ? s[2] : s[3]) - folga), z];
}
// malha a partir de f(i/nu, j/nv) => [x, y, z, u, v]; "fora" descarta faces pelo centro
function avMalha(nu, nv, f, fora, vira) {
    const P = [], U = [], I = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const p = f(i / nu, j / nv); P.push(p[0], p[1], p[2]); U.push(p[3] ?? i / nu, p[4] ?? j / nv); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const a = i * (nv + 1) + j, b = a + 1, c = a + nv + 1, d = c + 1;
        if (fora) { const m = [0, 1, 2].map(q => (P[a * 3 + q] + P[b * 3 + q] + P[c * 3 + q] + P[d * 3 + q]) / 4); if (fora(...m)) continue; }
        vira ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); suavizar(g); return g;
}
const avLoft = (S, nz, nv, o = {}) => avMalha(nz, nv, (i, j) => { const z = S[0][0] + (S.at(-1)[0] - S[0][0]) * i; return [...avCasco(z, j, S, o.folga), i, j]; }, o.fora, !o.dentro);

/* ---------------- asas e empenagem ---------------- */
// perfil NACA de 4 dígitos: c = posição na corda (0 = bordo de ataque), devolve meia espessura
const avPerfil = (c, t) => 5 * t * (0.2969 * Math.sqrt(Math.max(0, c)) - 0.126 * c - 0.3516 * c * c + 0.2843 * c * c * c - 0.1036 * c * c * c * c);
// planta da asa: ponta arredondada e raiz que engorda para casar com o casco (a "carenagem")
function avPlanta(s) {
    const r = clamp((s - 0.8) / 0.2, 0, 1), arred = Math.sqrt(Math.max(0.0004, 1 - r * r)), corda = (1.26 - s * 0.24) * (0.12 + 0.88 * arred), meio = 0.17 - s * 0.05, raiz = Math.pow(clamp(1 - (s - 0.1) / 0.09, 0, 1), 2);
    return { x: s * AV.meia, ba: meio + corda * 0.46 + raiz * 0.1, corda: corda + raiz * 0.34, y: -0.37 + s * AV.meia * 0.088, t: (0.15 - s * 0.045) * (0.35 + 0.65 * arred) + raiz * 0.07, curva: 0.022 };
}
function avPontoAsa(s, c, cima) {
    const p = avPlanta(s), e = avPerfil(c, p.t) * p.corda, m = p.curva * 4 * c * (1 - c) * p.corda;
    return [p.x, p.y + m + (cima ? e : -e), p.ba - c * p.corda];
}
// a pintura das asas é um atlas: metade de cima = extradorso, metade de baixo = intradorso
const avUVAsa = (x, z, cima) => [cima ? 0.5 - x / 6.9 : 0.5 + x / 6.9, (cima ? 0.5 : 0) + clamp((z + 0.62) / 1.5, 0.004, 0.996) * 0.5];
/* pedaço de asa de s0 a s1 e de c0 a c1. O fundo fecha onde o aileron foi recortado. */
function avAsa(lado, s0, s1, c0, c1, ns, nc) {
    const volta = 2 * nc, f = (i, j) => {
        const s = s0 + (s1 - s0) * i, q = Math.round(j * volta), cima = q <= nc, k = Math.abs(q - nc) / nc;         // k: 1 no bordo de fuga, 0 no de ataque
        const c = c0 + (c1 - c0) * (c0 > 0 ? k : k * k * (1.6 - 0.6 * k)), p = avPontoAsa(s, c, cima);
        if (c0 > 0 && k === 0) p[1] = (avPontoAsa(s, c, true)[1] + avPontoAsa(s, c, false)[1]) / 2;
        return [p[0] * lado, p[1], p[2], ...avUVAsa(p[0] * lado, p[2], cima)];
    };
    const g = [avMalha(ns, volta, f, null, lado < 0)];
    if (c1 < 1) g.push(avMalha(ns, 1, (i, j) => { const p = avPontoAsa(s0 + (s1 - s0) * i, c1, j < 0.5); return [p[0] * lado, p[1], p[2], 0.5, 0.52]; }, null, lado > 0));
    [[s0, 0], [s1, 1]].forEach(([s, e]) => { if (s > 0.02 && s < 0.99) g.push(avMalha(nc, 1, (i, j) => { const p = avPontoAsa(s, c0 + (c1 - c0) * i, j < 0.5); return [p[0] * lado, p[1], p[2], 0.5, 0.52]; }, null, (lado > 0) === !!e)); });
    return fundir(g);
}
/* superfície da cauda a partir de um contorno: borda(h) => [frente, trás] em z, para h de 0 a 1.
   "a" e "b" dizem que fatia da corda usar, para separar a parte fixa da móvel */
function avCauda(alt, borda, a, b, esp, por, uv) {
    const f = (i, j) => {
        const h = i, [z0, z1] = borda(h), k = Math.abs(j * 2 - 1), lado = j < 0.5 ? 1 : -1, c = a + (b - a) * k, corda = z0 - z1;
        const e = Math.max(0.004, avPerfil(clamp(c, 0.001, 1), esp) * 0.55 * (1 - h * 0.35)) * (k === 0 && a > 0 ? 0 : 1) * (b < 1 && k === 1 ? 1 : k === 1 ? 0.2 : 1);
        return [...por(h * alt, lado * e, z0 - c * corda), ...uv(h, z0 - c * corda, lado)];
    };
    return avMalha(12, 20, f);
}

/* ---------------- pinturas ---------------- */
// três folhas do mesmo tamanho: cor, relevo (cinza médio = plano) e brilho (verde = aspereza, azul = metal)
function avFolhas(w, h, pinta) {
    const c = [0, 1, 2].map(() => novaTela(w, h)), [cor, rel, bri] = c.map(q => q.getContext('2d'));
    rel.fillStyle = '#808080'; rel.fillRect(0, 0, w, h); bri.fillStyle = 'rgb(0,82,0)'; bri.fillRect(0, 0, w, h);
    pinta(cor, rel, bri, w, h);
    const tex = c.map((q, i) => { const t = new THREE.CanvasTexture(q); if (!i) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
    return { cor: tex[0], relevo: tex[1], brilho: tex[2], k: { cor, rel, bri }, c };
}
const AV_VERM = '#8c0f14', AV_CREME = '#ecdfbd', AV_OURO = '#c79a3c';
// gasto de uso: manchas largas e riscos finos no sentido do vento
function avGasto(k, w, h, n, sem) {
    for (let i = 0; i < n; i++) { const q = s => hash(i * 3.7 + s + sem), x = q(1) * w, y = q(2) * h, r = 30 + q(3) * 150, g = k.createRadialGradient(x, y, 0, x, y, r), a = 0.03 + q(4) * 0.05; g.addColorStop(0, q(5) > 0.5 ? `rgba(20,14,8,${a})` : `rgba(255,240,215,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = g; k.fillRect(x - r, y - r, r * 2, r * 2); }
}
function avPinturaCasco() {
    const Z = z => (AV.nariz - z) / (AV.nariz - AV.cauda);                         // z -> fração da folha
    return avFolhas(2048, 1024, (k, r, b, w, h) => {
        const X = z => Z(z) * w, V = v => (1 - v) * h, ppx = w / (AV.nariz - AV.cauda), ppy = h / 2.95;
        k.fillStyle = AV_VERM; k.fillRect(0, 0, w, h);
        // flecha creme que nasce no motor e afina até a cauda, com filete dourado
        for (const l of [0.25, 0.75]) {
            const y = V(l), faixa = (e, cor) => { k.fillStyle = cor; k.beginPath(); k.moveTo(X(1.21), y - 74 - e); k.bezierCurveTo(X(0.5), y - 84 - e, X(-1), y - 60 - e, X(-2.75), y - e * 0.4); k.bezierCurveTo(X(-1), y + 34 + e, X(0.3), y + 62 + e, X(1.21), y + 62 + e); k.fill(); };
            faixa(11, AV_OURO); faixa(5, AV_VERM); faixa(0, AV_CREME);
        }
        // dorso preto fosco na frente do para-brisa: não ofusca o piloto
        k.fillStyle = '#17181a'; k.beginPath(); k.moveTo(X(1.21), V(0.5) - 92); k.lineTo(X(0.12), V(0.5) - 74); k.quadraticCurveTo(X(0.02), V(0.5), X(0.12), V(0.5) + 74); k.lineTo(X(1.21), V(0.5) + 92); k.fill();
        b.fillStyle = 'rgb(0,190,0)'; b.fillRect(0, V(0.5) - 90, X(0.06), 180);
        avGasto(k, w, h, 60, 1);
        // chapas: juntas fundas, com uma linha clara de tinta gasta, e rebites dos dois lados
        const junta = (x0, y0, x1, y1) => { r.strokeStyle = '#3c3c3c'; r.lineWidth = 3.4; r.beginPath(); r.moveTo(x0, y0); r.lineTo(x1, y1); r.stroke(); k.strokeStyle = 'rgba(18,6,4,.62)'; k.lineWidth = 2; k.beginPath(); k.moveTo(x0, y0); k.lineTo(x1, y1); k.stroke(); k.strokeStyle = 'rgba(255,225,200,.17)'; k.lineWidth = 1; k.beginPath(); k.moveTo(x0 + 2, y0 + 2); k.lineTo(x1 + 2, y1 + 2); k.stroke();
            const L = Math.hypot(x1 - x0, y1 - y0), nx = (y1 - y0) / L, ny = -(x1 - x0) / L; for (let d = 8; d < L; d += 15) for (const s of [-9, 9]) rebite(x0 + (x1 - x0) * d / L + nx * s, y0 + (y1 - y0) * d / L + ny * s); };
        const rebite = (x, y) => { r.fillStyle = '#c9c9c9'; r.beginPath(); r.arc(x, y, 1.9, 0, 7); r.fill(); k.fillStyle = 'rgba(255,235,215,.16)'; k.beginPath(); k.arc(x - 0.5, y - 0.5, 1.1, 0, 7); k.fill(); k.fillStyle = 'rgba(15,4,2,.3)'; k.beginPath(); k.arc(x + 0.7, y + 0.7, 1.2, 0, 7); k.fill(); };
        [0.62, 0.1, -0.05, -1.02, -1.62, -2.2, -2.62].forEach(z => junta(X(z), 0, X(z), h)); [0.1, 0.365, 0.635, 0.9].forEach((v, i) => junta(X(i === 1 || i === 2 ? 0.1 : 1.2), V(v), X(-2.62), V(v)));
        // tampas de inspeção com parafusos, e persianas de ar quente
        [[-1.3, 0.2, 40], [-1.3, 0.8, 40], [0.32, 0.16, 46], [0.32, 0.84, 46], [-2.0, 0.27, 28], [-2.0, 0.73, 28]].forEach(([z, v, R]) => { const x = X(z), y = V(v); r.strokeStyle = '#404040'; r.lineWidth = 3; r.beginPath(); r.arc(x, y, R, 0, 7); r.stroke(); k.strokeStyle = 'rgba(18,6,4,.55)'; k.lineWidth = 2; k.beginPath(); k.arc(x, y, R, 0, 7); k.stroke(); for (let i = 0; i < 6; i++) rebite(x + Math.cos(i * 1.047) * (R - 7), y + Math.sin(i * 1.047) * (R - 7)); });
        for (const v of [0.2, 0.8]) for (let i = 0; i < 7; i++) { const x = X(0.93) + i * 19, y = V(v); r.fillStyle = '#d6d6d6'; r.fillRect(x, y - 38, 8, 76); r.fillStyle = '#2a2a2a'; r.fillRect(x + 8, y - 38, 6, 76); k.fillStyle = 'rgba(10,4,2,.72)'; k.fillRect(x + 8, y - 38, 5, 76); }
        // matrícula, nome do avião e avisos de manutenção; no lado direito a folha está de cabeça para baixo
        const lado = (v, f) => { k.save(); k.translate(0, V(v)); if (v > 0.5) k.rotate(Math.PI); f(z => (v > 0.5 ? -1 : 1) * X(z), v > 0.5); k.restore(); };
        const texto = (t, x, y, tam, fonte, cor, linha) => { k.save(); k.translate(x, y); k.scale(ppx / ppy, 1); k.font = `${fonte.replace('#', tam)}`; k.textAlign = 'center'; k.textBaseline = 'middle'; if (linha) { k.lineJoin = 'round'; k.strokeStyle = linha; k.lineWidth = tam * 0.16; k.strokeText(t, 0, 0); } k.fillStyle = cor; k.fillText(t, 0, 0); k.restore(); };
        for (const v of [0.25, 0.75]) lado(v, X2 => {
            texto('PP-EPE', X2(-1.83), 0, 66, '900 #px "Arial Narrow", Arial, sans-serif', AV_CREME, '#3b0708');
            texto('Pepe', X2(-0.6), -100, 70, 'italic 700 #px Georgia, "Times New Roman", serif', AV_OURO, '#2a0506');
            texto('NÃO PISE', X2(-0.02), 128, 15, '700 #px Arial', '#f3e7c4'); texto('GASOLINA 60 L', X2(0.36), -98, 15, '700 #px Arial', '#f3e7c4');
        });
        // óleo e fuligem escorrem do motor para trás, sobretudo pela barriga
        for (let i = 0; i < 150; i++) { const q = s => hash(i * 5.1 + s), v = q(1) < 0.7 ? (q(2) - 0.5) * 0.3 : q(2), x = X(1.2 - q(3) * 0.6), y = V((v + 1) % 1), L = 80 + q(4) * 620, g = k.createLinearGradient(x, 0, x + L, 0), a = 0.05 + q(5) * 0.17; g.addColorStop(0, `rgba(16,10,6,${a})`); g.addColorStop(1, 'rgba(16,10,6,0)'); k.fillStyle = g; k.fillRect(x, y, L, 1.5 + q(6) * 7); const g2 = b.createLinearGradient(x, 0, x + L, 0); g2.addColorStop(0, 'rgba(0,45,0,.5)'); g2.addColorStop(1, 'rgba(0,45,0,0)'); b.fillStyle = g2; b.fillRect(x, y, L, 5); }
        for (const v of [0.1, 0.9]) { const g = k.createLinearGradient(X(0.9), 0, X(-0.9), 0); g.addColorStop(0, 'rgba(12,9,8,.62)'); g.addColorStop(1, 'rgba(12,9,8,0)'); k.fillStyle = g; k.beginPath(); k.ellipse(X(0.15), V(v), X(-0.9) - X(0.15), 38, 0, 0, 7); k.fill(); }
        // lascas: a tinta sai e aparece o alumínio (mais perto do motor, das juntas e do degrau)
        for (let i = 0; i < 420; i++) { const q = s => hash(i * 2.9 + s + 50), z = i < 190 ? 1.2 - Math.pow(q(1), 2.4) * 1.2 : [0.62, 0.1, -0.05, -1.02, -1.62][i % 5] + (q(1) - 0.5) * 0.12, x = X(z), y = q(2) * h, s = 0.5 + Math.pow(q(3), 4) * 3.2; k.fillStyle = b.fillStyle = '#c9ccd0'; k.beginPath(); k.ellipse(x, y, s * 1.7, s, q(4), 0, 7); k.fill(); b.fillStyle = 'rgb(0,70,235)'; b.beginPath(); b.ellipse(x, y, s * 1.7, s, q(4), 0, 7); b.fill(); }
        // aspereza irregular: tinta velha não brilha por igual
        for (let i = 0; i < 260; i++) { const q = s => hash(i * 4.3 + s + 9); b.fillStyle = `rgba(0,${q(1) > 0.5 ? 130 : 48},0,.12)`; b.beginPath(); b.ellipse(q(2) * w, q(3) * h, 20 + q(4) * 120, 8 + q(5) * 30, 0, 0, 7); b.fill(); }
    });
}
function avPinturaAsa() {
    return avFolhas(2048, 1024, (k, r, b, w, h) => {
        b.fillStyle = 'rgb(0,104,0)'; b.fillRect(0, 0, w, h);
        for (const cima of [1, 0]) {
            const y0 = cima ? 0 : h / 2, H = h / 2, X = x => (cima ? 0.5 - x / 6.9 : 0.5 + x / 6.9) * w, Y = z => y0 + (1 - (z + 0.62) / 1.5) * H;
            [k, r, b].forEach(q => { q.save(); q.beginPath(); q.rect(0, y0, w, H); q.clip(); });
            k.fillStyle = AV_CREME; k.fillRect(0, y0, w, H);
            // raios de sol saindo da cabine
            const cx = X(0), cy = Y(-1.15); k.fillStyle = AV_VERM;
            for (let i = 0; i < 9; i++) for (const s of [1, -1]) { const a = 0.02 + i * 0.205, e = a + 0.105, R = 2400, py = 0.62; k.beginPath(); k.moveTo(cx, cy); k.lineTo(cx + s * Math.cos(a) * R, cy - Math.sin(a) * R * py); k.lineTo(cx + s * Math.cos(e) * R, cy - Math.sin(e) * R * py); k.fill(); }
            if (!cima) { k.fillStyle = 'rgba(236,223,189,.55)'; k.fillRect(0, y0, w, H); }
            // pontas vermelhas com filete
            for (const s of [1, -1]) { const x = X(s * 2.86), dir = Math.sign(X(s * 3) - X(0)); k.fillStyle = AV_VERM; k.fillRect(dir > 0 ? x : 0, y0, dir > 0 ? w - x : x, H); k.fillStyle = AV_OURO; k.fillRect(x - 5, y0, 9, H); }
            // matrícula: na asa direita por cima e na esquerda por baixo, como manda a regra
            const t = cima ? [X(-1.86), Y(0.02)] : [X(1.86), Y(0.02)]; k.save(); k.translate(...t); k.scale(w / 6.9 / (H / 1.5), 1); k.font = '900 170px "Arial Narrow", Arial, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.lineJoin = 'round'; k.lineWidth = 22; k.strokeStyle = AV_CREME; k.strokeText('PP-EPE', 0, 0); k.fillStyle = '#1b1719'; k.fillText('PP-EPE', 0, 0); k.restore();
            avGasto(k, w, h, 46, cima ? 5 : 8);
            // trama do tecido e nervuras: a tela esticada afunda entre elas; em cada uma, fita e costura
            for (let i = 0; i < 9000; i++) { const x = hash(i * 1.7) * w, y = y0 + hash(i * 2.3) * H; r.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; r.fillRect(x, y, i % 3 ? 1 : 12, i % 3 ? 12 : 1); }
            for (let x = -3.3; x <= 3.31; x += 0.275) { const p = X(x), L = 0.275 / 6.9 * w, g = r.createLinearGradient(p - L / 2, 0, p + L / 2, 0); g.addColorStop(0, 'rgba(70,70,70,.55)'); g.addColorStop(0.5, 'rgba(215,215,215,.75)'); g.addColorStop(1, 'rgba(70,70,70,.55)'); r.fillStyle = g; r.fillRect(p - L / 2, y0, L, H);
                r.fillStyle = 'rgba(245,245,245,.9)'; r.fillRect(p - 7, y0, 14, H); k.fillStyle = 'rgba(255,250,235,.13)'; k.fillRect(p - 7, y0, 14, H); k.fillStyle = 'rgba(40,20,10,.2)'; k.fillRect(p + 7, y0, 2, H); k.fillStyle = 'rgba(40,20,10,.1)'; k.fillRect(p - 9, y0, 2, H);
                for (let y = y0 + 12; y < y0 + H; y += 21) { r.fillStyle = '#555'; r.fillRect(p - 4, y, 8, 3); k.fillStyle = 'rgba(40,20,10,.22)'; k.fillRect(p - 4, y, 8, 2); } }
            // bordo de ataque em chapa polida, castigado por insetos e areia
            for (let q = 0; q < w; q += 4) { const s = Math.abs((q / w - 0.5) * 6.9) / AV.meia, p = avPlanta(Math.min(0.995, s)), y = Y(p.ba), a = Y(p.ba - p.corda * 0.055); k.fillStyle = '#b9bdc2'; k.fillRect(q, y - 6, 4, a - y + 6); b.fillStyle = 'rgb(0,88,225)'; b.fillRect(q, y - 6, 4, a - y + 6); r.fillStyle = '#b0b0b0'; r.fillRect(q, y - 6, 4, a - y + 6); k.fillStyle = 'rgba(20,14,10,.5)'; k.fillRect(q, a, 4, 2); if (q % 24 === 0) { r.fillStyle = '#eee'; r.fillRect(q, a - 6, 3, 3); } }
            for (let i = 0; i < 260; i++) { const x = hash(i * 9.1 + cima) * w, s = Math.min(0.99, Math.abs((x / w - 0.5) * 6.9) / AV.meia), y = Y(avPlanta(s).ba) + Math.pow(hash(i * 3.3), 2) * 60; k.fillStyle = `rgba(30,24,14,${0.15 + hash(i) * 0.3})`; k.beginPath(); k.ellipse(x, y, 1 + hash(i * 5) * 2, 1 + hash(i * 7) * 5, 0, 0, 7); k.fill(); }
            // passadiço preto antiderrapante junto à cabine
            if (cima) for (const s of [1, -1]) { const x = X(s * 0.76), l = 0.4 / 6.9 * w; k.fillStyle = 'rgba(24,24,25,.93)'; k.fillRect(x - l / 2, Y(0.5), l, Y(-0.52) - Y(0.5)); b.fillStyle = 'rgb(0,235,0)'; b.fillRect(x - l / 2, Y(0.5), l, Y(-0.52) - Y(0.5)); for (let i = 0; i < 900; i++) { r.fillStyle = i % 2 ? '#fff' : '#333'; r.fillRect(x - l / 2 + hash(i) * l, Y(0.5) + hash(i * 3) * (Y(-0.52) - Y(0.5)), 2, 2); } }
            [k, r, b].forEach(q => q.restore());
        }
    });
}
// alumínio "borboleteado": círculos polidos um sobre o outro, como no nariz do Spirit of St. Louis
function avPinturaNariz() {
    return avFolhas(1024, 512, (k, r, b, w, h) => {
        k.fillStyle = '#c4c7cb'; k.fillRect(0, 0, w, h); b.fillStyle = 'rgb(0,70,255)'; b.fillRect(0, 0, w, h);
        const R = 24; for (let y = 0; y <= h + R; y += 27) for (let x = 0; x <= w + R; x += 27) { const cx = x + (Math.round(y / 27) % 2) * 13; for (let i = 5; i > 0; i--) { const q = i % 2; k.strokeStyle = q ? 'rgba(255,255,255,.33)' : 'rgba(60,66,76,.3)'; r.strokeStyle = q ? 'rgba(230,230,230,.7)' : 'rgba(60,60,60,.7)'; k.lineWidth = r.lineWidth = 3.4; k.beginPath(); k.arc(cx, y, R * i / 5, 0, 7); k.stroke(); r.beginPath(); r.arc(cx, y, R * i / 5, 0, 7); r.stroke(); } }
        for (const x of [16, w - 16]) for (let y = 8; y < h; y += 26) { r.fillStyle = '#fff'; r.beginPath(); r.arc(x, y, 6, 0, 7); r.fill(); k.fillStyle = '#8b8f95'; k.beginPath(); k.arc(x, y, 5, 0, 7); k.fill(); k.strokeStyle = '#33363b'; k.lineWidth = 1.5; k.beginPath(); k.moveTo(x - 4, y); k.lineTo(x + 4, y); k.stroke(); }
        avGasto(k, w, h, 26, 21);
    });
}
// leme verde e amarelo, como nos aviões brasileiros; o emblema redondo recebe a foto do jogador
const avPinturaLeme = () => telaTex(512, 512, k => { k.fillStyle = AV_VERM; k.fillRect(0, 0, 512, 512); k.fillStyle = '#0f7a3c'; k.fillRect(256, 0, 256, 512); for (let i = 0; i < 6; i++) if (i % 2) { k.fillStyle = '#f2c21a'; k.fillRect(256, i * 86, 256, 86); } avGasto(k, 512, 512, 20, 33); for (let i = 0; i < 7; i++) { k.fillStyle = 'rgba(30,14,8,.22)'; k.fillRect(0, i * 78 + 8, 512, 2); k.fillStyle = 'rgba(255,245,225,.12)'; k.fillRect(0, i * 78 + 2, 512, 6); } });
function avEmblema(k) {
    k.clearRect(0, 0, 256, 256); k.save(); k.beginPath(); k.arc(128, 128, 122, 0, 7); k.fillStyle = AV_OURO; k.fill(); k.beginPath(); k.arc(128, 128, 110, 0, 7); k.fillStyle = '#17345c'; k.fill(); k.clip();
    if (typeof faceImage !== 'undefined' && faceImage) k.drawImage(faceImage, 18, 18, 220, 220);
    else { k.fillStyle = '#f0b429'; k.beginPath(); k.arc(128, 132, 62, 0, 7); k.fill(); k.font = '130px Arial'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('🦖', 128, 138); }
    k.restore(); k.strokeStyle = 'rgba(60,34,8,.8)'; k.lineWidth = 3; k.beginPath(); k.arc(128, 128, 121, 0, 7); k.stroke(); k.beginPath(); k.arc(128, 128, 109, 0, 7); k.stroke();
}
// mostradores: 0 velocidade, 1 altitude, 2 giro, 3 temperatura, 4 óleo
function avPainel(k) {
    const g = k.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#2b2d2c'); g.addColorStop(1, '#161817'); k.fillStyle = g; k.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 240; i++) { k.fillStyle = `rgba(255,255,255,${hash(i) * 0.05})`; k.fillRect(hash(i * 3) * 512, hash(i * 7) * 256, 2, 2); }
    AV_MOSTR.forEach(([x, y, R, nome]) => { k.fillStyle = '#4d5052'; k.beginPath(); k.arc(x, y, R + 7, 0, 7); k.fill(); k.fillStyle = '#0a0b0b'; k.beginPath(); k.arc(x, y, R, 0, 7); k.fill(); for (let i = 0; i <= 20; i++) { const a = 2.36 + i / 20 * 4.71, c = Math.cos(a), s = Math.sin(a), l = i % 5 ? 0.86 : 0.74; k.strokeStyle = i > 16 ? '#ff4a35' : '#e9f2dc'; k.lineWidth = i % 5 ? 1.5 : 3; k.beginPath(); k.moveTo(x + c * R * l, y + s * R * l); k.lineTo(x + c * R * 0.95, y + s * R * 0.95); k.stroke(); } k.fillStyle = '#cfe0b8'; k.font = `700 ${Math.round(R * 0.26)}px Arial`; k.textAlign = 'center'; k.fillText(nome, x, y + R * 0.55); });
    for (let i = 0; i < 6; i++) { k.fillStyle = '#8d9093'; k.beginPath(); k.arc(40 + i * 86, 238, 5, 0, 7); k.fill(); }
}
const AV_MOSTR = [[92, 92, 62, 'KM/H'], [256, 84, 66, 'ALT'], [420, 92, 62, 'RPM'], [174, 196, 32, '°C'], [338, 196, 32, 'ÓLEO']];

/* ---------------- montagem ---------------- */
function aviaoCriar() {
    const A = new THREE.Group(), C = A.corpo = new THREE.Group(), Std = o => new THREE.MeshStandardMaterial(o); A.add(C); A.rotation.order = 'YXZ';
    const casco = avPinturaCasco(), asa = avPinturaAsa(), nariz = avPinturaNariz(), folha = (f, bump, o) => Std({ map: f.cor, bumpMap: f.relevo, bumpScale: bump, roughnessMap: f.brilho, metalnessMap: f.brilho, roughness: 1, metalness: 1, ...o });
    const M = A.mat = {
        casco: folha(casco, 2.2), asa: folha(asa, 2.6), nariz: folha(nariz, 1.1), leme: Std({ map: avPinturaLeme(), roughness: 0.42 }),
        vermelho: Std({ color: AV_VERM, roughness: 0.3 }), cromo: Std({ color: '#d5d8dc', roughness: 0.13, metalness: 1 }), aluminio: Std({ color: '#a9adb1', roughness: 0.42, metalness: 0.9 }), aleta: Std({ color: '#44474a', roughness: 0.55, metalness: 0.75 }), carter: Std({ color: '#6d757c', roughness: 0.45, metalness: 0.7 }),
        preto: Std({ color: '#131416', roughness: 0.62 }), cobre: Std({ color: '#b9713c', roughness: 0.35, metalness: 0.9 }), escape: Std({ color: '#6b4a3a', roughness: 0.6, metalness: 0.7 }), borracha: Std({ color: '#191919', roughness: 0.92 }), couro: Std({ color: '#5b3a22', roughness: 0.62 }), dentro: Std({ color: '#4d5b45', roughness: 0.8, side: THREE.DoubleSide }),
        vidro: Std({ color: '#cfe6ea', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }),
        madeira: Std({ map: telaTex(256, 64, k => { for (let i = 0; i < 9; i++) { k.fillStyle = i % 2 ? '#7a4520' : '#5a3015'; k.fillRect(0, i * 7.2, 256, 7.4); } for (let i = 0; i < 260; i++) { k.fillStyle = `rgba(${i % 2 ? '30,12,4' : '210,140,80'},.13)`; k.fillRect(hash(i) * 256, hash(i * 3) * 64, 20 + hash(i * 5) * 60, 1); } }), roughness: 0.26 })
    };
    A.reflexos = Object.values(M).filter(m => m !== M.dentro && m !== M.borracha && m !== M.couro);
    const som = (g, m, pai = C) => { const q = new THREE.Mesh(g, m); q.castShadow = !m.transparent; q.receiveShadow = true; pai.add(q); return q; }, disco = (r0, r1, h, x, y, z, n = 20) => new THREE.CylinderGeometry(r1, r0, h, n).rotateX(Math.PI / 2).translate(x, y, z);     // r1 = lado da frente
    const giraZ = (g, a) => g.rotateZ(a), esp = (g, l) => l > 0 ? g : espelhaX(g);

    /* --- casco: o buraco da cabine sai da própria malha e ganha borda de couro --- */
    const cab = { z: -0.5, a: 0.4, b: 0.262 }, naCabine = (x, y, z) => y > 0.2 && Math.pow(x / cab.b, 2) + Math.pow((z - cab.z) / cab.a, 2) < 1;
    som(avLoft(AV_SECOES, 110, 72, { fora: naCabine }), M.casco);
    som(avMalha(20, 40, (i, j) => { const z = 0.05 - i * 1.15; return avCasco(z, j, AV_SECOES, 0.022); }, (x, y, z) => naCabine(x, y, z)), M.dentro);
    som(fundir([0.045, -1.09].map(z => avMalha(6, 40, (i, j) => { const p = avCasco(z, j, AV_SECOES, 0.022), c = avSecao(z)[4]; return [p[0] * i, c + (p[1] - c) * i, z]; }))), M.dentro);          // anteparas
    som(caixaG(0.6, 0.02, 1.1, 0, -0.3, -0.52), M.aleta);
    som(avMalha(60, 10, (i, j) => { const a = i * 6.2832, b = j * 6.2832, x = Math.cos(a) * (cab.b + 0.008), z = cab.z + Math.sin(a) * (cab.a + 0.008), r = 0.031; return [x + Math.cos(a) * Math.cos(b) * r, avTopo(x, z) + Math.sin(b) * r + 0.004, z + Math.sin(a) * Math.cos(b) * r]; }), M.couro);
    // apoio de cabeça e a carenagem que desce até a cauda
    som(avLoft([[-0.93, 0.03, 0.05, 0.1, 0.56, 2], [-1.0, 0.12, 0.14, 0.2, 0.55, 2.2], [-1.2, 0.135, 0.16, 0.24, 0.51, 2.2], [-1.7, 0.1, 0.13, 0.2, 0.41, 2.1], [-2.2, 0.045, 0.06, 0.12, 0.31, 2], [-2.5, 0.012, 0.02, 0.05, 0.26, 2]], 30, 26), M.vermelho);
    som(new THREE.TorusGeometry(0.075, 0.04, 10, 20).scale(1, 1.15, 0.9).translate(0, 0.6, -0.95), M.couro);
    // nariz de alumínio entre a parede de fogo e o motor
    som(avLoft([[1.36, 0.4, 0.4, 0.4, 0, 2], [1.3, 0.452, 0.452, 0.452, 0, 2], [1.12, 0.488, 0.49, 0.49, 0, 2.02], [0.86, 0.494, 0.499, 0.51, 0, 2.05]], 14, 64), M.nariz); som(disco(0.4, 0.4, 0.02, 0, 0, 1.355, 40), M.aleta);

    /* --- motor radial de 7 cilindros, com aletas, varetas, velas e anel de velocidade --- */
    const pc = { aleta: [], aluminio: [], cromo: [], cobre: [], preto: [], escape: [] };
    for (let i = 0; i < 7; i++) {
        const a = i / 7 * 6.2832, gz = g => giraZ(g, -a), cil = [], y0 = 0.2;
        for (let q = 0; q < 9; q++) cil.push(new THREE.CylinderGeometry(0.081 - q * 0.0016, 0.081 - q * 0.0016, 0.008, 18).translate(0, y0 + 0.03 + q * 0.021, 1.52)); cil.push(new THREE.CylinderGeometry(0.058, 0.062, 0.21, 14).translate(0, y0 + 0.1, 1.52));
        pc.aleta.push(gz(fundir(cil)));
        const cab2 = [new THREE.CylinderGeometry(0.052, 0.078, 0.062, 16).translate(0, y0 + 0.245, 1.52)]; for (let q = 0; q < 4; q++) cab2.push(new THREE.BoxGeometry(0.15, 0.007, 0.13).translate(0, y0 + 0.222 + q * 0.017, 1.52)); pc.aluminio.push(gz(fundir(cab2)));
        pc.preto.push(gz(fundir([-1, 1].map(s => new THREE.CylinderGeometry(0.024, 0.026, 0.055, 10).rotateX(0.5).translate(s * 0.045, y0 + 0.285, 1.545)))));
        pc.cromo.push(gz(fundir([-1, 1].map(s => tuboG(0.008, [s * 0.03, 0.17, 1.63], [s * 0.045, y0 + 0.28, 1.575], 6)))));
        pc.cobre.push(gz(fundir([tuboG(0.0055, [0.06, 0.19, 1.6], [0.078, y0 + 0.2, 1.575], 5), tuboG(0.0055, [0.078, y0 + 0.2, 1.575], [0.03, y0 + 0.25, 1.59], 5)])), gz(new THREE.CylinderGeometry(0.009, 0.009, 0.04, 6).rotateX(1.2).translate(0.028, y0 + 0.25, 1.6)));
        pc.escape.push(gz(tuboG(0.022, [0.03, y0 + 0.22, 1.47], [0.03, y0 + 0.17, 1.375], 8)));
    }
    pc.aluminio.push(new THREE.TorusGeometry(0.185, 0.012, 8, 36).translate(0, 0, 1.612));                                  // chicote das velas
    pc.escape.push(new THREE.TorusGeometry(0.375, 0.03, 10, 48).translate(0, 0, 1.385));                                     // coletor de escape
    for (const s of [1, -1]) pc.escape.push(tuboG(0.036, [s * 0.2, -0.32, 1.38], [s * 0.36, -0.47, 1.12], 12), tuboG(0.036, [s * 0.36, -0.47, 1.12], [s * 0.39, -0.53, 0.62], 12));
    som(fundir([disco(0.215, 0.215, 0.13, 0, 0, 1.52, 28), disco(0.21, 0.15, 0.07, 0, 0, 1.62, 28), disco(0.14, 0.085, 0.11, 0, 0, 1.7, 24), ...Array.from({ length: 14 }, (_, i) => new THREE.CylinderGeometry(0.009, 0.009, 0.02, 6).rotateX(Math.PI / 2).translate(Math.cos(i * 0.4488) * 0.17, Math.sin(i * 0.4488) * 0.17, 1.652))]), M.carter);
    for (const k in pc) som(fundir(pc[k]), M[k]);
    // anel de velocidade: um aerofólio em volta do motor, espelhado
    som(avMalha(28, 72, (i, j) => { const q = i < 0.5 ? 1 - i * 2 : i * 2 - 1, fora = i < 0.5, c = q * q * (1.5 - 0.5 * q), e = avPerfil(c, 0.12) * 0.34, a = j * 6.2832, R = 0.566 + (fora ? e * 1.35 : -e * 0.7) + Math.sin(c * 3.14) * 0.008 - c * 0.018; return [Math.cos(a) * R, Math.sin(a) * R, 1.705 - c * 0.34]; }, null, false), M.cromo);
    som(fundir(Array.from({ length: 7 }, (_, i) => giraZ(tuboG(0.009, [0, 0.42, 1.5], [0, 0.558, 1.52], 6), -(i + 0.5) / 7 * 6.2832))), M.aluminio);

    /* --- hélice de madeira com ponta de latão, e o disco que ela vira quando gira --- */
    const H = A.helice = new THREE.Group(); H.position.z = 1.8; C.add(H);
    const pa = s => avMalha(26, 14, (i, j) => { const r = 0.05 + i * 0.93, k = j * 2 - 1, larg = 0.084 * Math.pow(Math.sin(Math.PI * clamp(0.13 + i * 0.79, 0, 1)), 0.7) + 0.012, tor = Math.atan(0.32 / (r + 0.12)), c = Math.abs(k), e = (0.045 * (1 - i) + 0.014) * Math.sqrt(Math.max(0, 1 - (1 - c * 2 > 0 ? 0 : 0) - Math.pow(Math.abs(c * 2 - 1), 2.4))) * Math.sign(k || 1), x = (c - 0.45) * larg * 2; return [s * (x * Math.cos(tor) - e * Math.sin(tor)), s * r, x * Math.sin(tor) + e * Math.cos(tor), i, 0.5 + x * 3]; });
    H.pas = new THREE.Group(); H.add(H.pas); som(fundir([pa(1), pa(-1)]), M.madeira, H.pas);
    som(fundir([1, -1].map(s => { const g = pa(s), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i)) < 0.86) p.setXYZ(i, 0, s * 0.86, 0); else p.setZ(i, p.getZ(i) * 1.12), p.setX(i, p.getX(i) * 1.03); return g; })), M.cobre, H.pas);
    som(fundir([disco(0.075, 0.075, 0.11, 0, 0, 0, 20), ...Array.from({ length: 6 }, (_, i) => disco(0.011, 0.011, 0.03, Math.cos(i * 1.047) * 0.05, Math.sin(i * 1.047) * 0.05, 0.065, 6))]), M.aluminio, H); som(disco(0.05, 0.012, 0.06, 0, 0, 0.09, 16), M.cromo, H);
    A.discoU = { a: { value: 0 }, giro: { value: 0 }, sol: { value: new THREE.Color('#fff2d6') } };
    A.disco = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: A.discoU, vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        // duas pás borradas, a ponta de latão vira um aro e a luz risca um arco
        fragmentShader: 'varying vec2 p; uniform float a,giro; uniform vec3 sol; void main(){ float r=length(p); if(r>.985||r<.07) discard; float an=atan(p.y,p.x)-giro; float pa=pow(abs(cos(an)),14.)*.42+.16; float aro=smoothstep(.84,.88,r)*(1.-smoothstep(.95,.985,r)); float br=pow(max(0.,cos(atan(p.y,p.x)-.9)),26.)+pow(max(0.,cos(atan(p.y,p.x)+2.25)),30.)*.7; vec3 c=mix(vec3(.10,.06,.035),vec3(.75,.42,.16),aro)+sol*br*.55*smoothstep(.1,.7,r); float al=a*(pa*mix(1.,.62,r)+aro*.12+br*.2); gl_FragColor=vec4(c,al*smoothstep(.07,.16,r));\n#include <colorspace_fragment>\n}' })); A.disco.position.z = 1.81; A.disco.renderOrder = 6; C.add(A.disco);

    /* --- asas, ailerons e tirantes --- */
    A.ail = []; const asas = [], S0 = 0.5, S1 = 0.9, CA = 0.755;
    for (const l of [1, -1]) {
        asas.push(avAsa(l, 0.05, S0, 0, 1, 16, 14), avAsa(l, S0, S1, 0, CA, 12, 14), avAsa(l, S1, 1, 0, 1, 12, 14));
        const a = avPontoAsa(S0, CA + 0.02, true), b = avPontoAsa(S1, CA + 0.02, true), eixo = new THREE.Vector3(l * (b[0] - a[0]), b[1] - a[1], b[2] - a[2]).normalize(), g = avAsa(l, S0 + 0.004, S1 - 0.004, CA + 0.016, 1, 12, 7), p = new THREE.Group(), o = [l * a[0], a[1] - 0.03, a[2]];
        g.translate(-o[0], -o[1], -o[2]); p.position.set(...o); som(g, M.asa, p); p.eixo = l > 0 ? eixo : eixo.negate(); C.add(p); A.ail.push(p);
        // dobradiças e o braço de comando
        som(fundir([0.58, 0.7, 0.82].map(s => { const q = avPontoAsa(s, CA + 0.005, false); return caixaG(0.02, 0.05, 0.1, l * q[0], q[1] - 0.005, q[2]); })), M.aluminio);
    }
    som(fundir(asas), M.asa);
    const fio = (a, b, r = 0.0065) => tuboG(r, a, b, 5), fios = [], junta = (s, c, cima) => { const p = avPontoAsa(s, c, cima); return p; };
    for (const l of [1, -1]) { const L = p => [l * p[0], p[1], p[2]]; fios.push(fio(L(junta(0.56, 0.16, true)), [l * 0.3, 0.44, 0.42]), fio(L(junta(0.56, 0.6, true)), [l * 0.3, 0.44, 0.1]), fio(L(junta(0.52, 0.16, false)), [l * 0.86, -0.98, 0.5]), fio(L(junta(0.52, 0.6, false)), [l * 0.86, -0.98, 0.36])); }

    /* --- cauda: planos fixos e móveis --- */
    const uvT = (h, z, l) => [clamp((-z - 2.2) / 1.9, 0.01, 0.47), h], bordaH = h => { const r = Math.sqrt(Math.max(0.02, 1 - Math.pow(clamp((h - 0.55) / 0.45, 0, 1), 2))); return [-2.62 + 0.38 * r - h * 0.1 + 0.02, -2.62 - 0.42 * (0.25 + 0.75 * r)]; }, bordaV = h => { const r = Math.sqrt(Math.max(0.03, 1 - Math.pow(clamp((h - 0.45) / 0.55, 0, 1), 2))); return [-2.72 + 0.42 * r * (1 - h * 0.35), -2.74 - 0.5 * (0.2 + 0.8 * r)]; };
    const porH = l => (h, e, z) => [l * (0.03 + h), 0.16 + e, z], porV = (h, e, z) => [e, 0.16 + h, z];
    const viraFace = g => { const i = g.index.array; for (let q = 0; q < i.length; q += 3) { const t = i[q]; i[q] = i[q + 1]; i[q + 1] = t; } suavizar(g); return g; };
    som(fundir([1, -1].map(l => { const g = avCauda(1.12, bordaH, 0, 0.52, 0.16, porH(l), uvT); return l > 0 ? g : viraFace(g); })), M.leme);
    A.prof = new THREE.Group(); A.prof.position.set(0, 0.16, -2.66); C.add(A.prof); som(fundir([1, -1].map(l => { const g = avCauda(1.12, bordaH, 0.54, 1, 0.16, porH(l), uvT).translate(0, -0.16, 2.66); return l > 0 ? g : viraFace(g); })), M.leme, A.prof);
    som(viraFace(avCauda(0.98, bordaV, 0, 0.5, 0.16, porV, (h, z) => [0.2, h])), M.leme);
    A.lemeV = new THREE.Group(); A.lemeV.position.set(0, 0, -2.79); C.add(A.lemeV); som(viraFace(avCauda(0.98, bordaV, 0.52, 1, 0.16, porV, (h, z) => [0.55 + clamp((-z - 2.7) / 0.6, 0, 0.44), h]).translate(0, 0, 2.79)), M.leme, A.lemeV);
    for (const l of [1, -1]) fios.push(fio([l * 0.62, 0.17, -2.5], [0.01, 0.82, -2.62]), fio([l * 0.62, 0.15, -2.5], [l * 0.05, -0.0, -2.62]), fio([l * 0.26, 0.2, -1.5], [l * 0.12, 0.24, -2.72], 0.004));
    fios.push(fio([0, 0.76, -1.15], [0, 1.1, -2.8], 0.0035)); som(fundir(fios), M.cromo);          // antena

    /* --- trem de pouso: carenagens em gota, rodas e bequilha --- */
    const trem = [], pol = [], rod = []; A.rodas = [];
    for (const l of [1, -1]) {
        const x = l * 0.86, y = -1.02, z = 0.46;
        pol.push(avLoft([[0.42, 0.02, 0.03, 0.03, 0.02, 2], [0.34, 0.085, 0.12, 0.1, 0.02, 2.1], [0.14, 0.12, 0.215, 0.13, 0.01, 2.2], [-0.1, 0.112, 0.2, 0.13, 0.01, 2.2], [-0.42, 0.06, 0.1, 0.09, 0.02, 2], [-0.66, 0.008, 0.015, 0.015, 0.03, 2]], 26, 24).translate(x, y + 0.03, z));
        trem.push(fundir([[0.5, 0.42], [0.24, 0.42]].map(([dz, c]) => { const a = [l * 0.52, -0.42, dz + 0.02], b = [x, y + 0.14, z + (dz - 0.36) * 0.35], g = avLoft([[0.5, 0.012, 0.055, 0.055, 0, 2], [-0.5, 0.012, 0.045, 0.045, 0, 2]], 2, 12), v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = v.length(); g.scale(1.5, 0.85, L).applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), v.normalize()))); return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); })));
        const R = new THREE.Group(); R.position.set(x, y - 0.06, z + 0.06); som(new THREE.TorusGeometry(0.135, 0.058, 12, 28).rotateY(Math.PI / 2), M.borracha, R); som(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 18).rotateZ(Math.PI / 2), M.aluminio, R); C.add(R); A.rodas.push(R);
    }
    som(fundir(pol), M.vermelho); som(fundir(trem), M.vermelho); som(fundir([tuboG(0.018, [0, 0.0, -2.62], [0, -0.17, -2.86]), tuboG(0.012, [0, -0.0, -2.8], [0, -0.17, -2.86])]), M.aluminio);
    { const R = new THREE.Group(); R.position.set(0, -0.2, -2.88); som(new THREE.TorusGeometry(0.05, 0.026, 8, 18).rotateY(Math.PI / 2), M.borracha, R); C.add(R); A.rodas.push(R); }
    A.chaoY = -1.02 - 0.06 - 0.193;                                       // altura do ponto mais baixo das rodas

    /* --- cabine: painel com ponteiros vivos, manche e para-brisa de três folhas --- */
    const pt = telaTex(512, 256, avPainel); const pg = new THREE.PlaneGeometry(0.62, 0.31, 14, 5).rotateY(Math.PI).rotateX(0.12).translate(0, 0.3, -0.1); { const p = pg.attributes.position, u = pg.attributes.uv; for (let i = 0; i < p.count; i++) { const t = avTopo(p.getX(i), p.getZ(i)) - 0.03; if (p.getY(i) > t) { u.setY(i, 0.5 + (t - 0.3) / 0.31); p.setY(i, t); } } }          // o canto acompanha a curva do casco, sem furar
    som(pg, Std({ map: pt, roughness: 0.5, emissive: '#ffffff', emissiveMap: pt, emissiveIntensity: 0.16 }));
    A.pont = AV_MOSTR.map(([x, y, R]) => { const p = new THREE.Group(), e = R / 512 * 0.62; p.position.set(0.31 - x / 512 * 0.62, 0.3 + (0.5 - y / 256) * 0.31, -0.106); som(new THREE.BoxGeometry(e * 0.09, e * 0.95, 0.002).translate(0, e * 0.35, 0), new THREE.MeshBasicMaterial({ color: '#ffe9c0' }), p); C.add(p); return p; });
    A.manche = new THREE.Group(); A.manche.position.set(0, -0.15, -0.33); som(fundir([tuboG(0.013, [0, 0, 0], [0, 0.32, 0.02]), tuboG(0.021, [0, 0.29, 0.02], [0, 0.4, 0.026], 10)]), M.preto, A.manche); C.add(A.manche);
    som(fundir([caixaG(0.42, 0.06, 0.4, 0, -0.18, -0.68), caixaG(0.42, 0.6, 0.06, 0, 0.1, -0.88, -0.12)]), M.couro);
    const pb = [[-0.27, 0.465, -0.2], [-0.15, 0.53, -0.02], [0.15, 0.53, -0.02], [0.27, 0.465, -0.2]], pbT = [[-0.225, 0.69, -0.29], [-0.125, 0.77, -0.16], [0.125, 0.77, -0.16], [0.225, 0.69, -0.29]], vg = [];
    for (let i = 0; i < 3; i++) { const q = [pb[i], pb[i + 1], pbT[i], pbT[i + 1]], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); g.setIndex([0, 1, 2, 1, 3, 2]); g.computeVertexNormals(); vg.push(g); }
    A.vidro = som(fundir(vg), M.vidro); A.vidro.renderOrder = 5;
    som(fundir([...[0, 1, 2].flatMap(i => [tuboG(0.0085, pb[i], pb[i + 1], 6), tuboG(0.0085, pbT[i], pbT[i + 1], 6)]), ...[0, 1, 2, 3].map(i => tuboG(0.0085, pb[i], pbT[i], 6)), ...[0, 3].map(i => tuboG(0.006, pbT[i], [pb[i][0] * 0.94, 0.5, -0.36], 5))]), M.cromo);

    /* --- miudezas: tubo de Pitot, tampa do tanque, degrau, farol e luzes de navegação --- */
    const q0 = avPontoAsa(0.68, 0.1, false); som(fundir([tuboG(0.008, [q0[0], q0[1] - 0.02, q0[2]], [q0[0], q0[1] - 0.09, q0[2] + 0.04]), tuboG(0.007, [q0[0], q0[1] - 0.09, q0[2] - 0.03], [q0[0], q0[1] - 0.09, q0[2] + 0.36]), new THREE.CylinderGeometry(0.036, 0.04, 0.03, 16).translate(0, 0.545, 0.42), new THREE.CylinderGeometry(0.02, 0.02, 0.02, 10).translate(0, 0.565, 0.42), tuboG(0.011, [0.36, -0.3, -0.95], [0.52, -0.42, -0.95]), tuboG(0.012, [0.52, -0.42, -0.9], [0.52, -0.42, -1.02])]), M.cromo);
    const ponta = avPontoAsa(0.975, 0.35, true), brilhoT = A.brilhoT = telaTex(64, 64, k => { const g = k.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,.75)'); g.addColorStop(0.5, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = g; k.fillRect(0, 0, 64, 64); });
    A.luzes = [['#ff2a1c', ponta[0] + 0.02, ponta[1] - 0.005, ponta[2]], ['#28ff6a', -ponta[0] - 0.02, ponta[1] - 0.005, ponta[2]], ['#ffffff', 0, 0.2, -3.27]].map(([c, x, y, z]) => { som(new THREE.IcosahedronGeometry(0.03, 2).scale(1, 0.75, 1.6).translate(x, y, z), new THREE.MeshBasicMaterial({ color: c })); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilhoT, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.position.set(x, y, z); C.add(s); return s; });
    // chama curta nos escapes, visível na penumbra
    A.chamas = [1, -1].map(l => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilhoT, color: '#5f8dff', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false })); s.position.set(l * 0.39, -0.535, 0.56); C.add(s); return s; });

    /* --- emblema do jogador e marcas de garra (aparecem conforme o avião apanha) --- */
    A.emb = novaTela(256, 256); A.embT = new THREE.CanvasTexture(A.emb); A.embT.colorSpace = THREE.SRGBColorSpace; A.embT.anisotropy = 4;
    const embM = Std({ map: A.embT, transparent: true, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -2 }); A.reflexos.push(embM);
    for (const v of [0.25, 0.75]) som(avMalha(10, 10, (i, j) => { const l = v < 0.5 ? 1 : -1, z = -1.17 + (i - 0.5) * -0.34, vv = v + l * (0.012 + (j - 0.5) * 0.145), p = avCasco(z, vv, AV_SECOES, -0.004); return [...p, l > 0 ? i : 1 - i, j]; }, null, v < 0.5), embM);
    const garraT = telaTex(256, 256, k => { for (let i = 0; i < 4; i++) { const x = 44 + i * 52, c = 110 + hash(i) * 30; k.save(); k.translate(x, 128); k.rotate(0.16 + hash(i * 3) * 0.08); for (const [w, cor] of [[15, 'rgba(60,34,18,.85)'], [10, '#0d0a08'], [3, '#5d4730']]) { k.fillStyle = cor; k.beginPath(); k.moveTo(0, -c); for (let y = -c; y <= c; y += 14) k.lineTo(w * (1 - Math.pow(y / c, 2)) * (0.75 + hash(y + i) * 0.5), y); for (let y = c; y >= -c; y -= 14) k.lineTo(-w * (1 - Math.pow(y / c, 2)) * (0.75 + hash(y * 2 + i) * 0.5), y); k.fill(); } k.strokeStyle = 'rgba(245,235,205,.9)'; k.lineWidth = 2; for (let y = -c * 0.7; y < c * 0.7; y += 23) { k.beginPath(); k.moveTo(10, y); k.lineTo(17 + hash(y) * 9, y - 6); k.stroke(); } k.restore(); } });
    const garraM = Std({ map: garraT, transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3 });
    A.garras = [[1, 0.42, 0.2], [-1, 0.6, 0.12]].map(([l, s, c]) => { const m = som(avMalha(8, 8, (i, j) => { const p = avPontoAsa(s + (i - 0.5) * 0.2, c + j * 0.52, true); return [l * p[0], p[1] + 0.006, p[2], i, 1 - j]; }, null, l < 0), garraM); m.visible = false; m.castShadow = false; return m; });

    const grandes = [M.casco, M.asa, M.leme, M.vermelho, M.nariz, M.madeira, M.borracha];
    C.traverse(m => { m.frustumCulled = false; if (m.isMesh && m !== A.disco) m.castShadow = grandes.includes(m.material); });          // parafuso e cabo não fazem sombra que se veja
    A.giro = 0; A.rpm = 0; aviaoVestir(A); return A;
}
function espelhaX(g) { const p = g.attributes.position, i = g.index.array; for (let q = 0; q < p.count; q++) p.setX(q, -p.getX(q)); for (let q = 0; q < i.length; q += 3) { const t = i[q]; i[q] = i[q + 1]; i[q + 1] = t; } return g; }
// a foto do perfil vira o emblema na lateral
function aviaoVestir(A) { avEmblema(A.emb.getContext('2d')); A.embT.needsUpdate = true; }

/* e = { rpm 0..1, ail, prof, leme (-1..1), vel, alt, tensao, vidas, t, penumbra, roda } */
const avQ = {};
function aviaoPose(A, e) {
    A.rpm += (e.rpm - A.rpm) * 0.08; const r = A.rpm;
    A.giro += r < 0.35 ? r * 0.75 : 0.26 + (r - 0.35) * 2.1; A.helice.rotation.z = A.giro;
    // acima de um certo giro o olho não vê mais as pás, vê o disco
    const borrao = clamp((r - 0.22) / 0.25, 0, 1); A.helice.pas.visible = borrao < 0.93; A.discoU.a.value = borrao; A.discoU.giro.value = A.giro * 0.13; A.disco.visible = borrao > 0.01;
    const q = avQ.q || (avQ.q = new THREE.Quaternion());
    A.ail[0].quaternion.copy(q.setFromAxisAngle(A.ail[0].eixo, e.ail * 0.38)); A.ail[1].quaternion.copy(q.setFromAxisAngle(A.ail[1].eixo, -e.ail * 0.38));
    A.prof.rotation.x = e.prof * 0.42; A.lemeV.rotation.y = e.leme * 0.42; A.manche.rotation.set(e.prof * -0.24, 0, -e.ail * 0.28);
    A.rodas.forEach(o => { o.rotation.x += e.roda || 0; });
    // o motor sacode a célula: muito na lenta, quase nada a pleno
    const tr = r > 0.02 ? 0.0022 + 0.011 * Math.max(0, 0.45 - r) : 0, t = e.t; A.corpo.position.set(Math.sin(t * 61) * tr, Math.sin(t * 83 + 1) * tr, 0); A.corpo.rotation.z = Math.sin(t * 47) * tr * 1.6;
    const pt = (i, v) => { const o = A.pont[i], alvo = 2.36 - Math.PI + 3.1416 + clamp(v, 0, 1) * 4.71; o.v = (o.v || 0) + (alvo - (o.v || 0)) * 0.12; o.rotation.z = o.v - 1.5708 + Math.sin(t * 40 + i) * 0.012; };
    pt(0, e.vel); pt(1, e.alt); pt(2, r * 0.9); pt(3, 0.45 + (3 - e.vidas) * 0.2); pt(4, r ? 0.7 - (3 - e.vidas) * 0.2 : 0);
    const pisca = t % 1.1 < 0.09 || (t % 1.1 > 0.18 && t % 1.1 < 0.25);
    A.luzes.forEach((s, i) => { const f = (i === 2 ? (pisca ? 1 : 0.12) : 0.55 + e.penumbra * 0.45); s.scale.setScalar(0.35 + e.penumbra * 0.75); s.material.opacity = f * (0.25 + e.penumbra * 0.75) * (r > 0.02 ? 1 : 0); });
    A.chamas.forEach((s, i) => { const f = Math.pow(Math.abs(Math.sin(t * 37 + i * 2) * Math.sin(t * 23)), 0.6); s.material.color.set(e.vidas < 2 ? '#ff8a2a' : '#6f97ff'); s.material.opacity = clamp(r * (e.penumbra * 0.75 + (3 - e.vidas) * 0.28), 0, 0.9) * (0.35 + f * 0.65); s.scale.set(0.13 + f * 0.08, 0.13, 1); });
    A.garras[0].visible = e.vidas < 3; A.garras[1].visible = e.vidas < 2;
}
