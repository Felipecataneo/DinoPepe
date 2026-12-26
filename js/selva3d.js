/* =========================================================================
   SELVA REAL — cena, texturas e desenho (a lógica está em selva.js)
   Tudo é gerado aqui, sem imagem baixada. A mata são 4 blocos de 35 m que se
   repetem em esteira: cada um é montado uma vez e só muda de posição.
   ========================================================================= */
const alt3 = (x, z) => {            // relevo: trilha plana, barrancos dos lados (periódico em BLOCO)
    const a = Math.max(0, Math.abs(x) - 3.0), k = z * Math.PI * 2 / BLOCO;
    return Math.min(3.2, a * a * 0.05 + a * 0.09) * (0.75 + 0.25 * Math.sin(k + x * 0.4)) + Math.sin(k * 3 + x) * 0.05 * Math.min(1, a);
};
// ruído que emenda nas bordas da textura
function ruidoT(per, sem) {
    const g = new Float32Array(per * per); for (let i = 0; i < g.length; i++) g[i] = hash(i * 1.13 + sem * 77.7);
    return (u, v) => { u *= per; v *= per; const x = Math.floor(u), y = Math.floor(v), f = u - x, h = v - y, s = f * f * (3 - 2 * f), t = h * h * (3 - 2 * h), q = (a, b) => g[(a % per) + per * (b % per)]; return (q(x, y) * (1 - s) + q(x + 1, y) * s) * (1 - t) + (q(x, y + 1) * (1 - s) + q(x + 1, y + 1) * s) * t; };
}
function fbmT(per, oit, sem) { const n = Array.from({ length: oit }, (_, i) => ruidoT(per << i, sem + i)); return (u, v) => { let a = 0.5, s = 0, t = 0; for (const f of n) { s += a * f(u, v); t += a; a *= 0.55; } return s / t; }; }
function texturaPx(w, h, fn, cor = true) {          // fn(u,v) => [r,g,b,altura]; a altura vai no canal alfa
    const d = new Uint8Array(w * h * 4);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const p = fn(x / w, y / h); for (let q = 0; q < 4; q++) d[i + q] = clamp(p[q], 0, 255); }
    const t = new THREE.DataTexture(d, w, h); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
    if (cor) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
function telaTex(w, h, f) { const c = novaTela(w, h), k = c.getContext('2d'); f(k); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

const GLSL_RELEVO = `vec3 relevoN(vec3 pos, vec3 n, float h, float fd){ vec3 sx=dFdx(pos), sy=dFdy(pos); vec3 r1=cross(sy,n), r2=cross(n,sx); float det=dot(sx,r1)*fd; vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(det)*n-g); }`;
function vento(m, forca, extra) {       // balanço das folhas no vértice, barato
    m.customProgramCacheKey = () => 'vento' + forca;
    m.onBeforeCompile = s => {
        s.uniforms.uTempo = uni3.uTempo; s.uniforms.uMolhado = uni3.uMolhado;
        s.vertexShader = 'uniform float uTempo; uniform float uMolhado;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
 float fv=instanceMatrix[3].x*.9+instanceMatrix[3].z*.6; float pv=${forca}*(1.+uMolhado*2.2)*max(0.,position.y); transformed.x+=sin(uTempo*(1.6+uMolhado*2.)+fv+position.z)*pv; transformed.z+=cos(uTempo*1.3+fv*1.7)*pv*.7;
#endif`);
        // luz atravessando a folha: normal para cima e um brilho contra o sol
        s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,.55));');
        if (extra) extra(s);
    };
    return m;
}

async function selvaCena(passo) {
    const gl = new THREE.WebGLRenderer({ canvas: document.getElementById('game3d'), antialias: true, powerPreference: 'high-performance' });
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
    T3.sombra = true; T3.gl = gl; T3.escala = Math.min(window.devicePixelRatio || 1, 1.6);
    gl.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); sel.pronto = false; T3.raptor = null; if (gameMode === 'real') { goMenu(); toast('O 3D foi interrompido pelo aparelho'); } });
    const cena = T3.cena = new THREE.Scene(), cam = T3.cam = new THREE.PerspectiveCamera(60, 1, 0.1, 130);
    cena.fog = new THREE.FogExp2('#b9c4a4', 0.024);
    T3.hemi = new THREE.HemisphereLight('#dfeccf', '#3b3a22', 1.3); cena.add(T3.hemi);
    const sol = T3.sol = new THREE.DirectionalLight('#ffdf9e', 4); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024);
    Object.assign(sol.shadow.camera, { left: -11, right: 11, top: 17, bottom: -12, near: 1, far: 60 }); sol.shadow.bias = -0.0009; sol.shadow.normalBias = 0.05; cena.add(sol, sol.target);
    // contraluz frio que recorta os bichos na tempestade
    T3.contra = new THREE.DirectionalLight('#a9c8ff', 0); cena.add(T3.contra);

    /* --- céu: degradê com o clarão do sol, da cor da neblina no horizonte --- */
    T3.ceuU = { topo: { value: new THREE.Color() }, base: { value: new THREE.Color() }, solC: { value: new THREE.Color() }, dir: { value: new THREE.Vector3(-0.35, 0.38, 0.86).normalize() } };
    T3.ceu = new THREE.Mesh(new THREE.IcosahedronGeometry(110, 3), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: T3.ceuU,
        vertexShader: 'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: 'varying vec3 v; uniform vec3 topo,base,solC,dir; void main(){ vec3 d=normalize(v); float s=max(dot(d,dir),0.); vec3 c=mix(base,topo,smoothstep(.05,.75,d.y)); c+=solC*(pow(s,6.)*.35+pow(s,60.)*.9); gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    T3.ceu.renderOrder = -5; cena.add(T3.ceu);
    await passo(30);

    /* --- texturas --- */
    const g1 = fbmT(4, 6, 1), g2 = fbmT(8, 5, 9), g3 = fbmT(32, 3, 20);
    const terra = texturaPx(512, 512, (u, v) => { const a = g1(u, v), b = g2(u, v), c = g3(u, v), pd = clamp((c - 0.66) * 7, 0, 1), fo = clamp((b - 0.6) * 5, 0, 1), l = 0.6 + a * 0.55 + (c - 0.5) * 0.35; return [(104 - fo * 14) * l + pd * 12, (78 - fo * 2) * l + pd * 12, (52 - fo * 14) * l + pd * 11, 255 * clamp(a * 0.75 + c * 0.35, 0, 1)]; });
    await passo(38);
    const musgo = texturaPx(512, 512, (u, v) => { const a = g2(u, v), b = g3(u, v), f = g1(v, u), l = 0.35 + a * 0.6 + (b - 0.5) * 1.1, s = clamp((f - 0.52) * 6, 0, 1); return [(72 + s * 40) * l, (96 - s * 18) * l, (34 + s * 4) * l, 255 * clamp(a * 0.5 + b * 0.6, 0, 1)]; });
    await passo(46);
    const c1 = fbmT(8, 4, 40), c2 = fbmT(3, 4, 51);
    const casca = texturaPx(256, 512, (u, v) => { const w = c2(u, v) * 0.35, fi = Math.abs(((u * 9 + w * 5) % 1) - 0.5) * 2, r = c1(u, v), h = clamp(fi * 0.8 + (r - 0.5), 0, 1), mg = clamp((c2(v, u) - 0.5) * 5, 0, 1), l = 0.35 + h * 0.75; return [(104 - mg * 38) * l, (84 + mg * 12) * l, (62 - mg * 26) * l, 255 * h]; });
    await passo(54);

    /* --- chão --- */
    // a estrada tem largura e sulcos próprios em cada fase
    const fazChao = (b0, b1, sulcos) => {
    const chaoMat = new THREE.MeshStandardMaterial({ map: musgo, roughness: 0.95 });
    chaoMat.customProgramCacheKey = () => 'chao' + b0 + sulcos;
    chaoMat.onBeforeCompile = s => {
        s.uniforms.tTerra = { value: terra }; s.uniforms.uMolhado = uni3.uMolhado; s.uniforms.uTempo = uni3.uTempo;
        s.vertexShader = 'varying vec3 vC;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=position;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; uniform sampler2D tTerra; uniform float uMolhado,uTempo;\n' + GLSL_RELEVO)
            .replace('#include <map_fragment>', `vec4 mg=texture2D(map,vC.xz/7.); vec4 tr=texture2D(tTerra,vC.xz/7.);
 float bor=abs(vC.x)+(tr.a-.5)*2.4+(mg.a-.5)*1.4; float tri=1.-smoothstep(${b0.toFixed(2)},${b1.toFixed(2)},bor);
 // sulcos onde os bichos passam
 float sul=0.; ${sulcos}
 float hC=mix(mg.a*.12,tr.a*.075-sul*.02,tri); diffuseColor.rgb=mix(mg.rgb,tr.rgb*(1.-sul*.16),tri);
 float poca=tri*uMolhado*smoothstep(.56,.40,tr.a+.08-sul*.06); diffuseColor.rgb*=mix(1.,.55,uMolhado*tri); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02,.025,.025),poca*.8);`)
            .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(mix(.96,.62,uMolhado*tri),.12,poca);')
            .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n vec2 gq=vC.xz*3.; float gota=sin(length(fract(gq)-.5)*34.-uTempo*11.+fract(sin(dot(floor(gq),vec2(12.9,78.2)))*4375.)*6.)*.0012;\n normal=relevoN(-vViewPosition,normal,mix(hC*(1.-uMolhado*.45)*(1.-smoothstep(7.,26.,length(vViewPosition))),gota,poca),faceDirection);`);
    };
    return chaoMat; };
    const chaoMat = fazChao(2.3, 3.5, 'sul+=smoothstep(.55,.0,abs(abs(vC.x)-1.7)); sul+=smoothstep(.55,.0,abs(vC.x));');
    const chaoG = new THREE.PlaneGeometry(64, BLOCO, 64, 14).rotateX(-Math.PI / 2);
    { const p = chaoG.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, alt3(p.getX(i), p.getZ(i))); chaoG.computeVertexNormals();
      const n = chaoG.attributes.normal, lin = 65; for (let i = 0; i < lin; i++) for (const q of [i, p.count - lin + i]) { const x = p.getX(q), e = 0.1, z = p.getZ(q), v = new THREE.Vector3(alt3(x - e, z) - alt3(x + e, z), 2 * e, alt3(x, z - e) - alt3(x, z + e)).normalize(); n.setXYZ(q, v.x, v.y, v.z); } }

    /* --- vegetação --- */
    const samTex = telaTex(128, 512, k => {
        for (let i = 0; i < 46; i++) { const t = i / 45, y = 505 - t * 490, L = 58 * Math.sin(Math.min(1, t * 2.4 + 0.18) * Math.PI / 2) * (1 - t * t * 0.92);
            for (const s of [-1, 1]) { k.fillStyle = `rgb(${70 + t * 42 + hash(i) * 18},${112 + t * 36 + hash(i * 3) * 24},${38 + hash(i * 5) * 16})`; k.beginPath(); k.moveTo(64, y); k.quadraticCurveTo(64 + s * L * 0.6, y - 13, 64 + s * L, y - 16 - t * 9); k.quadraticCurveTo(64 + s * L * 0.5, y + 3, 64, y + 6); k.fill(); } }
        k.strokeStyle = '#5b5a2a'; k.lineWidth = 3; k.beginPath(); k.moveTo(64, 511); k.lineTo(64, 12); k.stroke(); });
    const folTex = telaTex(256, 256, k => { for (let i = 0; i < 190; i++) { const a = hash(i) * 6.28, r = Math.sqrt(hash(i * 3.1)) * 104, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, l = 13 + hash(i * 7) * 15, e = i / 190;
        k.save(); k.translate(x, y); k.rotate(hash(i * 9) * 6.28); k.fillStyle = `rgb(${38 + e * 62},${66 + e * 78},${22 + e * 26})`; k.beginPath(); k.moveTo(-l, 0); k.quadraticCurveTo(0, -l * 0.52, l, 0); k.quadraticCurveTo(0, l * 0.52, -l, 0); k.fill(); k.strokeStyle = 'rgba(210,225,140,.28)'; k.lineWidth = 1; k.beginPath(); k.moveTo(-l, 0); k.lineTo(l, 0); k.stroke(); k.restore(); } });
    const samG = juntar(Array.from({ length: 8 }, (_, i) => { const g = new THREE.PlaneGeometry(0.42, 1.5, 1, 5).translate(0, 0.75, 0), p = g.attributes.position, l = 0.8 + hash(i) * 0.4; for (let q = 0; q < p.count; q++) { const t = p.getY(q) / 1.5; p.setXYZ(q, p.getX(q), Math.sin(t * 1.9) * 0.85 * l, t * 1.25 * l + 0.03); } return g.rotateY(i / 8 * 6.28 + hash(i * 5) * 0.5); }));
    const copaG = juntar(Array.from({ length: 5 }, (_, i) => new THREE.PlaneGeometry(4.4, 4.4).rotateX(-0.9 + hash(i * 3) * 1.8).rotateY(i * 1.25).translate((hash(i) - 0.5) * 2.6, (hash(i * 7) - 0.5) * 1.6, (hash(i * 9) - 0.5) * 2.6)));
    const cipoG = juntar([new THREE.PlaneGeometry(0.5, 5.5, 1, 6).translate(0, -2.75, 0), new THREE.PlaneGeometry(0.5, 5.5, 1, 6).rotateY(1.57).translate(0, -2.75, 0)]);
    // tronco com raízes tabulares
    const arvG = new THREE.CylinderGeometry(0.3, 0.72, 34, 14, 30, true).translate(0, 16.7, 0);
    { const p = arvG.attributes.position, uv = arvG.attributes.uv; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), r = Math.hypot(p.getX(i), p.getZ(i)), b = Math.max(0, 1 - (y + 0.3) / 2.6), k = r * (1 + b * b * (1.1 + 1.5 * Math.max(0, Math.sin(a * 5 + 0.6)))) + Math.sin(a * 3 + y * 0.7) * 0.05; p.setXYZ(i, Math.cos(a) * k + Math.sin(y * 0.22) * 0.5, y, Math.sin(a) * k); uv.setXY(i, uv.getX(i) * 2, y / 4.4); } arvG.computeVertexNormals(); }
    const comRelevo = (m, f) => { m.customProgramCacheKey = () => 'relevo' + f; m.onBeforeCompile = s => { s.uniforms.uMolhado = uni3.uMolhado; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uMolhado;\n' + GLSL_RELEVO).replace('#include <map_fragment>', '#include <map_fragment>\n float hR=diffuseColor.a; diffuseColor.a=1.; diffuseColor.rgb*=1.-uMolhado*.35;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.42,uMolhado);').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n normal=relevoN(-vViewPosition,normal,hR*${f},faceDirection);`); }; return m; };
    const cascaM = comRelevo(new THREE.MeshStandardMaterial({ map: casca, roughness: 0.95 }), '.07');
    const samM = vento(new THREE.MeshStandardMaterial({ map: samTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75 }), '.09');
    const copaM = vento(new THREE.MeshStandardMaterial({ map: folTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8 }), '.03');
    const cipoM = new THREE.MeshStandardMaterial({ map: folTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 });
    await passo(62);

    /* --- pedra --- */
    const pedraG = new THREE.IcosahedronGeometry(0.85, 4);
    { const p = pedraG.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + mancha(v.x, v.y, v.z, 1.7) * 0.3 + mancha(v.x + 3, v.y, v.z, 5) * 0.1; p.setXYZ(i, v.x * k, Math.max(-0.25, v.y * k * 0.95), v.z * k * 0.85); }
      const uv = pedraG.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.5 + p.getY(i) * 0.22, p.getZ(i) * 0.5 + p.getY(i) * 0.4); suavizar(pedraG); }
    const rochaT = texturaPx(256, 256, (u, v) => { const a = g1(u, v), b = g3(u, v), mg = clamp((g2(v, u) - 0.53) * 8, 0, 1), l = 0.45 + a * 0.55 + (b - 0.5) * 0.6; return [(122 - mg * 50) * l, (118 - mg * 14) * l, (106 - mg * 62) * l, 255 * (a * 0.7 + b * 0.3)]; });
    const pedraM = comRelevo(new THREE.MeshStandardMaterial({ map: rochaT, roughness: 0.9 }), '.12');

    /* --- blocos da esteira --- */
    T3.blocos = []; T3.raios = [];
    const raioT = telaTex(64, 256, k => { const im = k.createImageData(64, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 64; x++) { const i = (y * 64 + x) * 4, a = Math.pow(Math.sin(x / 63 * Math.PI), 2) * Math.sin(Math.min(1, y / 90) * 1.57) * Math.pow(1 - y / 255, 0.8); im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = a * 255; } k.putImageData(im, 0, 0); });
    T3.raioM = new THREE.MeshBasicMaterial({ map: raioT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide, color: '#ffe3a0', opacity: 0.2 });
    const o3 = new THREE.Object3D(), inst = (g, m, n, f, som) => { const I = new THREE.InstancedMesh(g, m, n), c = new THREE.Color(); for (let i = 0; i < n; i++) { o3.rotation.set(0, 0, 0); o3.scale.setScalar(1); f(i, o3); o3.updateMatrix(); I.setMatrixAt(i, o3.matrix); const l = 0.72 + hash(i * 3.7) * 0.5; I.setColorAt(i, c.setRGB(l, l, l * 0.95)); } I.castShadow = !!som; I.receiveShadow = true; return I; };
    for (let b = 0; b < N_BLOCOS; b++) {
        const G = new THREE.Group(), h = (i, q) => hash(i * 2.31 + q * 17.7 + b * 131.7), zz = (i, q) => (h(i, q) - 0.5) * BLOCO, lado = i => i % 2 ? 1 : -1;
        const c = new THREE.Mesh(chaoG, chaoMat); c.receiveShadow = true; G.add(c);
        G.add(inst(arvG, cascaM, 22, (i, o) => { const x = lado(i) * (i < 6 ? 4.9 + h(i, 1) * 1.7 : 7 + h(i, 1) * 19), z = i < 6 ? (Math.floor(i / 2) - 1) * 11.6 + h(i, 2) * 6 - 3 : zz(i, 2); o.position.set(x, alt3(x, z) - 0.25, z); o.rotation.y = h(i, 3) * 6.28; o.rotation.z = (h(i, 4) - 0.5) * 0.09; o.scale.set(0.75 + h(i, 5) * 0.85, 0.9 + h(i, 6) * 0.3, 0); o.scale.z = o.scale.x; }, true));
        G.add(inst(samG, samM, 96, (i, o) => { const x = lado(i) * (3.35 + Math.pow(h(i, 7), 1.5) * 13), z = zz(i, 8), s = 0.65 + h(i, 9) * 1.05; o.position.set(x, alt3(x, z) - 0.03, z); o.rotation.y = h(i, 10) * 6.28; o.scale.setScalar(s); }, true));
        G.add(inst(copaG, copaM, 34, (i, o) => { const x = lado(i) * (4.2 + h(i, 11) * 17), z = zz(i, 12); o.position.set(x, i < 9 ? 1.3 + alt3(x, z) + h(i, 13) : 7.5 + h(i, 13) * 8, z); if (i < 9) { o.position.x = lado(i) * (7 + h(i, 11) * 13); o.scale.setScalar(0.55 + h(i, 14) * 0.4); } else o.scale.setScalar(1.2 + h(i, 14) * 1.1); o.rotation.y = h(i, 15) * 6.28; }));
        G.add(inst(cipoG, cipoM, 9, (i, o) => { const x = lado(i) * (3.6 + h(i, 16) * 5); o.position.set(x, 7.6 + h(i, 17) * 2, zz(i, 18)); o.scale.set(0.8, 0.7 + h(i, 19) * 0.5, 0.8); }));
        G.add(inst(pedraG, pedraM, 7, (i, o) => { const x = lado(i) * (3.9 + h(i, 20) * 7), z = zz(i, 21); o.position.set(x, alt3(x, z), z); o.rotation.y = h(i, 22) * 6; o.scale.setScalar(0.35 + h(i, 23) * 0.9); }, true));
        for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.PlaneGeometry(1.5 + h(i, 24) * 1.8, 15), T3.raioM); r.position.set((h(i, 25) - 0.5) * 11, 5.6, zz(i, 26)); r.rotation.set(-0.35, 0.25, 0.42); G.add(r); T3.raios.push(r); }
        G.children.forEach(m => { m.frustumCulled = false; });
        T3.blocos.push(G); cena.add(G);
    }
    await passo(72);

    /* --- obstáculos reaproveitados --- */
    const troncoG = new THREE.CylinderGeometry(0.4, 0.44, 1, 16, 6).rotateZ(Math.PI / 2);
    { const p = troncoG.attributes.position, uv = troncoG.attributes.uv; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getY(i)), k = 1 + Math.sin(a * 4 + p.getX(i) * 5) * 0.06; p.setY(i, p.getY(i) * k); p.setZ(i, p.getZ(i) * k); uv.setXY(i, uv.getX(i) * 1.6, uv.getY(i)); } troncoG.computeVertexNormals(); }
    const troncao = troncoG.clone(); { const uv = troncao.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 4); }
    const faz = { p() { const m = new THREE.Mesh(pedraG, pedraM); m.castShadow = m.receiveShadow = true; const g = new THREE.Group(); g.add(m); const s = new THREE.Mesh(samG, samM); s.scale.setScalar(0.5); s.position.set(0.55, 0, -0.5); g.add(s); g.m = m; return g; },
        t() { const g = new THREE.Group(), m = new THREE.Mesh(troncoG, cascaM); m.castShadow = m.receiveShadow = true; m.position.y = 0.34; g.add(m); g.m = m; const s = new THREE.Mesh(samG, samM); s.scale.setScalar(0.42); s.position.set(0.4, 0.62, 0); g.add(s); return g; },
        g() { const g = new THREE.Group(), m = new THREE.Mesh(troncao, cascaM); m.castShadow = m.receiveShadow = true; m.scale.set(18, 1.35, 1.35); m.position.y = 1.72; m.rotation.z = 0.035; g.add(m); g.m = m;
            for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(cipoG, cipoM); c.scale.set(1.2, 0.1 + hash(i) * 0.06, 1.2); c.position.set((i - 4) * 0.95, 1.32, (hash(i * 3) - 0.5) * 0.5); g.add(c); } for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(samG, samM); s.scale.setScalar(0.6); s.position.set((i - 1.5) * 2.4, 2.2, 0); g.add(s); } return g; } };
    T3.folhas = [samM, copaM, cipoM];
    T3.kit = { fazChao, comRelevo, inst, arvG, cascaM, samG, samM, cipoG, cipoM, copaG, copaM, pedraG, pedraM, troncoG, troncao, g1, g2, g3 }; T3.pq = T3.rio = null;
    T3.pecas = { p: [], t: [], g: [] }; T3.faz = faz;
    for (const k in faz) for (let i = 0; i < (k === 'g' ? 3 : 8); i++) { const m = faz[k](); m.visible = false; cena.add(m); T3.pecas[k].push(m); }
    T3.gotas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.17, 1), new THREE.MeshStandardMaterial({ color: '#ff9a1c', emissive: '#ff7a00', emissiveIntensity: 0.9, roughness: 0.12 }), 44); T3.gotas.frustumCulled = false; cena.add(T3.gotas);
    // faixa de perigo da caçada
    T3.perigo = [-1, 0, 1].map(l => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 11).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff1e0a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.position.set(l * 1.7, 0.07, -1); cena.add(m); return m; });

    /* --- chuva e partículas do ar --- */
    { const n = 1300, p = new Float32Array(n * 6), q = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 22, y = Math.random() * 13, z = (Math.random() - 0.5) * 32; p.set([x, y, z, x, y, z], i * 6); q[i * 2 + 1] = 1; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('ponta', new THREE.BufferAttribute(q, 1));
      T3.chuvaU = { t: uni3.uTempo, a: { value: 0 }, rolo: uni3.uRolo, vai: { value: 1 } };
      T3.chuva = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: T3.chuvaU, vertexShader: 'attribute float ponta; uniform float t,rolo; varying float k; void main(){ vec3 p=position; p.y=mod(p.y-t*17.,13.)+ponta*.55; p.z=mod(p.z-rolo+16.,32.)-16.+ponta*.35; p.x+=ponta*.1; k=ponta; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: 'uniform float a; varying float k; void main(){ gl_FragColor=vec4(.72,.8,.88,a*(.12+.3*k)); }' }));
      T3.chuva.frustumCulled = false; cena.add(T3.chuva);
      const m = 150, pp = new Float32Array(m * 3); for (let i = 0; i < m; i++) pp.set([(Math.random() - 0.5) * 16, Math.random() * 6, (Math.random() - 0.5) * 30], i * 3);
      const g4 = new THREE.BufferGeometry(); g4.setAttribute('position', new THREE.BufferAttribute(pp, 3)); T3.poU = { t: uni3.uTempo, a: { value: 1 }, rolo: uni3.uRolo, px: { value: 1 } };
      T3.po = new THREE.Points(g4, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: T3.poU, vertexShader: 'uniform float t,rolo,px; void main(){ vec3 p=position; p.z=mod(p.z-rolo+15.,30.)-15.; p.y+=sin(t*.6+position.x*3.)*.4; p.x+=sin(t*.4+position.z)*.5; vec4 q=viewMatrix*vec4(p,1.); gl_PointSize=px*22./-q.z; gl_Position=projectionMatrix*q; }', fragmentShader: 'uniform float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(1.,.9,.6,a*smoothstep(.5,.0,d)*.55); }' })); T3.po.frustumCulled = false; cena.add(T3.po); }

    /* --- bichos --- */
    T3.rex = criarBicho('rex', uni3); T3.rex.mesh.visible = false; cena.add(T3.rex.mesh);
    await passo(82);
    T3.gigantes = [[78, 9.6, -1.25], [128, -9.4, 1.35], [176, 9.8, -1.45]].map(([d, x, y], i) => { const g = criarBicho('gigante', uni3); g.d = d; g.mesh.position.x = x; g.mesh.rotation.y = y; g.f = i * 2.2; cena.add(g.mesh); return g; });
    T3.raptorPronto = false; sel.pronto = true;
    await passo(88);
}
function juntar(gs) { const P = [], N = [], U = [], I = []; gs.forEach(g => { const b = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); U.push(...g.attributes.uv.array); g.index.array.forEach(i => I.push(i + b)); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
// a icosfera não compartilha vértices: soma as normais por posição para não facetar
function suavizar(g) { g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, m = new Map(); const k = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join(); for (let i = 0; i < p.count; i++) { const s = m.get(k(i)) || m.set(k(i), new THREE.Vector3()).get(k(i)); s.x += n.getX(i); s.y += n.getY(i); s.z += n.getZ(i); } for (let i = 0; i < p.count; i++) { const s = m.get(k(i)), l = s.length() || 1; n.setXYZ(i, s.x / l, s.y / l, s.z / l); } }

function selvaChapeu() {
    const c = T3.raptor.o.cabeca; if (T3.chapeu) { T3.chapeu.parent && T3.chapeu.parent.remove(T3.chapeu); T3.chapeu = null; }
    if (currentHat === 'none' || !hatEmoji[currentHat]) return;
    const t = telaTex(128, 128, k => { k.font = '96px Arial'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(hatEmoji[currentHat], 64, 70); });
    T3.chapeu = new THREE.Sprite(new THREE.SpriteMaterial({ map: t })); T3.chapeu.scale.setScalar(0.3); T3.chapeu.position.set(0, 0.24, 0.05); c.add(T3.chapeu);
}
function selvaTamanho() {
    if (!T3.gl) return;
    const w = window.innerWidth, h = window.innerHeight; T3.gl.setPixelRatio(T3.escala); T3.gl.setSize(w, h, false); T3.gl.domElement.style.cssText = `width:${w}px;height:${h}px`;
    T3.cam.aspect = w / h; T3.cam.updateProjectionMatrix(); T3.poU.px.value = T3.escala * h / 700;
    parqueTamanho();
}

/* ---------------- animação ---------------- */
function animarRaptor() {
    const b = T3.raptor, o = b.o, f = sel.fase, a = sel.abaixa, ar = sel.y > 0 ? 1 : 0, tr = sel.tropeco / 34, morto = gameOver && !mu.venceu;
    const curva = clamp((sel.faixa * faixa3 - sel.x) * 0.3, -0.3, 0.3);
    b.mesh.position.set(sel.x, sel.y, 0); b.mesh.rotation.set(morto ? 0.5 : 0, curva, morto ? 1.2 : -curva * 0.5);
    b.mesh.visible = mu.inv <= 0 || gameOver || animFrame % 8 < 5;
    o.quadril.position.y = b.quadril0.y + (ar ? 0 : Math.abs(Math.sin(f)) * 0.05 - 0.03) - a * 0.4;
    o.quadril.rotation.x = 0.06 + a * 0.12 - ar * clamp(sel.vy * 1.4, -0.2, 0.25) + tr * 0.35;
    o.peito.rotation.x = a * 0.1; o.pesc1.rotation.x = a * 0.75 + Math.sin(f * 2) * 0.05; o.pesc2.rotation.x = a * 0.35; o.cabeca.rotation.x = -a * 1.05 - Math.sin(f * 2) * 0.05; o.cabeca.rotation.y = curva * 0.8;
    o.queixo.rotation.x = -0.34 + (tr > 0 || morto ? 0.3 : 0.08 + Math.sin(f) * 0.06);
    ['rabo1', 'rabo2', 'rabo3', 'rabo4'].forEach((r, i) => { o[r].rotation.y = Math.sin(f - i * 0.8) * (0.06 + i * 0.03) - curva * 0.45; o[r].rotation.x = (ar ? -clamp(sel.vy, -0.1, 0.1) * 1.2 : Math.sin(f * 2 - i) * 0.03) + (i ? 0 : a * -0.1); });
    ['L', 'R'].forEach(s => { o['braco' + s].rotation.x = -0.3 + Math.sin(f + (s === 'L' ? 0 : 3.1)) * 0.25; });
    if (ar) { const t = clamp(sel.vy / SELVA_PULO, -1, 1); pernaIK(b, 'L', 0.3 - t * 0.1, 0.22 - t * 0.2, 0.5, 0.5); pernaIK(b, 'R', 0.38 - t * 0.05, -0.1 - t * 0.12, 0.8, 0.6); }
    else { passada(b, 'L', f, 0.34, 0.27, 0); passada(b, 'R', f + Math.PI, 0.34, 0.27, 0); }
}
// serve a qualquer bicho com o esqueleto do T-Rex
function animarRex(b = T3.rex, r = sel.rex) {
    const o = b.o, [S, alt] = b.def.passada || [1.15, 0.75], vis = !['fora', 'fora2'].includes(r.est); b.mesh.visible = vis;
    if (!vis) return;
    const parado = r.est === 'espreita' || r.est === 'caido', f = r.fase, k = r.baixo, t = uni3.uTempo.value;
    b.mesh.position.set(r.x, r.est === 'espreita' ? alt3(r.x, r.d % BLOCO) - 0.1 : 0, r.z); b.mesh.rotation.y = r.yaw + (parado ? 0 : clamp((sel.x - r.x) * 0.06, -0.2, 0.2));
    o.quadril.position.y = b.quadril0.y + (parado ? Math.sin(t * 1.5) * 0.03 : Math.abs(Math.sin(f)) * 0.2 - 0.12) - k * 0.42;
    o.quadril.rotation.x = 0.05 + k * 0.2; o.quadril.rotation.z = parado ? 0 : Math.sin(f) * 0.05; o.peito.rotation.z = parado ? 0 : -Math.sin(f) * 0.05;
    o.pesc1.rotation.x = -0.12 + k * 0.42 - (r.grito > 0 ? 0.12 : 0); o.pesc2.rotation.x = k * 0.36; o.cabeca.rotation.x = -k * 0.68 + (r.grito > 0 ? -0.22 + Math.sin(t * 40) * 0.025 : 0);
    o.pesc1.rotation.y = r.est === 'espreita' ? clamp(-r.z * 0.02, -0.5, 0.3) : Math.sin(f) * 0.05; o.cabeca.rotation.z = r.est === 'bote' ? Math.sin(r.t * 0.3) * 0.2 : 0;
    o.queixo.rotation.x = -0.47 + r.boca * 0.72;
    ['rabo1', 'rabo2', 'rabo3', 'rabo4'].forEach((q, i) => { o[q].rotation.y = Math.sin((parado ? t : f) - i * 0.7) * (0.07 + i * 0.025); o[q].rotation.x = -k * 0.08; });
    if (parado) { pernaIK(b, 'L', 0.14, 0.35, 0, 0); pernaIK(b, 'R', 0.14, -0.35, 0.15, 0); } else { passada(b, 'L', f, S, alt, 0); passada(b, 'R', f + Math.PI, S, alt, 0); }
}
function animarGigantes() {
    const t = uni3.uTempo.value;
    T3.gigantes.forEach(g => { const z = g.d - mu.dist, o = g.o; g.mesh.visible = mu.trecho === 0 && z < 95 && z > -25; if (!g.mesh.visible) return;
        g.mesh.position.z = z; g.mesh.position.y = 0.6; const s = t * 0.7 + g.f;
        ['pesc1', 'pesc2', 'pesc3', 'pesc4'].forEach((p, i) => { o[p].rotation.y = Math.sin(s - i * 0.5) * 0.07; o[p].rotation.x = 0.05 + Math.sin(s * 0.8 - i * 0.4) * 0.035; }); o.cabeca.rotation.x = 0.35 + Math.sin(s) * 0.12;
        ['rabo1', 'rabo2', 'rabo3'].forEach((p, i) => { o[p].rotation.y = Math.sin(s * 0.9 - i) * 0.12; }); });
}

/* ---------------- quadro ---------------- */
const mix = (a, b, t) => a + (b - a) * t;
let cor3A, cor3B;
const misturar = (alvo, a, b, t) => alvo.copy((cor3A || (cor3A = new THREE.Color())).set(a)).lerp((cor3B || (cor3B = new THREE.Color())).set(b), t);
function selvaRender() {
    if (!sel.pronto) return;
    parqueVisivel(false);
    const { cam, gl, cena } = T3, n = sel.noite, ra = sel.raio * (Math.sin(animFrame * 1.3) > -0.3 ? 1 : 0.35);
    sel.cam += (sel.camAlvo - sel.cam) * (gamePaused ? 0 : 0.045);
    uni3.uMolhado.value = sel.chuva; uni3.uRolo.value = mu.dist;

    // clima
    misturar(cena.fog.color, '#c6c79c', '#2d3c46', n); if (ra > 0.02) cena.fog.color.lerp(cor3B.set('#a9bdd6'), ra * 0.6);
    cena.fog.density = mix(0.0175, 0.026, n);
    T3.ceuU.base.value.copy(cena.fog.color); misturar(T3.ceuU.topo.value, '#8fb0a8', '#0d141b', n); misturar(T3.ceuU.solC.value, '#ffd98a', '#0a1014', n);
    misturar(T3.hemi.color, '#e4efcf', '#6f8aa3', n); misturar(T3.hemi.groundColor, '#4d4726', '#14191a', n); T3.hemi.intensity = mix(1.5, 1.7, n) + ra * 3;
    misturar(T3.sol.color, '#ffd890', '#9db8dc', n); T3.sol.intensity = mix(4.4, 2.1, n) + ra * 5;
    T3.sol.position.set(-7, 15, sel.cam > 0.5 ? 11 : 13); T3.sol.target.position.set(0, 0, sel.cam > 0.5 ? -3 : 4);
    // na caçada, uma luz fria vinda da câmera mostra a cara dele
    T3.contra.color.set('#a9c8ff'); T3.contra.intensity = n * mix(1.1, 3.2, sel.cam); T3.contra.position.set(5, 6, mix(14, 9, sel.cam));
    T3.raioM.opacity = 0.2 * (1 - n) ; T3.raioM.visible = n < 0.97;
    T3.chuvaU.a.value = sel.chuva; T3.chuva.visible = sel.chuva > 0.02; T3.poU.a.value = 1 - n; T3.po.visible = n < 0.97;
    gl.toneMappingExposure = 1.0;

    T3.folhas.forEach(m => misturar(m.color, '#ffffff', '#7d8c94', n));

    // esteira da mata
    T3.blocos.forEach((g, i) => { const L = BLOCO * N_BLOCOS; g.position.z = (((i * BLOCO - mu.dist) % L) + L + 45) % L - 45 + BLOCO / 2; sombraPerto(g); });
    for (const k in T3.pecas) T3.pecas[k].forEach(m => { m.visible = false; });
    const uso = { p: 0, t: 0, g: 0 };
    sel.obs.forEach(o => {
        const z = o.d - mu.dist; if (z > 85 || z < -30) return;
        const m = T3.pecas[o.t][uso[o.t]++] || (T3.pecas[o.t].push(T3.faz[o.t]()), cena.add(T3.pecas[o.t].at(-1)), T3.pecas[o.t].at(-1));
        m.visible = true; m.position.set(o.l * faixa3, 0, z);
        if (o.t === 'p') { m.m.rotation.y = o.d * 1.7; m.m.scale.set(1, 1.05 + hash(o.d) * 0.35, 1); }
        if (o.t === 't') m.m.scale.set(o.n * faixa3 + (o.n === 3 ? 2.6 : -0.1), 1, 1);
        if (o.t === 'g') m.m.scale.y = m.m.scale.z = o.grande ? 1.7 : 1.35;
    });
    const M4 = T3.m4 || (T3.m4 = new THREE.Matrix4()); let q = 0;
    for (const m of sel.ambar) { const z = m.d - mu.dist; if (z < -0.9 || z > 60 || mu.pegas.has(m.i) || q >= 44) continue; const a = animFrame * 0.05 + m.i; M4.makeRotationY(a); M4.setPosition(m.l * faixa3, m.h + Math.sin(a * 1.4) * 0.05, z); T3.gotas.setMatrixAt(q++, M4); }
    T3.gotas.count = q; T3.gotas.instanceMatrix.needsUpdate = true;
    const e = sel.esp, r = e.mira && e.est === 'isca' && rioFalta(e) > -4 ? e : sel.rex, mira = r === e || r.est === 'mira' || (r.est === 'bote' && r.t < 14);
    T3.perigo.forEach((m, i) => { const on = mira && r.alvo !== 'baixo' && r.alvo.includes(i - 1); m.material.opacity += ((on ? 0.3 + Math.sin(animFrame * 0.4) * 0.12 : 0) - m.material.opacity) * 0.3; m.visible = m.material.opacity > 0.01; });
    animarRaptor(); animarRex(); animarGigantes(); rioRender();

    // câmera: atrás do Dino, ou à frente dele olhando para o T-Rex
    const pe = cam.aspect < 1, k = sel.cam * sel.cam * (3 - 2 * sel.cam), ang = k * Math.PI, R = mix(pe ? 6.6 : 5.6, pe ? 7.6 : 6.6, k), balanco = Math.sin(sel.fase) * 0.025;
    const s = shakeMag * 0.012, tr = () => (Math.random() - 0.5) * s;
    cam.fov = pe ? 66 : 50; cam.updateProjectionMatrix();
    cam.position.set(sel.x * mix(0.62, 0.22, k) + Math.sin(ang) * R + tr() + k * 0.5, mix(pe ? 3.1 : 2.7, 1.35, k) + balanco + Math.sin(ang) * 0.8 + tr(), -Math.cos(ang) * R);
    cam.lookAt(sel.x * mix(0.72, 0.3, k), mix(pe ? 1.25 : 1.35, 2.15, k), mix(5, -3, k)); if (s) cam.rotation.z += tr() * 0.3;
    T3.ceu.position.copy(cam.position); T3.ceuU.dir.value.set(-0.35, 0.38, sel.cam > 0.5 ? -0.86 : 0.86).normalize();
    selvaRitmo();           // antes de desenhar: trocar a resolução apaga a tela
    gl.render(cena, cam);

    document.getElementById('selvaFlash').style.opacity = clamp(flash * 0.6 + ra * 0.1, 0, 0.6);
    const av = document.getElementById('selvaAviso'); av.classList.toggle('on', sel.aviso > 0);
}
/* Celular fraco: se os quadros demoram, baixa a resolução em degraus e, por
   último, desliga a sombra. Mede em janelas de 45 quadros,
   ou de 1,5 s quando está tão lento que 45 quadros demorariam demais.
   Vale a mediana: um engasgo solto não derruba a qualidade. */
let ritmoT = 0, ritmoS = 0, ritmoIni = 0, ritmoEsc = 0, ritmoFixo = false;
const ritmoD = [];
function selvaRitmo() {
    const t = performance.now(), d = t - ritmoT; ritmoT = t;
    if (ritmoFixo) return;
    if (d > 1500 || gamePaused || gameOver) { ritmoD.length = ritmoS = 0; return; }
    ritmoS += d; if (ritmoD.push(d) < 45 && (ritmoS < 1500 || ritmoD.length < 4)) return;
    const m = ritmoD.sort((a, b) => a - b)[ritmoD.length >> 1]; ritmoD.length = ritmoS = 0;
    if (m < 21) return;
    if (!ritmoIni) { ritmoIni = m; ritmoEsc = T3.escala; }
    if (T3.escala > 0.75) { T3.escala = Math.max(0.7, T3.escala - 0.25); selvaTamanho(); }
    else if (T3.sombra) { T3.sombra = T3.gl.shadowMap.autoUpdate = false; T3.sol.shadow.intensity = 0; }     // desligar castShadow recompilaria todos os shaders
    else if (Math.abs(m - ritmoIni) < 2) {
        // nada adiantou: é o aparelho que limita os quadros (modo de pouca energia). Devolve a qualidade
        ritmoFixo = true; T3.escala = ritmoEsc; T3.sombra = T3.gl.shadowMap.autoUpdate = true; T3.sol.shadow.intensity = 1; selvaTamanho();
    } else ritmoFixo = true;
}
// só quem está perto da câmera de sombra precisa ser desenhado nela
function sombraPerto(g) {
    const v = Math.abs(g.position.z - 3) < BLOCO / 2 + 16; if (g.perto === v) return; g.perto = v;
    g.traverse(m => { if (m.isMesh) { if (m.fazSombra === undefined) m.fazSombra = m.castShadow; m.castShadow = v && m.fazSombra; } });
}
/* Desenha tudo uma vez ainda na tela de carregamento, inclusive o que só aparece
   depois. Sem isto cada novidade compila e sobe para a placa no meio da corrida. */
// A Three.js usa um só material para todas as sombras e só escolhe de novo a versão dele quando muda o tipo do objeto (comum, repetido, com ossos).
// Qual versão nasce depende então da ordem do desenho. Aqui cada combinação que existe na cena é desenhada logo depois de um objeto de outro tipo.
function aquecerSombra(todos) {
    const tipo = o => o.isSkinnedMesh ? 's' : o.isInstancedMesh ? 'i' : 'c', grupos = new Map(), camadas = todos.map(o => o.layers.mask);
    todos.forEach(o => { if (o.castShadow) [].concat(o.material).forEach(m => { const k = tipo(o) + (m.shadowSide ?? m.side) + !!m.map + !!m.alphaMap + m.alphaTest; if (!grupos.has(k)) grupos.set(k, o); }); });
    grupos.forEach(o => {
        const par = [...grupos.values()].find(q => tipo(q) !== tipo(o)); if (!par) return;
        todos.forEach(q => { q.layers.mask = q === o || q === par ? 1 : 0; });
        T3.gl.render(T3.cena, T3.cam); T3.gl.render(T3.cena, T3.cam);
    });
    todos.forEach((o, i) => { o.layers.mask = camadas[i]; });
}
function aquecer3D() {
    const mata = [...T3.blocos, ...T3.perigo, ...Object.values(T3.pecas).flat()], outro = mundo.id === 'selva' ? [] : mata, volta = [];
    if (T3.rio && mundo.id !== 'selva') outro.push(T3.rio.grupo);
    if (T3.pq && mundo.id !== 'parque') outro.push(T3.pq.grupo);
    if (T3.nv && mundo.id !== 'neve') outro.push(T3.nv.grupo); else if (T3.nv) outro.push(T3.chuva, T3.po, T3.gotas, ...T3.gigantes.map(g => g.mesh));
    if (T3.cn) mundo.id !== 'centro' ? outro.push(T3.cn.grupo) : outro.push(T3.chuva, ...T3.gigantes.map(g => g.mesh));
    if (T3.ce) { if (mundo.id !== 'ceu') outro.push(T3.ce.raiz); else outro.push(T3.chuva, T3.po, T3.gotas, T3.ceu, ...T3.gigantes.map(g => g.mesh)); }
    const mexe = o => { if (outro.includes(o)) return; if (!o.isLight) { volta.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; } o.children.forEach(mexe); };
    T3.cena.children.forEach(mexe); const q = T3.gotas.count; T3.gotas.count = 44;
    T3.gl.render(T3.cena, T3.cam);
    aquecerSombra(volta.map(v => v[0]).filter(o => o.isMesh || o.isPoints || o.isLine || o.isSprite));
    if (mundo.id === 'parque') { T3.gl.setRenderTarget(T3.pq.rt); T3.gl.render(T3.cena, T3.pq.camE); T3.gl.setRenderTarget(null); T3.gl.render(T3.pq.hud, T3.pq.camH); }
    T3.gotas.count = q; volta.forEach(([o, v, f]) => { o.visible = v; o.frustumCulled = f; });
}
