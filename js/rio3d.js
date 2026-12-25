/* =========================================================================
   O RIO — cena do trecho 3 da Selva (as regras estão em rio.js)
   Quatro blocos com margem e água, irmãos dos da mata: cada posição da esteira
   mostra um ou outro, conforme sel.rio (onde o rio começa, em metros).
   A água fica à esquerda da trilha (x > 3).
   ========================================================================= */
const RIO_AGUA = -0.3;
const altR = (x, z) => x < 3 ? alt3(x, z) : mix(-1.15 * mapaSuave(3, 5.6, x), alt3(x, z) * 0.7 + 0.3, mapaSuave(14.5, 20, x));
const altBoca = (x, z) => mix(alt3(x, z), altR(x, z), mapaSuave(-BLOCO / 2 + 1, BLOCO * 0.1, z));       // o primeiro bloco desce da mata para a margem

async function rioCena(passo) {
    if (T3.rio) return;
    await passo(89);
    const { cena, kit } = T3, { inst, arvG, cascaM, samG, samM, copaG, copaM, pedraG, pedraM } = kit, P = { grupo: new THREE.Group(), blocos: [] };
    const chaoM = kit.fazChao(2.3, 3.5, 'sul+=smoothstep(.55,.0,abs(abs(vC.x)-1.7)); sul+=smoothstep(.55,.0,abs(vC.x));');
    const chao = f => { const g = new THREE.PlaneGeometry(64, BLOCO, 80, 16).rotateX(-Math.PI / 2), p = g.attributes.position, n = g.attributes.normal, e = 0.1; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), v = new THREE.Vector3(f(x - e, z) - f(x + e, z), 2 * e, f(x, z - e) - f(x, z + e)).normalize(); p.setY(i, f(x, z)); n.setXYZ(i, v.x, v.y, v.z); } return g; };
    P.rioG = chao(altR); P.bocaG = chao(altBoca);

    // água: escura, com ondas, anéis de chuva e o céu refletido no rasante
    const aguaM = new THREE.MeshStandardMaterial({ color: '#0d211f', roughness: 0.16, transparent: true, opacity: 0.93 });
    aguaM.customProgramCacheKey = () => 'rio';
    aguaM.onBeforeCompile = s => {
        s.uniforms.uTempo = uni3.uTempo; s.vertexShader = 'varying vec3 vC;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=position;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; uniform float uTempo;\n' + GLSL_RELEVO)
            .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 float kz=6.28318/${BLOCO.toFixed(1)}, lg=length(vViewPosition); vec2 gq=vC.xz*2.; vec2 ce=floor(gq); float an=sin(length(fract(gq)-.5)*30.-uTempo*10.+fract(sin(dot(ce,vec2(12.9,78.2)))*4375.)*6.);
 float on=sin(vC.z*kz*7.+vC.x*.9+uTempo*1.7)*.5+sin(vC.z*kz*13.-vC.x*2.1+uTempo*2.3)*.3+sin(vC.z*kz*23.+vC.x*3.7-uTempo*2.9)*.2;
 normal=relevoN(-vViewPosition,normal,on*.035+an*.0035*(1.-smoothstep(6.,18.,lg)),faceDirection);`)
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_FOG\n totalEmissiveRadiance+=fogColor*(.12+.75*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.));\n#endif');
    };
    const aguaG = new THREE.PlaneGeometry(19, BLOCO).rotateX(-Math.PI / 2).translate(12.2, RIO_AGUA, 0);
    await passo(90);
    for (let b = 0; b < N_BLOCOS; b++) {
        const G = new THREE.Group(), h = (i, q) => hash(i * 2.47 + q * 15.1 + b * 113.3), zz = (i, q) => (h(i, q) - 0.5) * BLOCO;
        G.chao = new THREE.Mesh(P.rioG, chaoM); G.chao.receiveShadow = true; G.add(G.chao);
        const ag = new THREE.Mesh(aguaG, aguaM); ag.receiveShadow = true; G.add(ag);
        // direita: a mata de sempre. Esquerda: só a outra margem
        const onde = (i, q, perto) => i % 2 ? -(perto + h(i, q) * 16) : 17.5 + h(i, q) * 10;
        G.add(inst(arvG, cascaM, 20, (i, o) => { const x = i < 6 ? -(4.9 + h(i, 1) * 1.7) : onde(i, 1, 7), z = i < 6 ? (i - 2.5) * 5.8 : zz(i, 2); o.position.set(x, altR(x, z) - 0.25, z); o.rotation.y = h(i, 3) * 6.28; o.rotation.z = (h(i, 4) - 0.5) * 0.09; const s = 0.75 + h(i, 5) * 0.85; o.scale.set(s, 0.9 + h(i, 6) * 0.3, s); }, true));
        G.add(inst(samG, samM, 84, (i, o) => { const x = i % 4 === 0 ? 3.2 + h(i, 7) * 0.7 : onde(i, 7, 3.4), z = zz(i, 8); o.position.set(x, altR(x, z) - 0.03, z); o.rotation.y = h(i, 10) * 6.28; o.scale.setScalar((i % 4 ? 0.65 : 0.3) + h(i, 9) * (i % 4 ? 1.05 : 0.35)); }, true));
        G.add(inst(copaG, copaM, 30, (i, o) => { const x = onde(i, 11, 4.4), z = zz(i, 12); o.position.set(x, i < 10 ? 1.6 + altR(x, z) + h(i, 13) : 7.5 + h(i, 13) * 8, z); o.scale.setScalar(i < 10 ? 0.6 + h(i, 14) * 0.4 : 1.2 + h(i, 14) * 1.1); if (i < 10 && x < 0) o.position.x -= 3; o.rotation.y = h(i, 15) * 6.28; }));
        G.add(inst(pedraG, pedraM, 9, (i, o) => { const x = i < 5 ? 3.7 + h(i, 20) * 9 : -(3.9 + h(i, 20) * 7), z = zz(i, 21); o.position.set(x, i < 5 ? -0.65 : altR(x, z), z); o.rotation.y = h(i, 22) * 6; o.scale.setScalar(0.4 + h(i, 23) * 0.7); }, true));
        G.children.forEach(m => { m.frustumCulled = false; }); P.blocos.push(G); P.grupo.add(G);
    }

    // a árvore da armadilha: tronco grosso com copa, que tomba inteira
    P.arv = new THREE.Group(); { const m = new THREE.Mesh(arvG, cascaM); m.scale.set(0.72, 0.5, 0.72); m.castShadow = m.receiveShadow = true; P.arv.add(m); for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(copaG, copaM); c.position.set((hash(i) - 0.5) * 4, 11 + i * 0.9, (hash(i * 3) - 0.5) * 4); c.rotation.y = i; P.arv.add(c); } } P.grupo.add(P.arv);
    P.verde = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1cff5a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); P.grupo.add(P.verde);
    const pingo = telaTex(64, 64, k => { const c = k.createRadialGradient(32, 32, 0, 32, 32, 32); c.addColorStop(0, 'rgba(235,245,250,.9)'); c.addColorStop(0.5, 'rgba(200,220,228,.4)'); c.addColorStop(1, 'rgba(200,220,228,0)'); k.fillStyle = c; k.fillRect(0, 0, 64, 64); });
    P.gotas = Array.from({ length: 26 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: pingo, transparent: true, depthWrite: false, opacity: 0 })); s.v = null; P.grupo.add(s); return s; }); P.prox = 0;
    await passo(91);
    P.espino = criarBicho('espino', uni3); P.grupo.add(P.espino.mesh);
    cena.add(P.grupo); T3.rio = P;
}
// espirro de água em (x, z), relativo ao Dino
function rioEspirra(x, z, f) {
    const P = T3.rio; if (!P) return;
    for (let i = 0, n = f > 1 ? 9 : 2; i < n; i++) { const s = P.gotas[P.prox++ % P.gotas.length], a = Math.random() * 6.28, r = Math.random(); s.v = { x: x + Math.cos(a) * r * f * 0.6, y: RIO_AGUA, d: mu.dist + z + Math.sin(a) * r * f * 0.6, vx: Math.cos(a) * 0.03 * f, vy: 0.05 + 0.07 * Math.sqrt(f) * (0.6 + Math.random()), t: 0, f }; }
}
function rioRender() {
    const P = T3.rio, e = sel.esp; if (!P || !e) return;
    // a mesma esteira, com a peça certa em cada lugar
    T3.blocos.forEach((g, i) => { const R = P.blocos[i], ini = Math.round((mu.dist + g.position.z - BLOCO / 2) / BLOCO) * BLOCO, rio = ini >= sel.rio; g.visible = !rio; R.visible = rio; if (!rio) return; R.position.z = g.position.z; R.chao.geometry = ini === sel.rio ? P.bocaG : P.rioG; sombraPerto(R); });
    const b = P.espino; animarRex(b, e); if (b.mesh.visible) { const nada = e.est === 'nada'; b.mesh.position.y = e.y; b.mesh.rotation.y = nada ? Math.sin(uni3.uTempo.value) * 0.06 : e.est === 'surge' ? -0.5 * clamp(e.x / 5, 0, 1) : b.mesh.rotation.y; b.mesh.rotation.z = e.tomba * 1.25; b.mesh.visible = !(e.est === 'nada' && e.z < -7); }
    const a = e.arv; P.arv.visible = !!a;
    if (a) { const q = a.cai ? Math.min(1, a.cai / 60) : 0, k = q * q * 1.45; P.arv.position.set(a.l * faixa3, 0, a.d - mu.dist); P.arv.rotation.set(e.golpes >= ESP_GOLPES ? -k : 0, 0, e.golpes >= ESP_GOLPES ? 0 : k * (a.l > 0 ? -1 : 1)); }
    const on = e.est === 'isca' && !e.mira && a; if (on) P.verde.position.set(a.l * faixa3, 0.075, -1);
    P.verde.material.opacity += ((on ? 0.34 + Math.sin(animFrame * 0.2) * 0.12 : 0) - P.verde.material.opacity) * 0.25; P.verde.visible = P.verde.material.opacity > 0.01;
    for (const s of P.gotas) { const v = s.v; s.visible = !!v; if (!v) continue; if (!gamePaused) { v.t++; v.x += v.vx; v.y += v.vy; v.vy -= 0.0052; } const k = v.t / (34 + v.f * 8); if (k >= 1) { s.v = null; s.visible = false; continue; } s.position.set(v.x, Math.max(RIO_AGUA, v.y), v.d - mu.dist); s.scale.setScalar((0.35 + k * 1.1) * (0.5 + v.f * 0.55)); s.material.opacity = (1 - k) * 0.55; }
}
