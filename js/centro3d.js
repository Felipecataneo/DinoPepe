/* =========================================================================
   CENTRO DE VISITANTES — cena e desenho (a lógica está em centro.js)
   O prédio são blocos de 35 m em esteira: um jogo de blocos do Saguão e outro
   da Cozinha. Portas, freezer, esqueleto, buraco e fachada são peças únicas,
   colocadas pela posição no percurso. Bichos, âmbar e poeira são os da Selva.
   ========================================================================= */
const CE_MOD = 8.75;            // distância entre colunas

// textura em metros, escolhida pela face: serve para qualquer peça reta
function uvMetro(g, s) {
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i)); if (y >= x && y >= z) uv.setXY(i, p.getX(i) / s, p.getZ(i) / s); else if (x > z) uv.setXY(i, p.getZ(i) / s, p.getY(i) / s); else uv.setXY(i, p.getX(i) / s, p.getY(i) / s); }
    return g;
}
const cilG = (r0, r1, h, x, y, z, n = 14) => new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y, z);

/* ---------------- silhuetas (murais do saguão e mapa da ilha) ---------------- */
const silhueta = (k, pts) => { k.beginPath(); pts.forEach(([x, y], i) => i ? k.quadraticCurveTo(pts[i - 1][2] ?? (pts[i - 1][0] + x) / 2, pts[i - 1][3] ?? (pts[i - 1][1] + y) / 2, x, y) : k.moveTo(x, y)); k.closePath(); k.fill(); };
const silLongo = (k, x, y, s) => { k.save(); k.translate(x, y); k.scale(s, Math.abs(s)); silhueta(k, [[-150, 6], [-70, -26], [-20, -44], [40, -34], [78, -96], [104, -128], [128, -124], [126, -114], [106, -112], [88, -70], [64, -8], [58, 40], [42, 40], [40, 4], [-22, 4], [-26, 40], [-42, 40], [-46, 0], [-84, -8]]); k.restore(); };
const silRex = (k, x, y, s) => { k.save(); k.translate(x, y); k.scale(s, Math.abs(s)); silhueta(k, [[-130, -40], [-50, -58], [10, -66], [44, -92], [58, -112], [104, -104], [106, -92], [74, -88], [100, -80], [66, -74], [50, -44], [30, -26], [22, 4], [34, 34], [48, 42], [14, 42], [6, 14], [-12, 8], [-4, 40], [-30, 40], [-28, 0], [-44, -30]]); k.restore(); };

/* ---------------- raptores caçadores ---------------- */
function centroCacador() {
    if (BICHOS.cacador) return;
    const d = BICHOS.raptor;
    BICHOS.cacador = { ...d, celula: 0.033, cores: { body: '#75603f' }, pontas: d.pontas.map(p => ({ ...p, crista: 0, cor: p.crista || p.cor === 'crista' ? '#1d130d' : p.olho ? '#ffd21e' : p.cor })),
        pintar(c, x, y, z, n, o) {
            const m = mancha(x, y, z, 7), l = Math.sin(z * 15 + Math.sin(y * 8) * 1.5);
            tinta(c, '#2a1f17', '#6d5638', '#b9a47a', n, m); if (l > 0.3 && n[1] > -0.2) c.multiplyScalar(0.38); c.multiplyScalar(0.85 + m * 0.4);
            if (o === 'queixo' && n[1] > 0.5) c.set('#7a1f22');
        } };
}

/* ---------------- esqueleto do saguão: o Dino corre por baixo das costelas ---------------- */
function esqueletoG() {
    const gs = [], esp = [[-12, 4.3], [-9, 5.0], [-6, 5.6], [-3, 6.0], [0, 6.2], [2.4, 6.3], [4.4, 6.5], [5.8, 7.1], [6.8, 7.8], [7.6, 8.2]];
    const em = t => { const q = clamp(t, 0, 0.9999) * (esp.length - 1), i = Math.floor(q), f = q - i; return [mix(esp[i][0], esp[i + 1][0], f), mix(esp[i][1], esp[i + 1][1], f)]; };
    for (let i = 0; i < 40; i++) { const t = i / 39, [z, y] = em(t), r = 0.07 + 0.2 * Math.sin(Math.min(1, t * 1.35) * Math.PI * 0.62); gs.push(new THREE.CylinderGeometry(r, r * 0.86, 0.26, 8).rotateX(Math.PI / 2).translate(0, y, z), caixaG(0.05, r * 2.4, 0.14, 0, y + r * 1.7, z - 0.05)); if (i > 14 && i < 30) gs.push(caixaG(r * 4, 0.06, 0.1, 0, y + r * 0.4, z)); }
    for (let i = 0; i < 11; i++) { const [z, y] = em(0.42 + i * 0.027), k = Math.sin((i + 1.6) / 13 * Math.PI), R = 0.55 + k * 0.85; for (const s of [1, -1]) gs.push(new THREE.TorusGeometry(R, 0.055, 5, 12, Math.PI * 0.86).scale(0.86, 1.18, 1).rotateZ(Math.PI / 2).scale(-s, 1, 1).translate(0, y - R * 1.12, z).rotateX(0)); }
    // pernas abertas para fora das trilhas, bacia e bracinhos
    for (const s of [1, -1]) {
        gs.push(tuboG(0.17, [s * 0.4, 5.9, -0.4], [s * 2.5, 4.1, 0.9], 9), tuboG(0.13, [s * 2.5, 4.1, 0.9], [s * 3.4, 1.9, -0.7], 9), tuboG(0.11, [s * 3.4, 1.9, -0.7], [s * 3.8, 0.55, 0.1], 8), new THREE.IcosahedronGeometry(0.27, 1).translate(s * 2.5, 4.1, 0.9), new THREE.IcosahedronGeometry(0.21, 1).translate(s * 3.4, 1.9, -0.7), new THREE.IcosahedronGeometry(0.26, 1).translate(s * 0.4, 5.9, -0.4));
        for (const q of [-0.32, 0, 0.32]) gs.push(tuboG(0.075, [s * 3.8, 0.55, 0.1], [s * 3.8 + q, 0.46, 1.1], 6));
        gs.push(caixaG(0.12, 1.1, 0.5, s * 0.36, 5.5, -0.9, 0.5), caixaG(0.1, 0.9, 0.3, s * 0.3, 5.3, 0.2, -0.6), tuboG(0.06, [s * 0.7, 5.6, 3.9], [s * 0.9, 4.8, 4.2], 6), tuboG(0.045, [s * 0.9, 4.8, 4.2], [s * 0.8, 4.5, 4.8], 6));
    }
    // crânio em perfil, com as aberturas de verdade, afinando para o focinho
    const furo = pts => { const h = new THREE.Shape(); pts.forEach(([x, y], i) => i ? h.lineTo(x, y) : h.moveTo(x, y)); h.closePath(); return h; };
    const s = furo([[0, 0.1], [0.1, 0.95], [0.5, 1.22], [1.1, 1.18], [1.9, 0.98], [2.6, 0.78], [2.86, 0.5], [2.82, 0.2], [2.2, 0.06], [1.4, 0.0], [0.7, -0.06]]);
    s.holes = [furo([[0.62, 0.62], [0.72, 0.98], [0.95, 0.98], [1.0, 0.7]]), furo([[1.18, 0.3], [1.22, 0.82], [1.6, 0.76], [1.86, 0.36]]), furo([[0.2, 0.3], [0.26, 0.85], [0.46, 0.8], [0.5, 0.3]])];
    const afina = (g, y0, z0, rx) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * mix(1.25, 0.62, clamp(p.getZ(i) / 2.8, 0, 1))); g.computeVertexNormals(); return g.rotateX(rx).translate(0, y0, z0); };
    const perfil = (f, d) => new THREE.ExtrudeGeometry(f, { depth: d, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 1 }).translate(0, 0, -d / 2).rotateY(-Math.PI / 2);
    gs.push(afina(perfil(s, 0.72), 7.5, 7.5, 0.2)); gs.push(afina(perfil(furo([[0, 0], [0.1, 0.3], [0.6, 0.28], [1.6, 0.16], [2.5, 0.2], [2.55, -0.05], [1.6, -0.22], [0.6, -0.24]]), 0.62), 7.2, 7.55, 0.62));
    for (let i = 0; i < 9; i++) for (const q of [1, -1]) { const z = 0.9 + i * 0.22, w = 0.42 * mix(1.1, 0.62, z / 2.8); gs.push(new THREE.CylinderGeometry(0.055, 0, 0.26 + (i % 3) * 0.07, 6).translate(q * w, -0.12, z).rotateX(0.2).translate(0, 7.5, 7.5)); if (i < 8) gs.push(new THREE.CylinderGeometry(0, 0.045, 0.2 + (i % 2) * 0.05, 6).translate(q * w * 0.9, 0.3, z).rotateX(0.62).translate(0, 7.2, 7.55)); }
    return fundir(gs);
}

/* ---------------- cena ---------------- */
async function centroMontar3D(passo) {
    centroCacador();
    if (T3.cn) return;
    await passo(89);
    const P = { grupo: new THREE.Group() }, { cena, kit } = T3, { inst, comRelevo, arvG, cascaM, samG, samM, copaG, copaM, pedraG, pedraM, g1, g2, g3 } = kit, G0 = P.grupo;
    cena.add(G0);
    const Std = o => new THREE.MeshStandardMaterial(o);

    /* --- reflexo do piso e do aço: um saguão borrado pintado à mão --- */
    const env = telaTex(256, 128, k => { const c = k.createLinearGradient(0, 0, 0, 128); c.addColorStop(0, '#9fb9d6'); c.addColorStop(0.16, '#33465c'); c.addColorStop(0.5, '#141b24'); c.addColorStop(1, '#0a0c0e'); k.fillStyle = c; k.fillRect(0, 0, 256, 128); for (let i = 0; i < 12; i++) { k.fillStyle = i % 3 ? 'rgba(150,190,235,.75)' : 'rgba(255,196,120,.9)'; k.fillRect(i * 21.3 + 5, 26 + (i % 2) * 7, 8, 25); } });
    env.mapping = 303;          // equirretangular

    /* --- materiais --- */
    const sujo = (u, v) => clamp((g1(u, v) - 0.5) * 4, 0, 1);
    const piso = texturaPx(512, 512, (u, v) => { const X = u * 4, Y = v * 4, fx = X % 1, fy = Y % 1, par = (Math.floor(X) + Math.floor(Y)) % 2, junta = Math.min(fx, 1 - fx, fy, 1 - fy) < 0.012 ? 0.35 : 1, q = hash(Math.floor(X) * 7 + Math.floor(Y) * 31), veio = Math.pow(1 - Math.abs(g2(u + q, v) - 0.5) * 2, 9) * (par ? 0.5 : 0.28), racha = Math.pow(1 - Math.abs(g1(v, u) - 0.5) * 2, 42), s = sujo(u, v) * 0.45, l = junta * (0.86 + q * 0.2) * (1 - racha * 0.6); const c = par ? [38, 52, 50] : [196, 184, 156]; return [0, 1, 2].map(i => mix((c[i] + veio * (par ? 90 : -120)) * l, [78, 68, 50][i] * l, s)).concat(255); });
    const pisoR = texturaPx(256, 256, (u, v) => { const r = 46 + sujo(u, v) * 150 + (g3(u, v) - 0.5) * 70; return [255, r, 0, 255]; }, false);
    const reboco = texturaPx(256, 256, (u, v) => { const l = 0.8 + g1(u, v) * 0.28 + (g3(u, v) - 0.5) * 0.12, m = clamp((g2(v, u) - 0.56) * 6, 0, 1); return [mix(158, 74, m) * l, mix(136, 72, m) * l, mix(104, 52, m) * l, 255 * (g1(u, v) * 0.6 + g3(u, v) * 0.4)]; });
    const pedraT = texturaPx(256, 256, (u, v) => { const Y = v * 4, X = u * 2 + (Math.floor(Y) % 2) * 0.5, fx = X % 1, fy = Y % 1, j = Math.min(fx * 2, 2 - fx * 2, fy, 1 - fy) < 0.035 ? 0 : 1, q = hash(Math.floor(X) * 5 + Math.floor(Y) * 17), l = (0.6 + q * 0.22 + (g3(u, v) - 0.5) * 0.4 + g1(u, v) * 0.2) * (j ? 1 : 0.5), m = clamp((g2(u, v) - 0.55) * 5, 0, 1); return [(138 - m * 52) * l, (124 - m * 20) * l, (100 - m * 48) * l, 255 * (j * 0.6 + g3(u, v) * 0.4)]; });
    const azulT = texturaPx(256, 256, (u, v) => { const X = u * 8, Y = v * 8, fx = X % 1, fy = Y % 1, j = Math.min(fx, 1 - fx, fy, 1 - fy) < 0.045, q = hash(Math.floor(X) * 3 + Math.floor(Y) * 41), s = sujo(u, v) * 0.5, l = j ? 0.5 : 0.92 + q * 0.1; return [mix(176, 96, s) * l, mix(190, 92, s) * l, mix(180, 66, s) * l, 255]; });
    const acoT = texturaPx(256, 256, (u, v) => { const l = 0.92 + (g3(u * 0.12, v) - 0.5) * 0.12 + (g1(u, v) - 0.5) * 0.3; return [186 * l, 196 * l, 200 * l, 255]; });
    const madT = texturaPx(256, 256, (u, v) => { const t = Math.floor(u * 4), l = (0.62 + hash(t) * 0.3 + (g3(u * 3 % 1, v * 0.3) - 0.5) * 0.5) * (u * 4 % 1 < 0.04 ? 0.4 : 1); return [122 * l, 74 * l, 40 * l, 255]; });
    const M3 = P.mats = {
        piso: Std({ map: piso, roughnessMap: pisoR, roughness: 1, envMap: env, envMapIntensity: 0.9 }), reboco: comRelevo(Std({ map: reboco, roughness: 0.95 }), '.03'), pedra: comRelevo(Std({ map: pedraT, roughness: 0.92 }), '.05'),
        azul: Std({ map: azulT, roughness: 0.3, envMap: env, envMapIntensity: 0.55 }), aco: Std({ map: acoT, roughness: 0.26, metalness: 0.6, envMap: env, envMapIntensity: 1.5 }), ferro: Std({ color: '#2d3133', roughness: 0.55, metalness: 0.4, envMap: env, envMapIntensity: 0.8 }),
        mad: Std({ map: madT, roughness: 0.6 }), osso: Std({ color: '#cdbf9b', roughness: 0.75 }), vidro: Std({ color: '#a9c9d6', roughness: 0.06, transparent: true, opacity: 0.2, depthWrite: false, envMap: env, envMapIntensity: 1.6 }), pano: Std({ color: '#8f1f1f', roughness: 0.95, side: THREE.DoubleSide }), papel: Std({ color: '#d8d2bd', roughness: 0.9 })
    };
    const som = (g, mat, s = true) => { const m = new THREE.Mesh(g, mat); m.castShadow = s; m.receiveShadow = true; return m; };
    await passo(90);

    /* --- murais: a vida antes do prédio --- */
    const mural = i => telaTex(512, 256, k => {
        const cs = [['#e9a25a', '#c4603a', '#4a2a2e'], ['#a9c6b4', '#5d8a7c', '#223a34'], ['#d9b46a', '#8d6a3c', '#352417']][i], c = k.createLinearGradient(0, 0, 0, 256); c.addColorStop(0, cs[1]); c.addColorStop(0.55, cs[0]); c.addColorStop(1, cs[1]); k.fillStyle = c; k.fillRect(0, 0, 512, 256);
        k.fillStyle = 'rgba(255,240,200,.8)'; k.beginPath(); k.arc(380 - i * 120, 84, 26, 0, 7); k.fill(); k.fillStyle = cs[1]; k.globalAlpha = 0.8; k.beginPath(); k.moveTo(0, 170); for (let x = 0; x <= 512; x += 32) k.lineTo(x, 150 - hash(x + i) * 50); k.lineTo(512, 256); k.lineTo(0, 256); k.fill(); k.globalAlpha = 1; k.fillStyle = cs[2];
        if (i === 0) { silLongo(k, 160, 186, 0.95); silLongo(k, 372, 196, -0.7); } if (i === 1) { silRex(k, 200, 190, 1.25); silLongo(k, 420, 184, -0.55); } if (i === 2) { silRex(k, 110, 196, 0.6); silRex(k, 230, 200, 0.7); silRex(k, 392, 194, -0.95); }
        k.beginPath(); k.moveTo(0, 256); k.lineTo(0, 226); for (let x = 0; x <= 512; x += 12) k.lineTo(x, 224 - hash(x * 3 + i) * 22); k.lineTo(512, 256); k.fill();
        for (let q = 0; q < 70; q++) { k.fillStyle = `rgba(${q % 2 ? '28,24,16' : '210,196,160'},${0.05 + hash(q) * 0.12})`; k.beginPath(); k.ellipse(hash(q * 3) * 512, hash(q * 7) * 256, 6 + hash(q * 5) * 34, 3 + hash(q * 9) * 24, q, 0, 7); k.fill(); }
        k.strokeStyle = '#2b1d10'; k.lineWidth = 14; k.strokeRect(0, 0, 512, 256); });
    const muralM = [0, 1, 2].map(i => Std({ map: mural(i), roughness: 0.85 }));
    const janT = telaTex(128, 256, k => { k.clearRect(0, 0, 128, 256); k.beginPath(); k.moveTo(6, 256); k.lineTo(6, 64); k.arc(64, 64, 58, Math.PI, 0); k.lineTo(122, 256); k.closePath(); const c = k.createLinearGradient(0, 0, 0, 256); c.addColorStop(0, '#5f86b8'); c.addColorStop(1, '#23384f'); k.fillStyle = c; k.fill(); k.save(); k.clip(); k.strokeStyle = '#0b0f12'; k.lineWidth = 6; for (const x of [44, 84]) { k.beginPath(); k.moveTo(x, 0); k.lineTo(x, 256); k.stroke(); } for (let y = 64; y < 256; y += 48) { k.beginPath(); k.moveTo(0, y); k.lineTo(128, y); k.stroke(); } k.fillStyle = 'rgba(6,14,12,.85)'; for (let i = 0; i < 16; i++) { k.beginPath(); k.ellipse(hash(i) * 128, 250 - hash(i * 3) * 90, 5 + hash(i * 7) * 13, 22, hash(i) * 3, 0, 7); k.fill(); } k.restore(); });
    P.janM = new THREE.MeshBasicMaterial({ map: janT, transparent: true, fog: true });
    // brilho somado: poças de luz no chão e nas paredes
    const luzT = telaTex(128, 128, k => { const c = k.createRadialGradient(64, 64, 0, 64, 64, 64); c.addColorStop(0, 'rgba(255,255,255,1)'); c.addColorStop(0.35, 'rgba(255,255,255,.45)'); c.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = c; k.fillRect(0, 0, 128, 128); });
    const Soma = (cor, o = {}) => new THREE.MeshBasicMaterial({ map: luzT, color: cor, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, ...o });
    P.pocaM = Soma('#ff9f45'); P.pocaL = Soma('#5f8fd0'); P.pocaT = Soma('#bfe9d2'); P.lampM = new THREE.MeshBasicMaterial({ color: '#ffd9a0' }); P.tuboM = new THREE.MeshBasicMaterial({ color: '#dffbea' }); P.tuboF = new THREE.MeshBasicMaterial({ color: '#1f2624' });
    P.raioM = new THREE.MeshBasicMaterial({ map: T3.raioM.map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide, color: '#7fa6dc', opacity: 0 });
    const chapa = (w, h, x, y, z) => new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2).translate(x, y, z);
    await passo(92);

    /* --- blocos do saguão --- */
    const L = BLOCO, H = 11, cx = [0, 1, 2, 3].map(i => -L / 2 + CE_MOD / 2 + i * CE_MOD);
    const colunaG = cx.flatMap(z => [6.2, -6.2].flatMap(x => [cilG(0.36, 0.42, 4.6, x, 2.5, z, 16), caixaG(1.15, 0.35, 1.15, x, 0.17, z), caixaG(1.1, 0.3, 1.1, x, 4.85, z), cilG(0.26, 0.3, 5.4, x, 8.1, z, 12), caixaG(0.9, 0.3, 0.9, x, 10.85, z)]));
    const sagao = {
        piso: som(uvMetro(chapa(16, L, 0, 0, 0), 4.4), M3.piso, false), pedra: som(uvMetro(fundir([...colunaG, caixaG(2.3, 0.34, L, 7.1, 5.0, 0), caixaG(2.3, 0.34, L, -7.1, 5.0, 0), caixaG(0.16, 1.1, L, 7.95, 0.55, 0), caixaG(0.16, 1.1, L, -7.95, 0.55, 0)]), 2.2), M3.pedra),
        reboco: som(uvMetro(fundir([new THREE.PlaneGeometry(L, H, 12, 4).rotateY(-Math.PI / 2).translate(8, H / 2, 0), new THREE.PlaneGeometry(L, H, 12, 4).rotateY(Math.PI / 2).translate(-8, H / 2, 0), new THREE.PlaneGeometry(5.6, L).rotateX(Math.PI / 2).translate(5.2, H, 0), new THREE.PlaneGeometry(5.6, L).rotateX(Math.PI / 2).translate(-5.2, H, 0)]), 3.4), M3.reboco, false),
        ferro: som(fundir([...[6.02, -6.02].flatMap(x => [caixaG(0.07, 0.07, L, x, 6.15, 0), caixaG(0.04, 0.04, L, x, 5.7, 0), ...Array.from({ length: 28 }, (_, i) => caixaG(0.04, 0.98, 0.04, x, 5.66, -L / 2 + 0.6 + i * 1.25))]), ...[-2.4, 2.4].map(x => caixaG(0.16, 0.3, L, x, H, 0)), ...Array.from({ length: 12 }, (_, i) => caixaG(4.8, 0.1, 0.09, 0, H, -L / 2 + 1.4 + i * 2.92)), ...cx.flatMap(z => [4.4, -4.4].map(x => caixaG(0.03, 5.9, 0.03, x, 8, z + 4.2)))]), M3.ferro, false),
        jan: new THREE.Mesh(fundir(cx.flatMap(z => [new THREE.PlaneGeometry(2.6, 4.4).rotateY(-Math.PI / 2).translate(7.93, 8.1, z + 4.2), new THREE.PlaneGeometry(2.6, 4.4).rotateY(Math.PI / 2).translate(-7.93, 8.1, z + 4.2)]).concat([new THREE.PlaneGeometry(1, 1).scale(0.001, 0.001, 1)])), P.janM),
        lamp: new THREE.Mesh(fundir(cx.flatMap(z => [4.4, -4.4].map(x => cilG(0.13, 0.34, 0.3, x, 4.95, z + 4.2, 12)))), P.lampM)
    };
    P.vitG = new THREE.PlaneGeometry(4.7, L).rotateX(Math.PI / 2).translate(0, H - 0.05, 0); P.vitM = new THREE.MeshBasicMaterial({ color: '#2b4566' });
    P.sag = Array.from({ length: N_BLOCOS }, (_, b) => {
        const G = new THREE.Group(), h = (i, q) => hash(i * 2.93 + q * 11.9 + b * 71.3), lado = i => i % 2 ? 1 : -1;
        for (const k in sagao) G.add(sagao[k].clone()); G.add(new THREE.Mesh(P.vitG, P.vitM));
        cx.forEach((z, i) => [1, -1].forEach((s, j) => { const m = som(new THREE.PlaneGeometry(5.2, 2.6), muralM[(i + b + j) % 3], false); m.rotation.y = -s * Math.PI / 2; m.position.set(s * 7.86, 2.75, z + CE_MOD / 2 - (i === 3 ? 0.1 : 0)); if (i < 3 || b % 2) G.add(m); }));
        G.pocas = new THREE.Mesh(fundir(cx.flatMap(z => [4.4, -4.4].flatMap(x => [chapa(6.4, 7.4, x, 0.03, z + 4.2), new THREE.PlaneGeometry(6, 5).rotateY(-Math.sign(x) * Math.PI / 2).translate(Math.sign(x) * 7.8, 3, z + 4.2)]))), P.pocaM); G.add(G.pocas);
        G.add(new THREE.Mesh(fundir([0, 1, 2].map(i => chapa(4.2, 7, (h(i, 1) - 0.5) * 3, 0.025, -L / 2 + 6 + i * 11.6))), P.pocaL));
        G.add(new THREE.Mesh(fundir([0, 1, 2].map(i => new THREE.PlaneGeometry(1.8 + h(i, 2) * 1.8, 11.5).rotateZ(0.16).rotateY((h(i, 3) - 0.5) * 1.2).translate((h(i, 1) - 0.5) * 3 + 0.8, 5.4, -L / 2 + 6 + i * 11.6))), P.raioM));
        // a mata tomando conta: samambaias nos cantos, trepadeira no balcão, entulho
        G.add(inst(samG, samM, 34, (i, o) => { const x = lado(i) * (4.7 + h(i, 4) * 2.9); o.position.set(x, 0.02, (h(i, 5) - 0.5) * L); o.rotation.y = h(i, 6) * 6.28; o.scale.setScalar(0.4 + h(i, 7) * 0.75); }, true));
        G.add(inst(samG, samM, 20, (i, o) => { o.position.set(lado(i) * 6.0, 5.1, (h(i, 8) - 0.5) * L); o.rotation.set(0, h(i, 9) * 6.28, 0); o.scale.set(0.6, -0.7 - h(i, 10) * 0.7, 0.6); }));
        G.add(inst(pedraG, pedraM, 16, (i, o) => { const x = lado(i) * (3.9 + h(i, 11) * 3.4); o.position.set(x, 0, (h(i, 12) - 0.5) * L); o.rotation.y = h(i, 13) * 6; o.scale.setScalar(0.1 + h(i, 14) * 0.28); }, true));
        const ban = som(new THREE.PlaneGeometry(1.3, 3.2, 1, 4).translate(0, -1.6, 0), M3.pano); ban.position.set((b % 2 ? 1 : -1) * 3.4, 10.6, cx[b % 4]); G.add(ban);
        G.children.forEach(m => { m.frustumCulled = false; }); G0.add(G); return G;
    });
    await passo(93);

    /* --- blocos da cozinha: bancadas de aço em fila, com vão entre elas --- */
    const cz = Array.from({ length: 5 }, (_, i) => -L / 2 + 3.5 + i * 7), HC = 3.6;
    const bancada = (x, z, w = 0.72) => [caixaG(w, 0.06, 5.2, x, 1.04, z), caixaG(w - 0.1, 0.05, 5.0, x, 0.32, z), ...[-2.5, -0.85, 0.85, 2.5].flatMap(q => [caixaG(0.05, 1.02, 0.05, x - w / 2 + 0.05, 0.51, z + q), caixaG(0.05, 1.02, 0.05, x + w / 2 - 0.05, 0.51, z + q)])];
    const cozi = {
        piso: som(uvMetro(chapa(10.6, L, 0, 0, 0), 2.2), M3.azul, false), parede: som(uvMetro(fundir([new THREE.PlaneGeometry(L, HC).rotateY(-Math.PI / 2).translate(5.2, HC / 2, 0), new THREE.PlaneGeometry(L, HC).rotateY(Math.PI / 2).translate(-5.2, HC / 2, 0)]), 2.2), M3.azul, false),
        teto: som(uvMetro(new THREE.PlaneGeometry(10.6, L).rotateX(Math.PI / 2).translate(0, HC, 0), 3.4), M3.forro = Std({ map: reboco, roughness: 0.95, color: '#c9d6cf', emissive: '#33443e' }), false),
        aco: som(uvMetro(fundir(cz.flatMap(z => [...bancada(1.05, z), ...bancada(-1.05, z)]).concat(cz.flatMap((z, i) => [4.15, -4.15].flatMap((x, j) => { const s = Math.sign(x); return (i + j) % 3 === 0 ? [caixaG(1.5, 2.3, 2.2, x, 1.15, z - 1.3), caixaG(0.05, 0.9, 0.05, x - s * 0.8, 1.3, z - 0.5), ...bancada(x, z + 0.4, 1.3).slice(0, 2)] : [...bancada(x, z, 1.3), caixaG(1.5, 0.5, 4.4, x, 2.75, z), caixaG(0.8, 0.5, 4.4, x + s * 0.2, 3.2, z)]; })))), 1.7), M3.aco),
        // fogões, panelas nas bancadas e penduradas nas laterais
        ferro: som(fundir(cz.flatMap((z, i) => [4.15, -4.15].flatMap((x, j) => { const s = Math.sign(x), r = []; if ((i + j) % 3) { for (let q = 0; q < 4; q++) r.push(new THREE.TorusGeometry(0.16, 0.025, 5, 12).rotateX(Math.PI / 2).translate(x - 0.25 + (q % 2) * 0.5, 1.1, z - 1.4 + Math.floor(q / 2) * 0.6)); for (let q = 0; q < 5; q++) r.push(cilG(0.17, 0.15, 0.06, x - s * 0.72, 2.2 - (q % 2) * 0.12, z - 1.6 + q * 0.75, 12), caixaG(0.03, 0.36, 0.05, x - s * 0.72, 2.42 - (q % 2) * 0.12, z - 1.6 + q * 0.75)); } return r; }))), M3.ferro),
        coisas: som(fundir(cz.flatMap((z, i) => [1.05, -1.05].flatMap((x, j) => [cilG(0.17, 0.17, 0.2, x + 0.08, 1.17, z - 1.9 + hash(i + j * 9) * 1.2), cilG(0.13, 0.1, 0.1, x - 0.1, 1.12, z + 0.3 + hash(i * 3 + j) * 0.6), caixaG(0.36, 0.03, 0.5, x, 1.085, z + 1.7), cilG(0.2, 0.2, 0.28, x, 0.48, z - 1.2 + hash(i * 5 + j) * 2), cilG(0.16, 0.16, 0.22, x, 0.45, z + 1.4)]))), M3.aco)
    };
    const tubo = i => caixaG(0.22, 0.05, 1.5, 0, HC - 0.06, cz[i]);
    P.coz = Array.from({ length: N_BLOCOS }, (_, b) => {
        const G = new THREE.Group(); for (const k in cozi) G.add(cozi[k].clone());
        const aceso = cz.map((_, i) => hash(i * 3.3 + b * 7.7) > 0.42); aceso[2] = true;
        G.add(new THREE.Mesh(fundir(cz.map((_, i) => i).filter(i => aceso[i]).map(tubo)), P.tuboM), new THREE.Mesh(fundir([caixaG(0.01, 0.01, 0.01, 0, HC, 0), ...cz.map((_, i) => i).filter(i => !aceso[i]).map(tubo)]), P.tuboF));
        G.add(new THREE.Mesh(fundir(cz.flatMap((z, i) => aceso[i] ? [chapa(6.5, 6.5, 0, 0.03, z), new THREE.PlaneGeometry(5, 5.4).rotateX(Math.PI / 2).translate(0, HC - 0.03, z)] : [])), P.pocaT));
        G.children.forEach(m => { m.frustumCulled = false; }); G0.add(G); return G;
    });
    await passo(94);

    /* --- paredes de passagem --- */
    const letreiro = (txt, w, h, cor, fundo) => { const t = telaTex(512, 128, k => { k.fillStyle = fundo; k.fillRect(0, 0, 512, 128); k.font = '900 74px Georgia, serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillStyle = cor; k.fillText(txt, 256, 68, 480); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), Std({ map: t, roughness: 0.7, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.45 })); m.rotation.y = Math.PI; return m; };
    const muro = (vaos, alt) => { const gs = []; let x = -8.1; vaos.concat([[8.1, 8.1, 0]]).forEach(([a, b, h]) => { if (a > x) gs.push(caixaG(a - x, H, 0.4, (a + x) / 2, H / 2, 0)); if (b > a) gs.push(caixaG(b - a, H - h, 0.4, (a + b) / 2, h + (H - h) / 2, 0)); x = b; }); return som(uvMetro(fundir(gs), 2.6), alt || M3.pedra, false); };
    P.p1 = new THREE.Group(); P.p1.add(muro([[-3.2, 3.2, 3.3]])); { const l = letreiro('COZINHA', 3.4, 0.85, '#ffdf9c', '#3a2413'); l.position.set(0, 4.1, -0.24); P.p1.add(l); [1, -1].forEach(s => { const d = som(uvMetro(caixaG(3.1, 3.2, 0.08, -s * 1.55, 1.6, 0), 1.7), M3.aco); d.position.set(s * 3.2, 0, 0.2); d.rotation.y = s * 1.5; P.p1.add(d); }); } G0.add(P.p1);
    // fim da cozinha: saída no meio/direita e o freezer à esquerda da tela
    P.p2 = new THREE.Group(); P.p2.add(muro([[-3.2, 1.5, 3.3], [CE_FREEZER - 1, CE_FREEZER + 1, 2.9]].sort((a, b) => a[0] - b[0]).map((v, i) => i ? v : [-3.2, 1.4, 3.3]), M3.azul));
    { const fr = new THREE.Group(), geloT = Std({ color: '#cfe6f2', roughness: 0.35, emissive: '#3f7f9f', emissiveIntensity: 0.55 }); fr.add(som(fundir([caixaG(3.2, 0.06, 5, 0, 0.03, 2.7), caixaG(3.2, 3, 0.1, 0, 1.5, 5.2), caixaG(0.1, 3, 5, 1.6, 1.5, 2.7), caixaG(0.1, 3, 5, -1.6, 1.5, 2.7), caixaG(3.2, 0.1, 5, 0, 3, 2.7)]), geloT, false)); const br = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.6), P.frioM = Soma('#7fd2ff', { opacity: 0.8 })); br.rotation.y = Math.PI; br.position.set(0, 1.5, 1.2); fr.add(br); fr.add(som(uvMetro(fundir([caixaG(3.5, 3.2, 0.08, 0, 1.6, 5.32), caixaG(0.08, 3.2, 5.2, 1.72, 1.6, 2.75), caixaG(0.08, 3.2, 5.2, -1.72, 1.6, 2.75), caixaG(3.5, 0.08, 5.2, 0, 3.2, 2.75)]), 1.7), M3.aco)); const cs = muro([[-3.2, 1.4, 3.3], [CE_FREEZER - 1, CE_FREEZER + 1, 2.9]]); cs.position.z = 0.08; P.p2.add(cs); fr.position.x = CE_FREEZER; P.p2.add(fr);
        const eixo = P.porta = new THREE.Group(); const d = som(uvMetro(fundir([caixaG(2.1, 2.95, 0.22, -1.05, 1.48, 0), caixaG(0.08, 0.7, 0.12, -1.85, 1.4, -0.16)]), 1.5), M3.aco); eixo.add(d); const l = letreiro('FREEZER', 1.3, 0.34, '#dff4ff', '#1d3a4c'); l.position.set(-1.05, 2.2, -0.13); eixo.add(l); eixo.position.set(CE_FREEZER + 1.05, 0, -0.32); P.p2.add(eixo); }
    G0.add(P.p2);

    /* --- esqueleto --- */
    P.esq = new THREE.Group(); { const m = som(esqueletoG(), M3.osso); m.rotation.y = Math.PI; m.frustumCulled = false; P.esq.add(m); const b = som(uvMetro(fundir([1, -1].map(s => caixaG(1.8, 0.42, 3, s * 3.8, 0.21, -0.4))), 2), M3.pedra); P.esq.add(b, som(fundir([[-4.4, 6.5], [-0.5, 6.2], [5, 5.8]].map(([z, y]) => caixaG(0.03, H - y, 0.03, 0, y + (H - y) / 2, z))), M3.ferro, false)); } G0.add(P.esq);

    /* --- buraco na parede por onde o T-Rex entra --- */
    P.rombo = new THREE.Group(); { const s = new THREE.Shape(); for (let i = 0; i <= 22; i++) { const a = i / 22 * Math.PI * 2, r = 1 + (hash(i % 22 * 3.1) - 0.5) * 0.3, x = Math.cos(a) * 3.6 * r, y = Math.max(-2.45, Math.sin(a) * 2.45 * r); i ? s.lineTo(x, y) : s.moveTo(x, y); }
        const f = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-7.84, 2.47, 0), P.foraM = new THREE.MeshBasicMaterial({ color: '#0a121b', fog: false })); P.rombo.add(f);
        P.rombo.add(inst(new THREE.BoxGeometry(0.7, 0.45, 0.5), M3.pedra, 34, (i, o) => { const a = i / 34 * Math.PI * 2, borda = i < 20; o.position.set(borda ? -7.75 : -7.2 + hash(i) * 4.2, borda ? Math.max(0.2, 2.47 + Math.sin(a * 1.7) * 2.5) : 0.15 + hash(i * 3) * 0.2, borda ? Math.cos(a * 1.7) * 3.7 : (hash(i * 7) - 0.5) * 7.4); o.rotation.set(hash(i) * 3, hash(i * 2) * 3, hash(i * 5) * 3); o.scale.setScalar(0.6 + hash(i * 9) * 0.9); }, true)); P.rombo.children.forEach(m => { m.frustumCulled = false; }); G0.add(P.rombo); }
    P.cacos = inst(new THREE.BoxGeometry(0.42, 0.3, 0.34), M3.pedra, 30, () => {}, true); P.cacos.frustumCulled = false; G0.add(P.cacos);
    const fumaT = telaTex(64, 64, k => { const c = k.createRadialGradient(32, 32, 0, 32, 32, 32); c.addColorStop(0, 'rgba(255,255,255,.85)'); c.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = c; k.fillRect(0, 0, 64, 64); });
    P.po = Array.from({ length: 14 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: fumaT, color: '#8d8472', transparent: true, depthWrite: false, opacity: 0 })); G0.add(s); return s; });
    await passo(95);

    /* --- lado de fora: fachada, letreiro e jardim ao amanhecer --- */
    P.fora = new THREE.Group(); { const chaoM = kit.fazChao(2.4, 3.4, ''); const c = new THREE.Mesh(new THREE.PlaneGeometry(90, 70, 40, 20).rotateX(-Math.PI / 2).translate(0, -0.02, 34.8), chaoM); c.receiveShadow = true; P.fora.add(c);
        P.fora.add(muro([[-3.4, 3.4, 6.6]])); const ab = som(uvMetro(fundir([caixaG(38, 12.4, 1.25, 23, 6.2, 0.62), caixaG(38, 12.4, 1.25, -23, 6.2, 0.62), caixaG(8.2, 5.8, 0.8, 0, 9.5, 0.4), caixaG(1.3, 9.4, 1.3, 4.4, 4.7, 1), caixaG(1.3, 9.4, 1.3, -4.4, 4.7, 1), caixaG(11.4, 1.1, 1.7, 0, 9.3, 1), caixaG(9.4, 0.24, 1.6, 0, 0.0, 1.2)]), 2.6), M3.pedra); P.fora.add(ab);
        const pl = letreiro('CENTRO DE VISITANTES', 8.6, 1.5, '#ffd27a', '#4a2c16'); pl.rotation.y = 0; pl.position.set(0, 7.75, 1.7); P.fora.add(pl);
        P.fora.add(inst(samG, samM, 80, (i, o) => { const s = i % 2 ? 1 : -1; o.position.set(s * (3.9 + hash(i * 3) * 13), 0, 1.6 + hash(i * 7) * 34); o.rotation.y = i; o.scale.setScalar(0.6 + hash(i * 5) * 1.1); }, true), inst(arvG, cascaM, 34, (i, o) => { const s = i % 2 ? 1 : -1; const z = 5 + hash(i * 7) * 52; o.position.set(s * ((z < 22 ? 12 : 6.5) + hash(i * 3) * 19), -0.2, z); const q = 0.5 + hash(i) * 0.4; o.scale.set(q, 0.45, q); o.rotation.y = i * 2; }, true), inst(copaG, copaM, 190, (i, o) => { if (i > 135) { const f = (i - 136) / 53; o.position.set((f - 0.5) * 84, 1.2 + hash(i) * 5.5, 60 + hash(i * 3) * 7); o.scale.setScalar(1 + hash(i * 5) * 0.6); o.rotation.y = i; return; } const a = Math.floor(i / 4), s = a % 2 ? 1 : -1; const z = 5 + hash(a * 7) * 52; o.position.set(s * ((z < 22 ? 12 : 6.5) + hash(a * 3) * 19) + (hash(i) - 0.5) * 5, 7.5 + hash(i * 3) * 4.5, z + (hash(i * 5) - 0.5) * 5); o.scale.setScalar(0.8 + hash(i) * 0.6); o.rotation.y = i; }));
        // faixa que despenca na frente do T-Rex
        const ft = telaTex(1024, 128, k => { k.fillStyle = '#a02420'; k.fillRect(0, 0, 1024, 128); k.strokeStyle = '#ffd27a'; k.lineWidth = 8; k.strokeRect(10, 10, 1004, 108); k.fillStyle = '#ffe9bd'; k.font = '900 66px Georgia, serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('BEM-VINDO AO PARQUE PERDIDO', 512, 68, 950); }); P.faixa = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 0.95, 16, 2).translate(0, -0.48, 0), Std({ map: ft, roughness: 0.9, side: THREE.DoubleSide })); P.faixa.position.set(0, 6.5, 0.7); P.fora.add(P.faixa); P.faixa0 = P.faixa.geometry.attributes.position.array.slice();
        P.fora.children.forEach(m => { m.frustumCulled = false; }); G0.add(P.fora); }

    /* --- obstáculos --- */
    const cano = new THREE.CylinderGeometry(0.36, 0.36, 1, 16, 1).rotateZ(Math.PI / 2), amon = fundir(Array.from({ length: 16 }, (_, i) => { const a = i * 0.62, r = 0.05 + i * 0.013; return new THREE.IcosahedronGeometry(0.03 + i * 0.006, 1).translate(Math.cos(a) * r, Math.sin(a) * r, 0); }));
    const grupo = (...ms) => { const g = new THREE.Group(); g.add(...ms); return g; }, movel = {
        0: () => { const g = grupo(som(uvMetro(fundir([caixaG(1.5, 0.75, 0.9, 0, 0.375, 0), caixaG(1.62, 0.08, 1.0, 0, 0.78, 0)]), 1.2), M3.mad), som(fundir([caixaG(0.04, 0.9, 0.04, 0.72, 1.24, 0.42), caixaG(0.04, 0.9, 0.04, -0.72, 1.24, 0.42), caixaG(0.04, 0.6, 0.04, 0.72, 1.1, -0.42), caixaG(1.48, 0.04, 0.04, 0, 1.68, 0.42)]), M3.ferro), new THREE.Mesh(fundir([caixaG(1.42, 0.86, 0.02, 0, 1.25, 0.42), caixaG(0.02, 0.6, 0.8, -0.72, 1.12, 0)]), M3.vidro)); const f = som(amon, M3.osso); f.scale.setScalar(1.35); f.position.set(0.1, 1.16, 0.05); f.rotation.x = -0.4; g.add(f); return g; },
        1: () => { const a = som(pedraG, pedraM); a.scale.set(0.95, 0.9, 0.85); const c = som(uvMetro(cilG(0.42, 0.42, 1.2, 0, 0, 0, 14), 1.4), M3.pedra); c.rotation.set(0.3, 0.4, 1.2); c.position.set(0.25, 0.95, -0.15); return grupo(a, c, som(fundir([tuboG(0.02, [0.2, 0.8, 0], [0.6, 1.8, 0.2], 5), tuboG(0.02, [0.1, 0.8, 0], [-0.3, 1.7, -0.2], 5), tuboG(0.02, [0, 0.8, 0.1], [0.1, 1.9, 0.3], 5)]), M3.ferro)); },
        2: () => { const m = som(uvMetro(fundir([caixaG(1.7, 0.95, 0.12, 0, 0.55, -0.1, 0.35), caixaG(1.7, 0.12, 0.7, 0, 0.3, 0.3), caixaG(0.12, 0.8, 0.7, 0.8, 0.4, 0.2), caixaG(0.12, 0.8, 0.7, -0.8, 0.4, 0.2), new THREE.BoxGeometry(0.75, 0.9, 0.7).rotateY(0.5).translate(0.2, 0.45, -0.75), new THREE.BoxGeometry(0.5, 0.35, 0.8).rotateZ(0.3).translate(-0.3, 1.2, -0.1)]), 1.2), M3.mad); return grupo(m); } };
    P.faz = { p: i => movel[i % 3](), t() { const m = som(cano, M3.pedra); m.position.y = 0.33; const g = grupo(m); g.m = m; return g; },
        g() { const n = 13; return grupo(som(uvMetro(fundir([caixaG(n, 0.1, 0.1, 0, 1.72, 0.2), caixaG(n, 0.1, 0.1, 0, 1.72, -0.2), caixaG(n, 0.1, 0.1, 0, 2.25, 0), ...Array.from({ length: 18 }, (_, i) => tuboG(0.03, [-n / 2 + i * 0.73, 1.72, i % 2 ? 0.2 : -0.2], [-n / 2 + (i + 1) * 0.73, 2.25, 0], 5))]).rotateZ(0.03), 1), M3.aco), som(fundir([-3.9, -1.2, 1.7, 4.2].map((x, i) => tuboG(0.018, [x, 1.75, 0], [x + 0.2, 1.36 + i * 0.05, 0.1], 5)).concat([5.6, -5.6].map(x => caixaG(1, 1.7, 0.8, x, 0.85, 0)))), M3.ferro), (() => { const b = som(new THREE.PlaneGeometry(1.2, 0.42), M3.pano); b.position.set(-2.4, 1.56, 0.24); return b; })()); },
        k() { return grupo(som(fundir([cilG(0.24, 0.2, 0.16, 0.2, 0.08, 0.1), new THREE.CylinderGeometry(0.2, 0.17, 0.2, 14).rotateX(1.4).translate(-0.25, 0.17, -0.15), new THREE.CylinderGeometry(0.26, 0.26, 0.02, 16).rotateZ(0.5).translate(-0.05, 0.14, 0.42), caixaG(0.4, 0.03, 0.05, 0.56, 0.13, 0.1), cilG(0.14, 0.14, 0.02, 0.5, 0.01, -0.35)]), M3.aco), som(fundir([cilG(0.17, 0.12, 0.03, -0.55, 0.02, 0.25), cilG(0.17, 0.12, 0.03, 0.45, 0.02, 0.5)]), M3.papel)); } };
    P.pecas = {}; for (const [k, n] of [['p', 12], ['t', 5], ['g', 4], ['k', 3]]) P.pecas[k] = Array.from({ length: n }, (_, i) => { const m = P.faz[k](i); G0.add(m); return m; });
    P.perigo = [-1, 0, 1].map(l => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 22).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff1e0a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.position.set(l * CENTRO_FAIXA, 0.05, 6); G0.add(m); return m; });
    await passo(96);

    /* --- lanterna presa no Dino e os caçadores --- */
    P.luz = new THREE.SpotLight('#ffe6bd', 30, 42, 0.46, 0.75, 0.75); P.luz.position.set(0, 1.75, 2.0); P.luz.target.position.set(0, 0.6, 13); P.suporte = new THREE.Group(); P.suporte.add(P.luz, P.luz.target); G0.add(P.suporte);
    P.raps = [0, 1, 2].map(() => { const b = criarBicho('cacador', uni3); b.mesh.scale.setScalar(1.24); G0.add(b.mesh); return b; });
    P.some = () => { G0.visible = false; };
    T3.cn = P; await passo(97);
}

function centroVisivel() {
    if (T3.vendoParque === 'centro') return;
    parqueVisivel(false); T3.vendoParque = 'centro';
    T3.blocos.forEach(b => { b.visible = false; }); T3.perigo.forEach(m => { m.visible = false; }); T3.gigantes.forEach(g => { g.mesh.visible = false; });
    T3.chuva.visible = false; T3.cn.grupo.visible = true; T3.gotas.count = 0;
}

/* ---------------- raptor caçador ---------------- */
function animarCacador(b, r, i) {
    const o = b.o, t = uni3.uTempo.value + i * 1.7, vis = r.est !== 'fora' && !(r.est === 'preso' && ct.porta > 0.9); b.mesh.visible = vis; if (!vis) return;
    const f = r.fase, k = r.baixo, ar = r.y > 0.05 && r.est !== 'balcao', v = clamp(r.anda / 0.24, 0, 1), parado = r.anda < 0.02;
    b.mesh.position.set(r.x, r.y, r.z); b.mesh.rotation.set(ar ? -0.25 + r.salto * 0.1 : 0, r.yaw, 0);
    o.quadril.position.y = b.quadril0.y + (parado || ar ? Math.sin(t * 2) * 0.012 : Math.abs(Math.sin(f)) * 0.05 * v - 0.03) - k * 0.2;
    o.quadril.rotation.x = 0.04 + k * 0.1; o.peito.rotation.x = k * 0.12; o.pesc1.rotation.x = k * 0.5 + Math.sin(t * 1.3) * 0.03; o.pesc2.rotation.x = k * 0.22; o.cabeca.rotation.x = -k * 0.78 + (r.para ? Math.sin(t * 9) * 0.07 + 0.3 : 0);
    o.pesc1.rotation.y = (r.olha || 0) * 0.5; o.cabeca.rotation.y = (r.olha || 0) * 0.6; o.cabeca.rotation.z = r.para ? Math.sin(t * 2.2) * 0.25 : 0; o.queixo.rotation.x = -0.34 + r.boca * 0.62;
    ['rabo1', 'rabo2', 'rabo3', 'rabo4'].forEach((q, j) => { o[q].rotation.y = Math.sin((parado ? t * 1.6 : f) - j * 0.8) * (0.07 + j * 0.035); o[q].rotation.x = ar ? 0.12 : -0.02; });
    ['L', 'R'].forEach((s, j) => { o['braco' + s].rotation.x = -0.5 - r.boca * 0.5 + Math.sin(t * 3 + j) * 0.08; });
    if (ar) { pernaIK(b, 'L', 0.32, 0.4, -0.3, -0.4); pernaIK(b, 'R', 0.38, 0.32, -0.3, -0.4); }
    else if (parado) { pernaIK(b, 'L', 0.05, 0.14, 0, 0); pernaIK(b, 'R', 0.05, -0.12, 0.1, 0); }
    else { const S = mix(0.2, 0.36, v), a = mix(0.12, 0.27, v); passada(b, 'L', f, S, a, 0); passada(b, 'R', f + Math.PI, S, a, 0); }
}

/* ---------------- quadro ---------------- */
let corC = null, vetC = null;
function centroRender() {
    const P = T3.cn; if (!sel.pronto || !P) return;
    centroVisivel(); if (!corC) { corC = new THREE.Color(); vetC = new THREE.Vector3(); }
    const { cam, gl, cena } = T3, t = uni3.uTempo.value, r = sel.rex, n = sel.noite, k = ct.coz, am = ct.amanhece, d = mu.dist, ra = sel.raio * (Math.sin(animFrame * 1.3) > -0.3 ? 1 : 0.35) * (1 - k), fora = clamp((d - ct.fim + 7) / 9, 0, 1);
    sel.cam += (sel.camAlvo - sel.cam) * (gamePaused ? 0 : 0.05);
    uni3.uMolhado.value = 0.55 * Math.max(n, 0.4) * (1 - fora); uni3.uRolo.value = d;
    // o gerador agoniza: a lâmpada treme, apaga e às vezes dá um último clarão
    const falha = hash(Math.floor(t * 14)) > 0.86 ? 0.35 : 1, luz = ct.luz * (d > 150 && n < 0.5 ? falha : 1), tubo = hash(Math.floor(t * 11) * 1.7) > 0.88 ? 0.45 : 1;

    misturar(cena.fog.color, '#241a12', '#0c141d', 1 - ct.luz); cena.fog.color.lerp(corC.set('#121c1b'), k); if (ra > 0.02) cena.fog.color.lerp(corC.set('#6f8fb5'), ra * 0.4); cena.fog.color.lerp(corC.set('#d98c5a'), fora);
    cena.fog.density = mix(mix(0.021, 0.034, k), 0.009, fora);
    T3.ceuU.base.value.copy(cena.fog.color).lerp(corC.set('#e8955c'), am); misturar(T3.ceuU.topo.value, '#0a1018', '#41558c', am); misturar(T3.ceuU.solC.value, '#000000', '#ffc27a', am);
    misturar(T3.hemi.color, '#c9a06a', '#5b7ca6', 1 - ct.luz); T3.hemi.color.lerp(corC.set('#a9cdbd'), k).lerp(corC.set('#ffc79c'), fora); misturar(T3.hemi.groundColor, '#3a2a1a', '#12181f', 1 - ct.luz); T3.hemi.groundColor.lerp(corC.set('#2c3a35'), k);
    T3.hemi.intensity = mix(mix(0.95, 1.05, k), 1.7, fora) + ra * 2.4 + ct.larga * 0.6;
    // luar pela claraboia; na cozinha, o tubo do teto; lá fora, o sol nascendo
    T3.sol.color.set('#8fb4ea').lerp(corC.set('#cfeedd'), k).lerp(corC.set('#ffb070'), fora); T3.sol.intensity = mix(mix(1.7, 1.5 * tubo, k), 4.2, fora) + ra * 5;
    T3.sol.position.set(mix(-5, 1.5, k), mix(16, 7, fora), mix(mix(-3, 1, k), 15, fora)); T3.sol.target.position.set(0, 0, mix(4, 0, fora));
    T3.contra.color.set('#8fb0e6').lerp(corC.set('#ffcfa0'), Math.max(fora, ct.luz * 0.8)); T3.contra.intensity = mix(0.55, 4.2, sel.cam) + ct.larga * 1.6; T3.contra.position.set(4, 5, mix(-8, 9, sel.cam));
    P.luz.intensity = 34 * mix(1 - ct.luz * 0.7, 0.5, k) * (1 - fora); P.suporte.position.set(sel.x, sel.y - sel.abaixa * 0.5, 0); P.suporte.rotation.y = clamp((sel.faixa * faixa3 - sel.x) * 0.12, -0.2, 0.2);
    P.lampM.color.set('#ffd9a0').multiplyScalar(0.08 + luz * 1.6); P.pocaM.opacity = luz * 0.62; P.pocaL.opacity = (0.14 + ra * 0.5) * (1 - k); P.raioM.opacity = (0.05 + (1 - ct.luz) * 0.05) + ra * 0.22; P.janM.color.setScalar(0.75 + ra * 5 + am * 0.8); P.vitM.color.set('#2b4566').multiplyScalar(0.8 + ra * 6);
    P.tuboM.color.set('#dffbea').multiplyScalar(tubo * 1.4); P.pocaT.opacity = 0.3 * tubo; P.frioM.opacity = 0.5 * (1 - ct.porta * 0.9);
    T3.folhas.forEach(m => { misturar(m.color, '#a79c80', '#6d8593', 1 - ct.luz); m.color.lerp(corC.set('#ffe2c4'), fora); });
    T3.poU.a.value = 0.75 * (1 - k * 0.6); T3.po.visible = true; T3.poU.px.value = T3.escala * window.innerHeight / 700;

    // esteira: o bloco é escolhido pelo ponto do percurso
    [...P.sag, ...P.coz].forEach(g => { g.visible = false; }); const k0 = Math.max(-1, Math.floor((d - 13 - 55 * sel.cam) / BLOCO));
    for (let i = 0; i < N_BLOCOS; i++) { const q = k0 + i, d0 = q * BLOCO; if (d0 >= ct.fim) break; const g = (d0 >= ct.cozA && d0 < ct.cozB ? P.coz : P.sag)[((q % N_BLOCOS) + N_BLOCOS) % N_BLOCOS]; g.visible = true; g.position.z = d0 + BLOCO / 2 - d; sombraPerto(g); }
    const poe = (g, em, a = 95, tras = -14) => { const z = em - d; g.position.z = z; g.visible = z < a && z > tras; };
    poe(P.p1, ct.cozA); poe(P.p2, ct.cozB, 95, -14 - 60 * sel.cam); poe(P.fora, ct.fim, 95, -40); poe(P.esq, 105, 90, -16); poe(P.rombo, ct.buraco || -999, 60, -20); P.rombo.visible = P.rombo.visible && ct.rombo > 0;
    P.fora.children[0].visible = P.fora.position.z < 60;
    ct.porta += ((ct.preso ? 1 : 0) - ct.porta) * 0.22; P.porta.rotation.y = -(1 - ct.porta) * 1.9;

    // obstáculos: a peça sai da posição, para não trocar de forma no caminho
    for (const q in P.pecas) P.pecas[q].forEach(m => { m.visible = false; });
    const uso = { t: 0, g: 0, k: 0 }, usoP = [0, 0, 0];
    for (const o of sel.obs) { const z = o.d - d; if (z > 80) break; if (z < -12) continue; let m;
        if (o.t === 'p') { const q0 = Math.floor(hash(o.d * 0.37 + o.l) * 2.99); for (let q = 0; q < 3 && !m; q++) { const v = (q0 + q) % 3; if (usoP[v] < 4) m = P.pecas.p[v + 3 * usoP[v]++]; } } else m = P.pecas[o.t][uso[o.t]++];
        if (!m || (o.cai && !o.caiu)) continue; m.visible = true; const c = o.cai ? o.caiu : 99, y = c < 24 ? 9 - 0.0156 * c * c : c < 34 ? Math.sin((c - 24) / 10 * Math.PI) * 0.25 : 0; m.position.set(o.l * faixa3, y, z); m.rotation.set(0, o.t === 'p' ? (hash(o.d) - 0.5) * 0.9 : 0, c < 24 ? (24 - c) * 0.05 : 0);
        if (o.t === 't') { m.m.scale.set(o.n * faixa3 + (o.n === 3 ? 2.2 : -0.2), 1.05, 1.05); m.m.rotation.x = o.d; } }
    const M4 = T3.m4 || (T3.m4 = new THREE.Matrix4()); let q = 0;
    for (const m of sel.ambar) { const z = m.d - d; if (z < -0.9 || z > 55 || mu.pegas.has(m.i) || q >= 44) continue; const a = animFrame * 0.05 + m.i; M4.makeRotationY(a); M4.setPosition(m.l * faixa3, m.h + Math.sin(a * 1.4) * 0.05, z); T3.gotas.setMatrixAt(q++, M4); }
    T3.gotas.count = q; T3.gotas.instanceMatrix.needsUpdate = true;
    // trilha vermelha: forte quando vem o bote, fraca no corredor de quem está na ronda
    const vai = [0, 0, 0]; ct.raps.forEach(b => { if (b.mira) b.alvo.forEach(l => { vai[l + 1] = 0.36; }); if (b.est === 'mira' || (b.est === 'carga' && b.z < 4)) vai[b.l + 1] = 0.4; if (b.est === 'ronda' && b.z > -1 && b.z < 19) vai[b.l + 1] = Math.max(vai[b.l + 1], 0.2); });
    P.perigo.forEach((m, i) => { const a = vai[i] ? vai[i] + Math.sin(animFrame * 0.4) * vai[i] * 0.35 : 0; m.material.opacity += (a - m.material.opacity) * 0.2; m.visible = m.material.opacity > 0.01; });

    animarRaptor(); animarRex(); if (r.est !== 'fora') T3.rex.mesh.rotation.y = r.yaw;
    ct.raps.forEach((b, i) => animarCacador(P.raps[i], b, i));
    { const i = ct.raps.findIndex(b => b.est === 'mordido'); if (i >= 0) { const b = P.raps[i].mesh; T3.rex.mesh.updateMatrixWorld(); T3.rex.o.cabeca.localToWorld(vetC.set(0, -0.28, 1.05)); b.rotation.set(Math.sin(t * 13) * 0.25, 0.2, 1.35 + Math.sin(t * 17) * 0.12); b.position.copy(vetC); b.position.x += 1.05 * 1.24 * Math.sin(b.rotation.z); b.position.y -= 1.05 * 1.24 * Math.cos(b.rotation.z); ct.raps[i].x = b.position.x; ct.raps[i].z = b.position.z; ct.raps[i].y = 0; } }

    // estilhaços e poeira da parede
    const T = ct.rombo, zb = (ct.buraco || 0) - d; P.cacos.visible = T > 0 && T < 220; if (P.cacos.visible) { const O = P.o3 || (P.o3 = new THREE.Object3D()); for (let i = 0; i < 30; i++) { const v = 0.09 + hash(i) * 0.17, a = Math.min(T, 60 + hash(i * 3) * 30); O.position.set(-7.6 + v * a, Math.max(0.12, 1 + hash(i * 5) * 3.4 + (0.05 + hash(i * 7) * 0.09) * a - 0.0032 * a * a), zb + (hash(i * 9) - 0.5) * (4 + a * 0.05)); O.rotation.set(a * 0.13 * hash(i), a * 0.1, a * 0.08); O.scale.setScalar(0.5 + hash(i * 11) * 1.2); O.updateMatrix(); P.cacos.setMatrixAt(i, O.matrix); } P.cacos.instanceMatrix.needsUpdate = true; }
    P.po.forEach((s, i) => { const f = clamp(T / 130, 0, 1); s.visible = T > 0 && f < 1; if (!s.visible) return; s.position.set(-7 + hash(i) * 7 * Math.sqrt(f), 0.8 + hash(i * 3) * 3.6 * (0.5 + f), zb + (hash(i * 5) - 0.5) * 8); s.scale.setScalar(2 + f * 6); s.material.opacity = (1 - f) * 0.5; });
    // faixa: presa, depois solta de um lado e cai ondulando
    { const F = ct.faixaCai, p = P.faixa.geometry.attributes.position, z0 = P.faixa0, c = clamp(F / 95, 0, 1); if (P.fora.visible) { for (let i = 0; i < p.count; i++) { const u = z0[i * 3] / 6.4 + 0.5; p.setZ(i, Math.sin(u * 7 + t * 3) * 0.1 * (0.4 + c * 2)); p.setY(i, z0[i * 3 + 1] - Math.sin(c * Math.PI / 2) * 5.6 * clamp(u * 1.4 + c - 0.6, 0, 1)); } p.needsUpdate = true; P.faixa.geometry.computeVertexNormals(); } }

    // câmera: baixa e perto na cozinha; aberta no cerco; de frente para a matilha e na saída
    const pe = cam.aspect < 1, c = sel.cam * sel.cam * (3 - 2 * sel.cam), ang = c * Math.PI, lg = ct.larga, sai = ct.cena === 'saida' || mu.venceu ? c : 0, R = mix(mix(mix(pe ? 6.6 : 5.6, pe ? 5.3 : 4.5, k), pe ? 9.6 : 7.4, lg), mix(pe ? 7.6 : 6.6, pe ? 11 : 8.5, sai), c);
    const s = shakeMag * 0.012, tr = () => (Math.random() - 0.5) * s;
    cam.fov = pe ? 66 : 50; cam.updateProjectionMatrix();
    cam.position.set(sel.x * mix(0.62, 0.22, c) + Math.sin(ang) * Math.min(R, 5) + tr() + c * 0.5 + lg * 1.4, mix(mix(mix(pe ? 3.1 : 2.7, pe ? 2.65 : 2.3, k), pe ? 3.9 : 3.2, lg), 1.5, c) + Math.sin(sel.fase) * 0.02 + tr(), -Math.cos(ang) * R);
    cam.lookAt(sel.x * mix(0.72, 0.3, c) - lg * 1.0, mix(mix(pe ? 1.25 : 1.35, 0.95, k), mix(1.9, 3.1, sai), c) + lg * 0.6, mix(5, -4 - sai * 5, c)); if (s) cam.rotation.z += tr() * 0.3;
    T3.ceu.position.copy(cam.position); T3.ceuU.dir.value.set(-0.25, 0.1, sel.cam > 0.5 && !sai ? -0.9 : 0.95).normalize();
    selvaRitmo();
    gl.render(cena, cam);

    document.getElementById('selvaFlash').style.opacity = clamp(flash * 0.6 + ra * 0.08, 0, 0.6);
    document.getElementById('selvaAviso').classList.toggle('on', sel.aviso > 0);
    const al = Math.round(ct.alerta * 20) / 20; if (P.al !== al) { P.al = al; selvaEl.style.setProperty('--alerta', al); }
}
