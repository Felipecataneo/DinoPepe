/* =========================================================================
   PICO GELADO — cena e desenho (a lógica está em neve.js)
   Reusa o motor e os bichos da Selva (T3, T3.kit). O terreno é uma malha só,
   que acompanha o Dino e lê o relevo de uma fórmula: por isso a pista pode
   serpentear sem blocos repetidos. Tudo no grupo usa posição absoluta (x, d) e
   o grupo é que anda, então pinheiro parado não custa nada por quadro.
   ========================================================================= */
const NE_PASSO = 1.25, NE_FRENTE = 135, NE_ATRAS = 34;
const neH = (x, d) => { const q = Math.max(0, Math.abs(x - neC(d)) - 6.6); return neR(d) + Math.min(9, q * q * 0.03) + Math.sin(x * 0.31 + d * 0.07) * Math.sin(d * 0.19) * 0.7 * Math.min(1, q * 0.15); };
const GLSL_NEVE = `uniform vec2 uVao;
float neC(float d){ return 12.*sin(d/90.)+5.*sin(d/43.+.6); }
float neH(float x,float d){ float q=max(0.,abs(x-neC(d))-6.6); return 1.1*sin(d*.05)+.5*sin(d*.11+2.)+min(9.,q*q*.03)+sin(x*.31+d*.07)*sin(d*.19)*.7*min(1.,q*.15)-32.*smoothstep(uVao.x,uVao.x+1.5,d)*(1.-smoothstep(uVao.y-1.5,uVao.y,d)); }\n`;

async function neveCena(passo) {
    if (T3.nv) { neveVestir(); return; }
    await passo(89);
    const P = { grupo: new THREE.Group() }, { cena, kit } = T3, { g1, g2, g3, pedraG, troncao } = kit, G0 = P.grupo;
    P.raiz = new THREE.Group(); P.raiz.add(G0); cena.add(P.raiz);         // "raiz" fica parada na câmera; G0 anda
    P.grupo = P.raiz; P.anda = G0;

    /* --- neve --- */
    const neveT = texturaPx(256, 256, (u, v) => { const a = g1(u, v), b = g2(u, v), c = g3(u, v), l = 226 + (a - 0.5) * 34 + (c - 0.5) * 20; return [l - 5, l + 1, l + 8, 255 * clamp(b * 0.7 + c * 0.35, 0, 1)]; });
    P.uVao = { value: new THREE.Vector2(1e6, 1e6 + 1) }; P.uC = { value: 0 }; P.uD = { value: 0 };
    const chaoM = P.chaoM = new THREE.MeshStandardMaterial({ map: neveT, roughness: 0.82 });
    chaoM.customProgramCacheKey = () => 'neve';
    chaoM.onBeforeCompile = s => {
        Object.assign(s.uniforms, { uVao: P.uVao, uC: P.uC, uD: P.uD });
        s.vertexShader = 'varying vec3 vN3; uniform float uC,uD;\n' + GLSL_NEVE + s.vertexShader
            .replace('#include <beginnormal_vertex>', `float nd=position.z+uD, nx=position.x+uC, nh=neH(nx,nd);
 vec3 objectNormal=normalize(vec3(neH(nx-.35,nd)-neH(nx+.35,nd),.7,neH(nx,nd-.35)-neH(nx,nd+.35)));`)
            .replace('#include <begin_vertex>', 'vec3 transformed=vec3(nx,nh,nd); vN3=vec3(nx-neC(nd),nh,nd);');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vN3;\n' + GLSL_RELEVO + '\nfloat hN(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }')
            .replace('#include <map_fragment>', `vec4 nv=texture2D(map,vN3.xz/6.), nw=texture2D(map,vN3.zx/23.); float lj=length(vViewPosition);
 // pista penteada pela máquina: sulquinhos ao longo da descida
 float pis=1.-smoothstep(5.6,6.8,abs(vN3.x)+(nw.a-.5)*1.6), pente=sin(vN3.x*26.)*.5+.5;
 float hN3=mix(nv.a*.16+nw.a*.25, nv.a*.035+pente*.012*(1.-smoothstep(6.,20.,lj)), pis);
 diffuseColor.rgb=nv.rgb*mix(.93,1.,nw.a)*mix(1.,.965,pis*pente*(1.-smoothstep(8.,26.,lj)));
 // paredes do abismo: gelo azul
 float gelo=smoothstep(-3.,-9.,vN3.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.42,.66)*(.6+nv.a*.8),gelo);`)
            .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=relevoN(-vViewPosition,normal,hN3*(1.-smoothstep(12.,50.,lj)),faceDirection);')
            // cristais de neve que piscam com o sol conforme se anda
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { vec2 c=floor(vN3.xz*38.); float b=hN(c); totalEmissiveRadiance+=vec3(1.)*step(.9965,b)*step(.6,fract(b*917.+lj*.8))*(1.-smoothstep(5.,17.,lj))*.75; }');
    };
    { const nx = 58, nz = Math.round((NE_FRENTE + NE_ATRAS) / NE_PASSO), g = new THREE.PlaneGeometry(2, 1, nx, nz).rotateX(-Math.PI / 2), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const t = p.getX(i), a = Math.abs(t); p.setX(i, Math.sign(t) * (a * 10 + a * a * a * 58)); p.setZ(i, -NE_ATRAS + Math.floor(i / (nx + 1)) * NE_PASSO); }
      P.chao = new THREE.Mesh(g, chaoM); P.chao.receiveShadow = true; P.chao.frustumCulled = false; G0.add(P.chao); }

    /* --- montanhas ao longe, num anel em volta da câmera --- */
    { // silhueta por deslocamento do ponto médio (emenda nas pontas); cada cume tem um lado no sol e outro na sombra
      const crista = (s, n0, rug) => { let a = Array.from({ length: n0 }, (_, i) => (i % 2 ? 0.95 : 0.25) + (hash(i * 3.3 + s) - 0.5) * 0.6), am = 0.34; while (a.length < 1024) { const n = a.length, b = []; for (let i = 0; i < n; i++) b.push(a[i], (a[i] + a[(i + 1) % n]) / 2 + (hash(i * 1.7 + n * 0.13 + s) - 0.5) * am); a = b; am *= rug; } return a; };
      const serras = [[crista(3, 16, 0.5), 0.3, 0.52, 0.72, 210], [crista(9, 16, 0.52), 0.2, 0.36, 1, 255]];
      const T = texturaPx(1024, 256, (u, v) => {
          let o = [235, 242, 250, 0];
          for (const [A, base, alt, cl, al] of serras) {
              const x = Math.floor(u * 1024), c = base + alt * A[x]; if (v > c) continue;
              const fundo = (c - v) * 1.5, tor = (g2(u * 3 % 1, v * 1.5 % 1) - 0.5) * (30 + fundo * 60), at = q => A[((Math.round(q) % 1024) + 1024) % 1024];
              const incl = (at(x + tor + 9) - at(x + tor - 9)) * 5, sol = clamp(0.5 - incl * 0.8, 0, 1), n = g3(u * 4 % 1, v % 1), pedra = clamp((n - 0.56) * 6 + Math.abs(incl) * 0.35 - fundo * 0.9, 0, 1) * 0.5;
              const L = mix(0.6, 1, sol), nevoa = clamp(1 - v / 0.42, 0, 1) * 0.55 + (1 - cl) * 0.5, m = (q, r, f) => mix(mix(q * L, r * L, pedra), f, nevoa);
              o = [m(236, 92, 214), m(243, 104, 228), m(255, 130, 244), al * clamp((v - 0.02) / 0.2, 0, 1)];
          }
          return o;
      });
      T.generateMipmaps = false; T.minFilter = THREE.LinearFilter; T.needsUpdate = true; T.repeat.set(2, 0.985);
      P.serraM = new THREE.MeshBasicMaterial({ map: T, transparent: true, depthWrite: false, fog: false, side: THREE.BackSide });
      P.serra = new THREE.Mesh(new THREE.CylinderGeometry(118, 118, 56, 48, 1, true), P.serraM); P.serra.renderOrder = -4; P.serra.frustumCulled = false; P.raiz.add(P.serra); }
    await passo(91);

    /* --- materiais com neve acumulada em cima --- */
    const comNeve = (m, k) => { const ant = m.onBeforeCompile; m.customProgramCacheKey = () => 'comneve' + k; m.onBeforeCompile = s => { ant.call(m, s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { float nv=smoothstep(.3,.62,inverseTransformDirection(normal,viewMatrix).y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.9,.97),nv); }'); }; return m; };
    const rochaM = comNeve(kit.comRelevo(new THREE.MeshStandardMaterial({ map: kit.pedraM.map, color: '#aab4c4', roughness: 0.9 }), '.12'), 'r'), lenhaM = comNeve(kit.comRelevo(new THREE.MeshStandardMaterial({ map: kit.cascaM.map, roughness: 0.95 }), '.07'), 'l');
    const liso = (cor, r = 0.6, o) => new THREE.MeshStandardMaterial({ color: cor, roughness: r, ...o }), geloM = liso('#bfe6ff', 0.12, { transparent: true, opacity: 0.82, emissive: '#3f86b8', emissiveIntensity: 0.25 });

    /* --- pinheiro: saias de galhos serrilhadas, verdes por baixo e nevadas por cima --- */
    const pinG = (() => {
        const V = [], C = [], I = [], cor = new THREE.Color(), pt = (x, y, z, c) => { V.push(x, y, z); cor.set(c); C.push(cor.r, cor.g, cor.b); return V.length / 3 - 1; }, S = 20, N = 8;
        for (let q = 0; q < 6; q++) { const a = q / 6 * 6.283, b = (q + 1) / 6 * 6.283, k = [pt(Math.cos(a) * 0.17, -0.5, Math.sin(a) * 0.17, '#3b2a1e'), pt(Math.cos(b) * 0.17, -0.5, Math.sin(b) * 0.17, '#3b2a1e'), pt(Math.cos(a) * 0.1, 2, Math.sin(a) * 0.1, '#4a3626'), pt(Math.cos(b) * 0.1, 2, Math.sin(b) * 0.1, '#4a3626')]; I.push(k[0], k[2], k[1], k[1], k[2], k[3]); }
        for (let t = 0; t < N; t++) {
            const f = t / (N - 1), R = 1.55 * Math.pow(1 - f, 0.85) + 0.2, y = 0.75 + f * 4.15, top = pt(0, y + 0.95 - f * 0.2, 0, '#8fa9ab'), m = [], e = [], b = [];
            for (let i = 0; i < S; i++) {
                const a = (i + t * 0.37) / S * 6.283, h = hash(i * 3.1 + t * 17), ponta = i % 2 ? 1 : 0.72, r = R * ponta * (0.8 + h * 0.36), cx = Math.cos(a), cz = Math.sin(a), nev = hash(i * 7.7 + t * 5) > 0.34;
                m.push(pt(cx * r * 0.52, y + 0.42 - f * 0.06 + h * 0.06, cz * r * 0.52, nev ? '#e6eff6' : '#355a4c'));
                e.push(pt(cx * r, y - 0.1 - (i % 2 ? 0.16 : 0) - h * 0.1, cz * r, nev && i % 2 ? '#a9c3cd' : '#244a3d'));
                b.push(pt(cx * r * 0.3, y + 0.05, cz * r * 0.3, '#10231f'));
            }
            for (let i = 0; i < S; i++) { const j = (i + 1) % S; I.push(top, m[j], m[i], m[i], m[j], e[i], m[j], e[j], e[i], e[i], e[j], b[i], e[j], b[j], b[i]); }
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
    })();
    const pinM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, side: THREE.DoubleSide });
    P.pin = new THREE.InstancedMesh(pinG, pinM, 150); P.pin.receiveShadow = true; P.pin.frustumCulled = false; G0.add(P.pin); P.pinD = null;
    // a sombra vem de um cone simples, só nos pinheiros perto do Dino: redesenhar todos custava metade do quadro
    P.pinS = new THREE.InstancedMesh(fundir([[1.5, 2.2, 1.5], [1.15, 2, 2.7], [0.7, 1.7, 4.1]].map(([r, h, y]) => new THREE.CylinderGeometry(0, r, h, 9, 1).translate(0, y, 0))), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), 40); P.pinS.castShadow = true; P.pinS.frustumCulled = false; G0.add(P.pinS);
    P.roc = new THREE.InstancedMesh(pedraG, rochaM, 16); P.roc.castShadow = P.roc.receiveShadow = true; P.roc.frustumCulled = false; G0.add(P.roc);
    await passo(93);

    /* --- obstáculos e enfeites, em lotes reaproveitados --- */
    const malha = (g, m) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; return q; }, bola = (r, x, y, z) => { const g = new THREE.IcosahedronGeometry(r, 3).translate(x, y, z); return suavizar(g), g; };
    const alvo = new THREE.MeshStandardMaterial({ map: neveT, roughness: 0.85, color: '#ffffff' }), preto = liso('#15181d', 0.7), laranja = liso('#ff7a1c', 0.5), verm = liso('#d92b2b', 0.7), azul = liso('#1f6fe0', 0.6), verde = liso('#27c46b', 0.5, { emissive: '#1fae5c', emissiveIntensity: 0.6 });
    const bonecoG = fundir([bola(0.62, 0, 0.5, 0), bola(0.45, 0, 1.3, 0), bola(0.32, 0, 1.92, 0)]);
    P.faz = {
        p() { const m = malha(pinG, pinM); m.scale.setScalar(0.92); return m; },
        r() { const m = malha(pedraG, rochaM); m.scale.set(1.35, 1.1, 1.2); return m; },
        n() { const g = new THREE.Group(); g.add(malha(bonecoG, alvo), malha(fundir([caixaG(0.07, 0.07, 0.05, 0.12, 2.02, -0.29), caixaG(0.07, 0.07, 0.05, -0.12, 2.02, -0.29), caixaG(0.06, 0.06, 0.04, 0, 1.4, -0.45), caixaG(0.06, 0.06, 0.04, 0, 1.2, -0.45), new THREE.CylinderGeometry(0.24, 0.24, 0.36, 14).translate(0, 2.36, 0), new THREE.CylinderGeometry(0.38, 0.38, 0.05, 14).translate(0, 2.2, 0)]), preto), malha(new THREE.CylinderGeometry(0, 0.055, 0.34, 8).rotateX(-Math.PI / 2).translate(0, 1.92, -0.46), laranja), malha(new THREE.TorusGeometry(0.33, 0.08, 8, 20).rotateX(Math.PI / 2).translate(0, 1.66, 0), verm), malha(fundir([tuboG(0.03, [0.4, 1.4, 0], [1.05, 1.85, -0.1], 5), tuboG(0.03, [-0.4, 1.4, 0], [-1.05, 1.75, -0.1], 5)]), kit.cascaM)); return g; },
        t() { const g = new THREE.Group(), m = malha(troncao, lenhaM); m.scale.set(15, 1, 1); m.position.y = 0.3; g.add(m); return g; },
        g() { const g = new THREE.Group(), m = malha(troncao, lenhaM); m.scale.set(19, 1.25, 1.25); m.position.y = 2.55; m.rotation.z = 0.02; g.add(m);
            g.add(malha(fundir(Array.from({ length: 26 }, (_, i) => new THREE.CylinderGeometry(0.065, 0, 0.3 + hash(i) * 0.55, 6).translate((i - 12.5) * 0.52 + hash(i * 3) * 0.2, 2.02 - (0.15 + hash(i) * 0.27), (hash(i * 5) - 0.5) * 0.3))), geloM));
            [8.6, -8.6].forEach((x, i) => { const s = malha(pedraG, rochaM); s.scale.set(2.2, 3, 1.8); s.position.set(x, 0.4, 0); s.rotation.y = i * 2; g.add(s); }); return g; },
        k() { const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(0, -0.6); for (let i = 0; i <= 12; i++) s.lineTo(i / 12 * 5, Math.pow(i / 12, 2) * 1.35); s.lineTo(5.25, -0.6);
            const e = new THREE.ExtrudeGeometry(s, { depth: 3.9, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(1.95, 0, 0); g.add(malha(e, alvo));
            const fita = (a, w, x, m) => { const q = new THREE.PlaneGeometry(w, 0.42, 1, 2).rotateX(-Math.PI / 2), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const z = a + p.getZ(i); p.setZ(i, z); p.setY(i, Math.pow(clamp(z / 5, 0, 1), 2) * 1.35 + 0.025); p.setX(i, p.getX(i) + x); } q.computeVertexNormals(); return new THREE.Mesh(q, m); };
            g.add(fita(4.75, 3.9, 0, laranja), fita(3.4, 1.6, 0, azul), fita(2.5, 1.1, 0, azul), fita(1.6, 0.6, 0, azul)); return g; },
        f() { const g = new THREE.Group(); [1, -1].forEach(l => { const x = l * 1.95; g.add(malha(fundir([tuboG(0.035, [x, -0.3, 0], [x, 1.9, 0], 6), tuboG(0.035, [x + l * 0.85, -0.3, 0], [x + l * 0.85, 1.9, 0], 6)]), preto)); const p = malha(caixaG(0.85, 0.75, 0.03, x + l * 0.42, 1.45, 0), azul); g.add(p); (g.pano = g.pano || []).push(p); }); return g; }
    };
    P.pecas = {}; P.panos = [azul, verm, verde];
    for (const [k, n] of [['p', 14], ['r', 13], ['n', 3], ['t', 4], ['g', 4], ['k', 3], ['f', 4]]) P.pecas[k] = Array.from({ length: n }, () => { const m = P.faz[k](); m.visible = false; G0.add(m); return m; });
    P.pecas.f.at(-1).pano[0].material = verde;           // só aparece ao acertar a bandeira: assim já é preparado no carregamento
    P.cris = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.2, 0), new THREE.MeshStandardMaterial({ color: '#39d0ff', emissive: '#0a8fe0', emissiveIntensity: 0.95, roughness: 0.1, flatShading: true }), 46); P.cris.frustumCulled = false; G0.add(P.cris);
    await passo(95);

    /* --- prancha --- */
    { const t = telaTex(128, 512, k => { const c = k.createLinearGradient(0, 0, 0, 512); c.addColorStop(0, '#ff4d2e'); c.addColorStop(0.5, '#ffb02e'); c.addColorStop(1, '#17b6e8'); k.fillStyle = c; k.fillRect(0, 0, 128, 512); k.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 5; i++) { k.save(); k.translate(64, 40 + i * 108); k.rotate(-0.5); k.fillRect(-90, -6, 180, 9); k.restore(); } k.save(); k.translate(64, 256); k.rotate(-Math.PI / 2); k.font = '900 92px Arial'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.lineWidth = 14; k.strokeStyle = '#14202e'; k.strokeText('PEPE', 0, 4); k.fillStyle = '#fff'; k.fillText('PEPE', 0, 4); k.restore(); });
      const g = new THREE.BoxGeometry(0.42, 0.035, 1.95, 4, 1, 26), p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) { const z = p.getZ(i), a = Math.max(0, Math.abs(z) - 0.68) / 0.295; uv.setXY(i, p.getX(i) / 0.42 + 0.5, z / 1.95 + 0.5); p.setX(i, p.getX(i) * Math.sqrt(Math.max(0.02, 1 - a * a)) * (0.9 + Math.min(1, Math.abs(z)) * 0.14)); p.setY(i, p.getY(i) + a * a * 0.13); }
      g.computeVertexNormals(); P.prancha = new THREE.Group(); P.prancha.add(malha(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.28 })), malha(fundir([caixaG(0.3, 0.07, 0.16, 0, 0.045, 0.2), caixaG(0.3, 0.07, 0.16, 0, 0.045, -0.2)]), preto)); P.raiz.add(P.prancha); }

    /* --- cachecol, rastro, neve no ar --- */
    P.cachG = new THREE.PlaneGeometry(1, 1, 1, 12); P.cach = new THREE.Mesh(P.cachG, new THREE.MeshStandardMaterial({ color: '#e0262b', roughness: 0.85, side: THREE.DoubleSide })); P.cach.frustumCulled = false; P.cach.castShadow = true; P.raiz.add(P.cach);
    P.rasG = new THREE.PlaneGeometry(1, 1, 1, 69); P.ras = new THREE.Mesh(P.rasG, new THREE.MeshBasicMaterial({ color: '#5f86b8', transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide })); P.ras.frustumCulled = false; G0.add(P.ras);
    const pontos = (n, u, vs, fs) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('a', new THREE.BufferAttribute(new Float32Array(n), 1)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: vs, fragmentShader: fs })); m.frustumCulled = false; return m; };
    const disco = 'varying float k; uniform vec3 cor; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(cor,k*smoothstep(.5,.1,d));\n#include <colorspace_fragment>\n}';
    P.corN = { value: new THREE.Color('#ffffff') };
    P.jato = pontos(170, { px: T3.poU.px, cor: P.corN }, 'attribute float a; varying float k; uniform float px; void main(){ vec4 q=modelViewMatrix*vec4(position,1.); k=a*.75; gl_PointSize=px*(60.+90.*(1.-a))/max(.6,-q.z); gl_Position=projectionMatrix*q; }', disco); P.raiz.add(P.jato); P.gr = []; P.gi = 0;
    P.flocoU = { px: T3.poU.px, cor: P.corN, t: uni3.uTempo, rolo: { value: 0 }, f: { value: 0 }, lado: { value: 0 } };
    P.floco = pontos(900, P.flocoU, 'attribute float a; varying float k; uniform float px,t,rolo,f,lado; void main(){ vec3 p=position; p.z=mod(p.z-rolo+20.,40.)-14.; p.y=mod(p.y-t*(1.6+f*3.),14.)-1.; p.x=mod(p.x+t*(.5+f*4.)+sin(t+position.z)*.6-lado+16.,32.)-16.; k=(.25+.6*f)*step(a,.16+f*.84); vec4 q=viewMatrix*vec4(p,1.); k*=smoothstep(.5,2.5,-q.z); gl_PointSize=px*(26.+a*20.)/max(.5,-q.z); gl_Position=projectionMatrix*q; }', disco);
    { const p = P.floco.geometry.attributes; for (let i = 0; i < 900; i++) { p.position.setXYZ(i, Math.random() * 32, Math.random() * 14, Math.random() * 40); p.a.setX(i, Math.random()); } } P.raiz.add(P.floco);

    /* --- avalanche: uma parede de rolos de neve voltados para a câmera --- */
    const nuvT = telaTex(128, 128, k => { for (let i = 0; i < 34; i++) { const a = hash(i) * 6.28, r = Math.sqrt(hash(i * 3.3)) * 38, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, R = 12 + hash(i * 7) * 13, b = y / 128, c = k.createRadialGradient(x, y - R * 0.3, 0, x, y, R); const cor = `${Math.round(255 - b * 70)},${Math.round(255 - b * 48)},${Math.round(255 - b * 22)}`; c.addColorStop(0, `rgba(${cor},.8)`); c.addColorStop(0.6, `rgba(${cor},.42)`); c.addColorStop(1, `rgba(${cor},0)`); k.fillStyle = c; k.fillRect(x - R, y - R, R * 2, R * 2); } });
    P.avaM = new THREE.MeshBasicMaterial({ map: nuvT, transparent: true, depthWrite: false, fog: false }); P.ava = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), P.avaM, 96); P.ava.frustumCulled = false; P.ava.renderOrder = 3; P.raiz.add(P.ava);

    P.fora = () => { P.raiz.visible = false; if (P.oculos) P.oculos.visible = false; };
    T3.nv = P; neveVestir();
    await passo(97);
}
// óculos de neve no Dino da vez (ele é refeito quando troca de skin)
function neveVestir() {
    const P = T3.nv, c = T3.raptor.o.cabeca; if (P.oculos && P.oculos.parent === c) return;
    if (!P.oculos) { P.oculos = new THREE.Group();
        const aro = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.016, 8, 26).scale(0.92, 1.02, 1.7).rotateX(-0.12).translate(0, 0.045, 0.1), new THREE.MeshStandardMaterial({ color: '#1b1f27', roughness: 0.7 }));
        const lente = new THREE.Mesh(fundir([1, -1].map(l => new THREE.IcosahedronGeometry(0.046, 2).scale(0.55, 0.95, 1.25).translate(l * 0.078, 0.055, 0.135))), new THREE.MeshStandardMaterial({ color: '#ff8a1c', roughness: 0.06, metalness: 0.5, emissive: '#c23a00', emissiveIntensity: 0.35 })); P.oculos.add(aro, lente); }
    c.add(P.oculos);
}

function neveVisivel() {
    if (T3.vendoParque === 'neve') return;
    parqueVisivel(false); T3.vendoParque = 'neve';
    T3.blocos.forEach(b => { b.visible = false; }); T3.perigo.forEach(m => { m.visible = false; }); T3.gigantes.forEach(g => { g.mesh.visible = false; });
    T3.nv.raiz.visible = true; T3.nv.oculos.visible = true; T3.nv.pinD = null; T3.gotas.count = 0;
}
/* Pinheiros e pedras à beira da pista: cada um só é recolocado ao ficar para trás */
function nevePlantar(P) {
    const total = NE_FRENTE + NE_ATRAS - 10, ini = mu.dist - NE_ATRAS + 8, m4 = T3.m4 || (T3.m4 = new THREE.Matrix4()), o = P.o3 || (P.o3 = new THREE.Object3D());
    const por = (malha, D, i, d, pedra) => {
        const h = q => hash(d * 1.37 + i * 9.1 + q * 13.7), l = i % 2 ? 1 : -1, mata = d > mu.inicio[1] && d < mu.inicio[2], u = l * (pedra ? 7.6 + h(1) * 10 : (mata ? 7.7 : 9.4) + Math.pow(h(1), 1.4) * (mata ? 21 : 34)), x = neC(d) + u, s = pedra ? 0.6 + h(2) * 1.6 : 0.8 + h(2) * 1.15;
        const noVao = d > ne.fim - 3 && d < ne.fim + NE_VAO + 4;
        o.position.set(x, noVao ? -90 : neH(x, d) - (pedra ? 0.1 : 0.15), d); o.rotation.set(pedra ? 0 : -0.1, h(3) * 6.28, 0); o.scale.set(s, s * (pedra ? 0.8 : 0.9 + h(4) * 0.5), s); o.updateMatrix(); malha.setMatrixAt(i, o.matrix); D[i] = d; malha.instanceMatrix.needsUpdate = true;
    };
    if (!P.pinD || mu.dist < P.ultD - 1) { P.pinD = []; P.rocD = []; for (let i = 0; i < 150; i++) por(P.pin, P.pinD, i, ini + (i + hash(i)) / 151 * total); for (let i = 0; i < 16; i++) por(P.roc, P.rocD, i, ini + (i + 0.5) / 16 * total, true); }
    for (let i = 0; i < 150; i++) if (P.pinD[i] < ini) por(P.pin, P.pinD, i, P.pinD[i] + total);
    for (let i = 0; i < 16; i++) if (P.rocD[i] < ini) por(P.roc, P.rocD, i, P.rocD[i] + total, true);
    P.ultD = mu.dist;
    let n = 0; for (let i = 0; i < 150 && n < 40; i++) { const z = P.pinD[i] - mu.dist; if (z > -16 && z < 24) { P.pin.getMatrixAt(i, m4); P.pinS.setMatrixAt(n++, m4); } } P.pinS.count = n; P.pinS.instanceMatrix.needsUpdate = true;
}

/* ---------------- quadro ---------------- */
let corN = null;
function neveRender() {
    const P = T3.nv; if (!sel.pronto || !P) return;
    neveVisivel();
    const { cam, gl, cena } = T3, t = uni3.uTempo.value, d = mu.dist, C = neC(d), R0 = neR(d), cl = ne.clima, ta = ne.tarde, pausa = gamePaused || cp.perdido;
    corN = corN || new THREE.Color();
    const cor3 = (alvo, a, b, c) => { misturar(alvo, a, b, cl); alvo.lerp(corN.set(c), ta * (1 - cl * 0.6)); return alvo; }, n3 = (a, b, c) => mix(mix(a, b, cl), c, ta * (1 - cl * 0.6));
    sel.cam += (sel.camAlvo - sel.cam) * (pausa ? 0 : 0.055);
    uni3.uMolhado.value = 0; T3.chuva.visible = T3.po.visible = false; gl.toneMappingExposure = 1;

    // manhã de sol, nevasca cinzenta, fim de tarde rosado
    cor3(cena.fog.color, '#c3dcf4', '#b3c0cd', '#eeb09a'); cena.fog.density = n3(0.0085, 0.026, 0.0105);
    T3.ceuU.base.value.copy(cena.fog.color); cor3(T3.ceuU.topo.value, '#1560c4', '#8d9cab', '#43438f'); cor3(T3.ceuU.solC.value, '#fff0cf', '#1c2126', '#ff9a5c');
    cor3(T3.hemi.color, '#bcdcff', '#c3cfdb', '#c9b2dc'); cor3(T3.hemi.groundColor, '#a9bfd8', '#8794a3', '#9a7f94'); T3.hemi.intensity = n3(1.0, 1.7, 1.2);
    cor3(T3.sol.color, '#fff0d2', '#dfe8f2', '#ffa066'); T3.sol.intensity = n3(3.3, 0.9, 3.5);
    T3.sol.position.set(-10, n3(12, 15, 9), mix(7, -7, sel.cam)); T3.sol.target.position.set(0, 0, 4);
    T3.contra.color.set('#ffe9dc'); T3.contra.intensity = 0.7 + sel.cam * 0.9; T3.contra.position.set(4, 5, mix(-10, 12, sel.cam));
    cor3(P.serraM.color, '#ffffff', '#b9c5d1', '#ffc3ad'); P.serraM.opacity = 1 - cl * 0.93; P.corN.value.copy(cena.fog.color).lerp(corN.set('#ffffff'), 0.7);

    // o mundo anda; o Dino fica na origem
    P.anda.position.set(-C, -R0, -d); P.uC.value = C; P.uD.value = Math.floor(d / NE_PASSO) * NE_PASSO; P.uVao.value.set(ne.fim, ne.fim + NE_VAO);
    nevePlantar(P);

    // obstáculos, rampas e bandeiras
    for (const k in P.pecas) P.pecas[k].forEach(m => { m.visible = false; });
    const uso = {}, pega = k => { const m = P.pecas[k][uso[k] = (uso[k] || 0) + 1, uso[k] - 1]; if (m) m.visible = true; return m; }, vejo = q => q.d - d < 128 && q.d - d > (sel.cam > 0.1 ? -28 : -2.5);
    const poe = (m, q, ry = 0) => { const x = neC(q.d) + q.l; m.position.set(x, neR(q.d), q.d); m.rotation.set(-Math.atan(neR(q.d + 1) - neR(q.d)), Math.atan(neCd(q.d)) + ry, 0); };
    sel.obs.forEach(o => { if (!vejo(o)) return; const k = o.t === 'p' ? o.f : o.t, m = pega(k); if (!m) return; poe(m, o, k === 'r' ? o.d * 1.7 : 0); if (k === 'p') { m.rotation.y = o.d; m.position.y -= 0.12; } });
    ne.rampas.forEach(o => { if (vejo(o)) { const m = pega('k'); if (m) poe(m, o); } });
    ne.bandeiras.forEach((o, i) => { if (!vejo(o)) return; const m = pega('f'); if (!m) return; poe(m, o); m.pano.forEach(p => { p.material = o.certo ? P.panos[2] : P.panos[i % 2]; }); });
    let q = 0; const M = T3.m4 || (T3.m4 = new THREE.Matrix4()), O = P.o3;
    for (const m of sel.ambar) { const z = m.d - d; if (z < -2 || z > 95 || mu.pegas.has(m.i) || q >= 46) continue; O.position.set(neC(m.d) + m.l, neR(m.d) + m.h + 0.1 + Math.sin(t * 3 + m.i) * 0.06, m.d); O.rotation.set(0, t * 2.4 + m.i, 0); O.scale.set(1, 1.6, 1); O.updateMatrix(); P.cris.setMatrixAt(q++, O.matrix); }
    P.cris.count = q; P.cris.instanceMatrix.needsUpdate = true;

    nevePose(P, t); neveRastro(P); neveAr(P, pausa);
    // T-Rex sobre a neve, sem o brilho de chuva
    animarRex(); if (T3.rex.mesh.visible) { const r = sel.rex, w = d + r.z, cx = neC(w) - C; T3.rex.mesh.position.set(cx + r.x, neH(neC(w) + r.x, w) - R0 - 0.08, r.z); if (r.est === 'beira') T3.rex.mesh.position.y = neR(w) - R0; }

    // câmera: atrás, seguindo a curva da pista e deitando junto com a prancha; vira de frente nas cenas
    const pe = cam.aspect < 1, k = sel.cam * sel.cam * (3 - 2 * sel.cam), ang = k * Math.PI, R = mix(pe ? 7.2 : 6.2, pe ? 9.6 : 7.4, k), s = shakeMag * 0.012, tr = () => (Math.random() - 0.5) * s, vento = ne.vel * baseGameSpeed;
    cam.fov = (pe ? 66 : 52) + clamp((vento - 0.3) * 40, 0, 6) * (1 - k); cam.updateProjectionMatrix();
    const zc = -Math.cos(ang) * R, chao = neR(d + zc) - R0, frente = 9, xf = neC(d + frente) - C, xt = neC(d - R) - C;
    cam.position.set(mix(sel.x * 0.72 + xt * 0.6, sel.x * 0.4 + 1.2, k) + Math.sin(ang) * R * 0.8 + tr(), Math.max(chao, 0) * (1 - k) + mix(pe ? 3.3 : 2.7, 2.1, k) + sel.y * mix(0.55, 0.75, k) + tr(), zc);
    const rx = sel.rex.est === 'beira' ? T3.rex.mesh.position.x * 0.3 : 0;
    cam.lookAt(mix(sel.x * 0.8 + xf * 0.7, sel.x * 0.5 + rx, k), mix(0.7 + (neR(d + frente) - R0) * 0.6, 2.0, k) + sel.y * mix(0.5, 0.7, k), mix(frente, -7, k));
    P.rol = (P.rol || 0) + ((-(ne.vu || 0) * 0.55 * (1 - k)) - (P.rol || 0)) * 0.1; cam.rotation.z += P.rol + tr() * 0.3;
    T3.ceu.position.copy(cam.position); T3.ceuU.dir.value.set(-0.5, n3(0.42, 0.5, 0.24), sel.cam > 0.5 ? -0.8 : 0.8).normalize();
    P.serra.position.set(cam.position.x, cam.position.y + 23, cam.position.z);
    neveAvalanche(P, t, k);

    selvaRitmo();
    gl.render(cena, cam);
    document.getElementById('selvaFlash').style.opacity = clamp(flash * 0.6, 0, 0.6);
    document.getElementById('selvaAviso').classList.toggle('on', sel.aviso > 0);
}

// Dino de lado na prancha, cabeça virada para a descida
function nevePose(P, t) {
    animarRaptor();
    const b = T3.raptor, o = b.o, B = P.prancha, a = sel.abaixa, ar = sel.y > 0.05 ? 1 : 0, vira = clamp((ne.vu || 0) / 0.165, -1, 1), morto = gameOver && !mu.venceu, ti = sel.tropeco / 34, g = ne.giro, giro = g * g * (3 - 2 * g) * Math.PI * 2, fest = mu.venceu ? 1 : 0;
    P.vr = (P.vr || 0) + (vira - (P.vr || 0)) * 0.25; if (ne.pouso > 0) ne.pouso--;
    const amort = (ne.pouso || 0) / 14, incl = -Math.atan((neR(mu.dist + 1) - neR(mu.dist - 1)) / 2);
    B.position.set(sel.x, sel.y + 0.06, 0);
    B.rotation.set(ar ? clamp(-sel.vy * 1.6, -0.35, 0.3) : (ne.rampa && !ne.voando ? -0.35 : incl), Math.atan(neCd(mu.dist)) + P.vr * 0.62 + giro + ti * Math.sin(ti * 9) * 0.7, -P.vr * 0.42 + (morto ? 0.5 : 0), 'YXZ');
    B.visible = b.mesh.visible;
    const Q = P.q || (P.q = { a: new THREE.Quaternion(), v: new THREE.Vector3(), y: new THREE.Vector3(0, 1, 0) });
    b.mesh.position.set(sel.x, sel.y + 0.11, 0); b.mesh.quaternion.copy(B.quaternion).multiply(Q.a.setFromAxisAngle(Q.y, 0.95)); if (morto) b.mesh.rotateZ(0.8);
    const agua = clamp(a + amort * 0.6 + ar * 0.25, 0, 1);
    o.quadril.position.y = b.quadril0.y - 0.1 - agua * 0.36; o.quadril.rotation.set(0.05 + agua * 0.22, 0, P.vr * 0.14);
    ['L', 'R'].forEach((s, i) => { pernaIK(b, s, 0.05, 0.03, 0.2, 0); o['coxa' + s].rotation.z = (i ? -1 : 1) * 0.3; o['braco' + s].rotation.set(-0.5 - ar * 1.1 - fest * 1.2 + Math.sin(t * 5 + i) * 0.08, 0, (i ? -1 : 1) * (0.5 + ar * 0.7)); });
    o.pesc1.rotation.set(agua * 0.5 - fest * 0.2, -0.32, 0); o.pesc2.rotation.set(agua * 0.2, -0.3, 0); o.cabeca.rotation.set(-agua * 0.72 - fest * 0.3, -0.36 + P.vr * 0.2, 0);
    o.queixo.rotation.x = -0.34 + (ar || fest || morto ? 0.42 : 0.1);
    ['rabo1', 'rabo2', 'rabo3', 'rabo4'].forEach((r, i) => { o[r].rotation.set(0.05 + ar * 0.06, Math.sin(t * 5 - i) * 0.06 + P.vr * 0.16, 0); });
    // cachecol ao vento, preso no pescoço
    b.mesh.updateMatrixWorld(true); const v = Q.v.set(0, 0.03, -0.02).applyMatrix4(o.pesc2.matrixWorld), p = P.cachG.attributes.position; P.cach.visible = b.mesh.visible;
    for (let i = 0; i < 13; i++) { const k = i / 12, w = Math.sin(t * 11 - i * 0.85) * 0.13 * k, y = v.y - k * 0.12 + w + sel.vy * -k * 1.2, x = v.x + ne.vu * -k * 2.4 + Math.sin(t * 7 - i * 0.6) * 0.09 * k, z = v.z - 0.02 - k * 1.05, m = 0.075 + k * 0.03; p.setXYZ(i * 2, x - 0.02, y + m, z); p.setXYZ(i * 2 + 1, x + 0.02, y - m, z); }
    p.needsUpdate = true; P.cachG.computeVertexNormals();
}
function neveRastro(P) {
    const p = P.rasG.attributes.position, L = ne.rastro, n = L.length; P.ras.visible = n > 2; if (n < 3) return;
    for (let i = 0; i < 70; i++) { const e = L[Math.min(i, n - 1)], larg = e[2] ? 0.16 : 0, x = neC(e[0]) + e[1], y = neR(e[0]) + 0.035; p.setXYZ(i * 2, x - larg, y, e[0]); p.setXYZ(i * 2 + 1, x + larg, y, e[0]); }
    p.needsUpdate = true;
}
// neve levantada pela prancha e flocos caindo
function neveAr(P, pausa) {
    const A = P.jato.geometry.attributes, G = P.gr, novo = pausa || gameOver && !mu.venceu ? 0 : Math.round(ne.spray * 6 + (ne.pouso > 9 ? 12 : 0) + (sel.y <= 0.02 && gameSpeed > 0.1 ? 0.7 : 0));
    for (let i = 0; i < novo; i++) { const s = Math.sign(ne.vu || 1); G[P.gi++ % 170] = { x: sel.x + s * 0.2 + (Math.random() - 0.5) * 0.3, y: sel.y + 0.06, z: (Math.random() - 0.6) * 1.3, vx: (s * 0.05 * ne.spray + (Math.random() - 0.5) * 0.05), vy: 0.03 + Math.random() * 0.06 * (0.5 + ne.spray), v: 1 }; }
    for (let i = 0; i < 170; i++) { const g = G[i]; if (!g || g.v <= 0) { A.a.setX(i, 0); A.position.setXYZ(i, 0, -50, 0); continue; } if (!pausa) { g.v -= 0.03; g.x += g.vx; g.y += g.vy; g.vy -= 0.0035; g.z -= gameSpeed * 0.8; } A.position.setXYZ(i, g.x, Math.max(0.03, g.y), g.z); A.a.setX(i, Math.max(0, g.v)); }
    A.position.needsUpdate = A.a.needsUpdate = true;
    P.flocoU.rolo.value = mu.dist; P.flocoU.f.value = ne.clima; P.flocoU.lado.value = neC(mu.dist);
}
function neveAvalanche(P, t, k) {
    const on = mu.trecho === 2 && (sel.rex.est === 'beira' || sel.rex.t > 95 || sel.rex.est !== 'atras' || gameOver), cheia = k > 0.02 || (gameOver && !mu.venceu); P.ava.visible = on; if (!on) return;
    misturar(P.avaM.color, '#ffffff', '#ffd9cb', ne.tarde);
    const O = P.o3, cam = T3.cam, noFim = sel.rex.est === 'beira', z0 = noFim ? ne.fim - mu.dist - ne.aval * 0.9 : -ne.aval; let n = 0;
    if (cheia) for (let i = 0; i < 96; i++) {      // de trás para a frente
        const f = i / 95, h = q => hash(i * 3.7 + q * 11.3), sobe = Math.sin(t * (1.6 + h(1)) + i) * 0.7, x = (h(2) - 0.5) * 58, y = Math.pow(h(3), 1.5) * (17 - f * 11) + sobe + 1, esc = 8 + h(4) * 7 - f * 3;
        let z = z0 - (1 - f) * 15 - h(5) * 2; if (noFim && z > ne.fim - mu.dist - 1) z = ne.fim - mu.dist + h(5) * 3;
        const cai = noFim && z > ne.fim - mu.dist - 1.5 ? -3 - h(6) * 9 : 0;
        O.position.set(x, y + cai, z); O.quaternion.copy(cam.quaternion); O.rotateZ(h(7) * 6 + t * (h(8) - 0.5)); O.scale.setScalar(esc); O.updateMatrix(); P.ava.setMatrixAt(n++, O.matrix);
    } else { // de costas para ela: só a névoa que passa pelos lados quando está perto
        const perto = clamp((26 - ne.aval) / 14, 0, 1);
        for (let i = 0; i < 12 && perto > 0; i++) { const f = (t * (0.35 + hash(i) * 0.3) + hash(i * 5)) % 1, l = i % 2 ? 1 : -1; O.position.set(sel.x + l * (6.5 + hash(i * 9) * 4 - perto * 1.5), 0.6 + hash(i * 3) * 1.4, -7 + f * 9); O.quaternion.copy(cam.quaternion); O.rotateZ(i + t); O.scale.setScalar((1.5 + hash(i * 7) * 2.6) * perto * Math.sin(f * Math.PI)); O.updateMatrix(); P.ava.setMatrixAt(n++, O.matrix); }
    }
    P.ava.count = n; P.ava.instanceMatrix.needsUpdate = true;
}
