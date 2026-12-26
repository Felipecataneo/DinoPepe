/* =========================================================================
   PTEROSSAUROS — os caçadores do Céu Perdido
   O corpo, os braços e o quarto dedo (o que segura a asa) saem do mesmo
   escultor dos outros bichos (bichos3d.js). A membrana é uma malha própria,
   presa aos mesmos ossos: dobra com o braço, estufa com o ar e deixa a luz do
   sol passar, com as fibras aparecendo.

   Nenhum dos dois é dinossauro: são répteis voadores, primos deles.
     ptero   Pteranodonte: crista longa, sem dentes, pega peixe e avião distraído
     quetz   Quetzalcoatlus: 11 m de ponta a ponta, o maior animal que já voou
   Posição de descanso: asas abertas, olhando para +z.
   ========================================================================= */
/* articulações da asa esquerda [x, y, z]: ombro, cotovelo, punho, meio do dedo e ponta;
   "pe" é onde a membrana termina, junto à perna */
const PT_ASA = {
    ptero: { j: [[0.13, 0.05, 0.22], [0.5, 0.07, 0.02], [0.98, 0.08, 0.3], [1.85, 0.05, -0.02], [2.75, 0, -0.62]], pe: [0.13, -0.02, -0.72], raiz: 0.1, frente: [0.1, 0.06, 0.42] },
    quetz: { j: [[0.32, 0.12, 0.45], [1.25, 0.16, -0.05], [2.5, 0.2, 0.75], [4.0, 0.12, 0.25], [5.5, 0, -0.95]], pe: [0.36, -0.05, -1.75], raiz: 0.22, frente: [0.2, 0.1, 1.0] }
};
// bico e crista: lâminas de chifre que nascem de dentro do crânio. cortes = [y, z, meia largura, meia altura]
const PT_FIXO = { p: [0, 0, 0], d: [0, 1, 0] };
function pteroChifre(cortes, cores, listras = 0) {
    const N = 30, S = 16, P = [], C = [], I = [], n = cortes.length - 1, a = new THREE.Color(), b = new THREE.Color(), em = (t, k) => { const x = Math.min(n - 1e-4, t * n), i = Math.floor(x), f = x - i, q = j => cortes[clamp(j, 0, n)][k], m0 = (q(i + 1) - q(i - 1)) / 2, m1 = (q(i + 2) - q(i)) / 2, f2 = f * f, f3 = f2 * f; return (2 * f3 - 3 * f2 + 1) * q(i) + (f3 - 2 * f2 + f) * m0 + (3 * f2 - 2 * f3) * q(i + 1) + (f3 - f2) * m1; };
    for (let i = 0; i <= N; i++) {
        const t = i / N, y = em(t, 0), z = em(t, 1), dy = em(Math.min(1, t + 0.01), 0) - em(Math.max(0, t - 0.01), 0), dz = em(Math.min(1, t + 0.01), 1) - em(Math.max(0, t - 0.01), 1), l = Math.hypot(dy, dz) || 1, L = Math.max(0.0008, em(t, 2)), H = Math.max(0.0008, em(t, 3)), c = Math.min(cores.length - 1.001, t * (cores.length - 1)), ci = Math.floor(c);
        for (let j = 0; j < S; j++) { const g = j / S * 6.2832, x = Math.cos(g) * L, h = Math.sin(g) * H, r = hash(i * 3.1 + j * 7.7) * 0.12; P.push(x, y + h * dz / l, z - h * dy / l); a.set(cores[ci]).lerp(b.set(cores[ci + 1]), c - ci); if (listras) a.lerp(b.set(cores[0]), clamp(Math.sin(t * listras * 6.28 + Math.sin(g) * 0.9) * 0.9, 0, 0.7) * (1 - t)); a.multiplyScalar(0.8 + r + Math.max(0, Math.sin(g)) * 0.16); C.push(a.r, a.g, a.b); }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const k = (j + 1) % S, A = i * S + j, B = i * S + k, D = A + S, E = B + S; I.push(A, B, D, B, E, D); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
Object.assign(BICHOS, {
    ptero: {
        celula: 0.027, liga: 0.06, maciez: 0.05, escama: 100, relevo: 0.0007,
        ossos: [['quadril', '', 0, 0, -0.3], ['peito', 'quadril', 0, 0.02, 0.05], ['pesc1', 'peito', 0, 0.08, 0.34], ['pesc2', 'pesc1', 0, 0.17, 0.52], ['cabeca', 'pesc2', 0, 0.24, 0.68], ['queixo', 'cabeca', 0, 0.2, 0.72],
            ['ombroL', 'peito', 0.13, 0.05, 0.22], ['anteL', 'ombroL', 0.5, 0.07, 0.02], ['dedoL', 'anteL', 0.98, 0.08, 0.3], ['pontaL', 'dedoL', 1.85, 0.05, -0.02], ['coxaL', 'quadril', 0.07, -0.03, -0.38], ['peL', 'coxaL', 0.12, -0.05, -0.68]],
        massas: [M('peito', [0, 0.02, 0.22], 0.15, [0, 0.0, -0.06], 0.135, { ach: 0.92 }), M('quadril', [0, 0, -0.1], 0.13, [0, 0.01, -0.45], 0.06), M('quadril', [0, 0.01, -0.45], 0.05, [0, 0.0, -0.62], 0.02),
            M('pesc1', [0, 0.07, 0.3], 0.085, [0, 0.16, 0.5], 0.062), M('pesc2', [0, 0.16, 0.5], 0.062, [0, 0.235, 0.66], 0.058),
            M('cabeca', [0, 0.25, 0.68], 0.07, [0, 0.245, 0.86], 0.05, { ach: 0.8 }), M('cabeca', [0, 0.245, 0.86], 0.046, [0, 0.23, 1.04], 0.03, { ach: 0.7, k: 0.04 }), M('cabeca', [0, 0.29, 0.68], 0.05, [0, 0.36, 0.52], 0.036, { ach: 0.5, k: 0.04 }), 
            M('queixo', [0, 0.17, 0.75], 0.034, [0, 0.1, 0.88], 0.03, { ach: 0.8, k: 0.02 }),
            M('ombroL', [0.11, 0.05, 0.2], 0.07, [0.5, 0.07, 0.02], 0.04, { k: 0.05 }), M('anteL', [0.5, 0.07, 0.02], 0.04, [0.98, 0.08, 0.3], 0.031), M('dedoL', [0.98, 0.08, 0.3], 0.034, [1.85, 0.05, -0.02], 0.022), M('pontaL', [1.85, 0.05, -0.02], 0.022, [2.75, 0, -0.62], 0.012),
            M('coxaL', [0.06, -0.02, -0.36], 0.05, [0.12, -0.05, -0.68], 0.026), M('peL', [0.12, -0.05, -0.68], 0.026, [0.13, -0.05, -0.94], 0.016)],
        pontas: [{ o: 'cabeca', par: 1, olho: 1, r: 0.02, p: [0.048, 0.275, 0.76], d: [0, 1, 0], cor: '#ffb21e' }, { o: 'cabeca', ...PT_FIXO, g: () => pteroChifre([[0.235, 0.84, 0.02, 0.03], [0.238, 0.96, 0.032, 0.041], [0.23, 1.1, 0.024, 0.033], [0.212, 1.28, 0.016, 0.022], [0.196, 1.44, 0.008, 0.011], [0.19, 1.54, 0.001, 0.001]], ['#e6d2a6', '#dfa253', '#b85a22', '#2e1a12']) }, { o: 'cabeca', ...PT_FIXO, g: () => pteroChifre([[0.3, 0.64, 0.02, 0.04], [0.375, 0.5, 0.024, 0.062], [0.44, 0.34, 0.016, 0.06], [0.485, 0.17, 0.011, 0.043], [0.5, 0.02, 0.006, 0.02], [0.498, -0.06, 0.001, 0.001]], ['#d9bf8c', '#d98a2c', '#b3261a', '#5a120e'], 5) }, { o: 'queixo', ...PT_FIXO, g: () => pteroChifre([[0.165, 0.76, 0.015, 0.02], [0.105, 0.87, 0.026, 0.026], [0.03, 1.0, 0.02, 0.021], [-0.05, 1.14, 0.013, 0.014], [-0.115, 1.27, 0.006, 0.007], [-0.145, 1.34, 0.001, 0.001]], ['#e0cba0', '#d29a55', '#a85a28', '#2e1a12']) }, ...[-0.03, 0, 0.03].map(q => ({ o: 'anteL', r: 0.009, h: 0.09, p: [0.98 + q, 0.07, 0.33], d: [q * 6, -0.6, 0.8], cor: '#17120e' })), ...[-0.02, 0.02].map(q => ({ o: 'peL', r: 0.009, h: 0.07, p: [0.13 + q, -0.05, -0.94], d: [q * 5, -0.7, -0.6], cor: '#17120e' }))],
        pintar(c, x, y, z, n, o) {
            const m = mancha(x, y, z, 5), d = tinta.v || (tinta.v = new THREE.Color()), a = Math.abs(x);
            tinta(c, '#3a2a22', '#7a5a42', '#d9c6a2', n, m);
            if (o.startsWith('cabeca') || o === 'queixo') { c.lerp(d.set('#e9d3a4'), 0.7); if (z > 0.86) c.lerp(d.set('#c9752a'), clamp((z - 0.86) * 3, 0, 0.8)); if (z < 0.68 && o === 'cabeca') c.lerp(d.set(Math.sin(z * 34) > 0.1 ? '#b3261a' : '#e9a02c'), clamp((0.68 - z) * 5, 0, 1)); }
            if (a > 0.45) c.lerp(d.set('#2e211b'), 0.65);
            c.multiplyScalar(0.9 + m * 0.4);
            if (o === 'queixo' && n[1] > 0.6) c.set('#8c3030');
        }
    },
    quetz: {
        celula: 0.062, liga: 0.17, maciez: 0.13, escama: 46, relevo: 0.0016,
        ossos: [['quadril', '', 0, 0, -0.8], ['peito', 'quadril', 0, 0.06, 0.1], ['pesc1', 'peito', 0, 0.2, 0.85], ['pesc2', 'pesc1', 0, 0.5, 1.7], ['pesc3', 'pesc2', 0, 0.82, 2.55], ['cabeca', 'pesc3', 0, 1.08, 3.3], ['queixo', 'cabeca', 0, 0.98, 3.42],
            ['ombroL', 'peito', 0.32, 0.12, 0.45], ['anteL', 'ombroL', 1.25, 0.16, -0.05], ['dedoL', 'anteL', 2.5, 0.2, 0.75], ['pontaL', 'dedoL', 4.0, 0.12, 0.25], ['coxaL', 'quadril', 0.2, -0.06, -0.95], ['peL', 'coxaL', 0.33, -0.12, -1.75]],
        massas: [M('peito', [0, 0.05, 0.5], 0.4, [0, 0.0, -0.15], 0.36, { ach: 0.92 }), M('quadril', [0, 0, -0.25], 0.33, [0, 0.0, -1.1], 0.15), M('quadril', [0, 0, -1.1], 0.13, [0, 0, -1.5], 0.04),
            M('pesc1', [0, 0.18, 0.75], 0.235, [0, 0.48, 1.65], 0.165), M('pesc2', [0, 0.48, 1.65], 0.165, [0, 0.8, 2.5], 0.145, { k: 0.02 }), M('pesc3', [0, 0.8, 2.5], 0.145, [0, 1.06, 3.25], 0.14, { k: 0.02 }),
            M('cabeca', [0, 1.12, 3.3], 0.2, [0, 1.12, 3.75], 0.15, { ach: 0.72 }), M('cabeca', [0, 1.11, 3.75], 0.14, [0, 1.05, 4.25], 0.1, { ach: 0.62, k: 0.09 }), M('cabeca', [0.1, 1.2, 3.52], 0.05, [0.09, 1.18, 3.78], 0.04, { par: 1, k: 0.05 }),
            M('queixo', [0, 0.9, 3.44], 0.1, [0, 0.68, 3.84], 0.08, { ach: 0.7, k: 0.05 }),
            M('ombroL', [0.24, 0.12, 0.42], 0.2, [1.25, 0.16, -0.05], 0.12, { k: 0.14 }), M('anteL', [1.25, 0.16, -0.05], 0.125, [2.5, 0.2, 0.75], 0.088), M('dedoL', [2.5, 0.2, 0.75], 0.1, [4.0, 0.12, 0.25], 0.062), M('pontaL', [4.0, 0.12, 0.25], 0.062, [5.5, 0, -0.95], 0.03),
            M('coxaL', [0.17, -0.04, -0.9], 0.14, [0.33, -0.12, -1.75], 0.07), M('peL', [0.33, -0.12, -1.75], 0.07, [0.36, -0.12, -2.4], 0.04)],
        pontas: [{ o: 'cabeca', par: 1, olho: 1, r: 0.056, p: [0.118, 1.19, 3.66], d: [0, 1, 0], cor: '#ffa516' }, { o: 'cabeca', ...PT_FIXO, g: () => pteroChifre([[1.09, 3.7, 0.05, 0.08], [1.08, 4.0, 0.086, 0.13], [1.045, 4.4, 0.066, 0.1], [0.99, 4.9, 0.044, 0.064], [0.93, 5.35, 0.024, 0.032], [0.89, 5.72, 0.002, 0.002]], ['#bda27a', '#8d6a45', '#4e3323', '#1c120d']) }, { o: 'cabeca', ...PT_FIXO, g: () => pteroChifre([[1.1, 4.34, 0.02, 0.03], [1.2, 4.02, 0.034, 0.13], [1.3, 3.68, 0.036, 0.23], [1.36, 3.38, 0.03, 0.2], [1.36, 3.12, 0.018, 0.11], [1.35, 2.95, 0.002, 0.004]], ['#d98a2c', '#c2301b', '#f0a02a', '#8a1a12'], 4) }, { o: 'queixo', ...PT_FIXO, g: () => pteroChifre([[0.86, 3.5, 0.04, 0.05], [0.68, 3.82, 0.076, 0.075], [0.5, 4.15, 0.056, 0.058], [0.27, 4.6, 0.036, 0.038], [0.08, 5.0, 0.018, 0.02], [-0.03, 5.26, 0.002, 0.002]], ['#b89c74', '#8d6a45', '#4e3323', '#1c120d']) }, ...[-0.08, 0, 0.08].map(q => ({ o: 'anteL', r: 0.028, h: 0.3, p: [2.5 + q, 0.17, 0.82], d: [q * 3, -0.6, 0.8], cor: '#120e0b' })), ...[-0.05, 0, 0.05].map(q => ({ o: 'peL', r: 0.026, h: 0.22, p: [0.36 + q, -0.12, -2.38], d: [q * 5, -0.8, -0.5], cor: '#120e0b' })),
            // penugem arrepiada na nuca
            ...Array.from({ length: 64 }, (_, i) => { const t = i / 63, z = 0.8 + t * 2.5, s = (i % 5 - 2) * 0.035; return { o: t < 0.36 ? 'pesc1' : t < 0.7 ? 'pesc2' : 'pesc3', r: 0.024, h: 0.15 + hash(i) * 0.13, fina: 0.5, p: [s, 0.31 + t * 0.85 - Math.abs(s) * 0.4, z], d: [s * 7, 0.62, -1.1], cor: i % 3 ? '#38261b' : '#5b4129' }; })],
        pintar(c, x, y, z, n, o) {
            const m = mancha(x, y, z, 2.1), d = tinta.v || (tinta.v = new THREE.Color()), a = Math.abs(x), fio = Math.sin(z * 26 + Math.sin(x * 9) * 2) * 0.08;
            tinta(c, '#2c211d', '#6d5240', '#cdb78f', n, m);
            if (/pesc|peito|quadril/.test(o)) c.lerp(d.set('#8a6a4c'), 0.35).multiplyScalar(1 + fio);                       // penugem
            if (o.startsWith('pesc') && Math.sin(z * 6.3 + y * 2) > 0.25 && n[1] > -0.4) c.lerp(d.set('#1d1614'), 0.72);
            if (o === 'pesc3' || o === 'pesc2') if (n[1] < -0.2) c.lerp(d.set('#a8321d'), 0.65);
            if (o === 'cabeca' || o === 'queixo') { c.lerp(d.set('#cfae74'), 0.6); if (z > 3.9) c.lerp(d.set('#33241c'), clamp((z - 3.9) * 0.8, 0, 0.85)); if (y > 1.3) c.lerp(d.set(Math.sin(z * 19) > 0 ? '#c2301b' : '#f0a02a'), 0.9); }
            if (a > 1.0) c.lerp(d.set('#241a17'), 0.6);
            c.multiplyScalar(0.92 + m * 0.4);
            if (o === 'queixo' && n[1] > 0.55 && z > 3.5) c.set('#96302c');
        }
    }
});

/* ---------------- membrana ---------------- */
function pteroMembrana(nome) {
    const { j, pe, raiz, frente } = PT_ASA[nome], NS = 34, NC = 9, P = [], U = [], I = [], SI = [], SW = [], K = [], io = {}; espelhar(BICHOS[nome]).ossos.forEach((o, i) => { io[o[0]] = i; });
    const larg = j[4][0], corda0 = Math.hypot(j[0][2] - pe[2]);
    for (const l of [1, -1]) {
        const s = l > 0 ? 'L' : 'R', base = P.length / 3, osso = ['ombro', 'ante', 'dedo', 'ponta'].map(n => io[n + s]), corpo = io.peito, coxa = io['coxa' + s];
        for (let a = 0; a <= NS; a++) {
            // bordo de ataque: segue os ossos; bordo de fuga: arco côncavo da ponta até o tornozelo
            const t = a / NS, x = raiz + (larg - raiz) * t, q = [raiz, ...j.map(p => p[0]).slice(1)]; let i = 0; while (i < 3 && x > q[i + 1]) i++;
            const f = clamp((x - q[i]) / (q[i + 1] - q[i]), 0, 1), A = i ? j[i] : [raiz, j[0][1], j[0][2]], B = j[i + 1], ly = A[1] + (B[1] - A[1]) * f, lz = A[2] + (B[2] - A[2]) * f;
            const tz = pe[2] + (j[4][2] - pe[2]) * t + Math.sin(t * Math.PI) * corda0 * 0.3 * (1 - t * 0.3), ty = pe[1] + (j[4][1] - pe[1]) * t;
            for (let c = 0; c <= NC; c++) {
                const k = c / NC, curva = Math.sin(k * Math.PI) * (lz - tz) * 0.09; P.push(l * x, ly + (ty - ly) * k + curva, lz + (tz - lz) * k); U.push(t, k); K.push(k);
                // pesos: de osso em osso ao longo da asa; perto do corpo a membrana segue o tronco e a coxa
                const w = [0, 0, 0, 0], g = f * f * (3 - 2 * f), viz = i < 3 && f > 0.72 ? (f - 0.72) / 0.56 : 0, ant = i > 0 && f < 0.28 ? (0.28 - f) / 0.56 : 0, cor = Math.pow(clamp(1 - t * 3.4, 0, 1), 1.2) * (0.35 + k * 0.65);
                w[0] = (1 - viz - ant) * (1 - cor); w[1] = (viz + ant) * (1 - cor); w[2] = cor * (1 - k * 0.7); w[3] = cor * k * 0.7;
                SI.push(osso[i], viz ? osso[i + 1] : ant ? osso[i - 1] : osso[i], corpo, coxa); SW.push(...w);
            }
        }
        for (let a = 0; a < NS; a++) for (let c = 0; c < NC; c++) { const p = base + a * (NC + 1) + c, r = p + NC + 1; l > 0 ? I.push(p, r, p + 1, r, r + 1, p + 1) : I.push(p, p + 1, r, r, p + 1, r + 1); }
        // aba da frente, entre o pescoço e o punho
        const b2 = P.length / 3, pt = [frente, j[0], [(j[0][0] + j[1][0]) / 2, j[0][1], (j[0][2] + j[1][2]) / 2], j[1], j[2]];
        pt.forEach((p, i) => { P.push(l * p[0], p[1], p[2]); U.push(0.1 + i * 0.05, 0.3); K.push(0.2); const o = [corpo, osso[0], osso[0], osso[1], osso[1]][i]; SI.push(o, o, o, o); SW.push(1, 0, 0, 0); });
        [[0, 2, 1], [0, 4, 2], [2, 4, 3]].forEach(f => l > 0 ? I.push(b2 + f[0], b2 + f[1], b2 + f[2]) : I.push(b2 + f[0], b2 + f[2], b2 + f[1]));
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('kc', new THREE.Float32BufferAttribute(K, 1));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(SI), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// luz: direção do sol na cena; a pele fina acende quando ele está do outro lado
const ptLuz = { uSolD: { value: null }, uSolC: { value: null }, uBate: { value: 1 } };
function pteroPele(nome) {
    const gr = nome === 'quetz', m = new THREE.MeshStandardMaterial({ color: gr ? '#59382a' : '#6d4531', roughness: 0.62, side: THREE.DoubleSide, map: telaTex(1024, 512, k => {
        k.fillStyle = '#fff'; k.fillRect(0, 0, 1024, 512);
        // manchas escuras na ponta e no bordo de fuga, clareando junto ao corpo
        const g = k.createLinearGradient(0, 0, 1024, 0); g.addColorStop(0, 'rgba(255,226,190,.5)'); g.addColorStop(0.45, 'rgba(120,80,60,.25)'); g.addColorStop(1, 'rgba(20,10,8,.86)'); k.fillStyle = g; k.fillRect(0, 0, 1024, 512);
        for (let i = 0; i < 90; i++) { const x = hash(i) * 1024, y = hash(i * 3) * 512, r = 12 + hash(i * 7) * 70, q = k.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, i % 3 ? 'rgba(40,18,12,.3)' : 'rgba(255,205,150,.3)'); q.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = q; k.fillRect(x - r, y - r, r * 2, r * 2); }
        for (let i = 0; i < 5; i++) { k.fillStyle = 'rgba(30,14,10,.34)'; k.beginPath(); const x = 200 + i * 170; k.moveTo(x, 0); k.quadraticCurveTo(x + 60, 260, x - 30, 512); k.lineTo(x + 34, 512); k.quadraticCurveTo(x + 110, 260, x + 46, 0); k.fill(); }
        // fibras que endurecem a asa, e veias que se ramificam
        for (let i = 0; i < 260; i++) { const x = i / 260 * 1024; k.strokeStyle = `rgba(35,15,10,${0.08 + hash(i) * 0.14})`; k.lineWidth = 1 + hash(i * 3); k.beginPath(); k.moveTo(x, 512); k.quadraticCurveTo(x + 10, 260, x + 46, 0); k.stroke(); }
        const veia = (x, y, a, w, n) => { if (n < 0 || w < 0.5) return; const L = 40 + hash(x + y) * 60, X = x + Math.cos(a) * L, Y = y - Math.sin(a) * L; k.strokeStyle = 'rgba(70,14,10,.42)'; k.lineWidth = w; k.beginPath(); k.moveTo(x, y); k.quadraticCurveTo((x + X) / 2 + hash(X) * 12 - 6, (y + Y) / 2, X, Y); k.stroke(); veia(X, Y, a - 0.12 - hash(X) * 0.3, w * 0.82, n - 1); if (hash(Y) > 0.35) veia(X, Y, a + 0.3 + hash(X * 3) * 0.4, w * 0.62, n - 2); };
        for (let i = 0; i < 9; i++) veia(40 + i * 108, 512, -1.35 + hash(i) * 0.25 + Math.PI, 5, 8), veia(40 + i * 108, 505, 1.4 - Math.PI + 3.1 * 0 - hash(i) * 0.3 - 0.0, 5, 8);
    }) });
    if (!ptLuz.uSolD.value) { ptLuz.uSolD.value = new THREE.Vector3(0, 1, 0); ptLuz.uSolC.value = new THREE.Color('#ffd9a0'); }
    m.customProgramCacheKey = () => 'membrana' + nome;
    m.onBeforeCompile = s => {
        Object.assign(s.uniforms, ptLuz, { uTempo: uni3.uTempo });
        s.vertexShader = 'attribute float kc; uniform float uTempo,uBate; varying vec2 vMb;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
 vMb=uv; float sol=kc*kc*(1.-smoothstep(.0,.08,.08-uv.x)); transformed.y+=(sin(uTempo*31.+uv.x*17.)*.5+sin(uTempo*47.-uv.x*29.)*.35)*${gr ? '.05' : '.022'}*sol*uBate;`);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSolD,uSolC; varying vec2 vMb;')
            .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 { vec3 sv=normalize((viewMatrix*vec4(uSolD,0.)).xyz), vv=normalize(vViewPosition); float lado=dot(normal,sv)*dot(normal,vv); float tras=smoothstep(.12,-.35,lado), frente=pow(max(0.,dot(-vv,sv)),5.);
 totalEmissiveRadiance+=uSolC*diffuseColor.rgb*vec3(1.9,1.25,.7)*tras*(.5+1.9*frente); }`);
    };
    return m;
}

const ptPronto = {};
function criarPtero(nome) {
    const b = criarBicho(nome, uni3), Q = ptPronto[nome] || (ptPronto[nome] = { g: pteroMembrana(nome), m: pteroPele(nome), pele: b.mesh.material });
    b.mesh.material = Q.pele;                                                  // um material só para o bando todo
    const mb = new THREE.SkinnedMesh(Q.g, Q.m); mb.bind(b.mesh.skeleton, b.mesh.bindMatrix); mb.castShadow = true; mb.frustumCulled = false; b.mesh.add(mb); b.memb = mb;
    b.mesh.rotation.order = 'YXZ'; b.fase = hash(ptPronto.n = (ptPronto.n || 0) + 1) * 6; b.dob = 0; return b;
}
/* Batida: na descida a asa abre inteira e empurra; na subida o punho dobra e a ponta fica
   para trás. e = { bate 0..1 (0 = planar), dobra 0..1 (mergulho), boca, olhaX, olhaY, perna } */
function pteroPose(b, e) {
    const o = b.o, f = b.fase, gr = b.def === BICHOS.quetz, s = Math.sin(f), atras = Math.sin(f - 0.85), sobe = Math.max(0, Math.cos(f)), A = e.bate * (gr ? 0.55 : 0.7), D = b.dob += (e.dobra - b.dob) * 0.14;
    ['L', 'R'].forEach(l => {
        const q = l === 'L' ? 1 : -1;
        o['ombro' + l].rotation.set(0, q * (D * 0.75 + sobe * A * 0.16), q * (0.1 + s * A - D * 0.12));
        o['ante' + l].rotation.set(0, q * -(D * 1.05 + sobe * A * 0.42), q * (atras * A * 0.45 - 0.05));
        o['dedo' + l].rotation.set(0, q * (D * 1.35 + sobe * A * 0.6), q * (Math.sin(f - 1.35) * A * 0.55 - 0.04 + (1 - e.bate) * 0.05));
        o['ponta' + l].rotation.set(0, q * D * 0.25, q * (Math.sin(f - 1.9) * A * 0.42 + (1 - e.bate) * 0.12));
        o['coxa' + l].rotation.set(e.perna ? 0.9 * e.perna : 0.05 + s * 0.05 * e.bate, 0, 0); o['pe' + l].rotation.x = e.perna ? 0.5 * e.perna : 0;
    });
    const ox = e.olhaX || 0, oy = e.olhaY || 0, P = gr ? ['pesc1', 'pesc2', 'pesc3'] : ['pesc1', 'pesc2'], cont = -s * A * 0.1;
    P.forEach(p => o[p].rotation.set((oy + cont) / P.length + (e.arma || 0) * (p === 'pesc1' ? -0.75 : p === 'pesc2' ? 0.3 : 0.55), ox / P.length, 0)); o.cabeca.rotation.set(oy * 0.3 - (e.arma || 0) * 0.1, ox * 0.4, 0);
    o.queixo.rotation.x = -0.4 + (e.boca || 0) * (gr ? 0.55 : 0.48);          // esculpido aberto; fecha pelo osso
    o.peito.rotation.x = s * A * 0.05; b.sobe = -s * A * (gr ? 0.55 : 0.22);
}
// grito: áspero e agudo no pequeno, grave e longo no gigante
function guincho(grande, vol = 1) {
    if (grande) { tone({ freq: 310, freqEnd: 92, dur: 1.15, type: 'sawtooth', vol: 0.2 * vol }); tone({ freq: 466, freqEnd: 150, dur: 0.9, type: 'square', vol: 0.07 * vol, delay: 0.04 }); noise({ dur: 1.1, vol: 0.22 * vol, filter: 2300, filterEnd: 320 }); return; }
    tone({ freq: 1250, freqEnd: 620, dur: 0.24, type: 'sawtooth', vol: 0.07 * vol }); tone({ freq: 980, freqEnd: 1500, dur: 0.13, type: 'square', vol: 0.035 * vol, delay: 0.2 }); noise({ dur: 0.26, vol: 0.07 * vol, filter: 4200, filterEnd: 1500 });
}
