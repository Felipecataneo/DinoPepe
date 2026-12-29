/* =========================================================================
   PARQUE PERDIDO — cena e desenho (a lógica está em parque.js)
   Aproveita a mata, as texturas e os bichos da Selva (T3 e T3.kit) e troca o
   resto: estrada larga, cerca elétrica, portão, jipe, faróis, abismo e um
   retrovisor de verdade (a cena é desenhada de novo, olhando para trás).
   ========================================================================= */
const altP = (x, z) => {            // planície: estrada chata, ondulação suave dos lados
    const a = Math.max(0, Math.abs(x) - 5.2), k = z * Math.PI * 2 / BLOCO;
    return Math.min(2.6, a * a * 0.008 + a * 0.03) * (0.8 + 0.2 * Math.sin(k + x * 0.2)) + Math.sin(k * 2 + x * 0.6) * 0.05 * Math.min(1, a);
};
// junta peças de um mesmo material numa malha só (menos chamadas de desenho)
function fundir(gs) { return juntar(gs.map(g => { if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); return g; })); }
const caixaG = (w, h, d, x, y, z, rx = 0) => new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z);
const tuboG = (r, a, b, n = 8) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), v = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, v.length(), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())); return g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); };

// grupo parado: junta as peças de cada material numa malha só
function compactar(g) {
    g.updateMatrixWorld(true); const por = new Map(), inv = g.matrixWorld.clone().invert();
    g.traverse(m => { if (!m.isMesh || m === g.farois) return; const q = m.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); (por.get(m.material) || por.set(m.material, []).get(m.material)).push(q); });
    const r = new THREE.Group(); por.forEach((gs, mat) => { const m = new THREE.Mesh(fundir(gs), mat); m.castShadow = m.receiveShadow = !mat.transparent; r.add(m); }); return r;
}
/* ---------------- jipe ---------------- */
function jipeMateriais() {
    const { g2, g3 } = T3.kit;
    // lama respingada de baixo para cima
    const suja = (r, g, b) => texturaPx(128, 128, (u, v) => { const n = g2(u, v), m = g3(u, v), l = 0.9 + m * 0.2, s = clamp((n - 0.5) * 5, 0, 1) * 0.75; return [r * l * (1 - s) + 88 * s, g * l * (1 - s) + 66 * s, b * l * (1 - s) + 42 * s, 255]; });
    return {
        lata: new THREE.MeshStandardMaterial({ map: suja(74, 92, 66), roughness: 0.42, metalness: 0.25, side: THREE.DoubleSide }),
        velho: new THREE.MeshStandardMaterial({ map: suja(148, 84, 42), roughness: 0.8, side: THREE.DoubleSide }),
        preto: new THREE.MeshStandardMaterial({ color: '#17181a', roughness: 0.75 }),
        ferro: new THREE.MeshStandardMaterial({ color: '#8d9196', roughness: 0.35, metalness: 0.7 }),
        couro: new THREE.MeshStandardMaterial({ color: '#5a4028', roughness: 0.8 }),
        farol: new THREE.MeshBasicMaterial({ color: '#fff0c4' }),
        lanterna: new THREE.MeshBasicMaterial({ color: '#ff2a18' }),
        vidro: new THREE.MeshStandardMaterial({ color: '#a8c4cc', roughness: 0.08, transparent: true, opacity: 0.16, depthWrite: false })
    };
}
function fazJipe(m, lataria) {
    const G = new THREE.Group(), som = (g, mat) => { const q = new THREE.Mesh(g, mat); q.castShadow = q.receiveShadow = true; G.add(q); return q; };
    const disc0 = x => new THREE.CylinderGeometry(0.1, 0.07, 0.07, 14).rotateX(Math.PI / 2).translate(x, 1.99, -0.74);     // costas dos faróis de teto
    // perfil lateral extrudado: para-choque, capô, cava da porta e caçamba
    const s = new THREE.Shape(); [[-1.78, 0.5], [-1.8, 1.12], [-0.72, 1.12], [-0.62, 0.82], [0.28, 0.82], [0.42, 1.14], [0.55, 1.17], [1.62, 1.03], [1.72, 0.9], [1.72, 0.52], [1.5, 0.46], [-1.5, 0.46]].forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y));
    const lado = x => new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 }).rotateY(-Math.PI / 2).translate(x, 0, 0);
    const uvs = g => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getZ(i) * 0.3 + p.getX(i) * 0.2, p.getY(i) * 0.5 + p.getX(i) * 0.3); return g; };
    som(uvs(fundir([lado(0.76), lado(-0.7), caixaG(1.46, 0.05, 1.22, 0, 1.115, 1.07, 0.115), caixaG(1.5, 0.5, 0.06, 0, 0.78, 1.72), caixaG(1.5, 0.66, 0.06, 0, 0.82, -1.79), caixaG(1.46, 0.06, 3.3, 0, 0.5, 0), caixaG(1.46, 0.34, 0.07, 0, 1.0, 0.42),
        // para-lamas
        ...[1, -1].flatMap(q => [[1.12], [-1.18]].flatMap(([z]) => [caixaG(0.27, 0.045, 0.98, q * 0.91, 0.965, z), caixaG(0.27, 0.12, 0.04, q * 0.91, 0.92, z + 0.48), caixaG(0.27, 0.12, 0.04, q * 0.91, 0.92, z - 0.48)]))])), lataria);
    som(fundir([caixaG(1.72, 0.17, 0.16, 0, 0.56, 1.88), caixaG(1.24, 0.13, 0.13, 0, 0.57, -1.9), disc0(0.3), disc0(-0.3), ...Array.from({ length: 7 }, (_, i) => caixaG(0.05, 0.3, 0.03, (i - 3) * 0.13, 0.8, 1.76)), caixaG(1.4, 0.05, 0.1, 0, 0.42, 0),
        tuboG(0.03, [0.66, 1.1, -0.62], [0.62, 1.92, -0.72]), tuboG(0.03, [-0.66, 1.1, -0.62], [-0.62, 1.92, -0.72]), tuboG(0.03, [0.62, 1.92, -0.72], [-0.62, 1.92, -0.72]), tuboG(0.025, [0.62, 1.88, -0.72], [0.66, 1.1, -1.7]), tuboG(0.025, [-0.62, 1.88, -0.72], [-0.66, 1.1, -1.7]),
        tuboG(0.025, [0.7, 1.12, 0.46], [0.66, 1.72, 0.2]), tuboG(0.025, [-0.7, 1.12, 0.46], [-0.66, 1.72, 0.2]), tuboG(0.025, [0.66, 1.72, 0.2], [-0.66, 1.72, 0.2])]), m.preto);
    som(fundir([caixaG(0.42, 0.12, 0.42, 0.38, 0.72, -0.35), caixaG(0.42, 0.55, 0.1, 0.38, 0.98, -0.58, -0.15), caixaG(0.42, 0.12, 0.42, -0.38, 0.72, -0.35), caixaG(0.42, 0.55, 0.1, -0.38, 0.98, -0.58, -0.15), caixaG(0.5, 0.32, 0.36, 0.4, 0.92, -1.4)]), m.couro);
    const v = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.62).rotateX(-0.41).translate(0, 1.42, 0.33), m.vidro); G.add(v);
    const disco = (x, y, z, r, h) => new THREE.CylinderGeometry(r, r, h, 16).rotateX(Math.PI / 2).translate(x, y, z);
    G.farois = new THREE.Mesh(fundir([disco(0.54, 0.84, 1.77, 0.135, 0.05), disco(-0.54, 0.84, 1.77, 0.135, 0.05), disco(0.3, 1.99, -0.66, 0.085, 0.08), disco(-0.3, 1.99, -0.66, 0.085, 0.08)]), m.farol); G.add(G.farois);
    G.add(new THREE.Mesh(fundir([caixaG(0.15, 0.2, 0.04, 0.69, 0.98, -1.835), caixaG(0.15, 0.2, 0.04, -0.69, 0.98, -1.835)]), m.lanterna));
    // rodas: pneu com cravos e aro
    const pneu = fundir([new THREE.TorusGeometry(0.31, 0.13, 10, 22).rotateY(Math.PI / 2), ...Array.from({ length: 18 }, (_, i) => new THREE.BoxGeometry(0.24, 0.05, 0.06).translate(0, 0.435, 0).rotateX(i / 18 * 6.283))]), aro = fundir([new THREE.CylinderGeometry(0.22, 0.22, 0.12, 14).rotateZ(Math.PI / 2), ...[0, 1, 2, 3, 4].map(i => new THREE.BoxGeometry(0.16, 0.05, 0.05).translate(0, 0.12, 0).rotateX(i * 1.257))]);
    G.rodas = [[0.84, 1.14], [-0.84, 1.14], [0.84, -1.18], [-0.84, -1.18]].map(([x, z]) => { const r = new THREE.Group(), a = new THREE.Mesh(pneu, m.preto); a.castShadow = true; r.add(a, new THREE.Mesh(aro, m.ferro)); r.scale.x = 1.25; r.position.set(x, 0.44, z); G.add(r); return r; });
    const est = new THREE.Group(); est.add(new THREE.Mesh(pneu, m.preto), new THREE.Mesh(aro, m.ferro)); est.rotation.y = Math.PI / 2; est.position.set(0.2, 0.98, -1.97); est.scale.setScalar(0.86); G.add(est);
    return G;
}

/* ---------------- cena ---------------- */
async function parqueCena(passo) {
    if (T3.pq) return;
    await passo(89);
    const P = { grupo: new THREE.Group() }, { cena, kit } = T3, { inst, arvG, cascaM, samG, samM, copaG, copaM, pedraG, pedraM, troncoG, troncao, g1, g3 } = kit, G0 = P.grupo;
    cena.add(G0);

    /* --- estrada e planície --- */
    const chaoM = kit.fazChao(3.6, 4.7, 'sul+=smoothstep(.42,.0,abs(abs(vC.x)-.8)); sul+=smoothstep(.42,.0,abs(abs(vC.x)-2.9))*.7;');
    const chaoG = new THREE.PlaneGeometry(110, BLOCO, 70, 10).rotateX(-Math.PI / 2);
    { const p = chaoG.attributes.position, n = chaoG.attributes.normal, e = 0.1; for (let i = 0; i < p.count; i++) p.setY(i, altP(p.getX(i), p.getZ(i))); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), v = new THREE.Vector3(altP(x - e, z) - altP(x + e, z), 2 * e, altP(x, z - e) - altP(x, z + e)).normalize(); n.setXYZ(i, v.x, v.y, v.z); } }
    const concreto = texturaPx(128, 128, (u, v) => { const l = 0.55 + g1(u, v) * 0.5 + (g3(u, v) - 0.5) * 0.4, m = clamp((g1(v, u) - 0.55) * 5, 0, 1); return [128 * l - m * 34, 124 * l - m * 14, 112 * l - m * 40, 255 * g3(u, v)]; });
    const concM = kit.comRelevo(new THREE.MeshStandardMaterial({ map: concreto, roughness: 0.9 }), '.03'), caboM = new THREE.MeshStandardMaterial({ color: '#5d6266', roughness: 0.4, metalness: 0.6 });
    P.lampM = new THREE.MeshBasicMaterial({ color: '#ffb347' });
    // cerca: 5 postes por bloco, 8 cabos e uma lâmpada em cada poste
    const posteG = fundir([caixaG(0.5, 6.4, 0.5, 0, 3.2, 0), caixaG(0.72, 0.5, 0.72, 0, 0.25, 0), caixaG(0.6, 0.18, 0.6, 0, 6.45, 0)]), cabosG = fundir(Array.from({ length: 8 }, (_, i) => caixaG(0.045, 0.045, BLOCO, 0, 0.8 + i * 0.72, 0))), lampG = caixaG(0.16, 0.2, 0.16, 0, 6.68, 0);
    const cerca = lado => { const g = new THREE.Group(), x = lado * 7.2; g.add(inst(posteG, concM, 5, (i, o) => o.position.set(x, altP(x, 0) - 0.1, -BLOCO / 2 + 3.5 + i * 7), true), inst(lampG, P.lampM, 5, (i, o) => o.position.set(x, altP(x, 0) - 0.1, -BLOCO / 2 + 3.5 + i * 7))); const c = new THREE.Mesh(cabosG, caboM); c.position.x = x - lado * 0.28; g.add(c); g.children.forEach(m => { m.frustumCulled = false; }); return g; };
    P.blocos = [];
    for (let b = 0; b < N_BLOCOS; b++) {
        const G = new THREE.Group(), h = (i, q) => hash(i * 2.71 + q * 13.3 + b * 97.1), zz = (i, q) => (h(i, q) - 0.5) * BLOCO, lado = i => i % 2 ? 1 : -1, xs = [];
        const c = new THREE.Mesh(chaoG, chaoM); c.receiveShadow = true; G.add(c);
        G.add(inst(arvG, cascaM, 14, (i, o) => { const x = lado(i) * (i < 6 ? 10.5 + h(i, 1) * 6 : 17 + h(i, 1) * 26), z = zz(i, 2); xs.push([x, z]); o.position.set(x, altP(x, z) - 0.25, z); o.rotation.y = h(i, 3) * 6.28; o.rotation.z = (h(i, 4) - 0.5) * 0.12; const s = 0.6 + h(i, 5) * 0.6; o.scale.set(s, 0.42 + h(i, 6) * 0.2, s); }, true));
        // copas em volta do topo de cada árvore
        G.add(inst(copaG, copaM, 42, (i, o) => { const [x, z] = xs[Math.floor(i / 3)]; o.position.set(x + (h(i, 11) - 0.5) * 5, 8.4 + h(i, 13) * 5, z + (h(i, 12) - 0.5) * 5); o.scale.setScalar(1.1 + h(i, 14) * 0.9); o.rotation.y = h(i, 15) * 6.28; }));
        G.add(inst(samG, samM, 84, (i, o) => { const x = lado(i) * (4.9 + Math.pow(h(i, 7), 1.6) * 20), z = zz(i, 8); o.position.set(x, altP(x, z) - 0.03, z); o.rotation.y = h(i, 10) * 6.28; o.scale.setScalar(0.45 + h(i, 9) * 0.85); }, true));
        G.add(inst(pedraG, pedraM, 6, (i, o) => { const x = lado(i) * (5.6 + h(i, 20) * 12), z = zz(i, 21); o.position.set(x, altP(x, z), z); o.rotation.y = h(i, 22) * 6; o.scale.setScalar(0.3 + h(i, 23) * 0.9); }, true));
        G.children.forEach(m => { m.frustumCulled = false; });
        G.cE = cerca(1); G.cD = cerca(-1); G.add(G.cE, G.cD);
        P.blocos.push(G); G0.add(G);
    }
    await passo(91);

    /* --- fim da cerca: postes tortos e cabos caídos, onde o T-Rex espera --- */
    { const g = P.rombo = new THREE.Group(); [[0.2, -0.8, -0.3], [7.5, 1.35, 0.4]].forEach(([z, a, b]) => { const m = new THREE.Mesh(posteG, concM); m.position.set(7.2, 0, z); m.rotation.set(b, 0, a); m.castShadow = true; g.add(m); });
        for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(tuboG(0.028, [7, 5.4 - i * 0.8, -1.5], [4.7 + hash(i) * 2.4, 0.06, 2 + hash(i * 3) * 4], 5), caboM); g.add(m); } G0.add(g); }

    /* --- portão --- */
    { const g = P.portao = new THREE.Group();
        const placa = telaTex(1024, 220, k => { const c = k.createLinearGradient(0, 0, 0, 220); c.addColorStop(0, '#6b4526'); c.addColorStop(1, '#3a2413'); k.fillStyle = c; k.fillRect(0, 0, 1024, 220); for (let i = 0; i < 90; i++) { k.fillStyle = `rgba(${i % 2 ? '20,10,4' : '190,130,70'},${0.05 + hash(i) * 0.09})`; k.fillRect(0, hash(i * 3) * 220, 1024, 1 + hash(i * 7) * 3); } k.font = '900 128px Georgia, serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.lineJoin = 'round'; k.lineWidth = 14; k.strokeStyle = '#1c0f06'; k.strokeText('PARQUE PERDIDO', 512, 116, 960); k.fillStyle = '#ffc45a'; k.fillText('PARQUE PERDIDO', 512, 116, 960); });
        [1, -1].forEach(l => { const t = new THREE.Mesh(fundir([caixaG(1.7, 9.5, 1.7, 0, 4.75, 0), caixaG(2.2, 1.1, 2.2, 0, 0.5, 0), caixaG(2.1, 0.5, 2.1, 0, 9.6, 0)]), concM); t.position.x = l * 6.1; t.castShadow = t.receiveShadow = true; g.add(t);
            const porta = new THREE.Mesh(fundir([...Array.from({ length: 6 }, (_, i) => caixaG(0.68, 6.6, 0.16, l * -(0.4 + i * 0.7), 3.5, 0)), caixaG(4.3, 0.4, 0.3, l * -2.1, 1.4, 0), caixaG(4.3, 0.4, 0.3, l * -2.1, 5.6, 0)]), cascaM); porta.position.set(l * 5.2, 0, 0); porta.rotation.y = l * -1.35; porta.castShadow = true; g.add(porta);
            const pira = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.35, 0.6, 12).translate(l * 6.1, 10.1, 0), caboM); g.add(pira); });
        const trave = new THREE.Mesh(troncao, cascaM); trave.scale.set(13.4, 1.5, 1.5); trave.position.y = 9.1; trave.castShadow = true; g.add(trave);
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 1.85), new THREE.MeshStandardMaterial({ map: placa, roughness: 0.7, emissive: '#ffffff', emissiveMap: placa, emissiveIntensity: 0.35 })); pl.rotation.y = Math.PI; pl.position.set(0, 7.75, -0.75); g.add(pl);
        const fogoT = telaTex(64, 128, k => { const c = k.createRadialGradient(32, 92, 2, 32, 80, 40); c.addColorStop(0, 'rgba(255,250,200,1)'); c.addColorStop(0.35, 'rgba(255,170,50,.95)'); c.addColorStop(0.75, 'rgba(255,70,10,.45)'); c.addColorStop(1, 'rgba(255,40,0,0)'); k.fillStyle = c; k.beginPath(); k.moveTo(32, 2); k.quadraticCurveTo(66, 70, 52, 108); k.quadraticCurveTo(32, 128, 12, 108); k.quadraticCurveTo(-2, 70, 32, 2); k.fill(); });
        P.fogo = [1, -1].map(l => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogoT, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.position.set(l * 6.1, 11.2, 0); g.add(s); return s; });
        G0.add(g); }
    await passo(94);

    /* --- jipe, faróis e fachos --- */
    const jm = P.jm = jipeMateriais(); P.jipe = fazJipe(jm, jm.lata); G0.add(P.jipe);
    const pt = telaTex(256, 128, k => { k.fillStyle = '#e9e2c4'; k.fillRect(0, 0, 256, 128); k.strokeStyle = '#2a2a22'; k.lineWidth = 8; k.strokeRect(6, 6, 244, 116); k.fillStyle = '#2a2a22'; k.font = '900 74px Arial'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('PEPE 11', 128, 70, 220); });
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.22), new THREE.MeshStandardMaterial({ map: pt, roughness: 0.6, emissive: '#fff', emissiveMap: pt, emissiveIntensity: 0.25 })); pm.rotation.y = Math.PI; pm.position.set(-0.36, 0.72, -1.84); P.jipe.add(pm);
    P.luz = new THREE.SpotLight('#ffe0a8', 40, 75, 0.52, 0.65, 0.5); P.luz.position.set(0, 1.7, 1.2); P.luz.target.position.set(0, 0.2, 18); // fora do jipe: escondê-lo (no espelho, ou piscando após a batida) apagaria a luz e, sem ela,
    // a Three.js recompila todos os materiais
    P.suporte = new THREE.Group(); P.suporte.add(P.luz, P.luz.target); G0.add(P.suporte);
    P.fachoM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { a: { value: 0 } }, vertexShader: 'varying float d; varying vec3 n,v; void main(){ d=uv.y; vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying float d; varying vec3 n,v; uniform float a; void main(){ float b=pow(abs(dot(normalize(n),normalize(v))),1.6); gl_FragColor=vec4(1.,.86,.6,a*b*d*d*.5); }' });
    [0.54, -0.54].forEach(x => { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 2.3, 13, 20, 1, true).rotateX(-Math.PI / 2 + 0.05).translate(x, 0.55, 8.2), P.fachoM); P.jipe.add(f); });
    P.poeira = Array.from({ length: 10 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: P.fumaT || (P.fumaT = telaTex(64, 64, k => { const c = k.createRadialGradient(32, 32, 0, 32, 32, 32); c.addColorStop(0, 'rgba(255,255,255,.8)'); c.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = c; k.fillRect(0, 0, 64, 64); })), transparent: true, depthWrite: false, opacity: 0 })); G0.add(s); return s; });

    /* --- obstáculos --- */
    const caixoteM = new THREE.MeshStandardMaterial({ map: telaTex(128, 128, k => { k.fillStyle = '#8a6237'; k.fillRect(0, 0, 128, 128); for (let i = 0; i < 5; i++) { k.fillStyle = `rgb(${128 + hash(i) * 30},${92 + hash(i) * 22},${50 + hash(i) * 14})`; k.fillRect(2, 2 + i * 25.4, 124, 22); } k.strokeStyle = '#5c3f20'; k.lineWidth = 13; k.strokeRect(6, 6, 116, 116); k.beginPath(); k.moveTo(8, 8); k.lineTo(120, 120); k.stroke(); }), roughness: 0.85 });
    const caixotesG = fundir([caixaG(1.15, 1.15, 1.15, -0.3, 0.57, 0), new THREE.BoxGeometry(0.95, 0.95, 0.95).rotateY(0.5).translate(0.55, 0.47, -0.55), new THREE.BoxGeometry(0.85, 0.85, 0.85).rotateY(0.3).translate(-0.2, 1.57, 0.05)]);
    P.faz = {
        p(i) { const g = new THREE.Group(); if (i % 3 === 0) { const j = compactar(fazJipe(jm, jm.velho)); j.scale.setScalar(0.8); j.rotation.set(0, 0.12, 1.66); j.position.set(0.7, 0.72, 0); g.add(j); } else if (i % 3 === 1) { const m = new THREE.Mesh(pedraG, pedraM); m.scale.set(1.25, 1.35, 1.1); m.castShadow = m.receiveShadow = true; g.add(m); } else { const m = new THREE.Mesh(caixotesG, caixoteM); m.castShadow = m.receiveShadow = true; g.add(m); } return g; },
        t() { const g = new THREE.Group(), m = new THREE.Mesh(troncoG, cascaM); m.castShadow = m.receiveShadow = true; m.position.y = 0.36; g.add(m); g.m = m; return g; },
        g() { const g = new THREE.Group(), m = new THREE.Mesh(troncao, cascaM); m.castShadow = m.receiveShadow = true; m.scale.set(21, 1.3, 1.3); m.position.y = 2.75; m.rotation.z = 0.05; g.add(m); for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(copaG, copaM); s.scale.setScalar(0.34); s.position.set((i - 2.5) * 2.7, 3.4 + (i % 2) * 0.4, 0.3); g.add(s); } return g; }
    };
    P.pecas = { p: [], t: [], g: [] };
    for (const k in P.faz) for (let i = 0; i < (k === 'p' ? 12 : 5); i++) { const m = P.faz[k](i); m.visible = false; G0.add(m); P.pecas[k].push(m); }
    P.perigo = [-1, 0, 1].map(l => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff1e0a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.position.set(l * PARQUE_FAIXA, 0.08, 3); G0.add(m); return m; });

    /* --- abismo: beiradas, paredões de pedra e tábuas quebradas --- */
    { const g = P.abismo = new THREE.Group(), beira = (z, len, s) => { const c = new THREE.Mesh(new THREE.PlaneGeometry(110, len, 70, 2).rotateX(-Math.PI / 2), chaoM); const p = c.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, altP(p.getX(i), s > 0 ? BLOCO / 2 : -BLOCO / 2)); c.geometry.computeVertexNormals(); c.receiveShadow = true; c.position.z = z; g.add(c);
            const pg = new THREE.PlaneGeometry(110, 34, 60, 16).translate(0, -17, 0), q = pg.attributes.position, uv = pg.attributes.uv; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i); q.setZ(i, (mancha(x * 0.4, y * 0.4, 1, 1.3) * 2.2 - y * 0.05) * (y < -0.1 ? 1 : 0)); if (y > -0.1) q.setY(i, altP(x, 0)); uv.setXY(i, x / 5, y / 5); } if (s < 0) pg.rotateY(Math.PI); pg.computeVertexNormals(); const m = new THREE.Mesh(pg, pedraM); m.position.z = z + s * len / 2; g.add(m); };
        beira(3, 6, 1); beira(32, 6, -1);
        const tab = (z0, n, s) => fundir(Array.from({ length: n }, (_, i) => new THREE.BoxGeometry(6.8 - hash(i * 5) * (i > n - 3 ? 3 : 0.5), 0.12, 0.46).rotateY((hash(i) - 0.5) * 0.1).rotateX((hash(i * 3) - 0.5) * 0.1).translate((hash(i * 7) - 0.5) * 0.4, 0.08 - Math.max(0, i - 3) * 0.14, z0 + s * i * 0.52)));
        [[2, 13, 1], [33, 12, -1]].forEach(a => { const m = new THREE.Mesh(tab(...a), cascaM); m.castShadow = true; g.add(m); });
        [[1.2, 1], [33.8, 1]].forEach(([z]) => [1, -1].forEach(l => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 3, 10).translate(l * 3.9, 1.3, z), cascaM); m.castShadow = true; g.add(m); }));
        P.nevoaAb = new THREE.Mesh(new THREE.PlaneGeometry(120, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#22323a', fog: false })); P.nevoaAb.position.set(0, -20, 17.5); g.add(P.nevoaAb);
        g.visible = false; G0.add(g); }

    /* --- retrovisor --- */
    // O alvo recebe a cor já pronta, como a tela. Assim os materiais usam os MESMOS shaders nos
    // dois desenhos; do jeito comum, a Three.js compila outra versão de todos na hora em que o
    // espelho aparece (meio segundo parado ou mais) e fica trocando de versão a cada quadro.
    P.rt = new THREE.WebGLRenderTarget(384, 128); P.rt.isXRRenderTarget = true; P.rt.texture.colorSpace = THREE.SRGBColorSpace; P.rt.texture.internalFormat = 'RGBA8'; P.camE = new THREE.PerspectiveCamera(27, 3, 0.1, 135);
    P.hud = new THREE.Scene(); P.camH = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
    const forma = (w, h, r) => { const s = new THREE.Shape(); s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); return s; };
    const chapa = (w, h, r, mat, z, espelha) => { const g = new THREE.ExtrudeGeometry(forma(w, h, r), { depth: 0.001, bevelEnabled: false, curveSegments: 6 }), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 - p.getX(i) / (2 * w) * (espelha ? 1 : -1), 0.5 + p.getY(i) / (2 * h)); const m = new THREE.Mesh(g, mat); m.position.z = z; return m; };
    P.espelho = new THREE.Group(); P.espelho.add(chapa(1.56, 0.56, 0.24, new THREE.MeshBasicMaterial({ color: '#0b0c0d' }), 0), chapa(1.53, 0.53, 0.22, new THREE.MeshBasicMaterial({ color: '#4a4f55' }), 0.05), chapa(1.5, 0.5, 0.2, P.vidroM = new THREE.ShaderMaterial({ uniforms: { m: { value: P.rt.texture } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D m; void main(){ gl_FragColor=vec4(texture2D(m,u).rgb,1.); }' }), 0.1, true)); P.hud.add(P.espelho);

    T3.pq = P; parqueTamanho();
    await passo(97);
}
function parqueTamanho() {
    const P = T3.pq; if (!P) return;
    const w = window.innerWidth, h = window.innerHeight, pe = w < h; P.camH.right = w; P.camH.top = h; P.camH.updateProjectionMatrix();
    // deitado, cabe entre o placar e os botões; se a tela for curta, desce
    const vao = w - 645, cabe = !pe && vao > 170, larg = pe ? Math.min(w * 0.7, 340) : cabe ? Math.min(vao, 300) : 190, s = larg / 3.12; P.espelho.scale.set(s, s, 1);
    P.espelho.position.set(cabe ? 458 + vao / 2 : w / 2, h - (pe ? 126 : cabe ? 10 : 58) - s * 0.56, 0);
}
// alterna o que é da Selva e o que é do Parque na mesma cena
function parqueVisivel(v) {
    if (T3.vendoParque === v) return; T3.vendoParque = v;
    T3.blocos.forEach(b => { b.visible = !v; }); T3.perigo.forEach(m => { m.visible = !v; });
    for (const k in T3.pecas) T3.pecas[k].forEach(m => { m.visible = false; });
    if (T3.pq) T3.pq.grupo.visible = v;
    if (T3.nv) T3.nv.fora();
    if (T3.cn) T3.cn.some();
    if (T3.ce && T3.ce.raiz.visible) T3.ce.fora();
    if (!v) T3.gigantes.forEach((g, i) => { g.mesh.position.x = [9.6, -9.4, 9.8][i]; g.mesh.rotation.y = [-1.25, 1.35, -1.45][i]; });
    T3.po.position.z = 0;
}

/* ---------------- quadro ---------------- */
let espelhoVez = 0, cor3V = null;
function parqueRender() {
    const P = T3.pq; if (!sel.pronto || !P) return;
    parqueVisivel(true); if (!cor3V) cor3V = new THREE.Vector3();
    const { cam, gl, cena } = T3, n = sel.noite, ra = sel.raio * (Math.sin(animFrame * 1.3) > -0.3 ? 1 : 0.35), r = sel.rex, t = uni3.uTempo.value;
    sel.cam += (sel.camAlvo - sel.cam) * (gamePaused ? 0 : 0.05);
    uni3.uMolhado.value = sel.chuva; uni3.uRolo.value = mu.dist;

    // do pôr do sol à noite de tempestade
    misturar(cena.fog.color, '#dc8f58', '#1b2a33', n); if (ra > 0.02) cena.fog.color.lerp(cor3B.set('#a9bdd6'), ra * 0.55);
    cena.fog.density = mix(0.0105, pq.voo ? 0.0125 : 0.018, n);
    T3.ceuU.base.value.copy(cena.fog.color); misturar(T3.ceuU.topo.value, '#4b4a86', '#070c12', n); misturar(T3.ceuU.solC.value, '#ffb457', '#05080a', n);
    misturar(T3.hemi.color, '#e9b79a', '#64839c', n); misturar(T3.hemi.groundColor, '#5a3a2a', '#12181a', n); T3.hemi.intensity = mix(1.7, 1.9, n) + ra * 3 + pq.larga * 1.1;
    misturar(T3.sol.color, '#ff9d4d', '#8fb0dc', n); T3.sol.intensity = (n < 0.5 ? mix(4.2, 0, n * 2) : mix(0, 2.6 + pq.larga * 3.4, n * 2 - 1)) + ra * 5 * n;     // apaga no meio, para trocar de lado sem a sombra pular
    T3.sol.position.set(n < 0.5 ? -9 : 4 - pq.lado * 11, mix(8, 15, n), n < 0.5 ? 15 : mix(-11, 9, sel.cam)); T3.sol.target.position.set(0, 0, 3);
    // luz que sai do jipe para trás: mostra a cara dele no retrovisor
    misturar(T3.contra.color, '#ffb27a', '#ffb09a', n); T3.contra.intensity = n * mix(0.5, 3.0, sel.cam); T3.contra.position.set(3, 5, 12);
    T3.chuvaU.a.value = sel.chuva; T3.chuva.visible = sel.chuva > 0.02; T3.poU.a.value = 1 - n; T3.po.visible = n < 0.97;
    T3.folhas.forEach(m => misturar(m.color, '#fff0dc', '#8b9aa2', n));
    const lampada = r.est === 'fora' ? 1 : 0; P.lampM.color.set(lampada ? '#ffb347' : '#1c1a17');

    // esteira: cada bloco sabe em que ponto da estrada está
    P.blocos.forEach((g, i) => { const L = BLOCO * N_BLOCOS, z0 = (((i * BLOCO - mu.dist) % L) + L + 45) % L - 45, d0 = Math.round(z0 + mu.dist); g.position.z = z0 + BLOCO / 2; g.visible = d0 !== pq.vao; g.cE.visible = d0 < pq.cercado && d0 > 30; g.cD.visible = d0 > 30 && d0 < pq.vao - BLOCO; sombraPerto(g); });
    P.rombo.position.z = pq.cercado - mu.dist; P.rombo.visible = Math.abs(P.rombo.position.z) < 95;
    P.portao.position.z = 62 - 14 - mu.dist; P.portao.visible = P.portao.position.z > -45; P.fogo.forEach((f, i) => f.scale.set(1.5 + Math.sin(t * 13 + i) * 0.15, 2.7 + Math.sin(t * 17 + i * 2) * 0.35, 1));
    P.abismo.position.z = pq.vao - mu.dist; P.abismo.visible = Math.abs(P.abismo.position.z) < 95;

    // obstáculos: a peça é escolhida pela posição, para não trocar de forma no caminho
    for (const k in P.pecas) P.pecas[k].forEach(m => { m.visible = false; });
    const uso = { t: 0, g: 0 }, usoP = [0, 0, 0];
    sel.obs.forEach(o => { const z = o.d - mu.dist; if (z > 95 || z < (sel.cam > 0.01 ? -40 : -14)) return; let m;
        if (o.t === 'p') { const k = Math.floor(hash(o.d * 0.37 + o.l) * 2.99); for (let q = 0; q < 3 && !m; q++) { const v = (k + q) % 3; if (usoP[v] < 4) m = P.pecas.p[v + 3 * usoP[v]++]; } } else m = P.pecas[o.t][uso[o.t]++];
        if (!m) return; m.visible = true; m.position.set(o.l * PARQUE_FAIXA, 0, z); if (o.t === 't') m.m.scale.set(o.n * PARQUE_FAIXA + (o.n === 3 ? 1.6 : -0.2), 1.05, 1.05); });
    const M4 = T3.m4 || (T3.m4 = new THREE.Matrix4()); let q = 0;
    for (const m of sel.ambar) { const z = m.d - mu.dist; if (z < -1.4 || z > 80 || mu.pegas.has(m.i) || q >= 44) continue; const a = animFrame * 0.05 + m.i; M4.makeRotationY(a).scale(cor3V.set(1.35, 1.35, 1.35)); M4.setPosition(m.l * PARQUE_FAIXA, m.h + 0.25 + Math.sin(a * 1.4) * 0.05, z); T3.gotas.setMatrixAt(q++, M4); }
    T3.gotas.count = q; T3.gotas.instanceMatrix.needsUpdate = true;
    const mira = r.est === 'mira' || (r.est === 'bote' && r.t < 16);
    P.perigo.forEach((m, i) => { const on = mira && r.alvo.includes(i - 1); m.material.opacity += ((on ? 0.34 + Math.sin(animFrame * 0.4) * 0.14 : 0) - m.material.opacity) * 0.3; m.visible = m.material.opacity > 0.01; });

    // jipe e motorista
    const J = P.jipe, desvio = sel.faixa * PARQUE_FAIXA - sel.x, curva = clamp(desvio * 0.16, -0.24, 0.24), trem = Math.min(gameSpeed * 3, 1), morto = gameOver && !mu.venceu, ti = sel.tropeco / 34, voa = pq.voo && !pq.pousou && sel.y > 0;
    J.position.set(sel.x, sel.y + Math.sin(sel.fase * 3.1) * 0.018 * trem, 0);
    J.rotation.set((voa ? clamp((pq.t / 34 - 1) * 0.2, -0.24, 0.24) : -clamp(sel.vy, -0.15, 0.15) * 0.9) + Math.sin(sel.fase * 2.3) * 0.008 * trem + ti * 0.09, curva + (morto ? 0.5 : 0) + ti * Math.sin(ti * 14) * 0.12, -curva * 0.35 + Math.sin(sel.fase * 1.7) * 0.01 * trem + (morto ? 0.22 : 0));
    P.suporte.position.copy(J.position); P.suporte.rotation.copy(J.rotation);
    J.visible = mu.inv <= 0 || gameOver || animFrame % 8 < 5; J.rodas.forEach((w, i) => { w.rotation.x = mu.dist / 0.44; w.rotation.y = i < 2 ? curva * 1.6 : 0; });
    const farolzinho = pq.luz * (ra > 0.02 ? 0.9 : 1); P.luz.intensity = 40 * n * farolzinho; P.fachoM.uniforms.a.value = (0.12 + n * 0.5) * farolzinho * (1 - sel.cam); P.jm.farol.color.set(farolzinho > 0.5 ? '#fff0c4' : '#2a2822');
    animarRaptor(); { const b = T3.raptor, o = b.o, a = sel.abaixa; J.updateMatrixWorld(); b.mesh.visible = J.visible; b.mesh.position.set(0, 0.52, -0.12).applyMatrix4(J.matrixWorld); b.mesh.rotation.copy(J.rotation); o.quadril.position.y = b.quadril0.y - 0.12 - a * 0.42; o.quadril.rotation.x = -0.12 + a * 0.2; pernaIK(b, 'L', 0.05, 0.14, 0, 0); pernaIK(b, 'R', 0.05, 0.08, 0, 0);
        o.pesc1.rotation.x += 0.05; o.cabeca.rotation.y += r.est === 'atras' && r.t % 260 > 200 ? 1.1 * Math.sin((r.t % 260 - 200) / 60 * Math.PI) : 0; o.bracoL.rotation.x = o.bracoR.rotation.x = -0.75; ['rabo1', 'rabo2', 'rabo3'].forEach((k, i) => { o[k].rotation.x = 0.2 - i * 0.05; }); }
    animarRex(); if (r.est === 'espreita') T3.rex.mesh.position.y = 0; if (r.est === 'bote') T3.rex.o.pesc1.rotation.y -= (r.lado || 0) * 0.18; if (r.est === 'beira') { T3.rex.mesh.rotation.y = 0; }
    // manada pastando na planície
    T3.gigantes.forEach((g, i) => { const d = [88, 122, 172][i], z = d - mu.dist, o = g.o, s = t * 0.7 + g.f; g.mesh.visible = z < 120 && z > -30 && n < 0.95; if (!g.mesh.visible) return; g.mesh.position.set([12.5, -12, 13][i] + Math.sin(t * 0.1 + i) * 0.4, 0.2, z); g.mesh.rotation.y = [-1.5, 1.4, -1.3][i]; ['pesc1', 'pesc2', 'pesc3', 'pesc4'].forEach((p, k) => { o[p].rotation.y = Math.sin(s - k * 0.5) * 0.07; o[p].rotation.x = 0.05 + Math.sin(s * 0.8 - k * 0.4) * 0.04; }); });
    // poeira (dia) e respingo (chuva) nas rodas
    P.poeira.forEach((s, i) => { const f = ((animFrame * 0.035 + i / 10) % 1), x = i % 2 ? 0.8 : -0.8; s.position.set(sel.x + x + (hash(i) - 0.5) * f, 0.25 + f * 0.9, -1.7 - f * 4); s.scale.setScalar(0.4 + f * 1.7); s.material.opacity = sel.y > 0.05 ? 0 : (1 - f) * 0.3 * trem; misturar(s.material.color, '#c98e5e', '#5f717a', n); });

    // câmera: atrás do jipe; abre quando ele emparelha; vira de frente na ponte e na derrota
    const bei = r.est === 'beira' ? Math.min(1, r.t / 60) : 0;
    const pe = cam.aspect < 1, k = sel.cam * sel.cam * (3 - 2 * sel.cam), ang = k * Math.PI, L = pq.larga, R = mix(mix(pe ? 8.6 : 6.9, pe ? 13.5 : 9.5, L), pe ? 7.6 : 6.6, k) + bei * (pe ? 7 : 6);
    const s = shakeMag * 0.012, tr = () => (Math.random() - 0.5) * s;
    cam.fov = mix(pe ? 66 : 50, pe ? 50 : 36, bei); cam.updateProjectionMatrix();
    const cy = mix(mix(pe ? 3.7 : 3.1, pe ? 5.2 : 4.2, L), 1.9, k) + sel.y * mix(0.45, 0.8, k) + bei * 2.6;
    cam.position.set(sel.x * mix(0.6, 0.3, k) + pq.lado * 1.5 + Math.sin(ang) * R * 0.75 + k * 1.3 - bei * 2.4 + tr(), cy + tr(), -Math.cos(ang) * R);
    cam.lookAt(mix(sel.x * 0.7 + pq.lado * 1.1, pe ? 0.2 : -0.6, k) + bei * 0.4, mix(1.5, 1.9, k) + sel.y * mix(0.4, 0.75, k), mix(7, -6, k)); if (s) cam.rotation.z += tr() * 0.3;
    T3.ceu.position.copy(cam.position); T3.ceuU.dir.value.set(-0.42, 0.12, sel.cam > 0.5 ? -0.86 : 0.9).normalize();

    selvaRitmo();           // antes de desenhar: trocar a resolução apaga a tela
    const verE = mu.trecho > 0 && r.est !== 'espreita' && sel.cam < 0.3 && !mu.venceu;
    if (verE && ++espelhoVez % (T3.escala > 0.8 ? 2 : 4) === 0) {
        P.camE.position.set(sel.x * 0.9, 2.5 + sel.y, -2.6); P.camE.lookAt(sel.x * 0.75, 2.5 + sel.y * 0.6, -20);
        const jv = J.visible, rv = T3.raptor.mesh.visible; J.visible = T3.raptor.mesh.visible = false; gl.shadowMap.autoUpdate = false;
        // o espelho só olha para trás: o que está na frente nem é enviado
        const frente = P.blocos.filter(b => b.visible && b.position.z > BLOCO / 2 + 2); frente.forEach(b => { b.visible = false; });
        const ci = T3.contra.intensity; T3.contra.intensity = 6 * n;
        gl.setRenderTarget(P.rt); gl.render(cena, P.camE); gl.setRenderTarget(null); T3.contra.intensity = ci;
        frente.forEach(b => { b.visible = true; }); gl.shadowMap.autoUpdate = T3.sombra; J.visible = jv; T3.raptor.mesh.visible = rv;
    }
    gl.render(cena, cam);
    if (verE) { gl.autoClear = false; gl.clearDepth(); gl.render(P.hud, P.camH); gl.autoClear = true; }

    document.getElementById('selvaFlash').style.opacity = clamp(flash * 0.6 + ra * 0.1, 0, 0.6);
    document.getElementById('selvaAviso').classList.toggle('on', sel.aviso > 0);
}
