/* =========================================================================
   PICO GELADO 🏂  — descida de snowboard em 3D, com o corpo ou com o dedo
     1. O Pico        — manhã de sol acima das nuvens, para pegar o jeito
     2. Nevasca       — floresta fechada, galhos baixos e um vulto na neve
     3. A Avalanche   — o rugido do T-Rex solta a montanha; ele e ela descem atrás
   Ao contrário da Selva não há trilhas: o Dino desliza livre pela pista e a
   inclinação do corpo (corpo.js), do dedo ou das setas vira a prancha.

   Eixos: d = metros percorridos, u = distância do meio da pista (u > 0 é a
   ESQUERDA da tela). A pista serpenteia (neC) e ondula (neR); as duas contas têm
   uma cópia em GLSL em neve3d.js: mudou aqui, mude lá.
   ========================================================================= */
const NE_LARG = 6.3, NE_G = 0.0078, NE_PULO = 0.172, NE_VAO = 30;
const ne = {
    vu: 0, tecla: 0, teclas: {}, dedo: null, alvo: null, vel: 1, giro: 0, girando: 0, manobras: 0, noAr: 0, rampa: null, voo: false, vooT: 0, fim: 1e9,
    clima: 0, tarde: 0, aval: 30, rastro: [], spray: 0, aviso: null, vulto: 0
};
const neC = d => 12 * Math.sin(d / 90) + 5 * Math.sin(d / 43 + 0.6);
const neR = d => 1.1 * Math.sin(d * 0.05) + 0.5 * Math.sin(d * 0.11 + 2);
const neCd = d => (neC(d + 0.5) - neC(d - 0.5));

/* ---------------- percurso ----------------
   Uma fila por item; o número é a posição na pista (-6 a 6, + = esquerda da tela).
     p pinheiro   r pedra   n boneco de neve (desviar)   t tronco (pular)   T tronco na pista toda
     g galho baixo na pista toda (agachar)   f bandeiras (passar no meio)   k rampa   c cristais
   "a>b" = cristais que vão de a até b. "!" = o que acontece na história. */
const NEVE_ROTA = [
    ['c0', 'f2 c2', 'f-2 c2>-2', 'p3 c-1', 'T c0', 'r-1 c2', 'k0', 'n0 c-3', 'g c0', 'f3 c3', 'p1 p-4 c-1', 'T c0', 'f-3 c-3', 'k-1', 'r2 r-3 c0', 'g c0', 'f2 c2'],
    ['p2 p-3 c0', 'p-1 p4 c2', '!vulto', 'g c0', 'r1 p-3 c-1', 'T c0', 'p3 p0 c-3', 'k1', 'p-2 n3 c1', 'g c0', 'f-3 c-3', 'p-4 p0 c3', 'T c0', 'g c0', 'r-2 p2 c0', 'k-1', 'p1 p-3 c4', 'f3 c3', 'T c0', 'p-1 p4 c2'],
    ['!solta', 'c0', 'r1 c-2', 'T c0', 'p2 p-2 c0', 'g c0', 'k0', 'p-1 r3 c1', 'r-3 p1 c-1', 'T c0', 'f3 c3', 'p0 p5 c-3', 'g c0', 'T c0', '!perto', 'c0', 'k1', 'r0 p-4 c3', 'p3 p-1 c1', 'g c0', 'f-2 c-2', 'T c0', '!fim']
];
/* Modo Difícil: descida sorteada. "w" = parede de pedras e pinheiros com uma passagem na posição u.
   De uma passagem à outra há sempre tempo de chegar: até 4,8 m, ou 2,4 m quando se vem de um pulo. */
const NEVE_DIF = { passo: [28, 28, 29], vao: 1.25, corpo: 0.88 };        // com o corpo, mais devagar: a câmera responde com atraso
function neveRotaDif() {
    let u = 0, antes = '';
    const filas = n => Array.from({ length: n }, () => {
        let t; do t = sorteia(['w', 'w', 'w', 'T', 'g']); while (t === antes && t !== 'w');
        if (t === 'w') {
            const max = antes === 'T' ? 2.4 : 4.8, min = antes === 'T' ? 0.8 : 2.2; let v;
            do v = u + sorteia([-1, 1]) * (min + Math.random() * (max - min)); while (Math.abs(v) > 4.6);
            u = v;
        }
        antes = t; return t === 'w' ? 'w' + u.toFixed(1) : t + ' c' + u.toFixed(1);
    });
    const rampa = () => { antes = 'T'; return 'k' + u.toFixed(1); };
    return [[...filas(6), rampa(), ...filas(6)], ['!vulto', ...filas(9), rampa(), ...filas(9)], ['!solta', ...filas(10), '!perto', ...filas(9), '!fim']];
}
function neveParede(d, u) {
    for (const lado of [-1, 1]) {
        let borda = NEVE_DIF.vao, k = Math.random() < 0.5;
        while (borda < NE_LARG - lado * u + 0.3 || borda === NEVE_DIF.vao) {
            const f = (k = !k) ? 'p' : 'r', r = k ? 0.7 : 1.1;
            sel.obs.push({ t: 'p', f, d, l: u + lado * (borda + r), r }); borda += r * 2 + 0.5;
        }
    }
}
function neveMontar() {
    sel.obs = []; sel.ambar = []; sel.eventos = []; mu.moedas = []; ne.bandeiras = []; ne.rampas = [];
    const dif = mu.dificil, passo = dif ? NEVE_DIF.passo : [30, 29, 29], gota = (d, l, h) => { const m = { d, l, h, i: mu.moedas.length }; mu.moedas.push(m); sel.ambar.push(m); };
    let d = 46;
    (dif ? neveRotaDif() : NEVE_ROTA).forEach((filas, s) => {
        mu.inicio[s] = s ? d - 14 : 0;
        filas.forEach(f => {
            if (f[0] === '!') { sel.eventos.push({ d: d - 14, n: f.slice(1) }); if (f === '!fim') { ne.fim = d + 24; d += 60; } else d += f === '!vulto' ? 24 : dif && f === '!solta' ? 134 : 92; return; }
            f.split(' ').forEach(q => {
                const t = q[0], u = Number(q.slice(1).split('>')[0]) || 0;
                if (t === 'w') neveParede(d, u);
                if ('prn'.includes(t)) sel.obs.push({ t: 'p', f: t, d, l: u, r: t === 'r' ? 1.1 : t === 'n' ? 0.85 : 0.7 });
                if (t === 't' || t === 'T') sel.obs.push({ t: 't', d, l: u, r: t === 'T' ? 20 : 2.4 });
                if (t === 'g') sel.obs.push({ t: 'g', d, l: 0, r: 20 });
                if (t === 'f') ne.bandeiras.push({ d, l: u });
                if (t === 'k') { ne.rampas.push({ d, l: u }); for (let i = 0; i < 5; i++) gota(d + 7 + i * 4.6, u, 1.5 + Math.sin((i + 0.6) / 5 * Math.PI) * 2.1); }
                if (t === 'c') { const b = q.includes('>') ? Number(q.split('>')[1]) : u; for (let i = 0; i < 4; i++) gota(d - 4.5 + i * 3, u + (b - u) * i / 3, f.includes('T') ? [1.0, 1.9, 1.9, 1.0][i] : f.includes('g') ? 0.4 : 0.75); }
            });
            d += f[0] === 'k' ? passo[s] + (dif ? 26 : 14) : passo[s];
        });
    });
}

/* ---------------- começo ---------------- */
function neveReiniciar() {
    zerar3D();
    faixa3 = 1;                       // aqui a posição lateral já está em metros
    neveMontar();
    mu.dist = mu.inicio[mu.ck];
    sel.obs = sel.obs.filter(o => o.d > mu.dist + 20);
    sel.eventos = sel.eventos.filter(e => e.d >= mu.dist);
    Object.assign(ne, { vu: 0, tecla: 0, teclas: {}, dedo: null, alvo: null, vel: 0.4, giro: 0, girando: 0, manobras: 0, noAr: 0, rampa: null, voo: false, vooT: 0, clima: mu.trecho === 1 ? 1 : 0, tarde: mu.trecho === 2 ? 1 : 0, aval: 34, rastro: [], spray: 0, vulto: 0, mancha: 0 });
    baseGameSpeed = mundoVel(); gameSpeed = 0;
    comecar3D();
    if (!corpoPreparar() && mu.trecho === 0) selvaDica('neve', '⬅ ARRASTE O DINO ➡', 170);
}

/* ---------------- controles ---------------- */
function neveTecla(c, v) {
    const e = c === 'ArrowLeft' || c === 'KeyA', d = c === 'ArrowRight' || c === 'KeyD';
    if (e) ne.teclas.e = v; if (d) ne.teclas.d = v;
}
/* O Dino vai para onde o dedo leva: arrastar meia tela atravessa a pista, e
   soltar mantém o lugar. Antes o arrasto dizia a velocidade de virar, e com o
   atraso de quem olha e corrige isso virava ziguezague.
   Um puxão rápido para cima pula e um para baixo agacha, sem soltar o dedo.
   dx, dy = distância até onde tocou (null = soltou); devolve true quando deixou de ser um toque simples */
function neveDedo(dx, dy) {
    if (dx === null) { ne.dedo = null; sel.segura = false; return false; }
    const t = performance.now();
    if (!ne.dedo) ne.dedo = { x0: sel.x, dx: 0, rastro: [], puxou: 0, quando: -1e9, baixo: 0 };
    const D = ne.dedo, R = D.rastro; D.dx = dx;
    R.push([t, dx, dy]); while (t - R[0][0] > 140) R.shift();
    const px = dx - R[0][1], py = dy - R[0][2];          // o que o dedo andou agora há pouco
    if (Math.abs(py) < 10) D.puxou = 0;
    // o dedo voltando ao lugar logo depois de um puxão não é outro comando
    else if (!D.puxou && t - D.quando > 450 && Math.abs(py) > 32 && Math.abs(py) > Math.abs(px) * 1.3) {
        D.puxou = 1; D.quando = t;
        // com o dedo já embaixo, subir é só levantar
        if (py < 0) { if (sel.segura) sel.segura = false; else nevePular(); } else { D.baixo = dy; selvaAbaixar(true); }
    }
    if (sel.segura && dy < D.baixo - 24) { sel.segura = false; D.quando = t; }
    // a folga de 8 px é só para o toque não virar arrasto: depois de sair dela, voltar ao começo também vale
    if (Math.abs(dx) > 8) D.vira = true;
    if (D.vira) ne.alvo = clamp(D.x0 - dx * neveEscala(), -NE_LARG + 0.5, NE_LARG - 0.5);
    return Math.abs(dx) > 14 || Math.abs(dy) > 14;
}
const neveEscala = () => 2 * NE_LARG / Math.min(window.innerWidth * 0.55, 300);      // metros de pista por pixel de dedo
function nevePular() {
    if (gameOver || cp.espera || cp.perdido || ne.voo) return;
    // na rampa ou no ar, o segundo pulo é a manobra
    if (sel.y > 0.5 && ne.rampa) { neveManobra(); return; }
    if (sel.y > 0) { if (!sel.duplo && temPoder('triplo')) { sel.duplo = true; sel.vy = NE_PULO * 0.85; dblJumpSound(); } else sel.pedido = 10; return; }
    sel.vy = NE_PULO; ne.adianta = 0; sel.abaixaT = 0; sel.segura = false; ne.noAr = 1;
    noise({ dur: 0.18, vol: 0.12, filter: 900, filterEnd: 2600 });
}
function neveManobra() {
    if (ne.girando || sel.y < 0.4) return;
    ne.girando = 1; ne.manobras++; score += 60; addCombo(); powerupSound(); selvaAviso(['🔥 360!', '🌪️ IRADO!', '⭐ SHOW!'][ne.manobras % 3], 60);
}
// reúne corpo, dedo e teclas num só número: -1 = esquerda da tela, 1 = direita
function neveDirecao() {
    if (sel.camAlvo) {                                           // câmera virada: a prancha vai sozinha para o meio
        ne.alvo = null; if (ne.dedo) ne.dedo.x0 = sel.x + ne.dedo.dx * neveEscala();
        return clamp(sel.x * 0.4, -1, 1);
    }
    // com o corpo, a inclinação diz ONDE ficar na pista (reto = meio), não a que velocidade virar.
    // A câmera responde com atraso, e mirar uma velocidade com atraso vira ziguezague.
    if (cp.usa && cp.base) return clamp((sel.x + cp.dir * 5.8) * 0.55, -1, 1);
    if (ne.teclas.d || ne.teclas.e) ne.alvo = null;
    if (ne.alvo !== null) return clamp((sel.x - ne.alvo) * 0.55, -1, 1);
    const alvo = (ne.teclas.d ? 1 : 0) - (ne.teclas.e ? 1 : 0);
    return ne.tecla += clamp(alvo - ne.tecla, -0.14, 0.14);
}
function neveCorpo() {
    if (!cp.usa) return;
    if (cp.pulo && performance.now() - cp.pulo < 400) {
        // o corpo já saiu do chão enquanto a imagem era lida: o salto recupera esse tempo nos primeiros quadros
        const atraso = performance.now() - cp.pulo, chao = sel.y === 0; cp.pulo = 0; nevePular();
        if (chao && sel.vy === NE_PULO) ne.adianta = Math.min(6, 2 + Math.round(atraso / 16.7));
    }
    if (cp.agacha && sel.y <= 0.1) sel.abaixaT = 6;
    if (cp.bracos && (sel.y > 0.6 || ne.voo)) neveManobra();
}

/* ---------------- passo de jogo ---------------- */
function neveTick() {
    uni3.uTempo.value += 1 / 60;
    if (sel.aviso > 0) sel.aviso--;
    if (sel.raio > 0) sel.raio *= 0.9;
    if (gameOver && !mu.venceu) { gameSpeed *= 0.96; mu.dist += gameSpeed; if (mu.trecho === 2) ne.aval += (3 - ne.aval) * 0.03; neveRexTick(); return; }
    if (mu.venceu) { gameSpeed *= 0.95; mu.dist += gameSpeed; sel.fase += gameSpeed; neveRexTick(); return; }
    if (corpoSegura()) return;
    neveCorpo();
    neveAndar();

    if (mu.trecho < 2 && mu.dist >= mu.inicio[mu.trecho + 1]) {
        trecho3D();
    }
    if (sel.eventos.length && mu.dist >= sel.eventos[0].d) neveEvento(sel.eventos.shift().n);
    ne.clima += ((mu.trecho === 1 ? 1 : mu.trecho === 2 ? 0.12 : 0) - ne.clima) * 0.012;
    ne.tarde += ((mu.trecho === 2 ? 1 : 0) - ne.tarde) * 0.012;

    neveObstaculos();
    if (gameOver) return;
    neveCristais();
    neveRexTick();

    // vento e raspado da prancha; na avalanche, o ronco dela
    selvaChuvaSom(0.03 + ne.vel * 0.05 + ne.clima * 0.08 + (sel.y <= 0 ? Math.abs(ne.vu) * 0.5 : 0));
    if (mu.trecho === 2 && animFrame % 26 === 0) { noise({ dur: 0.7, vol: 0.05 + 0.16 * clamp(1 - ne.aval / 40, 0, 1), filter: 110 }); shakeMag = Math.max(shakeMag, 2.4 * clamp(1 - ne.aval / 36, 0, 1)); }
    updateCombo(); score += 0.1; checarDesafio();
}
function neveAndar() {
    // velocidade: agachar acelera, bater e sair da pista freiam
    const fora = Math.abs(sel.x) > NE_LARG - 0.4, alvo = (sel.abaixa > 0.5 && sel.y <= 0 ? 1.16 : 1) * (fora ? 0.72 : 1);
    ne.vel += (alvo - ne.vel) * (ne.vel < alvo ? 0.018 : 0.05);
    gameSpeed = baseGameSpeed * ne.vel * (mu.dificil && cp.usa ? NEVE_DIF.corpo : 1);
    mu.dist += gameSpeed; sel.fase += gameSpeed;
    if (mu.inv > 0) mu.inv--;
    if (sel.tropeco > 0) sel.tropeco--;
    cascaTick();

    // curva: a prancha demora um pouco a responder, e no ar quase não vira
    const dir = neveDirecao(), ar = sel.y > 0.05;
    ne.dir = dir;
    ne.vu += (-dir * 0.165 - ne.vu) * (ar ? 0.035 : 0.12);
    sel.x += ne.vu;
    if (Math.abs(sel.x) > NE_LARG) { sel.x += (Math.sign(sel.x) * NE_LARG - sel.x) * 0.25; ne.vu *= 0.6; }
    ne.spray = ar ? 0 : clamp(Math.abs(ne.vu) * 7 + (fora ? 0.4 : 0), 0, 1);
    if (ne.spray > 0.55 && animFrame % 9 === 0) noise({ dur: 0.16, vol: 0.05 * ne.spray, filter: 3400 });

    // rampa: sobe junto com ela e é arremessado na ponta
    const k = ne.rampas.find(r => mu.dist > r.d && mu.dist < r.d + 5.4 && Math.abs(sel.x - r.l) < 2);
    if (k && sel.y < 0.9 && !ne.rampa) { ne.rampa = k; ne.voando = false; }
    if (ne.rampa && !ne.voando) {
        const p = (mu.dist - ne.rampa.d) / 5;
        if (p < 1 && Math.abs(sel.x - ne.rampa.l) < 2.3) { sel.y = Math.max(sel.y, p * p * 1.35); sel.vy = 0; }
        else { ne.voando = true; sel.vy = p < 1 ? 0.03 : 0.205; if (p >= 1) { noise({ dur: 0.4, vol: 0.14, filter: 600, filterEnd: 3000 }); score += 20; addCombo(); if (cp.usa) selvaAviso('🙌 BRAÇOS!', 45); else selvaDica('manobra', '⬆ TOQUE NO AR: MANOBRA', 80); } }
        if (!ne.voando) { sel.abaixa *= 0.9; return; }
    }
    if (sel.y > 0 || sel.vy > 0) {
        for (let n = Math.min(2, ne.adianta || 0); n >= 0; n--) { sel.y += sel.vy; sel.vy -= NE_G * (sel.vy < 0 && temPoder('planar') ? 0.55 : 1) * (ne.voo ? 0.72 : 1); if (n) ne.adianta--; }
        if (sel.y <= 0) nevePousar();
    }
    if (ne.girando) { ne.giro = Math.min(1, ne.giro + 1 / 34); if (ne.giro >= 1) { ne.giro = 0; ne.girando = 0; } }
    if (sel.pedido > 0) sel.pedido--;
    if (sel.abaixaT > 0) sel.abaixaT--;
    const quer = (sel.abaixaT > 0 || sel.segura) && sel.y <= 0.1 ? 1 : 0;
    sel.abaixa += (quer - sel.abaixa) * 0.26;
    ne.rastro.push([mu.dist, sel.x, sel.y <= 0.02 ? 1 : 0]); if (ne.rastro.length > 70) ne.rastro.shift();
}
function nevePousar() {
    sel.y = 0; sel.vy = 0; sel.duplo = false; ne.rampa = null; ne.voando = false; ne.giro = 0; ne.girando = 0; ne.pouso = 14;
    landSound(0.6); noise({ dur: 0.3, vol: 0.12, filter: 1800, filterEnd: 500 }); shakeMag = Math.max(shakeMag, 3);
    if (sel.pedido > 0) nevePular();
}
const NE_AVISOS = { t: ['⬆️ PULE!', 0.95], g: ['⬇️ AGACHE!', 1.15] };
function neveObstaculos() {
    for (const o of sel.obs) {
        const z = o.d - mu.dist;
        // aviso com o tempo de ver, reagir e a câmera perceber
        const av = NE_AVISOS[o.t];
        if (av && !o.avisou && z > 0 && z < gameSpeed * 60 * av[1]) { o.avisou = true; if (cp.usa) selvaAviso(av[0], 40); else selvaDica(o.t === 't' ? 'neveP' : 'neveG', o.t === 't' ? '⬆ TOQUE PARA PULAR' : '⬇ ARRASTE PARA BAIXO', 70); }
        if (z < -1.2 && !o.passou) { o.passou = true; if (!o.bateu) { score += 10 * (1 + Math.min(combo, 20) * 0.05); addCombo(); } }
        if (Math.abs(z) > 0.55 || o.bateu || mu.inv > 0 || ne.voo) continue;
        if (Math.abs(o.l - sel.x) > o.r + 0.32) continue;
        if (o.t === 't' && sel.y > 0.38) continue;
        if (o.t === 'g' && (sel.abaixa > 0.42 || sel.y > 3.4)) continue;
        if (o.t === 'p' && sel.y > (o.f === 'p' ? 4 : 1.15)) continue;
        o.bateu = true; const v = mu.vidas; selvaFerir();
        if (mu.vidas < v) { ne.vel *= 0.45; ne.aval = Math.max(9, ne.aval - 9); }
        if (gameOver) return;
    }
    sel.obs = sel.obs.filter(o => o.d - mu.dist > -30);
    for (const b of ne.bandeiras) {
        if (b.passou || b.d > mu.dist) continue; b.passou = true;
        if (Math.abs(sel.x - b.l) < 1.75) { b.certo = true; score += 25; addCombo(); ne.vel = Math.min(1.25, ne.vel + 0.12); coinSound(); tone({ freq: 990, freqEnd: 1480, dur: 0.18, type: 'triangle', vol: 0.1 }); }
    }
    ne.aval = Math.min(34, ne.aval + 0.012);
}
function neveCristais() {
    const ima = temPoder('ima');
    for (const m of sel.ambar) {
        const z = m.d - mu.dist;
        if (ima && z < 9 && z > -0.8) { m.l += (sel.x - m.l) * 0.16; m.h += (sel.y + 0.8 - m.h) * 0.16; }
        if (Math.abs(z) > 0.85 || mu.pegas.has(m.i) || Math.abs(m.l - sel.x) > 1.3 || Math.abs(m.h - sel.y - 0.7) > 1.25) continue;
        mu.pegas.add(m.i); ganharMoedas(COIN_RUN); runCoins += COIN_RUN; score += 5; coinSound(); addCombo();
    }
}

/* ---------------- história: T-Rex, avalanche e o salto ---------------- */
function neveEvento(n) {
    const r = sel.rex;
    if (n === 'vulto') { rexMuda(r, 'espreita'); r.d = mu.dist + 62; r.lado = 1; r.gritou = false; }
    if (n === 'solta') { rexMuda(r, 'atras'); r.z = -20; r.x = 0; sel.camAlvo = 1; ne.aval = 46; }
    if (n === 'perto') { sel.camAlvo = 1; ne.camT = 105; selvaAviso('ELA ESTÁ CHEGANDO!', 80); r.grito = 60; rugido(true); }
    if (n === 'fim') { selvaAviso('🏁 O ABISMO! SEGURA!', 90); }
}
function neveRexTick() {
    const r = sel.rex; r.t++; r.fase += gameSpeed * 0.42; if (r.grito > 0) r.grito--;
    let boca = 0.15, baixo = 0;
    if (r.est === 'espreita') {
        r.z = r.d - mu.dist; r.x = r.lado * 10.4; r.yaw = 2.2 * r.lado * -1; boca = r.z < 30 ? 1 : 0.1;
        if (r.z < 27 && !r.gritou) { r.gritou = true; r.grito = 80; rugido(true); shakeMag = 9; selvaAviso('O QUE FOI AQUILO?!', 80); }
        if (r.z < -25) rexMuda(r, 'fora');
    } else if (r.est === 'atras') {
        // a câmera olha para trás: rugido, a montanha racha, e volta
        if (r.t === 40) { rugido(true); r.grito = 90; shakeMag = 15; selvaAviso('O RUGIDO…', 60); }
        if (r.t === 110) { boomSound(); shakeMag = 18; selvaAviso('…SOLTOU A AVALANCHE!', 90); noise({ dur: 2.4, vol: 0.3, filter: 160 }); }
        if (r.t === 205) { sel.camAlvo = 0; selvaAviso('DESCE!!!', 70); }
        if (r.t > 100) ne.aval += (30 - ne.aval) * 0.02;
        if (ne.camT > 0 && --ne.camT === 0) sel.camAlvo = 0;
        const zz = gameOver ? -4.6 : sel.camAlvo ? -10.5 : -18;     // de costas para ele, longe o bastante para não entrar na frente da câmera
         r.z += (zz - r.z) * 0.04; r.x += (sel.x * 0.5 - r.x) * 0.03; r.yaw = 0; boca = r.grito > 0 || gameOver ? 1 : 0.35;
    } else if (r.est === 'beira') { r.z = r.d - mu.dist; r.yaw = 0; boca = r.t > 40 ? 1 : 0.4; if (r.t === 50) { rugido(true); r.grito = 80; } }

    // o abismo: arremesso, câmera de frente e pouso do outro lado
    if (!ne.voo && !gameOver && mu.dist >= ne.fim) {
        ne.voo = true; ne.vooT = 0; sel.vy = 0.235; sel.y = 0.05; sel.camAlvo = 1; ne.girando = 0; ne.vel = 1.1; mu.inv = 0;
        noise({ dur: 0.9, vol: 0.2, filter: 400, filterEnd: 3200 }); rexMuda(r, 'beira'); r.d = ne.fim - 5; r.x = 0.5;
    }
    if (ne.voo && !mu.venceu) {
        ne.vooT++; if (ne.vooT === 12) selvaAviso(cp.usa ? '🙌 BRAÇOS PRO ALTO!' : '⬆ MANOBRA!', 60);
        ne.aval = Math.max(1, ne.aval - 0.3);
        if (sel.y <= 0 && ne.vooT > 20) { mu.dist = Math.max(mu.dist, ne.fim + NE_VAO + 1); mundoVencer(mu.vidas * 100 + ne.manobras * 50); }
    }
    r.boca += (boca - r.boca) * 0.2; r.baixo += (baixo - r.baixo) * 0.15;
}

MUNDOS.neve = {
    id: 'neve', nome: 'Pico Gelado', icone: '🏂', chamada: 'Em 3D e com o corpo: desça de snowboard pela câmera',
    vitoria: 'Você escapou da avalanche!', iniciar: () => corpoEscolher(MUNDOS.neve), montar3D: p => neveCena(p), reiniciar: neveReiniciar, tick: () => neveTick(), render: () => neveRender(),
    corpo: { cor: '#8fdcff', ja: 'JÁ! INCLINE ↔️', passos: [['↔️', 'Incline para virar'], ['⬇️', 'Agache nas árvores'], ['⬆️', 'Pule os troncos'], ['🙌', 'Braços no ar: manobra']] },
    semSensor: true, tecla: neveTecla, dedo: neveDedo, pular: nevePular,
    trechos: [{ nome: 'O Pico', vel: 0.30 }, { nome: 'Nevasca', vel: 0.335 }, { nome: 'A Avalanche', vel: 0.365 }],
    estrelas: ['Saltar o abismo', 'Não usar checkpoint', 'Pegar 80% dos cristais'],
    recordeKey: 'recorde_neve', estrelasKey: 'neve_estrelas',
    dificil: { vel: 1.3, meta: 'Saltar o abismo com 1 coração', chamada: '1 coração, sem checkpoint, sem poderes. Paredes de pedra com uma passagem só' },
    progresso: () => clamp(Math.floor(mu.dist / ne.fim * 100), 0, 99),
    // caiu na avalanche: a câmera vira e a neve engole a tela
    caiu() { sel.aviso = 0; if (mu.trecho === 2) { sel.camAlvo = 1; if (sel.rex.est !== 'atras') rexMuda(sel.rex, 'atras'); sel.rex.t = 300; ne.camT = 0; } },
    barra() {
        const p = Math.min(100, Math.floor(mu.dist / ne.fim * 100));
        return `${coracoes()}<span class="active-powerup">🏂 ${p}%${mu.trecho === 2 && !mu.venceu ? ` 🏔️ ${Math.round(ne.aval)}m` : ''}</span>`;
    }
};
