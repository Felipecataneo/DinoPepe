/* =========================================================================
   CÉU PERDIDO — cena e desenho (a lógica está em ceu.js)
   O cânion é montado em pedaços de 40 m, em posição absoluta (x, d); o grupo é
   que anda. Cada pedaço que fica para trás vira o próximo lá na frente. No mar os
   pedaços somem e sobra um disco de água que acompanha o avião.
   Avião em aviao3d.js, pterossauros em ptero3d.js.
   ========================================================================= */
const CE_BLOCO = 40, CE_N = 13, CE_LIN = 16, CE_ARV = 66, CE_PALM = 9;
const CE_U = (() => { const m = [0, 3, 6, 8, 9.5, 10.5, 11.5, 12.2, 12.9, 13.6, 14.4, 15.2, 16, 17, 18.2, 19.5, 21, 22.5, 24, 25.5, 27, 29, 32, 36, 41, 48, 57, 68, 84, 104, 128, 160]; return [...m.slice(1).reverse().map(v => -v), ...m]; })();
const ceS = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ceRu = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, h = y - j, s = f * f * (3 - 2 * f), t = h * h * (3 - 2 * h), q = (a, b) => hash(a * 157.31 + b * 311.7 + 5); return (q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t; };
// altura do terreno: u = distância do meio do cânion, d = metros percorridos
function ceH(u, d) {
    const l = u > 0 ? 9 : 77, tarde = ceS(mu.inicio[1] - 24, mu.inicio[1] + 24, d), a = Math.max(0, Math.abs(u) - ceRu(d * 0.045, l) * 5 * (1 - tarde * 0.5) - ceRu(d * 0.21, l + 3) * 1.5), al = mix(25, 46, tarde) * (0.72 + 0.56 * ceRu(d * 0.017, l + 8)), r = ceRu(u * 0.09, d * 0.09), f = ceRu(u * 0.31 + 9, d * 0.31);
    let h = -4 + ceS(6, 10.6, a) * 5.2 + f * 0.7 * ceS(9, 12, a);
    const deg = 0.42 + 0.26 * ceRu(d * 0.03, l + 20); h += ceS(11, 15.2, a) * al * deg + ceS(18, 23.5, a + r * 3) * al * (1 - deg) + ceS(24, 100, a) * (10 + r * 26) + r * 2.4 * ceS(13, 20, a);
    if (d < CE_BEIRA + 8) {         // o platô da pista e a beira do penhasco
        const b = Math.abs(u), p = CE_PISTA + ceS(9, 40, b) * (9 + r * 12) + f * 0.9 * ceS(6.5, 10, b); h = mix(p, h, ceS(CE_BEIRA - 1.5, CE_BEIRA + 5, d + (f - 0.5) * 3 * ceS(5, 9, b)));
    }
    return h;
}
/* clima de cada trecho */
const CE_CLIMA = [
    { fog: '#e9c79c', dens: 0.0042, topo: '#3f7fc4', base: '#ffd9a4', solC: '#ffd08a', sol: '#ffdca8', solI: 3.7, dir: [0.62, 0.5, 0.52], hemi: '#cfe2f4', chao: '#7a6a44', hemiI: 1.25, contra: '#ffe2c0', contraI: 0.55, nuvem: '#fff1dc', sombra: '#b79f95', cirro: 0.7, torm: 0, p1: '#ffd7a6', p2: '#b98465', agua: '#1d8f86', fundo: '#0b4d55', par: '#6d5138', verde: '#ffffff', mar: 0 },
    { fog: '#5d6f78', dens: 0.0082, topo: '#1f2a33', base: '#71838b', solC: '#1b2226', sol: '#b9cbd8', solI: 1.5, dir: [-0.35, 0.86, 0.36], hemi: '#a9bfcc', chao: '#2d3734', hemiI: 1.75, contra: '#a9c8ff', contraI: 0.7, nuvem: '#8b9aa3', sombra: '#36434c', cirro: 0, torm: 1, p1: '#aeb4b4', p2: '#6c7074', agua: '#2f5a58', fundo: '#122c33', par: '#2c3634', verde: '#8ea39a', mar: 0 },
    { fog: '#f2a877', dens: 0.0021, topo: '#2f4f98', base: '#ffb27c', solC: '#ffb060', sol: '#ffb675', solI: 3.9, dir: [-0.36, 0.2, 0.91], hemi: '#c3b4dc', chao: '#6a5668', hemiI: 1.25, contra: '#bcd0ff', contraI: 0.9, nuvem: '#ffd9bc', sombra: '#9a6f8c', cirro: 1, torm: 0, p1: '#ffd9b4', p2: '#c79a80', agua: '#0f6d86', fundo: '#06344f', par: '#6d5138', verde: '#f6e3c4', mar: 1 }
];

async function ceuCena(passo) {
    if (T3.ce) { ceuVestir(); aviaoVestir(T3.ce.A); return; }
    await passo(89);
    const P = { raiz: new THREE.Group(), anda: new THREE.Group() }, { cena, kit } = T3, { g1, g2, g3, pedraG } = kit, R = P.raiz, G0 = P.anda; R.add(G0); cena.add(R); P.o3 = new THREE.Object3D();
    const cor = c => ({ value: new THREE.Color(c) }), inst = (g, m, n, pai = G0) => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; q.count = 0; pai.add(q); return q; };
    P.U = { uC: { value: 0 }, uD: { value: 0 }, uP1: cor('#fff'), uP2: cor('#fff'), uVerde: cor('#fff') };

    /* --- avião --- */
    const A = P.A = aviaoCriar(); R.add(A); await passo(91);

    /* --- texturas: mata vista de cima e ondulação da água --- */
    const copa = (() => { const T = 256, G = 14, q = T / G; return texturaPx(T, T, (u, v) => { const x = u * T, y = v * T, cx = Math.floor(x / q), cy = Math.floor(y / q); let m = 0, t = 0.4; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = (cx + i + G) % G, b = (cy + j + G) % G, s = a * 13.1 + b * 71.7, r = q * (0.62 + hash(s) * 0.36), dx = (cx + i + 0.2 + hash(s + 5) * 0.6) * q - x, dy = (cy + j + 0.2 + hash(s + 9) * 0.6) * q - y, d = (dx * dx + dy * dy) / (r * r); if (d < 1) { const o = Math.sqrt(1 - d) * (0.6 + hash(s + 3) * 0.5); if (o > m) { m = o; t = hash(s + 17); } } }
        const n = g3(u, v), l = 0.32 + m * 0.75 + (n - 0.5) * 0.5; return [(44 + t * 52) * l, (82 + t * 46) * l, (28 + t * 14) * l, 255 * clamp(m * 0.8 + n * 0.25, 0, 1)]; }); })();
    const ond = (() => { const T = 256, a = fbmT(5, 4, 61), b = fbmT(9, 3, 77), h = (u, v) => { u = (u + 1) % 1; v = (v + 1) % 1; return 1 - Math.abs(a(u, v) - 0.5) * 2 + b(u, v) * 0.6; }, e = 1 / T; return texturaPx(T, T, (u, v) => { const c = h(u, v); return [128 + (h(u - e, v) - h(u + e, v)) * 700, 128 + (h(u, v - e) - h(u, v + e)) * 700, 255 * clamp(g2(u, v) * 1.5 - 0.25, 0, 1), 255 * clamp(c - 0.6, 0, 1)]; }, false); })();
    P.copaT = copa;

    /* --- pedra em camadas, com mata no que é plano --- */
    const rocha = (tipo) => { const m = new THREE.MeshStandardMaterial({ map: kit.pedraM.map, roughness: 0.93 }); m.customProgramCacheKey = () => 'ceurocha' + tipo; m.onBeforeCompile = s => {
        Object.assign(s.uniforms, P.U, { tMata: { value: copa }, uMolhado: uni3.uMolhado }); s.vertexShader = 'varying vec3 vP,vNo;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP=position; vNo=normal;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP,vNo; uniform sampler2D tMata; uniform vec3 uP1,uP2,uVerde; uniform float uMolhado;\n' + GLSL_RELEVO).replace('#include <map_fragment>', `vec3 nO=normalize(vNo), w=pow(abs(nO),vec3(4.)); w/=w.x+w.y+w.z; float lj=length(vViewPosition);
 vec4 ro=texture2D(map,vP.zy/vec2(11.,7.))*w.x+texture2D(map,vP.xy/vec2(11.,7.))*w.z+texture2D(map,vP.xz/9.)*w.y; vec4 gr=texture2D(map,vP.xz/61.+vP.y/47.);
 // camadas de rocha, tortas, cada uma de um tom; as mais moles recuam e escurecem
 float ca=vP.y*.62+sin(vP.x*.05+vP.z*.037)*1.6+(gr.a-.5)*3.2+(ro.a-.5)*1.1, fx=fract(ca), id=floor(ca), tom=fract(sin(id*12.98)*437.5), junta=mix(1.,smoothstep(0.,.3,fx)*(1.-smoothstep(.72,1.,fx)),1.-smoothstep(60.,200.,lj));
 vec3 pe=ro.rgb*1.75*mix(uP1,uP2,tom)*(.72+.28*junta)*(.8+gr.a*.4); pe*=1.-uMolhado*.35;
 // riscos escuros de água e musgo escorrendo
 float ri=texture2D(map,vec2(vP.x+vP.z,vP.y*.06)/7.).a; pe=mix(pe,pe*vec3(.42,.46,.36),smoothstep(.5,.72,ri)*(1.-w.y)*.75);
 vec4 ma=texture2D(tMata,vP.xz/24.), mb=texture2D(tMata,vP.zx/7.+.3); float pl=smoothstep(.46,.74,nO.y+(ro.a-.5)*.55+(gr.a-.5)*.5), cip=(1.-w.y)*smoothstep(.56,.7,gr.a*.55+ri*.5)*.85;
 float ve=max(pl,cip)*smoothstep(.9,2.6,vP.y+(ro.a-.5)*2.); vec3 mt=mix(ma.rgb*(.55+mb.a*.9),mb.rgb*.8,cip*(1.-pl))*uVerde*(.75+gr.a*.6);
 diffuseColor.rgb=mix(pe,mt,ve); float hR=mix(ro.a*.26+(gr.a+junta*.25)*.12,ma.a*.3*smoothstep(10.,40.,lj)+mb.a*.05,ve);
 // faixa molhada na linha d'água e praia de seixos
 float mo=1.-smoothstep(.5,1.7,vP.y+(ro.a-.5)*.9); diffuseColor.rgb=mix(diffuseColor.rgb,mix(pe*.5,vec3(.42,.34,.23)*(.5+ro.a),smoothstep(.5,.9,nO.y)),mo);
 ${tipo === 'chao' ? `{ float b=abs(vP.x)+(ro.a-.5)*2.2+(ma.a-.5), ps=(1.-smoothstep(4.4,6.2,b))*(1.-smoothstep(97.,100.,vP.z)); float su=smoothstep(.34,.0,abs(abs(vP.x)-.86))+smoothstep(.2,.0,abs(vP.x))*.7; vec3 te=vec3(.46,.29,.16)*(.6+ro.a*.8)*(1.-su*.25); float ca2=(1.-smoothstep(9.,13.,b))*(1.-smoothstep(98.,101.,vP.z)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.36,.12)*(.5+mb.a*.8)*uVerde,ca2); diffuseColor.rgb=mix(diffuseColor.rgb,te,ps); hR=mix(hR,ro.a*.12-su*.03,ps); }` : ''}`)
            .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(mix(.95,.5,mo),.55,uMolhado*.6*(1.-ve));').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=relevoN(-vViewPosition,normal,hR*(1.-smoothstep(25.,120.,lj)),faceDirection);');
    }; return m; };
    const chaoM = rocha('chao'), pedM = rocha('peca'); P.pedM = pedM;

    /* --- água: reflete o céu, o sol e as paredes do cânion --- */
    P.W = { ond: { value: ond }, t: uni3.uTempo, uC: P.U.uC, uD: P.U.uD, agua: cor('#fff'), fundo: cor('#fff'), base: cor('#fff'), topo: cor('#fff'), solC: cor('#fff'), dir: { value: new THREE.Vector3(0, 1, 0) }, fog: cor('#fff'), dens: { value: 0 }, par: cor('#fff'), mar: { value: 0 }, luz: { value: 1 }, chuva: uni3.uMolhado, sq: { value: [0, 0, 1, 0] } };
    const aguaM = P.aguaM = new THREE.ShaderMaterial({ uniforms: P.W, vertexShader: 'attribute vec2 pl; varying vec3 vW; varying vec2 vL; uniform float uC,uD; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vL=pl; gl_Position=projectionMatrix*viewMatrix*w; }',
        fragmentShader: `varying vec3 vW; varying vec2 vL; uniform sampler2D ond; uniform float t,uC,uD,dens,mar,luz,chuva; uniform vec3 agua,fundo,base,topo,solC,dir,fog,par; uniform vec4 sq;
 void main(){ vec2 q=vW.xz+vec2(uC,uD); vec3 V=cameraPosition-vW; float l=length(V); V/=l; float corre=mix(1.,.25,mar);
 vec4 a=texture2D(ond,q*.031+vec2(.006,-.05*corre)*t), b=texture2D(ond,q*.09+vec2(-.02,-.09*corre)*t), c=texture2D(ond,q*.27+vec2(.03,-.16*corre)*t), e=texture2D(ond,q*.0063+vec2(.003,.002)*t);
 vec2 n=(a.xy-.5)*.75+(b.xy-.5)*.6+(c.xy-.5)*.4*(1.-smoothstep(30.,120.,l))+(e.xy-.5)*.5*mar; n*=mix(.5,.62,mar)/(1.+l*.006);
 vec2 cg=fract(q*1.7)-.5, ci=floor(q*1.7); float ch=fract(sin(dot(ci,vec2(12.98,78.2)))*4375.5), on=fract(t*1.6+ch*7.), rg=length(cg)-on*.45; n+=chuva*normalize(cg+1e-4)*sin(rg*60.)*smoothstep(.09,.0,abs(rg))*(1.-on)*.8*(1.-smoothstep(14.,45.,l)); vec3 N=normalize(vec3(n.x,1.,n.y)); float F=.03+.97*pow(1.-max(dot(N,V),0.),5.); F=min(F,.86); vec3 Rr=reflect(-V,N); Rr.y=abs(Rr.y)+.015;
 float s=max(dot(normalize(Rr),dir),0.); vec3 ceu=mix(base,topo,smoothstep(.02,.6,Rr.y))+solC*(pow(s,420.)*9.+pow(s,60.)*.8+pow(s,9.)*.22)*(1.-chuva);
 // parede do cânion na direção do reflexo
 float lado=16.-sign(Rr.x)*vL.y, pr=(1.-mar)*smoothstep(1.25,.8,Rr.y/max(.001,abs(Rr.x))*lado/30.); ceu=mix(ceu,par*(.65+.7*texture2D(ond,vec2(q.y*.02+Rr.z,.3)).b),pr);
 float raso=exp(-max(vL.x,0.)*.42); vec3 cr=mix(fundo,agua,raso*.85+a.w*.25)*luz; vec3 col=mix(cr,ceu,F); col+=agua*luz*pow(max(0.,dot(V,-dir)*.5+.5),3.)*b.w*.35;
 // espuma: na margem, nas corredeiras e nas cristas do mar
 float ru=b.b*.6+c.b*.6, es=smoothstep(.95,.1,vL.x+ru*.9)*(1.-mar)+smoothstep(.86,1.,a.w*.7+b.w*.5)*smoothstep(.55,.8,ru)*mix(.35,.75,mar)*(1.-smoothstep(120.,300.,l));
 // sombra do avião e do gigante
 float so=1.-sq.w*smoothstep(1.,.55,length((vW.xz-sq.xy)/vec2(sq.z,sq.z*.42))); col=mix(col,vec3(luz)*.92,clamp(es,0.,.9)); col*=so;
 float f=1.-exp(-dens*dens*l*l); gl_FragColor=vec4(mix(col,fog,f),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }` });
    { const V = [], L = [], I = [], S = 56, Q = 26; for (let i = 0; i <= Q; i++) for (let j = 0; j < S; j++) { const r = 860 * Math.pow(i / Q, 3) + i * 0.5, g = j / S * 6.2832; V.push(Math.cos(g) * r, 0, Math.sin(g) * r); L.push(20, 0); } for (let i = 0; i < Q; i++) for (let j = 0; j < S; j++) { const a = i * S + j, b = i * S + (j + 1) % S; I.push(a, b, a + S, b, b + S, a + S); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('pl', new THREE.Float32BufferAttribute(L, 2)); g.setIndex(I); P.mar = new THREE.Mesh(g, aguaM); P.mar.frustumCulled = false; R.add(P.mar); }

    /* --- pedaços do cânion: terreno, água e cachoeira --- */
    P.blocos = Array.from({ length: CE_N }, (_, i) => {
        const nu = CE_U.length, g = new THREE.BufferGeometry(), I = [], n = nu * (CE_LIN + 1); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
        for (let a = 0; a < CE_LIN; a++) for (let b = 0; b < nu - 1; b++) { const k = a * nu + b; I.push(k, k + nu, k + 1, k + 1, k + nu, k + nu + 1); } g.setIndex(I);
        const m = new THREE.Mesh(g, chaoM); m.receiveShadow = true; m.frustumCulled = false; G0.add(m);
        const ag = new THREE.BufferGeometry(), na = 27, K = []; ag.setAttribute('position', new THREE.BufferAttribute(new Float32Array(na * 9 * 3), 3)); ag.setAttribute('pl', new THREE.BufferAttribute(new Float32Array(na * 9 * 2), 2)); for (let a = 0; a < 8; a++) for (let b = 0; b < na - 1; b++) { const k = a * na + b; K.push(k, k + na, k + 1, k + 1, k + na, k + na + 1); } ag.setIndex(K);
        const w = new THREE.Mesh(ag, aguaM); w.frustumCulled = false; G0.add(w);
        const cg = new THREE.PlaneGeometry(1, 1, 4, 26), c = new THREE.Mesh(cg, P.quedaM || (P.quedaM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ond: { value: ond }, t: uni3.uTempo, cor: cor('#fff'), fog: P.W.fog, dens: P.W.dens }, vertexShader: 'varying vec2 vU; varying float vZ; void main(){ vU=uv; vec4 q=modelViewMatrix*vec4(position,1.); vZ=-q.z; gl_Position=projectionMatrix*q; }', fragmentShader: 'varying vec2 vU; varying float vZ; uniform sampler2D ond; uniform float t,dens; uniform vec3 cor,fog; void main(){ float a=texture2D(ond,vec2(vU.x*.42,vU.y*.035+t*.42)).b, b=texture2D(ond,vec2(vU.x*1.1+.3,vU.y*.08+t*.75)).b; float bo=smoothstep(.0,.28,vU.x)*smoothstep(1.,.72,vU.x); float k=clamp((a*.8+b*.7-.25)*1.5,0.,1.)*bo; float f=1.-exp(-dens*dens*vZ*vZ); gl_FragColor=vec4(mix(cor*(.7+b*.5),fog,f),k*.95);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }))); c.frustumCulled = false; c.visible = false; c.renderOrder = 1; G0.add(c);
        return { m, w, c, n: null, i };
    });

    /* --- árvores: copas em gomos e palmeiras de margem --- */
    { const gomo = (r, x, y, z, s, fino = 1) => { const g = new THREE.IcosahedronGeometry(r, fino), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = 0.86 + 0.34 * hash(Math.round(a * 50) * 1.7 + Math.round(b * 50) * 3.1 + Math.round(c * 50) * 7.3 + s); p.setXYZ(i, a * k + x, Math.max(b, -r * 0.45) * k * 0.72 + y, c * k + z); } suavizar(g); return g; };
      const cg = fundir([gomo(0.92, 0, 0.3, 0, 1), gomo(0.62, 0.66, 0.02, 0.3, 5)]);
      const cm = P.copaM = new THREE.MeshStandardMaterial({ map: copa, roughness: 0.9 }); cm.customProgramCacheKey = () => 'ceucopa'; cm.onBeforeCompile = s => { s.uniforms.uTempo = uni3.uTempo; s.uniforms.uVerde = P.U.uVerde; s.vertexShader = 'varying vec3 vP; varying float vA; uniform float uTempo;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vA=position.y; vP=(instanceMatrix*vec4(position,1.)).xyz; transformed.xz+=sin(uTempo*1.7+instanceMatrix[3].x+instanceMatrix[3].z)*.03*position.y;');
          s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying float vA; uniform vec3 uVerde;\n' + GLSL_RELEVO).replace('#include <map_fragment>', ' vec4 f1=texture2D(map,(vP.xz+vP.y*.6)/3.6), f2=texture2D(map,(vP.zy+vP.x*.4)/2.2); float hR=f1.a*.6+f2.a*.5; diffuseColor.rgb=mix(f1.rgb,f2.rgb,.4)*uVerde*(.8+.75*smoothstep(-.3,.9,vA))*(.55+hR*.65);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=relevoN(-vViewPosition,normal,hR*.2*(1.-smoothstep(20.,80.,length(vViewPosition))),faceDirection);'); };
      P.arv = inst(cg, cm, CE_N * CE_ARV);
      // copa simples para o que está longe: a conta de triângulos cai para um quarto
      P.arvL = inst(fundir([gomo(1, 0, 0.3, 0, 1, 0), gomo(0.7, 0.66, 0.02, 0.3, 5, 0)]), cm, CE_N * CE_ARV); P.arvM = new Float32Array(CE_N * CE_ARV * 16);
      // nas peças soltas a mesma copa, sem ser repetida em lote
      P.moitaG = cg; P.moitaM = new THREE.MeshStandardMaterial({ map: copa, color: '#cfd8b8', roughness: 0.9 }); P.arv.count = CE_N * CE_ARV; const fg = kit.copaG.clone(); fg.scale(0.47, 0.42, 0.47).translate(0.15, 0.34, 0); P.folG = fg; P.fol = inst(fg, kit.copaM, CE_N * CE_ARV); P.fol.count = CE_N * CE_ARV;
      const tr = new THREE.CylinderGeometry(0.1, 0.17, 5, 6, 5).translate(0, 2.5, 0), p = tr.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + Math.pow(p.getY(i) / 5, 2) * 0.9); tr.computeVertexNormals();
      P.pTr = inst(tr, kit.cascaM, CE_N * CE_PALM); const co = kit.samG.clone(); co.scale(1.5, 1.05, 1.5).translate(0.9, 4.85, 0); P.pCo = inst(co, kit.samM, CE_N * CE_PALM); P.pTr.count = P.pCo.count = CE_N * CE_PALM; }
    await passo(93);

    /* --- agulhas, arcos e ponte de corda --- */
    // coluna de pedra: gomos de camadas, cintura fina na linha d'água; y0..y1 corta a peça em duas (o alto pode cair)
    const eixoC = (s, y) => [Math.sin(y * 0.13 + s * 2) * 0.55 + (hash(s) - 0.5) * y * 0.05, Math.cos(y * 0.11 + s * 3) * 0.4];
    const coluna = (s, alto, raio, y0, y1) => { const na = 34, nv = Math.round((y1 - y0) / 0.5), g = avMalha(nv, na, (i, j) => { const y = y0 + (y1 - y0) * i, a = j * 6.2832, cx = Math.cos(a), cz = Math.sin(a), [ex, ez] = eixoC(s, y), t = clamp(y / alto, 0, 1);
        const largo = 0.95 + 0.5 * Math.exp(-Math.max(0, y) * 0.32) + 0.55 * ceS(0.55, 0.82, t) * (0.4 + hash(s * 3)) + (ceRu(y * 0.23 + s * 11, 3) - 0.5) * 0.5, aresta = 0.8 + 0.5 * ceRu(cx * 1.5 + s * 9 + 20, cz * 1.5 + y * 0.07 + 20) + 0.28 * (ceRu(cx * 3.6 + 40, cz * 3.6 + y * 0.5 + s * 5) - 0.5), deg = (ceRu(s * 7, y * 1.15) - 0.5) * 0.3 + (y > 0.3 && y < 1.6 ? -0.22 : 0);
        const topo = y1 >= alto ? Math.sqrt(clamp((alto - y) / 1.6, 0, 1)) : 1, r = raio * Math.max(0.02, largo * aresta + deg) * (y > alto - 1.6 ? topo : 1); return [ex + cx * r, y, ez + cz * r * 0.92]; }, null, true); g.computeVertexNormals(); return g; };
    const costura = g => { suavizar(g); return g; };
    const pedra = g => { const m = new THREE.Mesh(costura(g), pedM); m.castShadow = m.receiveShadow = true; return m; };
    // ninho com ovos, no alto das pedras do Ninhal
    const ninhoG = fundir(Array.from({ length: 46 }, (_, i) => { const a = i / 46 * 6.2832 * 3, r = 1.1 + hash(i) * 0.35, b = a + 1.1 + hash(i * 3) * 0.6; return tuboG(0.035 + hash(i * 7) * 0.03, [Math.cos(a) * r, hash(i * 5) * 0.45, Math.sin(a) * r], [Math.cos(b) * r, 0.1 + hash(i * 9) * 0.5, Math.sin(b) * r], 4); })), ovoG = fundir([[0.2, 0.1], [-0.3, 0.22], [0.02, -0.36]].map(([x, z], i) => new THREE.IcosahedronGeometry(0.27, 2).scale(0.85, 1.2, 0.85).rotateZ(i - 1).translate(x, 0.32, z))), ovoM = new THREE.MeshStandardMaterial({ color: '#e9dfc4', roughness: 0.6 });
    const colG = [0, 1, 2].map(s => costura(coluna(s, 23 + s * 2.5, 1.55, -4, 23 + s * 2.5)));
    P.faz = {
        a: i => { const g = new THREE.Group(), n = i % 3, alto = 23 + n * 2.5, [ex, ez] = eixoC(n, alto - 1), m = new THREE.Mesh(colG[n], pedM); m.receiveShadow = true; g.add(m); g.ninho = new THREE.Group(); g.ninho.add(new THREE.Mesh(ninhoG, kit.cascaM), new THREE.Mesh(ovoG, ovoM)); g.ninho.position.set(ex, alto - 0.5, ez); g.add(g.ninho);
            // no alto, uma mata pequena; nas saliências, moitas penduradas
            g.moita = new THREE.Group(); const po = (G, mt, x, y, z, s, r) => { const c = new THREE.Mesh(G, mt); c.position.set(x, y, z); c.scale.setScalar(s); c.rotation.y = r; g.moita.add(c); };
            for (let q = 0; q < 3; q++) { const x = ex + (hash(q * 3 + i) - 0.5) * 2, z = ez + (hash(q * 7 + i) - 0.5) * 1.6, s = 1 + hash(q + i) * 0.7; po(P.moitaG, P.moitaM, x, alto - 0.2 + q * 0.3, z, s, q * 2); po(P.folG, kit.copaM, x, alto - 0.2 + q * 0.3, z, s, q * 2); } for (let q = 0; q < 4; q++) { const y = 5 + hash(q * 5 + i) * (alto - 8), a = hash(q * 9 + i) * 6.28, [x, z] = eixoC(n, y); po(P.folG, kit.copaM, x + Math.cos(a) * 1.6, y, z + Math.sin(a) * 1.5, 0.55 + hash(q) * 0.4, a); } g.add(g.moita); return g; },
        // arco: tubo de pedra em volta de um buraco oval; por fora ele alcança as paredes
        r: i => { const mar = i % 2, g = avMalha(96, 24, (u, v) => { const a = u * 6.2832, b = v * 6.2832, cx = Math.cos(a), cy = Math.sin(a), n = ceRu(cx * 2.4 + 30 + i, cy * 2.4 + Math.sin(b) * 1.2 + 30) - 0.5, ri = 1 + n * 0.16 + (ceRu(cx * 6 + 40, cy * 6 + 40) - 0.5) * 0.07, fora = mar ? [5.2 + n * 3 + Math.max(0, -cy) * 3, 4.4 + n * 2.6] : [15 + n * 3, 6.4 + n * 5 + Math.abs(cx) * 5], k = (1 - Math.cos(b)) / 2, y = cy * (7.0 * ri + fora[1] * k), cam = (hash(Math.floor(y * 0.62 + 40) * 3.7 + i) - 0.5) * 0.5; return [cx * (7.2 * ri + fora[0] * k), y, Math.sin(b) * (mar ? 2.1 : 2.9) * (1 + n * 0.9 + cam * 0.5) + (ceRu(cx * 5 + 9, cy * 5 + 9) - 0.5) * 1.2 * Math.sin(b * 0.5)]; }, null, true), G = new THREE.Group(); G.add(pedra(g)); for (let q = 0; q < 7; q++) { const a = 0.5 + q / 6 * 2.14, c = new THREE.Mesh(kit.cipoG, kit.cipoM); c.position.set(Math.cos(a) * 7.4, Math.sin(a) * 7.2, (hash(q) - 0.5) * 2); c.scale.set(1.3, 0.25 + hash(q * 3) * 0.35, 1.3); G.add(c); } G.mar = mar; return G; },
        p: () => { const g = new THREE.Group(), L = 17, f = x => Math.pow(x / L, 2) * 1.5 - 0.35, tab = [], cor2 = []; for (let i = -40; i <= 40; i++) { if (hash(i * 3.3) < 0.07) continue; const x = i * 0.42; tab.push(new THREE.BoxGeometry(0.3, 0.07, 1.5).rotateZ(Math.atan(x * 3 / L / L) + (hash(i) - 0.5) * 0.12).rotateY((hash(i * 5) - 0.5) * 0.12).translate(x, f(x), 0)); }
            for (const z of [-0.8, 0.8]) for (let i = -17; i < 17; i++) { cor2.push(tuboG(0.05, [i, f(i) + 0.95, z], [i + 1, f(i + 1) + 0.95, z], 5), tuboG(0.05, [i, f(i) - 0.05, z], [i + 1, f(i + 1) - 0.05, z], 5)); if (i % 2) cor2.push(tuboG(0.028, [i, f(i), z], [i + 0.4, f(i) + 0.95, z], 4)); }
            const a = new THREE.Mesh(fundir(tab), kit.cascaM), b = new THREE.Mesh(fundir(cor2), new THREE.MeshStandardMaterial({ color: '#c9a56a', roughness: 0.95 })); a.castShadow = b.castShadow = true; g.add(a, b); for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(kit.samG, kit.samM); c.rotation.x = Math.PI; c.scale.setScalar(0.7); c.position.set((i - 2.5) * 4.6, f((i - 2.5) * 4.6), 0.4); g.add(c); } return g; }
    };
    P.pecas = {}; for (const [k, n] of [['a', 10], ['r', 6], ['p', 3]]) P.pecas[k] = Array.from({ length: n }, (_, i) => { const m = P.faz[k](i); m.visible = false; G0.add(m); return m; });
    // o rochedo do looping: a metade de cima quebra e cai
    { const g = new THREE.Group(); P.pe = pedra(coluna(7, 25, 2.5, -4, 5.2)); P.alto = new THREE.Group(); const m = pedra(coluna(7, 25, 2.5, 5.0, 25).translate(0, -5, 0)); P.alto.add(m); P.alto.position.y = 5; g.add(P.pe, P.alto); g.visible = false; G0.add(g); P.rochedo = g; }
    P.ent = inst(pedraG, pedM, 60, R); P.entL = [];
    await passo(94);

    /* --- âmbar --- */
    P.amb = inst(new THREE.IcosahedronGeometry(0.4, 1), new THREE.MeshStandardMaterial({ color: '#ffab2e', emissive: '#ff7a00', emissiveIntensity: 0.85, roughness: 0.1 }), 46);
    P.ambB = inst(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: A.brilhoT, color: '#ffa13a', transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 46);

    /* --- bichos --- */
    P.pt = Array.from({ length: 7 }, () => { const b = criarPtero('ptero'); b.mesh.visible = false; b.mesh.castShadow = b.memb.castShadow = false;          /* na tempestade a sombra deles não aparece */ R.add(b.mesh); return b; }); await passo(95);
    P.qz = criarPtero('quetz'); P.qz.mesh.visible = false; P.qz.mesh.scale.setScalar(1.3); R.add(P.qz.mesh);
    // bandos ao longe: quatro triângulos cada
    { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.5, 0, 0, -0.35, 1.1, 0, 0.1, 2.3, 0, -0.5, 0, 0, 0.5, 0, 0, -0.35, -1.1, 0, 0.1, -2.3, 0, -0.5, 0, 0, 1.1, 0.1, 0, 0.4, -0.1, 0, 0.4], 3)); g.setIndex([0, 2, 1, 2, 3, 1, 4, 5, 6, 6, 5, 7, 8, 9, 10]); g.computeVertexNormals();
      const m = P.aveM = new THREE.MeshBasicMaterial({ color: '#4a3a33', side: THREE.DoubleSide }); m.customProgramCacheKey = () => 'aves'; m.onBeforeCompile = s => { s.uniforms.uTempo = uni3.uTempo; s.vertexShader = 'uniform float uTempo;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n { float f=uTempo*(5.+fract(instanceMatrix[3].x*.37)*2.)+instanceMatrix[3].x*3.; transformed.y+=abs(position.x)*(.12+.5*sin(f-abs(position.x)*.5)); }'); }; P.aves = inst(g, m, 34, R); }

    /* --- nuvens: rolos pintados com luz de cima, sempre de frente para a câmera --- */
    const fofo = telaTex(512, 512, k => { for (let v = 0; v < 4; v++) { const X = (v % 2) * 256 + 128, Y = (v >> 1) * 256 + 128; const B = Array.from({ length: 62 }, (_, i) => { const h = q => hash(i * 3.1 + q * 17.7 + v * 91), a = h(1) * 6.2832, r = Math.sqrt(h(2)); return [X + Math.cos(a) * r * 74, Y + 22 + Math.sin(a) * r * (Math.sin(a) > 0 ? 26 : 62), 15 + h(3) * 25 * (1.2 - r * 0.6)]; }).sort((a, b) => b[1] - a[1]);
        for (const [x, y, r] of B) { const s = clamp((y - Y + 60) / 110, 0, 1), c = Math.round(255 - s * 118), g = k.createRadialGradient(x - r * 0.25, y - r * 0.35, 0, x, y, r); g.addColorStop(0, `rgba(${c},${c},${c},.62)`); g.addColorStop(0.55, `rgba(${c - 14},${c - 14},${c - 14},.3)`); g.addColorStop(1, `rgba(${c - 26},${c - 26},${c - 26},0)`); k.fillStyle = g; k.fillRect(x - r, y - r, r * 2, r * 2); } } });
    P.N = { cl: cor('#fff'), es: cor('#fff'), fogC: P.W.fog, dens: P.W.dens, raio: { value: 0 } };
    { const m = new THREE.MeshBasicMaterial({ map: fofo, transparent: true, depthWrite: false, fog: false }); m.customProgramCacheKey = () => 'nuvens'; m.onBeforeCompile = s => { Object.assign(s.uniforms, P.N); s.vertexShader = 'varying float vZ;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n { float v=floor(instanceColor.b*4.); vMapUv=(uv*.98+.01)*.5+vec2(mod(v,2.),floor(v*.5))*.5; }').replace('#include <project_vertex>', '#include <project_vertex>\n vZ=-mvPosition.z;');
        // r = brilho, g = opacidade, b = qual desenho; some ao encostar na câmera
        s.fragmentShader = 'varying float vZ; uniform vec3 cl,es,fogC; uniform float dens,raio;\n' + s.fragmentShader.replace('#include <color_fragment>', ' float som=diffuseColor.r/max(.02,1.); diffuseColor.rgb=mix(es,cl,smoothstep(.22,.92,som))*vColor.r+raio*vec3(.5,.6,.75)*som; diffuseColor.a*=vColor.g*smoothstep(2.,14.,vZ); float fN=1.-exp(-dens*dens*vZ*vZ*.55); diffuseColor.rgb=mix(diffuseColor.rgb,fogC,fN);'); };
      P.nuv = inst(new THREE.PlaneGeometry(1, 1), m, 110, R); P.nuv.renderOrder = 3; P.nuv.setColorAt(0, new THREE.Color(1, 1, 1)); P.nuvL = []; }

    /* --- céu próprio: sol, cirros e o teto da tempestade --- */
    P.C = { ond: { value: ond }, t: uni3.uTempo, topo: P.W.topo, base: P.W.base, solC: P.W.solC, dir: P.W.dir, cirro: { value: 0 }, torm: { value: 0 }, raio: P.N.raio, fogC: P.W.fog, branco: { value: 0 }, nuC: P.N.cl };
    P.ceu = new THREE.Mesh(new THREE.IcosahedronGeometry(820, 4), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: P.C, vertexShader: 'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec3 v; uniform sampler2D ond; uniform float t,cirro,torm,raio,branco; uniform vec3 topo,base,solC,dir,fogC,nuC; void main(){ vec3 d=normalize(v); float y=max(d.y,0.), s=max(dot(d,dir),0.); vec3 c=mix(base,topo,pow(smoothstep(0.,.62,y),.7)); c=mix(c,fogC,exp(-y*16.)*.8);
 c+=solC*(pow(s,5.)*.22+pow(s,40.)*.5+pow(s,420.)*3.+smoothstep(.99965,.9998,s)*14.)*(1.-torm);
 vec2 p=d.xz/(y+.16); float a=texture2D(ond,p*.05+t*.0006).b, b=texture2D(ond,vec2(p.x*.32+p.y*.1,p.y*.07)+t*.0011).b, e=texture2D(ond,p*.13-t*.0016).b;
 float ci=smoothstep(.62,1.1,a*.75+b*.65)*smoothstep(.02,.25,y)*cirro; c=mix(c,nuC*1.05+solC*pow(s,8.)*.7,ci*.7);
 float te=a*.65+e*.45; c=mix(c,mix(topo*.75,base*1.05,smoothstep(.3,.85,te)),torm*smoothstep(.0,.2,y)); c+=torm*raio*vec3(.55,.65,.8)*smoothstep(.35,.9,te);
 gl_FragColor=vec4(mix(c,fogC,branco),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }` })); P.ceu.renderOrder = -6; P.ceu.frustumCulled = false; R.add(P.ceu);
    // serras de topo chato no horizonte (tepuis) e, no mar, a ilha que ficou para trás
    const silhueta = (W, H, f) => { const T = texturaPx(W, H, f); T.generateMipmaps = false; T.minFilter = THREE.LinearFilter; T.needsUpdate = true; return T; };
    { const per = (a, n, s) => { const x = a * n, i = Math.floor(x), f = x - i, h = q => hash((q % n) * 7.3 + s); return h(i) + (h(i + 1) - h(i)) * ceS(0.32, 0.5, f); };
      const T = silhueta(1024, 256, (u, v) => { let o = [220, 215, 205, 0]; for (const [n, s, b0, al, cl] of [[14, 3, 0.36, 0.5, 0.5], [22, 8, 0.2, 0.42, 1]]) { const h = b0 + al * Math.pow(per(u, n, s), 1.4) + (g3(u * 4 % 1, s * 0.1) - 0.5) * 0.05; if (v > h) continue; const fu = h - v, r = g3(u * 9 % 1, v * 0.7), topoV = fu < 0.028 + r * 0.03, l = 0.72 + (g2(u * 6 % 1, v * 0.25) - 0.5) * 0.9 - fu * 0.4, nv = clamp(1 - v / 0.4, 0, 1) * 0.6 + (1 - cl) * 0.55, c = topoV ? [104, 122, 74] : [172 * l, 128 * l, 100 * l]; o = [mix(c[0], 226, nv), mix(c[1], 206, nv), mix(c[2], 186, nv), 255 * clamp(v / 0.14, 0, 1)]; } return o; });
      T.repeat.set(2, 0.985); P.serraM = new THREE.MeshBasicMaterial({ map: T, transparent: true, depthWrite: false, fog: false, side: THREE.BackSide }); P.serra = new THREE.Mesh(new THREE.CylinderGeometry(780, 780, 210, 64, 1, true), P.serraM); P.serra.renderOrder = -5; P.serra.frustumCulled = false; R.add(P.serra);
      const I = silhueta(1024, 256, (u, v) => {
          const x = u - 0.42, ax = Math.abs(x), r1 = g2(u * 2 % 1, 0.3), r2 = g3(u * 4 % 1, 0.7), vul = ax < 0.022 ? 0.74 - (0.022 - ax) * 2.2 : 0.75 * Math.exp(-Math.pow((ax - 0.022) * 5.2, 0.9)), pico = 0.5 * Math.pow(Math.max(0, 1 - Math.abs(u - 0.75) * 7.5), 1.25) * (0.8 + r1 * 0.4), mt = 0.15 * Math.sqrt(Math.max(0, Math.sin(u * 3.1416))) + (r1 - 0.5) * 0.12, h = Math.max(vul + (r2 - 0.5) * 0.03, pico + (r2 - 0.5) * 0.05, mt + (r2 - 0.5) * 0.02) * ceS(0, 0.1, u) * ceS(1, 0.9, u);
          if (v > h || h < 0.01) return [190, 140, 130, 0];
          // sulcos que descem do cume, com um lado no sol e outro na sombra
          const n0 = g2(u * 3 % 1, v * 1.5 % 1), noPico = pico > vul, cx0 = noPico ? u - 0.75 : x, cy0 = (noPico ? 0.55 : 0.8) - v, an = Math.atan2(cx0 * 3.2, cy0 + 0.05), e = 0.012, su = q => g2(((q * 1.3 + 1 + (n0 - 0.5) * 0.22) % 1 + 1) % 1, 0.2 + v * 0.6), gu = (su(an + e) - su(an - e)) * 6, l = clamp(0.62 + gu * 0.5 + (g3(u * 8 % 1, v * 2 % 1) - 0.5) * 0.4, 0.25, 1.15), n = g2(u * 5 % 1, v), mata = 1 - ceS(0.12, 0.3, v + (n - 0.5) * 0.2), neve = noPico && v > 0.3 + (n - 0.5) * 0.2, lava = !noPico && v > 0.3 && Math.abs(an - 0.12 - (su(v * 3) - 0.5) * 0.35) < 0.018 + (0.75 - v) * 0.02 && v < 0.7;
          const c = neve ? [250 * l, 226 * l, 216 * l] : [mix(122, 74, mata) * l, mix(82, 90, mata) * l, mix(76, 62, mata) * l], nv = 0.36 + (1 - ceS(0, 0.34, v)) * 0.42; return lava ? [255, 132, 60, 235] : [mix(c[0], 226, nv), mix(c[1], 156, nv), mix(c[2], 132, nv), 255 * ceS(0, 0.05, v)];
      });
      P.ilha = new THREE.Mesh(new THREE.PlaneGeometry(620, 170), new THREE.MeshBasicMaterial({ map: I, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide })); P.ilha.renderOrder = -4; P.ilha.frustumCulled = false; R.add(P.ilha); }
    const raioT = [0, 1].map(s => telaTex(256, 512, k => { const ra = (x, y, a, w, n) => { k.beginPath(); k.moveTo(x, y); for (let i = 0; i < n; i++) { a += (hash(i * 3.3 + x + s * 31) - 0.5) * 1.5; a *= 0.72; x += Math.sin(a) * 22; y += 17; k.lineTo(x, y); if (hash(i * 7.1 + s * 9 + x) > 0.8 && w > 2) { k.stroke(); ra(x, y, a + (hash(i) > 0.5 ? 1 : -1), w * 0.5, 8); k.lineWidth = w; k.beginPath(); k.moveTo(x, y); } } k.stroke(); }; k.lineCap = 'round'; for (const [c, w, b] of [['rgba(120,170,255,.5)', 9, 26], ['#ffffff', 3.2, 6]]) { k.strokeStyle = c; k.lineWidth = w; k.shadowColor = '#8fb8ff'; k.shadowBlur = b; ra(128, 0, 0, w, 29); } }));
    P.raioM = raioT.map(map => new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); P.raio = new THREE.Mesh(new THREE.PlaneGeometry(90, 180), P.raioM[0]); P.raio.renderOrder = -3; P.raio.frustumCulled = false; P.raio.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1).scale(0.001, 0.001, 1), P.raioM[1])); R.add(P.raio);

    /* --- partículas (fumaça, água, penugem, fagulha) e chuva --- */
    { const N = P.gN = 420, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('cr', new THREE.BufferAttribute(new Float32Array(N * 4), 4)); g.setAttribute('tm', new THREE.BufferAttribute(new Float32Array(N), 1));
      P.part = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: T3.poU.px }, vertexShader: 'attribute vec4 cr; attribute float tm; varying vec4 k; uniform float px; void main(){ vec4 q=modelViewMatrix*vec4(position,1.); k=cr; gl_PointSize=min(420.,px*tm*640./max(.5,-q.z)); gl_Position=projectionMatrix*q; }', fragmentShader: 'varying vec4 k; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(k.rgb,k.a*smoothstep(.5,.06,d));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); P.part.frustumCulled = false; P.part.renderOrder = 4; R.add(P.part); P.gL = []; P.gi = 0;
      const M = 1000, p = new Float32Array(M * 6), q = new Float32Array(M * 2), h = new THREE.BufferGeometry(); for (let i = 0; i < M; i++) { const x = Math.random() * 34, y = Math.random() * 24, z = Math.random() * 44; p.set([x, y, z, x, y, z], i * 6); q[i * 2 + 1] = 1; } h.setAttribute('position', new THREE.BufferAttribute(p, 3)); h.setAttribute('pt', new THREE.BufferAttribute(q, 1)); P.chU = { t: uni3.uTempo, a: { value: 0 }, c: { value: new THREE.Vector3() }, rolo: { value: 0 } };
      P.chuva = new THREE.LineSegments(h, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: P.chU, vertexShader: 'attribute float pt; uniform float t,rolo; uniform vec3 c; varying float k; void main(){ vec3 p=position; p.y-=t*21.; p.z-=rolo; p=mod(p-c,vec3(34.,24.,44.))+c-vec3(17.,12.,4.); p.y+=pt*.62; p.z+=pt*.95; k=pt; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: 'uniform float a; varying float k; void main(){ gl_FragColor=vec4(.75,.83,.9,a*(.08+.3*k)); }' })); P.chuva.frustumCulled = false; P.chuva.renderOrder = 5; R.add(P.chuva); }

    /* --- fitas: vapor nas pontas das asas e cachecol --- */
    P.fita = [1, -1].map(() => { const g = new THREE.PlaneGeometry(1, 1, 1, 89); g.setAttribute('al', new THREE.BufferAttribute(new Float32Array(180), 1)); const m = new THREE.Mesh(g, P.fitaM || (P.fitaM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { cor: P.N.cl }, vertexShader: 'attribute float al; varying float k; void main(){ k=al; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float k; uniform vec3 cor; void main(){ gl_FragColor=vec4(cor,k);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }))); m.frustumCulled = false; m.renderOrder = 4; G0.add(m); return { m, L: [] }; });
    P.cachG = new THREE.PlaneGeometry(1, 1, 1, 14); P.cach = new THREE.Mesh(P.cachG, new THREE.MeshStandardMaterial({ color: '#f3b21c', roughness: 0.85, side: THREE.DoubleSide })); P.cach.frustumCulled = false; R.add(P.cach);

    /* --- mira, sombra na água e paraquedas --- */
    const miraT = telaTex(256, 256, k => { k.translate(128, 128); k.strokeStyle = '#fff'; k.lineWidth = 8; for (let i = 0; i < 4; i++) { k.beginPath(); k.arc(0, 0, 98, i * 1.5708 + 0.25, i * 1.5708 + 1.32); k.stroke(); k.save(); k.rotate(i * 1.5708); k.fillStyle = '#fff'; k.beginPath(); k.moveTo(0, -66); k.lineTo(10, -88); k.lineTo(-10, -88); k.fill(); k.restore(); } k.lineWidth = 4; k.globalAlpha = 0.5; k.beginPath(); k.arc(0, 0, 116, 0, 7); k.stroke(); });
    P.miras = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: miraT, transparent: true, depthTest: false, depthWrite: false, fog: false })); m.renderOrder = 9; m.visible = false; R.add(m); return m; });
    { const g = new THREE.Group(), pano = [], pan2 = []; for (let i = 0; i < 10; i++) { const s = avMalha(8, 5, (a, b) => { const h = a * 1.45, z = (i + b) / 10 * 6.2832, r = Math.sin(h) * 2.1 * (1 + Math.sin(b * 3.1416) * 0.05 * a); return [Math.cos(z) * r, Math.cos(h) * 1.7 + 3.4, Math.sin(z) * r]; }, null, true); (i % 2 ? pano : pan2).push(s); } const mt = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, side: THREE.DoubleSide, emissive: c, emissiveIntensity: 0.14 }); g.add(new THREE.Mesh(fundir(pano), mt('#ff7a1c')), new THREE.Mesh(fundir(pan2), mt('#fff3e0')), new THREE.Mesh(fundir(Array.from({ length: 10 }, (_, i) => { const z = i / 10 * 6.2832; return tuboG(0.012, [0, 0.5, 0], [Math.cos(z) * 2.08, 3.6, Math.sin(z) * 2.08], 4); })), new THREE.MeshBasicMaterial({ color: '#e8dcc4' }))); g.visible = false; R.add(g); P.para = g; }

    /* --- enfeites da pista: biruta e tambores --- */
    { const g = new THREE.Group(), std = (c, r = 0.7) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), y = CE_PISTA + 0.3; g.add(new THREE.Mesh(tuboG(0.06, [7.2, y - 1, 62], [7.2, y + 4.6, 62]), std('#d8d2c4'))); P.biruta = new THREE.Group(); P.biruta.position.set(7.2, y + 4.4, 62); for (let i = 0; i < 5; i++) P.biruta.add(new THREE.Mesh(new THREE.CylinderGeometry(0.36 - i * 0.045, 0.32 - i * 0.045, 0.5, 14, 1, true).rotateX(Math.PI / 2).translate(0, -i * 0.04, 0.3 + i * 0.5), new THREE.MeshStandardMaterial({ color: i % 2 ? '#fff4e2' : '#ff6a1c', roughness: 0.85, side: THREE.DoubleSide }))); g.add(P.biruta);
      [[-6.6, 20, '#a8321d'], [-7.5, 20.7, '#2f6b46'], [-6.9, 21.6, '#a8321d'], [6.9, 38, '#c98a22']].forEach(([x, z, c]) => { const m = new THREE.Mesh(fundir([new THREE.CylinderGeometry(0.42, 0.42, 1.2, 20), ...[-0.55, -0.18, 0.18, 0.55].map(h => new THREE.CylinderGeometry(0.45, 0.45, 0.05, 20).translate(0, h, 0))]), std(c, 0.45)); m.position.set(x, y + 0.4, z); m.castShadow = true; g.add(m); }); G0.add(g); P.pista = g; }

    /* --- reflexos: um céu pintado para cada trecho --- */
    P.env = CE_CLIMA.map(c => { const t = telaTex(256, 128, k => { const g = k.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, c.topo); g.addColorStop(0.47, c.base); g.addColorStop(0.5, c.fog); g.addColorStop(0.53, c.mar ? c.fundo : c.par); g.addColorStop(1, c.mar ? c.agua : '#2c2a1c'); k.fillStyle = g; k.fillRect(0, 0, 256, 128); const u = (Math.atan2(c.dir[2], c.dir[0]) / 6.2832 + 0.5) * 256, v = (0.5 - Math.asin(c.dir[1]) / Math.PI) * 128; for (const x of [u, u - 256, u + 256]) { const s = k.createRadialGradient(x, v, 0, x, v, 26); s.addColorStop(0, c.torm ? 'rgba(210,225,235,.8)' : 'rgba(255,250,235,1)'); s.addColorStop(0.25, c.torm ? 'rgba(170,190,205,.4)' : 'rgba(255,225,170,.75)'); s.addColorStop(1, 'rgba(255,220,170,0)'); k.fillStyle = s; k.fillRect(x - 26, v - 26, 52, 52); } for (let i = 0; i < 26; i++) { k.fillStyle = `rgba(255,255,255,${0.05 + hash(i) * 0.1})`; k.beginPath(); k.ellipse(hash(i * 3) * 256, 14 + hash(i * 5) * 40, 12 + hash(i * 7) * 24, 2 + hash(i * 9) * 4, 0, 0, 7); k.fill(); } }); t.mapping = 303; return t; });

    P.fora = () => { R.visible = false; ceuDevolver(P); };
    T3.ce = P; ceuVestir(); await passo(97);
}
/* Piloto: o Dino da vez senta na cabine. Rabo e pernas somem dentro do casco
   (ossos encolhidos) e voltam ao normal quando se troca de fase. */
function ceuVestir() {
    const P = T3.ce, c = T3.raptor.o.cabeca; if (P.gorro && P.gorro.parent === c) return;
    if (!P.gorro) { const g = P.gorro = new THREE.Group(), couro = new THREE.MeshStandardMaterial({ color: '#5d3517', roughness: 0.6 }), std = (c, r, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
        g.add(new THREE.Mesh(avMalha(12, 22, (i, j) => { const a = i * 1.75, b = j * 6.2832; return [Math.sin(a) * Math.cos(b) * 0.108, 0.035 + Math.cos(a) * 0.112, -0.03 + Math.sin(a) * Math.sin(b) * 0.15]; }, null, true), new THREE.MeshStandardMaterial({ color: '#5d3517', roughness: 0.6, side: THREE.DoubleSide })), new THREE.Mesh(tuboG(0.008, [0, 0.146, -0.13], [0, 0.146, 0.08], 6), couro));
        const aro = fundir([1, -1].map(l => new THREE.TorusGeometry(0.043, 0.011, 8, 20).rotateY(l * 0.62).rotateX(-0.25).translate(l * 0.056, 0.112, 0.1))); g.add(new THREE.Mesh(aro, std('#c08a3a', 0.25, 0.9)));
        g.add(new THREE.Mesh(fundir([1, -1].map(l => new THREE.IcosahedronGeometry(0.04, 2).scale(1, 1, 0.4).rotateY(l * 0.62).rotateX(-0.25).translate(l * 0.056, 0.112, 0.1))), std('#9fd2e6', 0.05, 0.4)), new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.012, 6, 28).scale(1, 1.35, 1).rotateX(Math.PI / 2 - 0.32).translate(0, 0.09, -0.03), std('#2a1a10', 0.8))); }
    c.add(P.gorro);
}
const CE_SOME = ['rabo1', 'coxaL', 'coxaR'];
function ceuDevolver(P) {
    const { cam, sol, raptor } = T3; if (P.gorro) P.gorro.visible = false; if (raptor) { CE_SOME.forEach(o => raptor.o[o].scale.setScalar(1)); raptor.mesh.scale.setScalar(1); raptor.mesh.rotation.order = 'XYZ'; if (T3.chapeu) T3.chapeu.visible = true; }
    cam.near = 0.1; cam.far = 130; cam.updateProjectionMatrix(); T3.ceu.visible = true; sol.shadow.camera.far = 60; aviaoSom(0);
}
function ceuVisivel() {
    if (T3.vendoParque === 'ceu') return; parqueVisivel(false); T3.vendoParque = 'ceu'; const P = T3.ce;
    T3.blocos.forEach(b => { b.visible = false; }); T3.perigo.forEach(m => { m.visible = false; }); T3.gigantes.forEach(g => { g.mesh.visible = false; }); T3.gotas.count = 0; T3.chuva.visible = T3.po.visible = T3.ceu.visible = false; if (T3.rio) T3.rio.grupo.visible = false;
    P.raiz.visible = true; P.gorro.visible = true; if (T3.chapeu) T3.chapeu.visible = false; CE_SOME.forEach(o => T3.raptor.o[o].scale.setScalar(0.001)); T3.cam.near = 0.3; T3.cam.far = 900; P.clima = -1; P.blocos.forEach(b => { b.n = null; });
}

/* ---------------- cânion em esteira ---------------- */
const ceAlt = [];
function ceuBloco(P, b, n) {
    b.n = n; const nu = CE_U.length, d0 = n * CE_BLOCO, pd = CE_BLOCO / CE_LIN, H = ceAlt; for (let i = -1; i <= CE_LIN + 1; i++) for (let j = 0; j < nu; j++) H[(i + 1) * nu + j] = ceH(CE_U[j], d0 + i * pd);
    const p = b.m.geometry.attributes.position, N = b.m.geometry.attributes.normal;
    for (let i = 0; i <= CE_LIN; i++) { const d = d0 + i * pd, c = ceC(d), cd = ceCd(d); for (let j = 0; j < nu; j++) { const q = (i + 1) * nu + j, k = i * nu + j, a = Math.max(0, j - 1), e = Math.min(nu - 1, j + 1), du = (H[q - j + e] - H[q - j + a]) / (CE_U[e] - CE_U[a]), dd = (H[q + nu] - H[q - nu]) / (2 * pd) - cd * du, l = Math.hypot(du, 1, dd); p.setXYZ(k, c + CE_U[j], H[q], d); N.setXYZ(k, -du / l, 1 / l, -dd / l); } } p.needsUpdate = N.needsUpdate = true;
    const w = b.w.geometry.attributes; for (let i = 0; i <= 8; i++) { const d = d0 + i * 5, c = ceC(d); for (let j = 0; j < 27; j++) { const u = (j - 13) * 1.4, k = i * 27 + j; w.position.setXYZ(k, c + u, d < CE_BEIRA - 2 ? -30 : 0, d); w.pl.setXY(k, -ceH(u, d), u); } } w.position.needsUpdate = w.pl.needsUpdate = true;
    // vegetação deste pedaço
    const O = P.o3, h = (i, q) => hash(n * 91.7 + i * 7.31 + q * 23.9), por = (M, i, x, y, z, s, sy, r) => { O.position.set(x, y, z); O.rotation.set(0, r, 0); O.scale.set(s, sy, s); O.updateMatrix(); if (M === P.arv) O.matrix.toArray(P.arvM, (b.i * CE_ARV + i) * 16); else M.setMatrixAt(b.i * CE_PALM + i, O.matrix); };
    for (let i = 0; i < CE_ARV; i++) { let ok = false; for (let q = 0; q < 4 && !ok; q++) { const l = i % 2 ? 1 : -1, u = l * (12 + Math.pow(h(i, q), 1.6) * 92), d = d0 + h(i, q + 10) * CE_BLOCO, y = ceH(u, d), inc = Math.abs(ceH(u + 1.2, d) - ceH(u - 1.2, d)); if (y < 2.2 || inc > 3.4 || Math.abs(d - CE_BEIRA) < 6 || (Math.abs(u) < 13 && d < CE_BEIRA)) continue; const s = 1.7 + h(i, 30) * 2.3; por(P.arv, i, ceC(d) + u, y + s * 0.45, d, s, s * (0.85 + h(i, 31) * 0.6), h(i, 32) * 6.28); ok = true; } if (!ok) por(P.arv, i, 0, -60, d0, 0.01, 0.01, 0); }
    for (let i = 0; i < CE_PALM; i++) { let ok = false; for (let q = 0; q < 6 && !ok; q++) { const l = h(i, 50 + q) > 0.5 ? 1 : -1, u = l * (9.4 + h(i, 60 + q) * 9), d = d0 + h(i, 70 + q) * CE_BLOCO, y = ceH(u, d); if (y < 0.5 || y > 5 || d < CE_BEIRA + 6) continue; const s = 0.8 + h(i, 80) * 0.5; for (const M of [P.pTr, P.pCo]) por(M, i, ceC(d) + u, y - 0.3, d, s, s, l > 0 ? 3.14 + h(i, 81) - 0.5 : h(i, 81) - 0.5); ok = true; } if (!ok) for (const M of [P.pTr, P.pCo]) por(M, i, 0, -60, d0, 0.01, 0.01, 0); }
    P.perto = null; P.pTr.instanceMatrix.needsUpdate = P.pCo.instanceMatrix.needsUpdate = true;
    // cachoeira: desce colada no relevo
    b.c.visible = false; if (h(0, 90) > 0.42 && d0 > CE_BEIRA) { const l = h(0, 91) > 0.5 ? 1 : -1, d = d0 + 20, lar = 2.6 + h(0, 92) * 3, g = b.c.geometry.attributes; let y = 1e9, comp = 0, oy = 0, ou = 0; for (let i = 0; i <= 26; i++) { const u = 33 - i * 0.94, t = Math.min(y, ceH(l * u, d) + 0.35); if (i) comp += Math.hypot(t - oy, u - ou); const uu = u - (oy - t > 1.5 ? 0.5 : 0); y = Math.max(-0.2, t); oy = t; ou = u; for (let j = 0; j < 5; j++) { const z = d + (j / 4 - 0.5) * lar * (1 + i * 0.02); g.position.setXYZ(i * 5 + j, ceC(z) + l * uu, y, z); g.uv.setXY(i * 5 + j, j / 4, comp); } } g.position.needsUpdate = g.uv.needsUpdate = true; b.c.visible = true; b.queda = { d, l }; } else b.queda = null;
}
function ceuEsteira(P, mar) {
    P.blocos.forEach(b => { b.m.visible = b.w.visible = !mar; if (mar) { b.c.visible = false; b.n = null; } }); P.arv.visible = P.arvL.visible = P.fol.visible = P.pTr.visible = P.pCo.visible = !mar; P.mar.visible = mar; P.pista.visible = !mar && mu.dist < 260; if (mar) return;
    const atras = sel.cam > 0.1 || mu.dist < CE_BEIRA + 60 ? 120 : 34, ini = Math.floor((mu.dist - atras) / CE_BLOCO), falta = []; for (let i = 0; i < CE_N; i++) if (!P.blocos.some(b => b.n === ini + i)) falta.push(ini + i); if (!falta.length) return;
    const livres = P.blocos.filter(b => b.n === null || b.n < ini || b.n >= ini + CE_N), tudo = P.blocos.some(b => b.n === null) || falta[0] * CE_BLOCO < mu.dist + 200; for (const n of falta) { const b = livres.shift(); if (!b) break; ceuBloco(P, b, n); if (!tudo) break; }     // um por quadro: não engasga
}

// reparte as árvores entre a copa cheia e a simples; só refaz ao entrar um pedaço ou a cada 10 m
function ceuMata(P) {
    const k = Math.floor(mu.dist / 10); if (P.perto === k || !P.arv.visible) return; P.perto = k;
    const A = P.arv.instanceMatrix.array, F = P.fol.instanceMatrix.array, L = P.arvL.instanceMatrix.array, T = CE_ARV * 16; let a = 0, l = 0;
    for (const b of P.blocos) { if (b.n === null) continue; const z = b.n * CE_BLOCO - mu.dist, M = P.arvM.subarray(b.i * T, (b.i + 1) * T); if (z < 90 && z > -90) { A.set(M, a * T); F.set(M, a * T); a++; } else { L.set(M, l * T); l++; } }
    P.arv.count = P.fol.count = a * CE_ARV; P.arvL.count = l * CE_ARV; P.arv.instanceMatrix.needsUpdate = P.fol.instanceMatrix.needsUpdate = P.arvL.instanceMatrix.needsUpdate = true;
}

/* ---------------- partículas e pedras soltas ---------------- */
function cePart(P, o) { P.gL[P.gi++ % P.gN] = { v: 1, g: 0, cr: 0, dv: 0.02, tam: 0.4, a: 0.6, vx: 0, vy: 0, vz: 0, ...o }; }
const ceA = (a = 1) => (Math.random() - 0.5) * 2 * a, CE_CORES = { fumo: [0.05, 0.05, 0.05], claro: [0.7, 0.7, 0.68], agua: [0.85, 0.93, 0.95], pena: [0.32, 0.2, 0.12], fogo: [1.6, 0.65, 0.12], po: [0.55, 0.4, 0.26] };
function ceuParticulas(P, pausa, C) {
    const A = P.part.geometry.attributes; if (!pausa) {
        const pl = P.A.position, Q = P.v3 || (P.v3 = new THREE.Vector3()), v = Math.max(0, mu.vidas), rpm = ar.rpm, X = l => Q.set(...l).applyQuaternion(P.A.quaternion).add(pl);
        if (ar.tosse) { for (let i = 0; i < ar.tosse * 9; i++) { const q = X([(i % 2 ? 1 : -1) * 0.39, -0.53, 0.5]); cePart(P, { x: q.x, y: q.y, z: q.z, vx: ceA(0.03), vy: 0.01 + Math.random() * 0.03, vz: -0.05 - Math.random() * 0.08, tam: 0.35, cr: 0.022, dv: 0.014, a: 0.7, c: 'fumo' }); } ar.tosse = 0; }
        if (gameOver && !mu.venceu ? ar.y > 0 : v < 3 && animFrame % (v < 2 ? 1 : 3) === 0) { const q = X([0, 0.2, 0.9]); cePart(P, { x: q.x, y: q.y, z: q.z, vx: ceA(0.02), vy: ceA(0.02) + 0.01, vz: 0, tam: 0.3, cr: 0.03, dv: 0.018, a: v < 2 ? 0.55 : 0.3, c: 'fumo' }); if (v < 2 && Math.random() < 0.4) cePart(P, { x: q.x, y: q.y, z: q.z, vz: 0.1, tam: 0.25, dv: 0.09, a: 0.9, c: 'fogo' }); }
        if (ar.fagulha) { ar.fagulha = 0; for (let i = 0; i < 34; i++) cePart(P, { x: pl.x + ceA(1.5), y: pl.y + ceA(0.3), z: pl.z + ceA(), vx: ceA(0.16), vy: ceA(0.14), vz: 0.2 + Math.random() * 0.3, g: 0.005, tam: 0.12, dv: 0.035, a: 1, c: 'fogo' }); }
        if (ar.penas) { const o = ar.penas; ar.penas = null; for (let i = 0; i < o.n; i++) cePart(P, { x: o.l + ceA(1.2), y: o.y + ceA(0.6), z: o.z + ceA(), vx: ceA(0.1), vy: ceA(0.08), vz: gameSpeed * 0.75, tam: 0.13 + Math.random() * 0.16, dv: 0.014, a: 0.85, g: 0.0008, c: 'pena' }); }
        if (ar.agua) { const o = ar.agua; ar.agua = null; for (let i = 0; i < o.n; i++) { const a = Math.random() * 6.28, r = Math.random(); cePart(P, { x: o.l + Math.cos(a) * r * 2, y: 0.1, z: o.z + Math.sin(a) * r * 2, vx: Math.cos(a) * 0.1 * r, vy: 0.12 + Math.random() * 0.24 * (1.2 - r), vz: Math.sin(a) * 0.1 * r, g: 0.0075, tam: 0.8 + Math.random(), cr: 0.02, dv: 0.013, a: 0.75, c: 'agua' }); } }
        const dn = gameOver ? 0 : ceS(3.7, 2.2, ar.y) * (ceuNoChao() ? 0 : 1); if (dn > 0) for (let i = 0; i < 7; i++) { const l = i % 2 ? 1 : -1; cePart(P, { x: sel.x + l * (0.5 + Math.random() * 1.1), y: 0.05, z: 0.6 + ceA(0.9), vx: l * (0.02 + Math.random() * 0.06), vy: 0.04 + Math.random() * 0.1 * dn, vz: 0.16 + Math.random() * 0.2, g: 0.005, tam: 0.1 + Math.random() * 0.34, cr: 0.014, dv: 0.026, a: (0.3 + Math.random() * 0.5) * dn, c: 'agua' }); }
        if (ceuNoChao() && rpm > 0.4) for (let i = 0; i < 2; i++) cePart(P, { x: ceA(1.6), y: CE_PISTA + 0.2, z: -1.5 + ceA(), vx: ceA(0.05), vy: 0.012 + Math.random() * 0.03, vz: -0.12, tam: 0.6, cr: 0.035, dv: 0.018, a: 0.28, c: 'po' });
        for (const b of P.blocos) if (b.queda && b.c.visible && animFrame % 2 === 0) { const z = b.queda.d - mu.dist; if (z < 150 && z > -20) cePart(P, { x: ceC(b.queda.d) - C + b.queda.l * 9.4 + ceA(1.4), y: 0.4, z: z + ceA(2.2), vx: -b.queda.l * 0.02, vy: 0.02 + Math.random() * 0.03, tam: 2.2, cr: 0.03, dv: 0.012, a: 0.28, c: 'agua' }); }
        if (ar.entulho) { const o = ar.entulho, x = ceC(o.d) - C + o.l, z = o.d - mu.dist; ar.entulho = null; for (let i = 0; i < o.n; i++) { P.entL.push({ x: x + ceA(1.8), y: 3 + Math.random() * 11, z: z + ceA(1.6), vx: ceA(0.16), vy: 0.05 + Math.random() * 0.2, vz: -Math.random() * 0.16, r: Math.random() * 6, w: ceA(0.2), s: 0.3 + Math.random() * 0.95 }); if (i % 2) cePart(P, { x: x + ceA(2.5), y: 4 + Math.random() * 7, z: z + ceA(2), vx: ceA(0.06), vy: ceA(0.05), tam: 2 + Math.random() * 2, cr: 0.04, dv: 0.01, a: 0.5, c: 'po' }); } P.entL = P.entL.slice(-60); }
        for (const g of P.gL) { if (g.v <= 0) continue; g.v -= g.dv; g.x += g.vx; g.y += g.vy; g.vy -= g.g; g.vx *= 0.985; g.z += g.vz - gameSpeed; g.vz *= 0.97; g.tam += g.cr; if (g.c === 'agua' && g.y < -0.2) g.v = 0; }
        P.entL = P.entL.filter(g => { g.x += g.vx; g.y += g.vy; g.vy -= 0.0085; g.z += g.vz - gameSpeed; g.r += g.w; if (g.y < 0 && !g.m) { g.m = 1; for (let i = 0; i < 3; i++) cePart(P, { x: g.x, y: 0.1, z: g.z, vx: ceA(0.05), vy: 0.1 + Math.random() * 0.1, g: 0.007, tam: 0.8, cr: 0.02, dv: 0.02, a: 0.7, c: 'agua' }); } return g.y > -2 && g.z > -40; });
    }
    const lz = P.luzP || 1; for (let i = 0; i < P.gN; i++) { const g = P.gL[i]; if (!g || g.v <= 0) { A.tm.setX(i, 0); A.cr.setW(i, 0); continue; } const c = CE_CORES[g.c || 'claro']; A.position.setXYZ(i, g.x, g.y, g.z); A.cr.setXYZW(i, c[0] * lz, c[1] * lz, c[2] * lz, g.a * Math.min(1, g.v * 1.6)); A.tm.setX(i, g.tam); } A.position.needsUpdate = A.cr.needsUpdate = A.tm.needsUpdate = true;
    const O = P.o3; P.entL.forEach((g, i) => { O.position.set(g.x, g.y, g.z); O.rotation.set(g.r, g.r * 0.7, i); O.scale.setScalar(g.s); O.updateMatrix(); P.ent.setMatrixAt(i, O.matrix); }); P.ent.count = P.entL.length; P.ent.instanceMatrix.needsUpdate = true;
}
const ceuNoChao = () => ar.intro >= 0 && mu.dist < 78;

/* ---------------- nuvens ---------------- */
function ceuNuvens(P, C, t, cl, k) {
    const L = P.nuvL, d = mu.dist, frente = k > 0.5 ? -1 : 1; let n = 0; const por = (x, y, z, s, a, b = 1, v = 0) => { if (n > 109) return; const o = L[n] || (L[n] = {}); o.x = x; o.y = y; o.z = z; o.s = s; o.a = a; o.b = b; o.v = v; n++; };
    // a parede de nuvem em cada divisa
    for (const i of [1, 2]) { const z0 = mu.inicio[i] - d; if (z0 > 330 || z0 < -90) continue; for (let q = 0; q < 34; q++) { const h = w => hash(q * 5.7 + w * 13.1 + i * 77), z = z0 + (h(1) - 0.5) * 74; por((h(2) - 0.5) * (70 + Math.abs(z) * 0.1), 2 + h(3) * 34, z, 20 + h(4) * 22, 0.9 * ceS(330, 230, z0), 1, h(5)); } }
    // soltas, em posições fixas do percurso
    const passo = cl.mar ? 34 : 46, c0 = Math.floor((d - (k > 0.05 ? 260 : 20)) / passo), nc = cl.mar ? 14 + (k > 0.05 ? 7 : 0) : 9; for (let c = c0; c < c0 + nc; c++) for (const l of [1, -1]) { const h = w => hash(c * 3.77 + w * 19.3 + l * 41), dd = c * passo + h(1) * passo, z = dd - d; if (cl.mar) { if (h(9) < 0.2) continue; por(l * (32 + h(2) * 190), 15 + h(3) * 75, z, 26 + h(4) * 50, 0.82 * ceS(-300, -200, z) * ceS(470, 330, z), 1, h(5)); } else por(ceC(dd) - C + l * (17 + h(2) * 32), (cl.torm ? 22 : 26) + h(3) * 22, z, 14 + h(4) * 20, (cl.torm ? 0.55 : 0.3) * ceS(400, 260, z), 1, h(5)); }
    if (cl.mar) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832 + 0.2; por(Math.cos(a) * 560, 34 + hash(i) * 46, Math.sin(a) * 560, 170 + hash(i * 3) * 110, 0.75, 1.02, hash(i * 5)); }
    // fumaça do vulcão que ficou para trás
    if (cl.mar && k > 0.05) for (let i = 0; i < 7; i++) { const f = (i / 7 + t * 0.012) % 1; por(-(P.ilha.position.x - 50) * 0 + P.ilha.position.x + 50 + f * 60, 140 + f * 90, P.ilha.position.z + 4, 34 + f * 70, 0.7 * Math.sin(f * 3.14), 0.62, hash(i)); }
    L.length = n; const cz = T3.cam.position.z; L.sort((a, b) => frente > 0 ? b.z - a.z : a.z - b.z); const O = P.o3, cor = P.corI || (P.corI = new THREE.Color()); O.quaternion.copy(T3.cam.quaternion);
    L.forEach((o, i) => { O.position.set(o.x, o.y, o.z); O.scale.set(o.s * 1.35, o.s, 1); O.updateMatrix(); P.nuv.setMatrixAt(i, O.matrix); P.nuv.setColorAt(i, cor.setRGB(o.b, Math.max(0, o.a), Math.min(0.99, o.v))); }); P.nuv.count = n; P.nuv.instanceMatrix.needsUpdate = P.nuv.instanceColor.needsUpdate = true;
}

/* ---------------- quadro ---------------- */
function ceuRender() {
    const P = T3.ce; if (!sel.pronto || !P) return; ceuVisivel();
    const { cam, gl, cena, sol } = T3, t = uni3.uTempo.value, d = mu.dist, C = ceC(d), pausa = gamePaused, cl = CE_CLIMA[mu.trecho], A = P.A, ra = sel.raio * (Math.sin(animFrame * 1.3) > -0.3 ? 1 : 0.35) * cl.torm, nu = ar.nuvem, W = P.W; P.anda.position.set(-C, 0, -d); P.U.uC.value = C; P.U.uD.value = d;
    sel.cam += (sel.camAlvo - sel.cam) * (pausa ? 0 : 0.05); if (ar.loop >= 46) sel.cam = sel.camAlvo = 0; if (P.ultD === undefined || Math.abs(d - P.ultD) > 25) { P.gL.length = P.entL.length = 0; P.gi = 0; P.fita.forEach(f => { f.L.length = 0; }); P.cy = P.cx = undefined; } P.ultD = d; const k = sel.cam * sel.cam * (3 - 2 * sel.cam);

    /* clima: troca dentro da nuvem, quando não se vê nada */
    if (P.clima !== mu.trecho) { P.clima = mu.trecho; A.reflexos.forEach(m => { m.envMap = P.env[mu.trecho]; m.envMapIntensity = cl.torm ? 0.9 : 1.05; }); uni3.uMolhado.value = cl.torm; W.topo.value.set(cl.topo); W.base.value.set(cl.base); W.solC.value.set(cl.solC); W.dir.value.set(...cl.dir).normalize(); W.agua.value.set(cl.agua); W.fundo.value.set(cl.fundo); W.par.value.set(cl.par); W.mar.value = cl.mar; P.U.uP1.value.set(cl.p1); P.U.uP2.value.set(cl.p2); P.U.uVerde.value.set(cl.verde); P.N.cl.value.set(cl.nuvem); P.N.es.value.set(cl.sombra); P.quedaM.uniforms.cor.value.set(cl.nuvem); P.C.cirro.value = cl.cirro; P.C.torm.value = cl.torm; P.fita.forEach(f => { f.L.length = 0; }); P.serraM.color.set(cl.torm ? '#6d7c84' : '#ffffff'); P.aveM.color.set(cl.torm ? '#1d2529' : '#3d2c28'); T3.folhas.forEach(m => m.color.set(cl.torm ? '#8d9c94' : '#ffffff')); W.luz.value = cl.torm ? 0.55 : 0.9; P.luzP = cl.torm ? 0.6 : 1; }
    const esc = 1 - ar.sombra * 0.55; cena.fog.color.set(cl.fog); if (nu > 0) cena.fog.color.lerp(cor3Ce(cl.torm ? '#a9b5bb' : cl.mar ? '#ffe4cf' : '#eef0ee'), nu); if (ra > 0.02) cena.fog.color.lerp(cor3Ce('#c4d4e8'), ra * 0.45); cena.fog.density = mix(cl.dens, 0.085, nu * nu * nu); W.fog.value.copy(cena.fog.color); W.dens.value = cena.fog.density; P.C.branco.value = nu * nu * nu; P.N.raio.value = ra;
    T3.hemi.color.set(cl.hemi); T3.hemi.groundColor.set(cl.chao); T3.hemi.intensity = cl.hemiI * esc + ra * 2.6 + nu * 0.6; sol.color.set(cl.sol); sol.intensity = cl.solI * esc * (1 - nu * 0.55) + ra * 4; const D = W.dir.value; gl.toneMappingExposure = 1;
    sol.position.set(sel.x + D.x * 26, ar.y + D.y * 26, D.z * 26); sol.target.position.set(sel.x, ar.y, ceuNoChao() ? -3 : 0); T3.contra.color.set(cl.contra); T3.contra.intensity = cl.contraI * (cl.mar ? mix(1.5, 0.7, k) + (ar.loop ? 0.8 : 0) : 1); T3.contra.position.set(ar.loop ? 12 : 4, 7, mix(-12, 12, k)); ptLuz.uSolD.value.copy(D); ptLuz.uSolC.value.set(cl.sol).multiplyScalar(cl.torm ? 0.35 + ra : 1);

    ceuEsteira(P, !!cl.mar); ceuMata(P);
    ceuPecas(P, C, t); ceuAviao(P, C, t, k, pausa); ceuBichos(P, C, t, pausa, k);

    /* câmera: atrás do avião; de frente nas perseguições; de lado no looping */
    const pe = cam.aspect < 1, ck = Math.cos(k * Math.PI), lp = ar.loop, lat = lp ? ceS(0, 26, lp) * ceS(CE_LOOP, CE_LOOP - 26, lp) : 0, ang = k * Math.PI, Rc = mix(pe ? 16.5 : 13, pe ? 12.5 : 10.5, k), s = shakeMag * 0.016, tr = () => (Math.random() - 0.5) * s, longe = mu.venceu ? ceS(0, 200, ar.final) : 0, mor = gameOver && !mu.venceu ? ceS(0, 50, ar.queda) : 0;
    P.cy = P.cy === undefined || Math.abs(P.cy - ar.y) > 9 ? ar.y : P.cy + (ar.y - P.cy) * (pausa ? 0 : 0.085); P.cx = P.cx === undefined || Math.abs(P.cx - sel.x) > 9 ? sel.x : P.cx + (sel.x - P.cx) * (pausa ? 0 : 0.12);
    cam.fov = (pe ? mix(66, 70, k) : mix(50, 54, k)) + clamp(gameSpeed * 6, 0, 4) * (1 - k) + (ceuGirando() ? 2 : 0); cam.updateProjectionMatrix();
    const alvoY = mor ? mix(P.cy, Math.max(ar.py, 3), mor) : P.cy, xt = (ceC(d - Rc) - C) * 0.75 * (1 - k), xf = (ceC(d + 26) - C) * (1 - k); let px = P.cx * mix(0.84, 0.75, k) + xt + Math.sin(ang) * Rc, py = alvoY * mix(0.9, 1, k) + mix(3.5, pe ? 1.5 : 1.1, k) + Math.sin(ang) * 1.5, pz = -Math.cos(ang) * Rc, ax = P.cx * 0.86 + xf * 0.62, ay = alvoY * mix(0.92, 1, k) + mix(0.8, pe ? 2.9 : 2.2, k), az = ck > 0 ? 20 * ck * ck : -8 * ck * ck; px += k * (pe ? 2.1 : 4.6);
    if (lat) { const lz = pe ? 27 : 22, ap = A.position; px = mix(px, sel.x + lz, lat); py = mix(py, ar.y + 7.5, lat); pz = mix(pz, 1 + ap.z * 0.5, lat); ax = mix(ax, sel.x, lat); ay = mix(ay, mix(ar.y + 3, ap.y, 0.62), lat); az = mix(az, ap.z * 0.8, lat); }
    if (mor) { ax = mix(ax, ar.px, mor * 0.8); ay = mix(ay, ar.py + 0.6, mor * 0.8); az = mix(az, 0, mor); }
    if (longe) { py += longe * 3; ay += longe * 1.5; }
    if (ar.intro >= 0 && ar.intro < 74) { const q = ceS(0, 74, ar.intro); px = mix(4.6, px, q); py = mix(CE_PISTA + 1.7, py, q); pz = mix(6.2, pz, q); ay = mix(ar.y + 0.2, ay, q); az = mix(0, az, q); ax = mix(0, ax, q); }
    cam.position.set(px + tr(), Math.max(ceuNoChao() ? CE_PISTA + 0.9 : 0.9, py) + tr(), pz); cam.lookAt(ax, ay, az); P.rol = (P.rol || 0) + (ar.vx * 0.55 * (1 - k) * (1 - lat) - (P.rol || 0)) * 0.08; cam.rotation.z += P.rol + tr() * 0.25;
    P.ceu.position.copy(cam.position); P.serra.visible = !cl.mar; P.serra.position.set(cam.position.x, 62, cam.position.z); P.serraM.opacity = (cl.torm ? 0.5 : 0.95) * (1 - nu); P.ilha.visible = !!cl.mar && k > 0.02; P.ilha.position.set(cam.position.x * 0.9 - 20, 78, cam.position.z - 640); P.ilha.material.opacity = 1 - nu;
    ceuNuvens(P, C, t, cl, k); ceuParticulas(P, pausa, C);
    P.chuva.visible = cl.torm > 0 && nu < 0.8; P.chU.a.value = 0.95 * (1 - nu); P.chU.c.value.copy(cam.position); P.chU.c.value.z += 0; P.chU.rolo.value = d;
    P.raio.visible = ra > 0.12 && sel.raio > 0.25; if (P.raio.visible) { const h = Math.floor(sel.raioT + mu.dist * 0) % 2; if (sel.raio > 0.92) { P.raio.position.set((hash(animFrame) - 0.5) * 170, 88, 330); P.raio.material = P.raioM[animFrame % 2]; } P.raio.material.opacity = sel.raio; P.raio.lookAt(cam.position.x, 88, cam.position.z); }

    selvaRitmo(); gl.render(cena, cam);
    document.getElementById('selvaFlash').style.opacity = clamp(flash * 0.6 + ra * 0.1, 0, 0.6);
    document.getElementById('selvaAviso').classList.toggle('on', sel.aviso > 0);
}
let ceCorT = null; const cor3Ce = c => (ceCorT || (ceCorT = new THREE.Color())).set(c);

/* ---------------- obstáculos e âmbar ---------------- */
function ceuPecas(P, C, t) {
    const d = mu.dist, mar = mu.trecho === 2, uso = {}, longe = mar ? 420 : 300; for (const k in P.pecas) P.pecas[k].forEach(m => { m.visible = false; });
    for (const o of sel.obs) {
        const z = o.d - d; if (!P.pecas[o.t] || o.fora || (sel.cam > 0.4 && z > 0 && z < 26) || z > longe || z < -26 || (o.d < mu.inicio[mu.trecho] - 6)) continue; let L = P.pecas[o.t]; if (o.t === 'r') L = L.filter(m => m.mar === (mar ? 1 : 0)); const i = uso[o.t] = (uso[o.t] || 0) + 1, m = L[i - 1]; if (!m) continue;
        m.visible = true; const x = ceC(o.d) + o.l, sobe = mar ? ceS(longe, longe - 90, z) : 1; m.position.set(x, o.t === 'a' ? -(1 - sobe) * 30 : o.y - (1 - sobe) * 22, o.d); m.rotation.set(0, Math.atan(ceCd(o.d)) + (o.t === 'a' ? hash(o.d) * 6.28 : 0), 0);
        if (o.t === 'a') { m.ninho.visible = mu.trecho === 1; m.moita.visible = mu.trecho !== 1; } if (o.t === 'p') m.rotation.z = Math.sin(t * 1.3 + o.d) * 0.012;
    }
    // rochedo do looping
    const q = ar.marcas[0], g = P.rochedo; g.visible = !!q && q.d - d > -60; if (g.visible) { const s = q.ultimo ? 1.5 : 1; g.position.set(ceC(q.d) + q.l, 0, q.d); g.scale.set(s, 1.05, s); if (q.caiu) { const c = q.caiu++; P.alto.rotation.set(Math.min(1.7, c * c * 0.00016), 0, Math.min(0.5, c * c * 0.00006)); P.alto.position.y = 5 - Math.max(0, c - 50) * 0.16; if (c === 96) { ar.agua = { l: ceC(q.d) - C + q.l, z: q.d - d + 12, n: 60 }; noise({ dur: 1.2, vol: 0.2, filter: 700, filterEnd: 120 }); } } else { P.alto.rotation.set(0, 0, 0); P.alto.position.y = 5; } }
    const O = P.o3; let n = 0; for (const m of sel.ambar) { const z = m.d - d; if (z < -3 || z > 150 || (sel.cam > 0.4 && z < 20) || mu.pegas.has(m.i) || n >= 46) continue; const x = ceC(m.d) + m.l, y = m.h + Math.sin(t * 3 + m.i) * 0.12; O.position.set(x, y, m.d); O.rotation.set(0.4, t * 2.2 + m.i, 0); O.scale.set(0.9, 1.25, 0.9); O.updateMatrix(); P.amb.setMatrixAt(n, O.matrix); O.quaternion.copy(T3.cam.quaternion); O.scale.setScalar(1 + Math.sin(t * 5 + m.i) * 0.1); O.updateMatrix(); P.ambB.setMatrixAt(n++, O.matrix); } P.amb.count = P.ambB.count = n; P.amb.instanceMatrix.needsUpdate = P.ambB.instanceMatrix.needsUpdate = true;
    P.biruta.rotation.set(0.12 + Math.sin(t * 3) * 0.08, 2.6 + Math.sin(t * 0.9) * 0.2, 0);
}

/* ---------------- avião e piloto ---------------- */
function ceuAviao(P, C, t, k, pausa) {
    const A = P.A, b = T3.raptor, o = b.o, lp = ar.loop, chao = ceuNoChao(), d = mu.dist, morto = gameOver && !mu.venceu, sv = (n, v, f = 0.13) => { P[n] = (P[n] || 0) + (v - (P[n] || 0)) * (pausa ? 0 : f); return P[n]; };
    const g = ar.giroT ? ar.giroT / CE_GIRO : 0, giro = (g ? g * g * (3 - 2 * g) : 0) * 6.2832 * ar.giroL, curva = (ceCd(d + 12) - ceCd(d - 4)) * 1.5, gr = ar.gruda && ar.gruda.est === 'preso' ? ar.gruda.lado : 0, tq = sel.tropeco / 34;
    let faca = 0; if (!chao && !lp && !morto) for (const u of sel.obs) { if (u.t !== 'a' || u.fora) continue; const zz = u.d - d; if (zz > 13 || zz < -4) continue; const dx = u.l - sel.x, f = ceS(5.4, 3.4, Math.abs(dx)) * ceS(13, 5, zz) * ceS(-4, -1.5, zz); if (f > Math.abs(faca)) faca = f * (dx > 0 ? 1 : -1); }
    const incl = sv('incl', chao ? 0 : mix(clamp(-ar.vx * 4.6 - curva, -1, 1), Math.sign(faca) * 1.3, Math.abs(faca)) - gr * 0.42, faca ? 0.24 : 0.14), arf = sv('arf', chao ? (d < 48 ? -0.13 * (1 - ceS(14, 48, d)) : 0) : clamp(-ar.vy * 2.7, -0.55, 0.6), 0.12), dir = sv('dir', Math.atan(ceCd(d)) + ar.vx * 1.25, 0.14);
    let y = ar.y, z = 0, ax = arf, fz = 0; if (lp) { const e = ceS(0, 1, lp / CE_LOOP) * 0.55 + lp / CE_LOOP * 0.45, a = e * 6.2832, R = 7.4; y += R * (1 - Math.cos(a)); z = R * 0.85 * Math.sin(a); ax = -a; }
    const longe = mu.venceu ? ar.final * 0.085 : 0; z += longe; if (morto) { ax = 0.35 + ar.queda * 0.006; fz = Math.sin(ar.queda * 0.05) * 0.5 + ar.queda * 0.012; }
    A.position.set(sel.x, y + (chao ? 0 : Math.sin(t * 1.9) * 0.05), z); A.rotation.set(ax + Math.sin(tq * 20) * tq * 0.12, dir + Math.sin(tq * 15) * tq * 0.2, incl + giro + fz + Math.sin(tq * 26) * tq * 0.35 + (chao ? 0 : Math.sin(t * 1.3) * 0.02));
    A.visible = (mu.inv <= 0 || gameOver || animFrame % 8 < 5) && !(morto && ar.y <= -2.6);
    const al = clamp((-ar.vx * 4.6 - incl) * 1.2 + (ceuGirando() ? ar.giroL : 0) + gr * 0.8, -1, 1);
    aviaoPose(A, { rpm: ar.rpm, ail: al, prof: clamp(-ar.vy * 5 - (lp ? 0.7 : 0) - Math.abs(incl) * 0.2, -1, 1), leme: clamp(ar.vx * 4, -1, 1), vel: gameSpeed / 0.8, alt: ar.y / 14, vidas: Math.max(0, mu.vidas), t, penumbra: [0.12, 0.9, 0.45][mu.trecho], roda: chao ? gameSpeed * 5 : 0.02 });
    A.updateMatrixWorld(true);

    /* o Dino, de gorro e óculos */
    const q = ar.q, medo = ceuLutando() ? 1 : 0, preso = !morto; P.gorro.visible = true; b.mesh.visible = A.visible || morto; o.quadril.position.copy(b.quadril0); CE_SOME.forEach(n => o[n].scale.setScalar(preso ? 0.001 : 1)); P.para.visible = morto && ar.queda > 8;
    const ol = sv('olhar', gr ? gr * 1.0 : medo && k < 0.5 ? 1.2 : clamp(ar.vx * 5, -0.6, 0.6) + (medo ? Math.sin(t * 2.1) * 0.75 : 0), 0.1), al2 = mu.venceu ? 1 : 0;
    ['pesc1', 'pesc2', 'cabeca'].forEach((n, i) => o[n].rotation.set([-0.12, 0.05, -0.02][i] + Math.sin(t * 7 + i) * 0.012 - al2 * 0.12 + (lp ? 0.06 : 0), ol * 0.36, 0)); o.peito.rotation.set(0, 0, 0); o.quadril.rotation.set(-0.05, 0, 0); o.queixo.rotation.x = -0.34 + (sel.tropeco > 0 || lp || al2 || morto || (q.est === 'chega' && q.t > 96) || gr ? 0.36 : 0.06 + Math.sin(t * 3) * 0.03);
    b.mesh.rotation.order = 'YXZ'; if (preso) { const v = P.v4 || (P.v4 = new THREE.Vector3()); v.set(0, -0.86, -1.34).applyMatrix4(A.corpo.matrixWorld); b.mesh.position.copy(v); b.mesh.quaternion.copy(A.quaternion); ['L', 'R'].forEach(s => o['braco' + s].rotation.set(-0.7, 0, 0)); }
    else { const s = Math.sin(ar.queda * 0.035), gi = Math.min(1, ar.queda / 40); b.mesh.position.set(ar.px, ar.py - 0.9, 0); b.mesh.rotation.set(-0.35 * gi, 2.6 + s * 0.5, s * 0.22); ['L', 'R'].forEach((l, i) => { o['braco' + l].rotation.set(-2.2, 0, (i ? -1 : 1) * 0.5); o['coxa' + l].rotation.set(0.35 + Math.sin(ar.queda * 0.1 + i * 3) * 0.3, 0, 0); }); ['rabo1', 'rabo2', 'rabo3', 'rabo4'].forEach((r, i) => o[r].rotation.set(0.12, Math.sin(ar.queda * 0.08 - i) * 0.15, 0)); P.para.position.set(ar.px, ar.py - 0.1, 0); P.para.rotation.set(0, 0, s * 0.18); P.para.scale.setScalar(ceS(6, 34, ar.queda)); }
    // cachecol
    b.mesh.updateMatrixWorld(true); const v = (P.v5 || (P.v5 = new THREE.Vector3())).set(0, 0.02, -0.03).applyMatrix4(o.pesc2.matrixWorld), p = P.cachG.attributes.position; P.cach.visible = b.mesh.visible; const dz = P.v6 || (P.v6 = new THREE.Vector3()), up = P.v7 || (P.v7 = new THREE.Vector3()), fo = clamp(gameSpeed * 2 + ar.rpm * 0.3, 0.15, 1);
    if (preso) { dz.set(0, 0, -1).applyQuaternion(A.quaternion); up.set(0, 1, 0).applyQuaternion(A.quaternion); } else { dz.set(0, 1, 0); up.set(0, 0, 1); }
    for (let i = 0; i < 15; i++) { const e = i / 14, w = Math.sin(t * 13 - i * 0.8) * 0.12 * e * fo, l2 = Math.sin(t * 8 - i * 0.55) * 0.1 * e, L = e * 1.25 * fo, m = 0.07 + e * 0.035, cx = v.x + dz.x * L + up.x * (w + 0.1 * e * fo) + l2, cy = v.y + dz.y * L + up.y * (w + 0.1 * e * fo) - e * 0.4 * (1 - fo), cz = v.z + dz.z * L + up.z * (w + 0.1 * e * fo); p.setXYZ(i * 2, cx + up.x * m, cy + up.y * m, cz + up.z * m); p.setXYZ(i * 2 + 1, cx - up.x * m, cy - up.y * m, cz - up.z * m); } p.needsUpdate = true; P.cachG.computeVertexNormals();

    /* vapor nas pontas das asas: aparece quando o avião é exigido */
    const forca = morto || chao ? 0 : clamp(Math.abs(ar.vx) * 5 - 0.35 + (ceuGirando() ? 1 : 0) + (lp ? 1 : 0) + (mu.trecho === 1 ? 0.12 : 0) + longe * 0.02, 0, 1);
    P.fita.forEach((f, i) => { const w = (P.v8 || (P.v8 = new THREE.Vector3())).set(i ? -3.2 : 3.2, 0, 0.1).applyMatrix4(A.matrixWorld); if (!pausa || !f.L.length) { f.L.unshift([w.x + C, w.y, w.z + d, forca, 0]); if (f.L.length > 90) f.L.pop(); } const g2 = f.m.geometry.attributes, n = f.L.length; for (let j = 0; j < 90; j++) { const e = f.L[Math.min(j, n - 1)]; if (!pausa) e[4]++; const l = 0.035 + e[4] * 0.0016, a = j >= n - 1 ? 0 : e[3] * 0.42 * (1 - j / 90); g2.position.setXYZ(j * 2, e[0], e[1] + l, e[2]); g2.position.setXYZ(j * 2 + 1, e[0], e[1] - l, e[2]); g2.al.setX(j * 2, a); g2.al.setX(j * 2 + 1, a); } g2.position.needsUpdate = g2.al.needsUpdate = true; });
    // sombra na água: a do avião, ou a do gigante quando ele chega por cima
    const D = P.W.dir.value, h = Math.max(0, y), gig = ar.sombra > 0.05, hs = gig ? 8 : h; P.W.sq.value = [sel.x - D.x / Math.max(0.35, D.y) * hs, z - D.z / Math.max(0.35, D.y) * hs, gig ? 9 : 3.4 + h * 0.12, gig ? ar.sombra * 0.6 : (mu.trecho === 1 ? 0.25 : 0.5) * ceS(16, 4, h) * (morto ? 0 : 1)];
}

/* ---------------- bichos ---------------- */
function ceuBichos(P, C, t, pausa, k) {
    const d = mu.dist, pas = pausa ? 0 : 1, cam = T3.cam; let n = 0, mi = 0; P.pt.forEach(b => { b.mesh.visible = false; }); P.miras.forEach(m => { m.visible = false; });
    const mira = (x, y, z, s, cor, a, gi) => { const m = P.miras[mi++]; if (!m) return; m.visible = true; m.position.set(x, y, z); m.quaternion.copy(cam.quaternion); m.rotateZ(gi); m.scale.setScalar(s); m.material.color.set(cor); m.material.opacity = a; };
    for (const o of sel.obs) {
        if (o.t !== 'b' && o.t !== 'm') continue; const z = o.d - d; if (z > 210 || z < -30 || o.d < mu.inicio[mu.trecho] - 6) continue; const cx = ceC(o.d) - C;
        if (o.t === 'm' && o.mirou && !o.fora && z > -1) { const c = o.travou, f = c ? 1 : clamp((118 - z) / 60, 0, 1); if (!sel.camAlvo) mira(o.ml, o.my, 0.6, mix(7.4, 4.8, f) * (c ? 1 + Math.sin(t * 26) * 0.05 : 1), c ? '#ff2a12' : '#ffc12e', 0.9, c ? 0 : t * 2.4); }
        const b = P.pt[n]; if (!b) continue; n++; b.mesh.visible = true; b.fase += pas * (o.fora ? 0.42 : o.t === 'm' && o.k > 0 ? 0.05 : 0.17 + hash(o.d) * 0.05);
        if (o.fora) { const v = o.voa; if (pas) { v.t = (v.t || 0) + 1; v.x = (v.x || 0) + v.vx; v.y = (v.y || 0) + v.vy; v.vy -= 0.0012; v.z = (v.z || 0) + gameSpeed * 0.62; v.g += 0.19; } b.mesh.position.set(o.l + (v.x || 0), o.y + (v.y || 0), z + (v.z || 0)); b.mesh.rotation.set(v.g * 0.6, v.g * 0.4, v.g); pteroPose(b, { bate: 1, dobra: 0.35, boca: 1, olhaX: Math.sin(t * 9) * 0.4 }); continue; }
        const mg = o.t === 'm', kk = mg ? clamp(o.k || 0, 0, 1) : 0, x = mg ? mix(cx + o.l, o.l, ceS(80, 25, z)) : mix(cx + o.l, o.l, ceS(40, 5, z)); b.mesh.position.set(x, o.y + b.sobe, z); const ag = ceS(48, 12, z);
        b.mesh.rotation.set(mg ? kk * 0.75 * (kk < 0.85 ? 1 : (1 - kk) / 0.15) + 0.05 : -0.05, Math.PI + (mg ? (o.l0 > 0 ? 1 : -1) * 0.5 * (1 - kk) : Math.sin(o.d) * 0.12), mg ? (o.l0 > 0 ? -0.5 : 0.5) * (1 - kk) : Math.sin(t * 1.1 + o.d) * 0.16);
        pteroPose(b, { bate: mg ? (kk > 0.05 ? 0.15 : 0.45) : 1, dobra: mg ? Math.sin(Math.min(1, kk * 1.15) * 3.14) * 0.85 : 0, boca: Math.max(ag, mg && kk > 0.1 ? 0.8 : 0), olhaX: 0, olhaY: mg ? 0 : ag * 0.15, perna: ag * 0.8 });
    }
    const g = ar.gruda; if (g && P.pt[n]) { const b = P.pt[n++], A = P.A, v = (P.vg || (P.vg = new THREE.Vector3())).set(g.lado * 2.1, 0.42, -0.25).applyMatrix4(A.matrixWorld); b.mesh.visible = true;
        if (g.est === 'vem') { const f = ceS(0, 58, g.t); b.mesh.position.set(mix(g.lado * 13, v.x, f), mix(ar.y + 7, v.y, f), mix(-13, v.z, f)); b.mesh.rotation.set(0.12, -g.lado * 0.3 * (1 - f), g.lado * 0.4 * (1 - f)); b.fase += pas * 0.24; pteroPose(b, { bate: 1, dobra: 0, boca: f, perna: f }); }
        else if (g.est === 'preso') { b.mesh.position.copy(v); b.mesh.quaternion.copy(A.quaternion); b.mesh.rotateY(-g.lado * 0.55); b.mesh.rotateX(-0.25); b.fase += pas * 0.3; pteroPose(b, { bate: 0.55, dobra: 0.62, boca: Math.max(0, Math.sin(g.t * 0.35)), olhaX: g.lado * -0.35 + Math.sin(g.t * 0.2) * 0.3, olhaY: 0.35 + Math.sin(g.t * 0.35) * 0.25, perna: 1 }); if (!sel.camAlvo) mira(v.x, v.y + 0.2, v.z, 4.6 + Math.sin(t * 12) * 0.3, '#57ff7a', 0.8, t * 3); }
        else { const e = g.t; b.mesh.position.set(v.x + g.lado * e * 0.17, v.y + e * 0.1 - e * e * 0.0019, v.z - e * 0.14); b.mesh.rotation.set(e * 0.13, e * 0.1, e * 0.21 * g.lado); b.fase += pas * 0.5; pteroPose(b, { bate: 1, dobra: 0.3, boca: 1 }); } }

    /* o gigante */
    const q = ar.q, Z = P.qz; Z.mesh.visible = q.est !== 'fora' && !(q.est === 'bateu' && q.y < -7); if (Z.mesh.visible) {
        Z.fase += pas * (0.075 + q.bate * 0.045); const tr = q.est === 'mira' ? 0.03 : 0; Z.mesh.position.set(q.x, q.y + Z.sobe * 0.7, q.z); Z.mesh.rotation.set(q.arf + (q.est === 'bote' ? 0.12 : 0), q.yaw, q.rol + Math.sin(t * 40) * tr); const lx = q.est === 'passou' ? q.olhaX : clamp((sel.x - q.x) * -0.05 + 0, -0.5, 0.5) * -1;
        pteroPose(Z, { bate: q.bate, dobra: q.dobra, boca: q.boca, olhaX: lx, olhaY: q.est === 'passou' ? -0.1 : 0.16, arma: q.arma }); if (Math.sin(Z.fase) > 0.98 && pas && q.est !== 'bateu' && Math.random() < 0.3) noise({ dur: 0.3, vol: 0.1, filter: 210 });
        if (q.mira && q.est !== 'segue') { const c = q.preso || q.est === 'bote'; mira(q.mira[0], q.mira[1], 0.8, (c ? 4.4 + Math.sin(t * 26) * 0.2 : 6) , c ? '#ff2a12' : '#ffc12e', 0.92, c ? 0 : t * 2.4); }
        // o anel do looping: fecha e fica verde na hora certa
        if (q.est === 'furia') { const ok = q.t >= 34; mira(sel.x, ar.y, 0.8, ok ? 5.2 + Math.sin(t * 20) * 0.4 : mix(17, 5.2, q.t / 34), ok ? '#4dff72' : '#ffffff', ok ? 1 : 0.7, t * (ok ? 5 : 1.5)); } } else if (q.est === 'fora') { q.preso = false; } if (q.est === 'segue') q.preso = false;
    // T-Rex na pista
    animarRex(); const r = sel.rex, m = T3.rex.mesh; if (m.visible) { m.position.set(ceC(d + r.z) - C + r.x, CE_PISTA - 0.05, r.z); m.rotation.y = 0; }
    // bandos ao longe, em círculos
    const O = P.o3, tot = mu.trecho === 2 ? (mu.venceu ? 34 : 16) : 34; for (let i = 0; i < tot; i++) { const h = w => hash(i * 4.1 + w * 9.7), gp = i % 3, a = t * (0.05 + gp * 0.012) + i * 0.17 + gp * 2.1, R = 34 + gp * 16 + h(1) * 9, y = 34 + gp * 13 + h(2) * 9, z = 120 + gp * 55; if (mu.venceu) { const f = i - tot / 2, e = Math.abs(f); O.position.set(f * 3.2 + h(1) * 2, 17 + e * 0.6 + h(2) * 3, 54 + e * 2.2 + h(3) * 5); O.rotation.set(0, 0, 0); } else { O.position.set((gp - 1) * 46 + Math.cos(a) * R, y, z + Math.sin(a) * R); O.rotation.set(0, -a, 0.3); } O.scale.setScalar(0.8 + h(4) * 0.5); O.updateMatrix(); P.aves.setMatrixAt(i, O.matrix); } P.aves.count = tot; P.aves.instanceMatrix.needsUpdate = true; P.aves.visible = ar.nuvem < 0.7;
}
