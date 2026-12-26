/* =========================================================================
   BICHOS 3D — dinossauros esculpidos em código para a Selva Real
   Cada bicho é uma lista de ossos e de "massas" (cápsulas com raio). As massas
   são fundidas num campo de distância, que vira uma malha única e contínua
   (surface nets); cada vértice é preso aos ossos mais próximos. Por isso a pele
   dobra em vez de parecer peças coladas. Nenhum modelo é baixado.

   Eixos: x = lado, y = altura, z = para onde o bicho olha. Unidade: metro.
   Osso ou massa terminado em "L" é espelhado sozinho para "R".
   ========================================================================= */
const B3 = {};      // geometrias prontas, uma vez por bicho

function espelhar(def) {
    const ossos = [], massas = [], dentes = [], R = n => n.endsWith('L') ? n.slice(0, -1) + 'R' : n;
    def.ossos.forEach(o => { ossos.push(o); });
    def.ossos.forEach(([n, p, x, y, z]) => { if (n.endsWith('L')) ossos.push([R(n), R(p), -x, y, z]); });
    def.massas.forEach(m => {
        massas.push(m);
        if (m.o.endsWith('L') || m.par) massas.push({ ...m, o: R(m.o), a: [-m.a[0], m.a[1], m.a[2]], b: [-m.b[0], m.b[1], m.b[2]] });
    });
    def.pontas.forEach(m => {
        dentes.push(m);
        if (m.o.endsWith('L') || m.par) dentes.push({ ...m, o: R(m.o), p: [-m.p[0], m.p[1], m.p[2]], d: [-m.d[0], m.d[1], m.d[2]] });
    });
    return { ossos, massas, pontas: dentes };
}

// distância até a cápsula cônica; "ach" achata na lateral (crânio e tórax são mais altos que largos)
function distMassa(m, x, y, z) {
    const ach = m.ach || 1, ax = m.a[0], ay = m.a[1], az = m.a[2];
    const bx = (m.b[0] - ax), by = m.b[1] - ay, bz = m.b[2] - az;
    const px = (x - ax) / ach, py = y - ay, pz = z - az, qx = bx / ach;
    const t = clamp((px * qx + py * by + pz * bz) / (qx * qx + by * by + bz * bz + 1e-9), 0, 1);
    const dx = px - qx * t, dy = py - by * t, dz = pz - bz * t;
    return (Math.sqrt(dx * dx + dy * dy + dz * dz) - (m.ra + (m.rb - m.ra) * t)) * Math.min(1, ach);
}

function esculpir(def) {
    const { ossos, massas, pontas } = espelhar(def), c = def.celula, K = def.liga;
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    massas.forEach(m => [m.a, m.b].forEach((p, q) => { const r = (q ? m.rb : m.ra) * Math.max(1, m.ach || 1) + c * 3; for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i] - r); hi[i] = Math.max(hi[i], p[i] + r); } }));
    const N = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / c) + 1), [nx, ny, nz] = N, F = new Float32Array(nx * ny * nz).fill(9);
    // cada massa só "carimba" a caixa em volta dela: bem mais barato que varrer tudo
    massas.forEach(m => {
        const k = m.k || K, folga = Math.max(m.ra, m.rb) * Math.max(1, m.ach || 1) + k + c * 2;
        const i0 = [0, 1, 2].map(i => Math.max(0, Math.floor((Math.min(m.a[i], m.b[i]) - folga - lo[i]) / c)));
        const i1 = [0, 1, 2].map(i => Math.min(N[i] - 1, Math.ceil((Math.max(m.a[i], m.b[i]) + folga - lo[i]) / c)));
        for (let z = i0[2]; z <= i1[2]; z++) for (let y = i0[1]; y <= i1[1]; y++) for (let x = i0[0]; x <= i1[0]; x++) {
            const id = x + nx * (y + ny * z), d = distMassa(m, lo[0] + x * c, lo[1] + y * c, lo[2] + z * c), f = F[id];
            const h = Math.max(k - Math.abs(f - d), 0) / k;
            F[id] = Math.min(f, d) - h * h * k * 0.25;
        }
    });
    // surface nets: um vértice por célula cortada pela superfície
    const idx = new Int32Array(nx * ny * nz).fill(-1), pos = [], tri = [];
    const CANTO = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
    const ARESTA = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    const v = new Array(8);
    for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
        const id = x + nx * (y + ny * z); let dentro = 0;
        for (let i = 0; i < 8; i++) { v[i] = F[id + CANTO[i][0] + nx * (CANTO[i][1] + ny * CANTO[i][2])]; if (v[i] < 0) dentro++; }
        if (dentro === 0 || dentro === 8) continue;
        let sx = 0, sy = 0, sz = 0, n = 0;
        for (const [p, q] of ARESTA) {
            if ((v[p] < 0) === (v[q] < 0)) continue;
            const t = v[p] / (v[p] - v[q]), P = CANTO[p], Q = CANTO[q];
            sx += P[0] + (Q[0] - P[0]) * t; sy += P[1] + (Q[1] - P[1]) * t; sz += P[2] + (Q[2] - P[2]) * t; n++;
        }
        idx[id] = pos.length / 3;
        pos.push(lo[0] + (x + sx / n) * c, lo[1] + (y + sy / n) * c, lo[2] + (z + sz / n) * c);
    }
    const passo = [1, nx, nx * ny];
    for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
        const id = x + nx * (y + ny * z), d = F[id] < 0;
        for (let e = 0; e < 3; e++) {
            if (d === F[id + passo[e]] < 0) continue;
            const u = passo[(e + 1) % 3], w = passo[(e + 2) % 3];
            const a = idx[id], b = idx[id - u], g = idx[id - u - w], h = idx[id - w];
            if (d) tri.push(a, b, g, a, g, h); else tri.push(a, g, b, a, h, g);
        }
    }
    // normais suaves
    const nv = pos.length / 3, nor = new Float32Array(pos.length);
    for (let i = 0; i < tri.length; i += 3) {
        const [a, b, g] = [tri[i] * 3, tri[i + 1] * 3, tri[i + 2] * 3];
        const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], wx = pos[g] - pos[a], wy = pos[g + 1] - pos[a + 1], wz = pos[g + 2] - pos[a + 2];
        const X = uy * wz - uz * wy, Y = uz * wx - ux * wz, Z = ux * wy - uy * wx;
        for (const q of [a, b, g]) { nor[q] += X; nor[q + 1] += Y; nor[q + 2] += Z; }
    }
    const io = {}; ossos.forEach((o, i) => io[o[0]] = i);
    const P = Array.from(pos), No = [], C = [], SI = [], SW = [], LI = [], cor = new THREE.Color();
    const s = def.maciez;
    for (let i = 0; i < nv; i++) {
        const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], l = Math.hypot(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]) || 1;
        const n = [nor[i * 3] / l, nor[i * 3 + 1] / l, nor[i * 3 + 2] / l]; No.push(...n);
        const w = {}; let perto = null, dp = 1e9;
        massas.forEach(m => { const d = distMassa(m, x, y, z); if (d < dp) { dp = d; perto = m; } const q = Math.exp(-Math.max(d, -s) / s * 2.2); const b = io[m.o]; if (!(w[b] > q)) w[b] = q; });
        const top = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), tot = top.reduce((a, b) => a + b[1], 0);
        for (let q = 0; q < 4; q++) { SI.push(top[q] ? +top[q][0] : 0); SW.push(top[q] ? top[q][1] / tot : 0); }
        def.pintar(cor, x, y, z, n, perto.o); C.push(cor.r, cor.g, cor.b); LI.push(0);
    }
    // dentes, garras, olhos e espinhos: peças rígidas presas a um osso
    const up = new THREE.Vector3(0, 1, 0), q4 = new THREE.Quaternion(), vv = new THREE.Vector3();
    pontas.forEach(p => {
        const g = p.g ? p.g() : p.olho ? new THREE.IcosahedronGeometry(p.r, 2) : new THREE.CylinderGeometry(0, p.r, p.h, p.lados || 6, 1).translate(0, p.h / 2, 0);
        const gi = g.index ? Array.from(g.index.array) : Array.from({ length: g.attributes.position.count }, (_, i) => i), base = P.length / 3;
        q4.setFromUnitVectors(up, vv.set(...p.d).normalize());
        for (let i = 0; i < g.attributes.position.count; i++) {
            vv.fromBufferAttribute(g.attributes.position, i); if (p.fina) vv.x *= p.fina; const px = vv.x, py = vv.y, pz = vv.z; vv.applyQuaternion(q4); P.push(vv.x + p.p[0], vv.y + p.p[1], vv.z + p.p[2]);
            const olhoZ = p.olho && Math.abs(pz) < p.r * 0.24 && Math.abs(px) > 0;
            vv.fromBufferAttribute(g.attributes.normal, i).applyQuaternion(q4); No.push(vv.x, vv.y, vv.z);
            if (p.g) cor.fromBufferAttribute(g.attributes.color, i); else cor.set(olhoZ ? '#080502' : p.cor); C.push(cor.r, cor.g, cor.b); SI.push(io[p.o], 0, 0, 0); SW.push(1, 0, 0, 0); LI.push(1);
        }
        gi.forEach(i => tri.push(base + i));
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(No, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(SI), 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
    geo.setAttribute('liso', new THREE.Float32BufferAttribute(LI, 1));   // dente, garra e olho não têm escama
    geo.setIndex(tri);
    return { geo, ossos };
}

// pele: escamas em relevo calculadas no shader, sem textura
function peleMaterial(escala, relevoPele, uni) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 });
    m.customProgramCacheKey = () => 'pele' + escala + '/' + relevoPele;     // sem isto a Three.js usa a mesma escama em todos
    m.onBeforeCompile = s => {
        s.uniforms.uMolhado = uni.uMolhado;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float liso; varying float vLiso; varying vec3 vPele;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPele = position; vLiso = liso;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vPele; varying float vLiso; uniform float uMolhado;
vec3 h33(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
vec2 escama(vec3 p){ vec3 i=floor(p-.5), f=p-i; float a=9., b=9.;
 for(int x=0;x<2;x++)for(int y=0;y<2;y++)for(int z=0;z<2;z++){ vec3 g=vec3(x,y,z); vec3 r=g+.25+.5*h33(i+g)-f; float d=dot(r,r); if(d<a){b=a;a=d;}else if(d<b)b=d; }
 return vec2(sqrt(a),sqrt(b)); }
vec3 relevoN(vec3 pos, vec3 n, float h, float fd){ vec3 sx=dFdx(pos), sy=dFdy(pos); vec3 r1=cross(sy,n), r2=cross(n,sx); float det=dot(sx,r1)*fd; vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(det)*n-g); }`)
            .replace('#include <color_fragment>', `#include <color_fragment>
 vec2 es=escama(vPele*${escala.toFixed(1)}); float sulco=smoothstep(0.,.5,es.y-es.x); float lod=(1.-vLiso)*(1.-smoothstep(.12,.6,length(fwidth(vPele))*${escala.toFixed(1)}));
 diffuseColor.rgb*=mix(1.,mix(.72,1.06,sulco),lod); diffuseColor.rgb*=1.-uMolhado*.3;`)
            // olhos que brilham no escuro
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vColor.rgb*step(.5,vLiso)*step(vColor.b*4.,vColor.g)*step(vColor.g,vColor.r)*uMolhado*2.2;')
            .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(mix(roughnessFactor,.34,uMolhado),.22,vLiso);')
            .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n normal=relevoN(-vViewPosition,normal,sulco*lod*${relevoPele.toFixed(4)},faceDirection);`);
    };
    return m;
}

function criarBicho(nome, uni) {
    const def = BICHOS[nome], base = B3[nome] || (B3[nome] = esculpir(def));
    const mesh = new THREE.SkinnedMesh(base.geo, peleMaterial(def.escama, def.relevo, uni)), o = {};
    const lista = base.ossos.map(([n, p, x, y, z]) => { const b = o[n] = new THREE.Bone(); b.abs = [x, y, z]; b.pai = p; return b; });
    lista.forEach(b => { const p = o[b.pai]; if (p) { p.add(b); b.position.set(b.abs[0] - p.abs[0], b.abs[1] - p.abs[1], b.abs[2] - p.abs[2]); } else { mesh.add(b); b.position.set(...b.abs); } });
    mesh.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton(lista));
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
    return { mesh, o, def, quadril0: o.quadril.position.clone() };
}

/* Perna de dinossauro no plano do corpo: dado onde a ponta do pé deve estar e a
   inclinação do metatarso, acha quadril e joelho. lado = 'L' ou 'R'. */
function pernaIK(b, lado, fy, fz, incl, dedos) {
    const C = b.o['coxa' + lado].abs, J = b.o['canela' + lado].abs, T = b.o['meta' + lado].abs, P = b.o['pe' + lado].abs;
    const ang = (p, q) => Math.atan2(q[2] - p[2], q[1] - p[1]), dist = (p, q) => Math.hypot(q[1] - p[1], q[2] - p[2]);
    const l1 = dist(C, J), l2 = dist(J, T), l3 = dist(T, P), a3 = ang(T, P) + incl;
    const off = b.o.quadril.position, hy = C[1] + off.y - b.quadril0.y, hz = C[2] + off.z - b.quadril0.z;
    const ty = fy - Math.cos(a3) * l3 - hy, tz = fz - Math.sin(a3) * l3 - hz, d = clamp(Math.hypot(ty, tz), Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.995);
    const base = Math.atan2(tz, ty), a1 = base - Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    const jy = Math.cos(a1) * l1, jz = Math.sin(a1) * l1, a2 = Math.atan2(Math.sin(base) * d - jz, Math.cos(base) * d - jy);
    const pel = b.o.quadril.rotation.x, r1 = a1 - ang(C, J), r2 = a2 - ang(J, T), r3 = a3 - ang(T, P);
    b.o['coxa' + lado].rotation.x = r1 - pel; b.o['canela' + lado].rotation.x = r2 - r1; b.o['meta' + lado].rotation.x = r3 - r2; b.o['pe' + lado].rotation.x = -r3 + (dedos || 0);
}
// ciclo de corrida: apoio (pé no chão indo para trás) e balanço (pé recolhido voltando)
function passada(b, lado, fase, S, alt, chao) {
    const u = ((fase / (Math.PI * 2)) % 1 + 1) % 1, z0 = b.o['pe' + lado].abs[2], y0 = b.o['pe' + lado].abs[1] + chao;
    if (u < 0.42) { const t = u / 0.42; pernaIK(b, lado, y0 + Math.max(0, t - 0.8) * alt * 0.6, z0 + S * (1 - 2 * t), -0.25 + t * 0.95, t > 0.6 ? (t - 0.6) * 1.2 : 0); }
    else { const t = (u - 0.42) / 0.58, s = Math.sin(t * Math.PI); pernaIK(b, lado, y0 + s * alt + (1 - t) * alt * 0.12, z0 - S * Math.cos(t * Math.PI), 0.7 - t * 0.95 + s * 0.75, s * 0.9); }
}

const mancha = (x, y, z, f) => { let v = 0, a = 0.5; for (let i = 0; i < 3; i++) { v += a * (Math.sin(x * f + 1.7 * i + Math.sin(z * f * 0.7 + i)) * Math.sin(y * f * 1.1 + Math.sin(x * f * 0.8)) * Math.sin(z * f + i * 2.1)); f *= 2.1; a *= 0.55; } return v; };
function tinta(c, dorso, lado, barriga, n, m) {
    const t = clamp(n[1] * 0.5 + 0.5, 0, 1), d = tinta.d || (tinta.d = new THREE.Color());
    c.set(barriga).lerp(d.set(lado), clamp((t - 0.12) * 3.2, 0, 1)).lerp(d.set(dorso), clamp((t - 0.55) * 2.6 + m * 0.7, 0, 1));
}

const M = (o, a, ra, b, rb, e) => ({ o, a, ra, b, rb, ...e });
const BICHOS = {
    rex: {
        celula: 0.085, liga: 0.3, maciez: 0.22, escama: 20, relevo: 0.007,
        ossos: [['quadril', '', 0, 3.0, 0], ['lombo', 'quadril', 0, 3.1, 0.7], ['peito', 'lombo', 0, 3.2, 1.6], ['pesc1', 'peito', 0, 3.5, 2.45], ['pesc2', 'pesc1', 0, 4.0, 2.95], ['cabeca', 'pesc2', 0, 4.45, 3.25], ['queixo', 'cabeca', 0, 4.2, 3.4],
            ['rabo1', 'quadril', 0, 3.0, -0.9], ['rabo2', 'rabo1', 0, 2.98, -2.1], ['rabo3', 'rabo2', 0, 2.95, -3.4], ['rabo4', 'rabo3', 0, 2.95, -4.8],
            ['coxaL', 'quadril', 0.5, 2.85, 0.05], ['canelaL', 'coxaL', 0.62, 1.72, 0.62], ['metaL', 'canelaL', 0.58, 0.82, -0.36], ['peL', 'metaL', 0.58, 0.14, 0.06],
            ['bracoL', 'peito', 0.5, 2.75, 2.1], ['maoL', 'bracoL', 0.55, 2.35, 2.25]],
        massas: [M('quadril', [0, 3.05, -0.35], 0.72, [0, 3.05, 0.45], 0.8, { ach: 0.8 }), M('lombo', [0, 2.98, 0.6], 0.86, [0, 2.98, 1.2], 0.93, { ach: 0.82 }), M('peito', [0, 3.05, 1.5], 0.92, [0, 3.2, 2.15], 0.72, { ach: 0.8 }),
            M('pesc1', [0, 3.42, 2.35], 0.66, [0, 3.85, 2.85], 0.54, { ach: 0.8 }), M('pesc2', [0, 3.9, 2.88], 0.52, [0, 4.38, 3.22], 0.47, { ach: 0.85 }),
            M('cabeca', [0, 4.62, 3.35], 0.42, [0, 4.62, 3.75], 0.38, { ach: 0.92 }), M('cabeca', [0, 4.58, 3.75], 0.34, [0, 4.47, 4.75], 0.245, { ach: 0.72 }), M('cabeca', [0, 4.42, 4.6], 0.2, [0, 4.36, 4.92], 0.19, { ach: 0.8, k: 0.12 }),
            M('cabeca', [0.3, 4.47, 3.5], 0.24, [0.24, 4.42, 3.95], 0.17, { par: 1, k: 0.15 }), M('cabeca', [0.24, 4.9, 3.6], 0.1, [0.23, 4.86, 3.95], 0.09, { par: 1, k: 0.09 }), M('cabeca', [0, 4.8, 4.1], 0.09, [0, 4.68, 4.7], 0.07, { k: 0.1 }),
            M('queixo', [0.17, 4.12, 3.45], 0.19, [0.1, 3.78, 4.2], 0.13, { par: 1, k: 0.08 }), M('queixo', [0, 3.8, 4.1], 0.16, [0, 3.62, 4.55], 0.13, { k: 0.1 }), M('queixo', [0, 3.98, 3.3], 0.26, [0, 3.85, 3.8], 0.17, { k: 0.12, ach: 0.9 }),
            M('rabo1', [0, 3.03, -0.7], 0.68, [0, 3.0, -1.9], 0.5, { ach: 0.8 }), M('rabo2', [0, 3, -2.0], 0.48, [0, 2.96, -3.3], 0.33, { ach: 0.82 }), M('rabo3', [0, 2.95, -3.3], 0.33, [0, 2.95, -4.7], 0.2), M('rabo4', [0, 2.95, -4.7], 0.2, [0, 3.0, -6.3], 0.05),
            M('coxaL', [0.42, 2.85, 0.05], 0.58, [0.6, 1.95, 0.5], 0.36, { ach: 0.72 }), M('canelaL', [0.62, 1.75, 0.55], 0.3, [0.59, 1.2, 0.02], 0.22), M('canelaL', [0.6, 1.3, 0.1], 0.2, [0.58, 0.84, -0.33], 0.15), M('metaL', [0.58, 0.82, -0.34], 0.155, [0.58, 0.22, 0.02], 0.15),
            M('peL', [0.58, 0.16, 0], 0.15, [0.58, 0.1, 0.72], 0.085, { k: 0.1 }), M('peL', [0.58, 0.16, 0], 0.13, [0.86, 0.09, 0.55], 0.075, { k: 0.1 }), M('peL', [0.58, 0.16, 0], 0.13, [0.32, 0.09, 0.55], 0.075, { k: 0.1 }),
            M('bracoL', [0.42, 2.8, 2.0], 0.17, [0.56, 2.38, 2.2], 0.09, { k: 0.12 }), M('maoL', [0.56, 2.36, 2.22], 0.08, [0.52, 2.3, 2.52], 0.055, { k: 0.06 })],
        pontas: [{ o: 'cabeca', par: 1, olho: 1, r: 0.078, p: [0.315, 4.735, 3.82], d: [0, 1, 0], cor: '#e0901c' },
            ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ o: 'cabeca', par: 1, r: 0.036, h: 0.17 + (i % 3) * 0.045, p: [0.2 - i * 0.007, 4.31 - i * 0.005, 3.98 + i * 0.115], d: [0.05, -1, -0.12], cor: '#e9dcb8' })),
            ...[0, 1, 2, 3, 4, 5].map(i => ({ o: 'queixo', par: 1, r: 0.03, h: 0.14 + (i % 2) * 0.03, p: [0.155 - i * 0.012, 4.0 - i * 0.062, 3.92 + i * 0.115], d: [0.05, 1, 0.3], cor: '#e2d4ac' })),
            ...[[0.58, 0.72], [0.86, 0.55], [0.32, 0.55]].map(([x, z]) => ({ o: 'peL', r: 0.075, h: 0.27, p: [x, 0.1, z], d: [(x - 0.58) * 0.7, -0.28, 1], cor: '#1d1712' })),
            ...[-0.05, 0.05].map(q => ({ o: 'maoL', r: 0.03, h: 0.16, p: [0.52 + q, 2.29, 2.54], d: [q, -0.7, 0.7], cor: '#1d1712' })),
            ...Array.from({ length: 15 }, (_, i) => ({ o: i < 3 ? 'pesc2' : i < 5 ? 'pesc1' : i < 8 ? 'peito' : i < 10 ? 'lombo' : i < 12 ? 'quadril' : 'rabo1', r: 0.05, h: 0.16, fina: 0.5, p: [[0, 4.72, 3.0], [0, 4.5, 2.78], [0, 4.26, 2.58], [0, 4.1, 2.35], [0, 4.0, 2.1], [0, 3.98, 1.8], [0, 3.94, 1.5], [0, 3.9, 1.2], [0, 3.86, 0.9], [0, 3.82, 0.6], [0, 3.8, 0.3], [0, 3.76, 0], [0, 3.72, -0.4], [0, 3.62, -0.8], [0, 3.52, -1.2]][i], d: [0, 1, -0.7], cor: '#2a1a10' }))],
        pintar(c, x, y, z, n, o) {
            const m = mancha(x, y, z, 1.9), listra = z < 2.4 ? Math.sin(z * 4.2 + Math.sin(y * 2.5) * 0.9) : -1;
            tinta(c, '#2b1a10', '#6e4a2b', '#b79a6c', n, m);
            if (listra > 0.35 && n[1] > -0.25) c.multiplyScalar(0.5);
            c.multiplyScalar(0.92 + m * 0.4);
            // céu da boca e gengiva: só as faces voltadas uma para a outra
            if ((o === 'cabeca' && n[1] < -0.55 && z > 3.6 && Math.abs(x) < 0.17) || (o === 'queixo' && n[1] > 0.45 && z > 3.55 && Math.abs(x) < 0.15)) c.set('#6d1f22');
        }
    },
    // nadador: focinho de crocodilo, pernas curtas e a vela nas costas. Mesmos ossos do T-Rex, para usar a mesma animação
    espino: {
        celula: 0.085, liga: 0.28, maciez: 0.22, escama: 21, relevo: 0.006, passada: [0.92, 0.55],
        ossos: [['quadril', '', 0, 2.55, 0], ['lombo', 'quadril', 0, 2.65, 0.8], ['peito', 'lombo', 0, 2.75, 1.9], ['pesc1', 'peito', 0, 3.0, 2.85], ['pesc2', 'pesc1', 0, 3.5, 3.45], ['cabeca', 'pesc2', 0, 3.98, 3.85], ['queixo', 'cabeca', 0, 3.78, 4.0],
            ['rabo1', 'quadril', 0, 2.55, -1.0], ['rabo2', 'rabo1', 0, 2.5, -2.4], ['rabo3', 'rabo2', 0, 2.45, -3.9], ['rabo4', 'rabo3', 0, 2.45, -5.5],
            ['coxaL', 'quadril', 0.5, 2.4, 0.05], ['canelaL', 'coxaL', 0.62, 1.45, 0.52], ['metaL', 'canelaL', 0.58, 0.7, -0.3], ['peL', 'metaL', 0.58, 0.14, 0.06],
            ['bracoL', 'peito', 0.52, 2.4, 2.35], ['maoL', 'bracoL', 0.7, 1.75, 2.6]],
        massas: [M('quadril', [0, 2.6, -0.4], 0.62, [0, 2.6, 0.5], 0.72, { ach: 0.8 }), M('lombo', [0, 2.55, 0.6], 0.76, [0, 2.6, 1.4], 0.82, { ach: 0.82 }), M('peito', [0, 2.65, 1.6], 0.82, [0, 2.8, 2.5], 0.64, { ach: 0.82 }),
            M('pesc1', [0, 2.95, 2.7], 0.56, [0, 3.42, 3.35], 0.42, { ach: 0.85 }), M('pesc2', [0, 3.45, 3.4], 0.41, [0, 3.98, 3.85], 0.34, { ach: 0.88 }),
            M('cabeca', [0, 4.12, 3.92], 0.33, [0, 4.12, 4.3], 0.27, { ach: 0.9 }), M('cabeca', [0, 4.05, 4.3], 0.25, [0, 3.93, 5.5], 0.14, { ach: 0.78 }), M('cabeca', [0, 3.92, 5.45], 0.17, [0, 3.88, 5.75], 0.15, { ach: 0.95, k: 0.1 }),
            M('cabeca', [0, 4.36, 4.15], 0.08, [0, 4.24, 4.75], 0.05, { k: 0.1 }), M('cabeca', [0.17, 4.28, 4.1], 0.08, [0.15, 4.22, 4.4], 0.06, { par: 1, k: 0.08 }),
            M('queixo', [0.15, 3.76, 4.05], 0.15, [0.08, 3.32, 5.0], 0.1, { par: 1, k: 0.08 }), M('queixo', [0, 3.36, 4.9], 0.12, [0, 3.06, 5.55], 0.12, { k: 0.1 }), M('queixo', [0, 3.7, 3.9], 0.2, [0, 3.5, 4.5], 0.12, { k: 0.12 }),
            // vela: lâminas finas lado a lado, fundidas numa só
            ...Array.from({ length: 12 }, (_, i) => { const z = -1.0 + i * 0.31; return M(i < 4 ? 'quadril' : i < 8 ? 'lombo' : 'peito', [0, 3.05, z], 0.27, [0, 3.2 + 1.85 * Math.pow(Math.sin(Math.PI * (i + 0.8) / 12.6), 0.75), z - 0.12], 0.22, { ach: 0.42, k: 0.1 }); }),
            M('rabo1', [0, 2.58, -0.8], 0.58, [0, 2.52, -2.2], 0.44, { ach: 0.75 }), M('rabo2', [0, 2.52, -2.3], 0.43, [0, 2.46, -3.8], 0.32, { ach: 0.65 }), M('rabo3', [0, 2.46, -3.8], 0.34, [0, 2.46, -5.4], 0.26, { ach: 0.5 }), M('rabo4', [0, 2.46, -5.4], 0.27, [0, 2.5, -7.2], 0.07, { ach: 0.5 }),
            M('coxaL', [0.42, 2.42, 0.05], 0.5, [0.6, 1.65, 0.42], 0.32, { ach: 0.74 }), M('canelaL', [0.62, 1.48, 0.48], 0.27, [0.59, 1.0, 0.0], 0.2), M('canelaL', [0.6, 1.1, 0.1], 0.19, [0.58, 0.72, -0.28], 0.15), M('metaL', [0.58, 0.7, -0.28], 0.155, [0.58, 0.2, 0.02], 0.15),
            M('peL', [0.58, 0.16, 0], 0.15, [0.58, 0.1, 0.72], 0.085, { k: 0.1 }), M('peL', [0.58, 0.16, 0], 0.13, [0.86, 0.09, 0.55], 0.075, { k: 0.1 }), M('peL', [0.58, 0.16, 0], 0.13, [0.32, 0.09, 0.55], 0.075, { k: 0.1 }),
            M('bracoL', [0.42, 2.45, 2.25], 0.22, [0.68, 1.85, 2.45], 0.13, { k: 0.12 }), M('maoL', [0.69, 1.8, 2.5], 0.13, [0.64, 1.5, 2.95], 0.09, { k: 0.08 })],
        pontas: [{ o: 'cabeca', par: 1, olho: 1, r: 0.066, p: [0.232, 4.17, 4.3], d: [0, 1, 0], cor: '#e8b020' },
            ...Array.from({ length: 11 }, (_, i) => ({ o: 'cabeca', par: 1, r: 0.026, h: 0.11 + (i % 3) * 0.03 + (i > 8 ? 0.05 : 0), p: [0.15 - i * 0.006, 3.89 - i * 0.011, 4.45 + i * 0.125], d: [0.05, -1, 0], cor: '#efe5c6' })),
            ...Array.from({ length: 9 }, (_, i) => ({ o: 'queixo', par: 1, r: 0.024, h: 0.1 + (i % 2) * 0.03 + (i > 6 ? 0.05 : 0), p: [0.13 - i * 0.007, 3.62 - i * 0.062, 4.45 + i * 0.13], d: [0.05, 1, 0.35], cor: '#e6dab6' })),
            ...[[0.58, 0.72], [0.86, 0.55], [0.32, 0.55]].map(([x, z]) => ({ o: 'peL', r: 0.07, h: 0.25, p: [x, 0.1, z], d: [(x - 0.58) * 0.7, -0.28, 1], cor: '#17140f' })),
            ...[[-0.07, 0.24], [0, 0.42], [0.07, 0.26]].map(([q, h]) => ({ o: 'maoL', r: 0.05, h, p: [0.64 + q, 1.5, 2.97], d: [q, -0.65, 0.75], cor: '#17140f' }))],
        pintar(c, x, y, z, n, o) {
            const m = mancha(x, y, z, 1.9), vela = clamp((y - 3.42) * 2.2, 0, 1) * (z < 2.75 ? 1 : 0), d = tinta.v || (tinta.v = new THREE.Color());
            tinta(c, '#1d2b2e', '#48605c', '#b8b291', n, m);
            if (!vela && z < 2.6 && n[1] > -0.2 && Math.sin(z * 3.6 + Math.sin(y * 3) * 0.8) > 0.4) c.multiplyScalar(0.62);
            if (vela) c.lerp(d.set(Math.sin(z * 10.1 + 0.6) > 0.25 ? '#5a1a12' : y > 4.55 ? '#e0a03a' : '#c04a22'), vela);
            c.multiplyScalar(0.92 + m * 0.35);
            if ((o === 'cabeca' && n[1] < -0.6 && z > 4.4 && Math.abs(x) < 0.11) || (o === 'queixo' && n[1] > 0.5 && z > 4.3 && Math.abs(x) < 0.09)) c.set('#7a2426');
        }
    },
    raptor: {
        celula: 0.028, liga: 0.085, maciez: 0.06, escama: 80, relevo: 0.0014,
        ossos: [['quadril', '', 0, 1.0, 0], ['lombo', 'quadril', 0, 1.04, 0.2], ['peito', 'lombo', 0, 1.1, 0.45], ['pesc1', 'peito', 0, 1.2, 0.68], ['pesc2', 'pesc1', 0, 1.38, 0.82], ['cabeca', 'pesc2', 0, 1.53, 0.92], ['queixo', 'cabeca', 0, 1.48, 0.95],
            ['rabo1', 'quadril', 0, 1.02, -0.25], ['rabo2', 'rabo1', 0, 1.02, -0.62], ['rabo3', 'rabo2', 0, 1.03, -1.0], ['rabo4', 'rabo3', 0, 1.05, -1.4],
            ['coxaL', 'quadril', 0.12, 0.97, 0.02], ['canelaL', 'coxaL', 0.165, 0.62, 0.24], ['metaL', 'canelaL', 0.155, 0.31, -0.12], ['peL', 'metaL', 0.155, 0.05, 0.02],
            ['bracoL', 'peito', 0.14, 1.02, 0.55], ['maoL', 'bracoL', 0.17, 0.86, 0.6]],
        massas: [M('quadril', [0, 1.03, -0.12], 0.17, [0, 1.02, 0.1], 0.2, { ach: 0.8 }), M('lombo', [0, 1.01, 0.18], 0.21, [0, 1.03, 0.34], 0.225, { ach: 0.82 }), M('peito', [0, 1.06, 0.44], 0.215, [0, 1.14, 0.62], 0.165, { ach: 0.8 }),
            M('pesc1', [0, 1.18, 0.66], 0.145, [0, 1.34, 0.8], 0.115, { ach: 0.85 }), M('pesc2', [0, 1.36, 0.81], 0.11, [0, 1.51, 0.91], 0.1),
            M('cabeca', [0, 1.57, 0.93], 0.108, [0, 1.57, 1.05], 0.094, { ach: 0.88 }), M('cabeca', [0, 1.555, 1.05], 0.08, [0, 1.52, 1.34], 0.05, { ach: 0.75 }), M('cabeca', [0.062, 1.62, 1.0], 0.026, [0.058, 1.605, 1.1], 0.022, { par: 1, k: 0.03 }),
            M('queixo', [0.03, 1.46, 0.98], 0.045, [0.018, 1.37, 1.24], 0.03, { par: 1, k: 0.03 }),
            M('rabo1', [0, 1.03, -0.22], 0.155, [0, 1.02, -0.58], 0.105, { ach: 0.85 }), M('rabo2', [0, 1.02, -0.6], 0.103, [0, 1.03, -0.98], 0.068), M('rabo3', [0, 1.03, -0.98], 0.068, [0, 1.05, -1.38], 0.045), M('rabo4', [0, 1.05, -1.38], 0.045, [0, 1.09, -1.9], 0.016),
            M('coxaL', [0.1, 0.98, 0], 0.15, [0.16, 0.7, 0.18], 0.092, { ach: 0.75 }), M('canelaL', [0.165, 0.63, 0.22], 0.075, [0.157, 0.44, 0.03], 0.052), M('canelaL', [0.157, 0.45, 0.04], 0.05, [0.155, 0.32, -0.11], 0.036), M('metaL', [0.155, 0.31, -0.115], 0.038, [0.155, 0.07, 0.01], 0.036),
            M('peL', [0.155, 0.06, 0], 0.036, [0.155, 0.035, 0.2], 0.022, { k: 0.03 }), M('peL', [0.155, 0.06, 0], 0.032, [0.215, 0.035, 0.16], 0.02, { k: 0.03 }), M('peL', [0.155, 0.07, 0], 0.03, [0.105, 0.085, 0.11], 0.02, { k: 0.03 }),
            M('bracoL', [0.12, 1.04, 0.53], 0.058, [0.17, 0.88, 0.58], 0.034, { k: 0.04 }), M('maoL', [0.17, 0.87, 0.59], 0.032, [0.165, 0.84, 0.76], 0.02, { k: 0.03 })],
        pontas: [{ o: 'cabeca', par: 1, olho: 1, r: 0.026, p: [0.076, 1.583, 1.06], d: [0, 1, 0], cor: '#ffc22e' },
            ...[0, 1, 2, 3, 4, 5].map(i => ({ o: 'cabeca', par: 1, r: 0.009, h: 0.034, p: [0.052 - i * 0.003, 1.492 - i * 0.003, 1.13 + i * 0.036], d: [0, -1, -0.15], cor: '#efe6cc' })),
            ...[[0.155, 0.2], [0.215, 0.16]].map(([x, z]) => ({ o: 'peL', r: 0.018, h: 0.08, p: [x, 0.036, z], d: [0, -0.3, 1], cor: '#1a1613' })), { o: 'peL', r: 0.022, h: 0.13, p: [0.105, 0.09, 0.11], d: [0, 0.75, 0.7], cor: '#1a1613' },
            ...[-0.02, 0.012].map(q => ({ o: 'maoL', r: 0.01, h: 0.07, p: [0.165 + q, 0.84, 0.77], d: [0, -0.6, 0.8], cor: '#1a1613' })),
            // crista na cor da skin
            ...Array.from({ length: 15 }, (_, i) => { const t = i / 14, p = [[1.66, 0.9], [1.58, 0.82], [1.48, 0.74], [1.38, 0.66], [1.31, 0.56], [1.28, 0.45], [1.265, 0.34], [1.255, 0.22], [1.24, 0.1], [1.215, -0.03], [1.185, -0.17], [1.16, -0.31], [1.14, -0.46], [1.12, -0.62], [1.105, -0.78]][i]; return { o: ['cabeca', 'pesc2', 'pesc2', 'pesc1', 'peito', 'peito', 'lombo', 'lombo', 'quadril', 'quadril', 'quadril', 'rabo1', 'rabo1', 'rabo2', 'rabo2'][i], r: 0.032, h: 0.13 - t * 0.055, fina: 0.32, p: [0, p[0] - 0.015, p[1]], d: [0, 1, -0.95], cor: 'crista', lados: 7 }; })],
        cores: { body: '#4a9d4e', crest: '#ff6b6b' },
        pintar(c, x, y, z, n, o) {
            const cor = this.cores.body, m = mancha(x, y, z, 7), listra = Math.sin(z * 17 + Math.sin(y * 9) * 1.1);
            tinta(c, shadeColor(cor, -30), shadeColor(cor, -8), lerpColor(cor, '#e6d9b0', 0.72), n, m);
            if (listra > 0.45 && n[1] > -0.1 && z < 0.8) c.multiplyScalar(0.42);
            c.multiplyScalar(0.8 + m * 0.35);
            if (o === 'queixo' && n[1] > 0.5) c.set('#6d1f22');
        }
    },
    gigante: {
        celula: 0.15, liga: 0.5, maciez: 0.4, escama: 9, relevo: 0.012,
        ossos: [['quadril', '', 0, 4.1, -1.2], ['peito', 'quadril', 0, 4.7, 1.2], ['pesc1', 'peito', 0, 5.4, 2.8], ['pesc2', 'pesc1', 0, 6.9, 4.3], ['pesc3', 'pesc2', 0, 8.6, 5.6], ['pesc4', 'pesc3', 0, 10.0, 6.9], ['cabeca', 'pesc4', 0, 10.8, 8.0],
            ['rabo1', 'quadril', 0, 4.0, -2.6], ['rabo2', 'rabo1', 0, 3.5, -4.6], ['rabo3', 'rabo2', 0, 3.0, -6.8], ['coxaL', 'quadril', 0.95, 3.7, -1.3], ['canelaL', 'coxaL', 1.0, 1.9, -1.1], ['ombroL', 'peito', 0.95, 4.2, 1.5], ['anteL', 'ombroL', 1.0, 2.1, 1.6]],
        massas: [M('quadril', [0, 4.1, -1.7], 1.35, [0, 4.1, -0.2], 1.65, { ach: 0.85 }), M('peito', [0, 4.25, 0.4], 1.65, [0, 4.75, 2.0], 1.3, { ach: 0.82 }), M('pesc1', [0, 5.2, 2.5], 1.0, [0, 6.8, 4.2], 0.68), M('pesc2', [0, 6.8, 4.2], 0.68, [0, 8.5, 5.55], 0.52), M('pesc3', [0, 8.5, 5.55], 0.52, [0, 9.95, 6.85], 0.41), M('pesc4', [0, 9.95, 6.85], 0.41, [0, 10.7, 7.9], 0.36),
            M('cabeca', [0, 10.85, 8.0], 0.42, [0, 10.6, 8.8], 0.27, { ach: 0.85 }), M('cabeca', [0, 11.05, 8.15], 0.25, [0, 11.0, 8.4], 0.2), M('rabo1', [0, 4.0, -2.4], 1.05, [0, 3.5, -4.6], 0.62), M('rabo2', [0, 3.5, -4.6], 0.62, [0, 3.0, -6.8], 0.34), M('rabo3', [0, 3.0, -6.8], 0.34, [0, 3.0, -10], 0.07),
            M('coxaL', [0.85, 3.7, -1.3], 0.85, [1.0, 2.0, -1.1], 0.55, { ach: 0.8 }), M('canelaL', [1.0, 2.0, -1.1], 0.52, [1.0, 0.35, -1.2], 0.45), M('ombroL', [0.85, 4.1, 1.5], 0.8, [1.0, 2.2, 1.6], 0.5, { ach: 0.8 }), M('anteL', [1.0, 2.2, 1.6], 0.48, [1.0, 0.35, 1.6], 0.42)],
        pontas: [{ o: 'cabeca', par: 1, olho: 1, r: 0.075, p: [0.33, 10.98, 8.28], d: [0, 1, 0], cor: '#2a1a0c' }],
        pintar(c, x, y, z, n) { const m = mancha(x, y, z, 0.9); tinta(c, '#3c4238', '#6b6d5a', '#a49a7c', n, m); c.multiplyScalar(0.85 + m * 0.5); }
    }
};
// a crista e a pele do raptor seguem a skin comprada na loja
function vestirRaptor() {
    const s = skinShop.find(q => q.id === currentSkin) || skinShop[0], d = BICHOS.raptor;
    if (d.vestido === s.id) return false;
    d.vestido = s.id; d.cores = s.colors; delete B3.raptor;
    d.pontas.forEach(p => { if (p.crista || p.cor === 'crista') { p.crista = 1; p.cor = s.colors.crest; } });
    return true;
}
