/* =========================================================================
   CÉU PERDIDO 🛩️  — a fuga da ilha num monomotor, em 3D
     1. A Decolagem    — o T-Rex na pista, a beira do penhasco e o cânion de manhã
     2. O Ninhal       — tempestade no território dos pteranodontes
     3. O Rei dos Céus — mar aberto no fim da tarde, com um Quetzalcoatlus atrás
   O avião voa livre: segue o dedo para os lados e para cima e para baixo. Um
   toque faz o tonneau, o giro que espanta pterossauros.

   O chefão se vence como um caça antigo venceria: quando ele vem morder a cauda,
   um LOOPING na hora certa faz ele passar direto e dar com a cara no rochedo.

   Eixos: d = metros percorridos; sel.x = distância do meio do cânion (positivo é a
   ESQUERDA da tela); ar.y = altura sobre a água. Cena em ceu3d.js, avião em
   aviao3d.js, bichos em ptero3d.js.
   ========================================================================= */
const CE_X = 6.4, CE_BAIXO = 2.3, CE_ALTO = 13, CE_PISTA = 12, CE_BEIRA = 100, CE_SOLTA = 172, CE_GIRO = 34, CE_LOOP = 116, QZ_GOLPES = 3;
const ar = {
    y: 7, vx: 0, vy: 0, alvo: null, dedo: null, teclas: {}, giro: 0, giroT: 0, giroL: 1, pausa: 0, intro: -1, querIntro: false, rpm: 1, nuvem: 0,
    loop: 0, bandos: [], solto: [], gruda: null, q: null, mar: 1e9, fim: 0, queda: 0, final: 0, raso: 0, sombra: 0, marcas: []
};
// o cânion serpenteia (a pista é reta)
const ceC = d => { const k = clamp((d - CE_BEIRA) / 170, 0, 1); return k * k * (3 - 2 * k) * (26 * Math.sin(d / 170) + 9 * Math.sin(d / 71 + 0.6)); }, ceCd = d => ceC(d + 0.5) - ceC(d - 0.5);

/* ---------------- percurso ----------------
   Uma fila por item: tipo e posição "lado,altura" (lado de -6 a 6, + = esquerda da tela).
     a agulha de pedra (desvie)   r arco de pedra (passe pelo buraco)   p ponte de corda (por cima ou por baixo)
     b pteranodonte vindo de frente   m mergulho: ele mira e desce (saia da mira ou gire)
     o âmbar; "o2,5>-2,8" vai de um ponto ao outro.   "!" = acontecimento */
const CEU_ROTA = [
    ['o0,6>0,8', 'a-3.8 o3,7', 'a3.8 o-3,6', 'o-3,5>3,9', 'p8.5 o0,4', 'a0 o4.4,6>4.4,9', 'p4 o0,8.5', 'r0,6.5 o0,6.5', 'b3,8 b-3,5 o0,6', 'a-2.7 a5.5 o1.4,8', 'p7 o3,3.4', '!gira', 'b0,7 o-4,7', 'r2.2,6.5 o2.2,6.5', 'a3.9 a-4.5 o-0.3,5', 'o0,9>-3,4', 'r-2.2,6.5 o-2.2,6.5'],
    ['o0,7>2,6', 'b-3,7 b3,7 o0,7', 'm o2,5', 'a2.5 o-2.6,8', 'm', '!sombra', 'b-4,9 b0,6 b4,9 o0,10.5', 'r1.8,6.5 o1.8,6.5', '!gruda', 'a-3.9 a4.5 o0.3,6', 'm o-2,9', 'p6 b3,10 o-3,10', 'm', 'b-3,5 b0,9 b3,5 o0,5', 'r-2,6.5 o-2,6.5', '!gruda', 'a0 o-4.4,5>-4.4,9', 'm o3,7', 'p9 o0,5'],
    ['o0,6>3,8', 'a-3.6 o2.6,6', 'a3.6 o-2.6,5>-2.6,9', '!Q0', 'a0 o4.2,6', 'r1.6,6.5 o1.6,6.5', 'b-3,8 b3,5 o0,6.5', 'a-4.2 a4.2 o0,8', '!Q1', 'r-1.8,6.5 o-1.8,6.5', 'm o2,8', 'a4 a-4.4 o-0.2,6', 'b-3,6 b0,9 b3,6 o0,5', '!Q2']
];
/* Ataques do chefão antes da mordida final: "s" segue o avião e trava num ponto; "d" são dois em
   sequência rápida. O looping vem depois de cada lista. */
const CEU_LUTA = [['s', 's'], ['s', 'd', 's'], ['d', 's', 'd']];

/* Modo Difícil: céu sorteado. "g" = paredão de agulhas com uma passagem só, na posição dita.
   Mergulhos, carona e chefão dão menos tempo (quadros; trava = metros). */
const CEU_DIF = { passo: [45, 47, 49], vao: 1.65, trava: 44, gruda: 170, bote: 47, verde: 70, luta: [['s', 'd', 's'], ['d', 's', 'd'], ['d', 'd', 's', 'd']] };
function ceuRotaDif() {
    let u = 0, antes = '';
    const filas = (n, tipos) => Array.from({ length: n }, () => {
        let t; do t = sorteia(tipos); while (t === antes && t !== 'g');
        let f, v; const y = () => sorteia([4.5, 7, 9.5]);
        if (t === 'g') {
            // quem acabou de desviar pode estar de qualquer lado: a passagem seguinte fica por perto
            const [min, max] = { m: [0, 1.6], q: [0, 1.4], b: [0.8, 3], r: [1.5, 4] }[antes] || [2.2, 5.2];
            do v = u + sorteia([-1, 1]) * (min + Math.random() * (max - min)); while (Math.abs(v) > 5);
            u = v; f = 'g' + u.toFixed(1) + ' o' + u.toFixed(1);
        }
        if (t === 'r') { u = sorteia([-2.4, -1.2, 1.2, 2.4]); f = `r${u},6.5`; }
        if (t === 'p') f = 'p' + sorteia([5, 7, 9]);
        if (t === 'q') f = `p${sorteia([5, 7, 9])} a${u.toFixed(1)}`;              // ponte e uma agulha bem no caminho
        if (t === 'b') f = `b-4,${y()} b0,${y()} b4,${y()}`;
        if (t === 'm') f = 'm';
        antes = t; return f;
    });
    const A = ['g', 'g', 'g', 'r', 'p', 'b'], B = ['g', 'g', 'g', 'q', 'b', 'm', 'm', 'r'];
    return [['o0,6>0,8', ...filas(13, A)], [...filas(4, B), '!sombra', ...filas(3, B), '!gruda', ...filas(5, B), '!gruda', ...filas(4, B)], [...filas(3, B), '!Q0', ...filas(4, B), '!Q1', ...filas(4, B), '!Q2']];
}
function ceuAgulhas(d, u) {
    for (const lado of [-1, 1]) for (let l = u + lado * (2.9 + CEU_DIF.vao); Math.abs(l) - 2.9 < 5.6 || l * lado < 0; l += lado * 5.6) sel.obs.push({ t: 'a', d, l, y: 0 });
}
function ceuMontar() {
    sel.obs = []; sel.ambar = []; sel.eventos = []; mu.moedas = [];
    const par = (t, y0 = 7) => { const [a, b] = t.split(',').map(Number); return [a || 0, b === undefined || isNaN(b) ? y0 : b]; };
    const gota = (d, l, h) => { const m = { d, l, h, i: mu.moedas.length }; mu.moedas.push(m); sel.ambar.push(m); };
    let d = CE_SOLTA + 62;
    const dif = mu.dificil;
    (dif ? ceuRotaDif() : CEU_ROTA).forEach((filas, s) => {
        if (s) { d += 70; mu.inicio[s] = d; d += 84; } else mu.inicio[0] = 0;
        const passo = (dif ? CEU_DIF.passo : [40, 40, 43])[s];
        filas.forEach(f => {
            if (f[0] === '!') { sel.eventos.push({ d: d - passo + 8, n: f.slice(1) }); d += { gira: 0, gruda: dif ? 126 : 92, sombra: 70 }[f.slice(1)] ?? 64; return; }
            f.split(' ').forEach(q => {
                const t = q[0], r = q.slice(1);
                if (t === 'g') ceuAgulhas(d, Number(r));
                if (t === 'a') sel.obs.push({ t, d, l: par(r)[0], y: 0 });
                if (t === 'r') { const [l, y] = par(r, 6.5); sel.obs.push({ t, d, l, y }); }
                if (t === 'p') sel.obs.push({ t, d, l: 0, y: Number(r) });
                if (t === 'b') { const [l, y] = par(r); sel.obs.push({ t, d, l, y, l0: l, y0: y }); }
                if (t === 'm') sel.obs.push({ t, d, l: 0, y: 7, l0: hash(d) > 0.5 ? 7 : -7, y0: 21 });
                if (t === 'o' && !(dif && s)) { const [a, b] = r.split('>'), [l0, h0] = par(a), [l1, h1] = b ? par(b) : [l0, h0]; for (let i = 0; i < 5; i++) gota(d - 9 + i * 4.5, l0 + (l1 - l0) * i / 4, h0 + (h1 - h0) * i / 4); }
            });
            d += passo;
        });
    });
    ar.total = d; ar.mar = mu.inicio[2] - 14;
}

/* ---------------- começo ---------------- */
function ceuReiniciar() {
    zerar3D();
    faixa3 = 1;
    ceuMontar();
    const intro = mu.ck === 0 && ar.querIntro; ar.querIntro = false;
    mu.dist = intro ? 0 : mu.ck ? mu.inicio[mu.ck] : CE_SOLTA;
    sel.obs = sel.obs.filter(o => o.d > mu.dist + 40); sel.eventos = sel.eventos.filter(e => e.d >= mu.dist);
    Object.assign(ar, { y: intro ? CE_PISTA + 1.27 : 7, vx: 0, vy: 0, alvo: null, dedo: null, teclas: {}, giro: 0, giroT: 0, giroL: 1, pausa: 0, intro: intro ? 0 : -1, rpm: intro ? 0 : 1, loop: 0, solto: [], gruda: null, queda: 0, final: 0, raso: 0, sombra: 0, marcas: [], esticou: 0, raspa: 0, vaiGirar: 0, limpa: true, volta: 0 });
    ar.q = { est: 'fora', t: 0, x: 0, y: 9, z: -60, vz: 0, yaw: 0, arf: 0, rol: 0, boca: 0, arma: 0, olhaX: 0, golpes: mu.ck === 2 ? 0 : 0, fila: [], rodada: 0, mira: null, bate: 1, dobra: 0 };
    baseGameSpeed = mundoVel(); gameSpeed = intro ? 0 : baseGameSpeed;
    comecar3D();
    setMusicMood(mu.trecho === 1 ? 'tensao' : 'vale');
    document.getElementById('duckBtn').style.display = 'none';
    if (intro) document.getElementById('phaseText').classList.remove('show'); else if (mu.trecho === 0) selvaDica('ceu', '✥ ARRASTE: O AVIÃO SEGUE O DEDO', 150);
}

/* ---------------- controles ---------------- */
const ceuSolto = () => !gameOver && !gamePaused && ar.intro < 0 && !ar.loop;
function ceuTecla(c, v) {
    const k = { ArrowLeft: 'e', KeyA: 'e', ArrowRight: 'd', KeyD: 'd', ArrowUp: 'c', KeyW: 'c', ArrowDown: 'b', KeyS: 'b' }[c];
    if (k) ar.teclas[k] = v; else if (c === 'ShiftLeft' && v) ceuGirar();
}
const ceuEscala = () => 2 * CE_X / Math.min(window.innerWidth * 0.62, 320);           // metros de céu por pixel de dedo
// o avião vai para onde o dedo leva, medido a partir de onde ele estava ao tocar
function ceuDedo(dx, dy) {
    if (dx === null) { ar.dedo = null; return false; }
    if (!ar.dedo) ar.dedo = { x: ar.alvo ? ar.alvo[0] : sel.x, y: ar.alvo ? ar.alvo[1] : ar.y, lado: sel.camAlvo ? -1 : 1, ox: dx, oy: dy };          // ox, oy: o dedo que ficou na tela durante o looping já andou
    const D = ar.dedo, s = ceuEscala();
    // a câmera virou no meio do arrasto: recomeça daqui, com os lados trocados
    if (D.lado !== (sel.camAlvo ? -1 : 1)) { D.lado *= -1; D.x = sel.x + D.lado * (dx - D.ox) * s; }
    // a folga de 8 px é só para o toque não virar arrasto: depois de sair dela, voltar ao começo também vale
    if (Math.hypot(dx, dy) > 8) D.vira = true;
    if (D.vira) ar.alvo = [clamp(D.x - D.lado * (dx - D.ox) * s, -CE_X, CE_X), clamp(D.y - (dy - D.oy) * s, CE_BAIXO, CE_ALTO)];
    return Math.hypot(dx, dy) > 14;
}
function ceuGirar() {
    if (gameOver || gamePaused) return;
    if (ar.intro >= 0) { if (ar.intro > 30) ceuPularIntro(); return; }
    if (ar.loop) return;
    const q = ar.q; if (q.est === 'furia' && q.t >= 34) { ceuLooping(); return; }
    if (ar.giroT || (ar.pausa > 0 && !temPoder('triplo'))) return;
    ar.giroT = 1; ar.giroL = ar.vx > 0.02 ? -1 : ar.vx < -0.02 ? 1 : ar.gruda ? ar.gruda.lado : ar.giroL; ar.pausa = CE_GIRO + 16;
    noise({ dur: 0.45, vol: 0.13, filter: 700, filterEnd: 3400 }); tone({ freq: 170, freqEnd: 300, dur: 0.35, type: 'sawtooth', vol: 0.05 });
}
const ceuGirando = () => ar.giroT > 0 && ar.giroT < CE_GIRO;

/* ---------------- a decolagem ---------------- */
function ceuIntro() {
    const t = ar.intro++, r = sel.rex, antes = mu.dist;
    if (t === 0) { sel.cam = sel.camAlvo = 1; rexMuda(r, 'fora'); }
    if (t === 14 || t === 34) { ar.tosse = 1; noise({ dur: 0.16, vol: 0.2, filter: 420 }); tone({ freq: 70, freqEnd: 38, dur: 0.2, type: 'square', vol: 0.12 }); }
    ar.rpm = t < 12 ? 0 : t < 54 ? 0.14 + 0.05 * Math.sin(t * 0.9) : t < 92 ? 0.42 : 1;
    if (t === 54) { ar.tosse = 3; boomSound(); selvaAviso('PEGOU!', 46); }
    if (t === 74) { rexMuda(r, 'corre'); r.z = -44; r.x = 2.4; rugido(true); r.grito = 80; selvaAviso('ELA ACHOU A PISTA!', 80); shakeMag = 8; }
    if (t > 92) gameSpeed = Math.min(baseGameSpeed, gameSpeed + 0.0046);
    if (t === 150) selvaAviso('VAI, VAI, VAI!', 60);
    mu.dist += gameSpeed;
    // rodas no chão até ter velocidade; sobe um pouco e despenca ao perder a pista
    const chao = CE_PISTA + 1.27, d = mu.dist;
    if (d < 78) { ar.y = chao + (gameSpeed > 0.05 ? Math.abs(Math.sin(d * 1.7)) * 0.03 : 0); ar.vy = 0; if (gameSpeed > 0.3 && t % 16 === 0) shakeMag = Math.max(shakeMag, 1.6); }
    else if (d < CE_BEIRA + 4) ar.vy += (0.02 - ar.vy) * 0.05; else if (d < CE_BEIRA + 34) ar.vy = Math.max(-0.2, ar.vy - 0.008); else ar.vy += (clamp((7 - ar.y) * 0.05, -0.1, 0.12) - ar.vy) * 0.075;
    ar.y = Math.max(CE_BAIXO, ar.y + ar.vy);
    if (d > 84 && sel.camAlvo) sel.camAlvo = 0;
    if (antes < CE_BEIRA && d >= CE_BEIRA) { selvaAviso('SEGURAAA!', 60); noise({ dur: 1.2, vol: 0.14, filter: 500, filterEnd: 2600 }); }
    if (antes < CE_BEIRA + 46 && d >= CE_BEIRA + 46) { selvaAviso('VOOU!', 50); phaseSound(); }
    if (d >= CE_SOLTA) ceuPularIntro();
}
function ceuPularIntro() {
    mu.dist = Math.max(mu.dist, CE_SOLTA); if (ar.y > CE_ALTO || ar.y < 4) ar.y = 7; ar.intro = -1; ar.rpm = 1; gameSpeed = baseGameSpeed; sel.camAlvo = 0; ar.alvo = null; ar.dedo = null;
    if (sel.rex.est !== 'beira') rexMuda(sel.rex, 'fora');
    showPhaseText('🛩️ ' + mundo.trechos[0].nome); selvaDica('ceu', '✥ ARRASTE: O AVIÃO SEGUE O DEDO', 150);
}
function ceuRexTick() {
    const r = sel.rex; if (r.est === 'fora') return;
    r.t++; r.fase += (r.est === 'corre' ? 0.5 : 0) * 0.42; if (r.grito > 0) r.grito--; r.yaw = 0;
    if (r.est === 'corre') {
        const abs = mu.dist + r.z + 0.02, passo = Math.max(gameSpeed + (r.z < -9 ? 0.15 : r.z < -6.8 ? 0.02 : -0.02), 0.22);
        r.z += passo - gameSpeed; r.x += (0.3 - r.x) * 0.02; r.baixo += ((r.z > -11 ? 0.6 : 0.1) - r.baixo) * 0.06; r.boca += ((r.t % 60 < 34 ? 1 : 0.2) - r.boca) * 0.2;
        if (r.t % 13 === 0) { noise({ dur: 0.16, vol: 0.2, filter: 130 }); shakeMag = Math.max(shakeMag, 3); }
        if (abs > CE_BEIRA - 7) { rexMuda(r, 'beira'); r.d = mu.dist + r.z; }
    } else { r.z = r.d - mu.dist; r.baixo *= 0.9; r.boca += ((r.t > 12 && r.t < 110 ? 1 : 0.2) - r.boca) * 0.15; if (r.t === 14) { rugido(true); r.grito = 90; } if (r.z < -190) rexMuda(r, 'fora'); }
}

/* ---------------- passo de jogo ---------------- */
function ceuTick() {
    uni3.uTempo.value += 1 / 60;
    if (sel.aviso > 0) sel.aviso--;
    if (sel.raio > 0) sel.raio *= 0.9;
    if (sel.tropeco > 0) sel.tropeco--;
    if (ar.pausa > 0) ar.pausa--;
    ceuRexTick();
    if (gameOver) { ceuDepois(); return; }
    if (ar.intro >= 0) { ceuIntro(); aviaoSom(ar.rpm); selvaChuvaSom(gameSpeed * 0.12); return; }
    ceuVoar();

    if (mu.trecho < 2 && mu.dist >= mu.inicio[mu.trecho + 1]) {
        trecho3D(); setMusicMood(mu.trecho === 1 ? 'tensao' : 'vale');
    }
    // na divisa dos trechos o avião atravessa uma nuvem: é lá dentro que o céu troca
    ar.nuvem = 0; for (const i of [1, 2]) ar.nuvem = Math.max(ar.nuvem, 1 - Math.pow(clamp(Math.abs(mu.dist - mu.inicio[i]) / 52, 0, 1), 3));
    if (sel.eventos.length && mu.dist >= sel.eventos[0].d) ceuEvento(sel.eventos.shift().n);

    ceuObstaculos(); if (gameOver) return;
    ceuAmbar(); ceuGrudado(); ceuChefe(); if (gameOver) return;

    // voo rasante: a hélice levanta água e paga pontos
    if (ar.y < 3.2 && !sel.camAlvo) { if (++ar.raso % 70 === 0) { score += 20; addCombo(); selvaAviso('💦 RASANTE! +20', 40); coinSound(); } } else ar.raso = 0;
    if (mu.trecho === 1 && --sel.raioT <= 0) selvaRaio(170 + Math.random() * 260);
    aviaoSom(1 - clamp(ar.vy, -0.1, 0.12) * 1.3); selvaChuvaSom(0.05 + (mu.trecho === 1 ? 0.12 : 0) + Math.abs(ar.vx) * 0.25 + (ceuGirando() ? 0.12 : 0));
    updateCombo(); score += 0.1; checarDesafio();
}
function ceuVoar() {
    gameSpeed += (baseGameSpeed * (1 - clamp(ar.vy, -0.15, 0.15) * 0.5) - gameSpeed) * 0.04;
    mu.dist += gameSpeed; if (mu.inv > 0) mu.inv--; cascaTick();
    if (ar.loop) { if (++ar.loop > CE_LOOP) { ar.loop = 0; ar.pausa = 10; } }
    else {
        const T = ar.teclas, forte = temPoder('planar') ? 1.22 : 1, V = 0.178 * forte, inv = sel.camAlvo ? -1 : 1; let vx, vy;
        if (T.e || T.d || T.c || T.b) { ar.alvo = null; vx = ((T.e ? 1 : 0) - (T.d ? 1 : 0)) * inv * V; vy = ((T.c ? 1 : 0) - (T.b ? 1 : 0)) * V * 0.85; }
        else if (ar.alvo) { vx = clamp((ar.alvo[0] - sel.x) * 0.1, -V, V); vy = clamp((ar.alvo[1] - ar.y) * 0.1, -V * 0.85, V * 0.85); } else vx = vy = 0;
        if (ar.gruda && ar.gruda.est === 'preso') { vx = vx * 0.55 + ar.gruda.lado * 0.05; vy = vy * 0.6 - 0.02; }
        ar.vx += (vx - ar.vx) * 0.115; ar.vy += (vy - ar.vy) * 0.115;
    }
    if (!ar.loop) { sel.x += ar.vx; ar.y += ar.vy; }
    if (Math.abs(sel.x) > CE_X) { sel.x = Math.sign(sel.x) * CE_X; ar.vx *= 0.5; } if (ar.y < CE_BAIXO) { ar.y = CE_BAIXO; ar.vy *= 0.5; } if (ar.y > CE_ALTO) { ar.y = CE_ALTO; ar.vy *= 0.5; }
    if (ar.giroT && ++ar.giroT > CE_GIRO) ar.giroT = 0;
}
// onde o corpo do avião está (o looping tira ele do caminho)
const ceuLivre = () => mu.inv > 0 || ar.loop > 0;

const CE_DICAS = { a: null, r: '🎯 PASSE PELO BURACO', p: '↕️ POR CIMA OU POR BAIXO', b: null, m: '⚠️ SAIA DA MIRA!' };
function ceuObstaculos() {
    for (const o of sel.obs) {
        const z = o.d - mu.dist; if (z > 190) continue;
        if (CE_DICAS[o.t] && z < 105 && z > 0 && !sel.camAlvo) selvaDica('ceu_' + o.t, CE_DICAS[o.t], 90);
        if (o.t === 'b' && !o.fora) { o.fase = (o.fase || o.d) + 0.02; o.l = o.l0 + Math.sin(o.fase * 2) * 0.5; o.y = o.y0 + Math.sin(o.fase * 2.7) * 0.35; if (z < 60 && !o.gritou) { o.gritou = true; guincho(false, 0.7); } }
        if (o.t === 'm' && !o.fora) ceuMergulho(o, z);
        if (z < -2.5 && !o.passou) { o.passou = true; if (!o.bateu) { score += 10 * (1 + Math.min(combo, 20) * 0.05); addCombo(); if (o.quase && !o.fora) { score += 15; selvaAviso('😎 RASPOU! +15', 36); tone({ freq: 700, freqEnd: 1400, dur: 0.14, type: 'triangle', vol: 0.1 }); } } }
        const fundo = o.t === 'a' || o.t === 'r' ? 1.7 : 1.1; if (z > fundo || z < -fundo || o.bateu || o.fora) continue;
        const dx = Math.abs(sel.x - o.l), dy = Math.abs(ar.y - o.y); let bate3 = false;
        if (o.t === 'a') { bate3 = dx < 2.9; o.quase = dx < 4.0; }
        if (o.t === 'r') { bate3 = Math.pow(dx / 4.0, 2) + Math.pow(dy / 5.4, 2) > 1; }
        if (o.t === 'p') { bate3 = dy < 1.05; o.quase = dy < 1.7; }
        if (o.t === 'b' || o.t === 'm') { bate3 = dx < 2.5 && dy < 1.25; o.quase = dx < 3.7 && dy < 2.2; }
        if (!bate3) continue;
        if ((o.t === 'b' || o.t === 'm') && ceuGirando()) { ceuEspantar(o); continue; }
        if (o.t === 'a' && ceuGirando() && temPoder('meteoro')) { o.fora = 1; ceuEstilhaco(o, 26); boomSound(); shakeMag = 12; score += 25; selvaAviso('☄️ QUEBROU!', 40); continue; }
        if (ceuLivre()) continue;
        o.bateu = true; if (o.t === 'b' || o.t === 'm') { ceuEspantar(o, true); }
        ceuFerir(); if (gameOver) return;
    }
    sel.obs = sel.obs.filter(o => o.d - mu.dist > -60);
}
// o pteranodonte fica alto, à frente; a mira persegue o avião, trava, e ele desce em linha reta até ela
function ceuMergulho(o, z) {
    const mira = 118, trava = mu.dificil ? CEU_DIF.trava : 58;
    if (z > mira) return;
    if (!o.mirou) { o.mirou = true; guincho(false); }
    if (z > trava) { o.ml = o.ml === undefined ? sel.x : o.ml + (sel.x - o.ml) * 0.1; o.my = o.my === undefined ? ar.y : o.my + (ar.y - o.my) * 0.1; }
    else if (!o.travou) { o.travou = true; tone({ freq: 880, dur: 0.09, type: 'square', vol: 0.07 }); tone({ freq: 880, dur: 0.09, type: 'square', vol: 0.07, delay: 0.12 }); guincho(false, 1.3); }
    const k = clamp((trava - z) / trava, 0, 1.6), e = k * k * (3 - 2 * Math.min(1, k)); o.k = k;
    o.l = o.l0 + (o.ml - o.l0) * Math.min(1, e); o.y = o.y0 + (o.my - o.y0) * Math.min(1, e); if (k > 1) { o.y -= (k - 1) * 9; }
}
function ceuEspantar(o, bateu) {
    o.fora = 1; o.voa = { vx: (o.l - sel.x || 0.4) * 0.05 + ar.giroL * 0.05, vy: 0.1, g: 0 }; ar.penas = { l: o.l, y: o.y, z: o.d - mu.dist, n: 16 }; guincho(false, 1.2);
    if (bateu) return;
    score += 40; addCombo(); addCombo(); killSound(); shakeMag = Math.max(shakeMag, 4); selvaAviso(['🌀 XÔ!', '🌀 SAI PRA LÁ!', '🌀 TONNEAU!'][mu.vidas % 3], 40);
}
function ceuFerir() {
    const v = mu.vidas; selvaFerir(); if (mu.vidas < v) { ar.limpa = false; ar.fagulha = 1; ar.vy += 0.03; }
}
function ceuEstilhaco(o, n) { ar.entulho = { l: o.l, d: o.d, n }; }
function ceuAmbar() {
    const ima = temPoder('ima');
    for (const m of sel.ambar) {
        const z = m.d - mu.dist; if (z > 26 || z < -2) continue;
        if (ima && z < 22) { m.l += (sel.x - m.l) * 0.14; m.h += (ar.y - m.h) * 0.14; }
        if (Math.abs(z) > 1.3 || mu.pegas.has(m.i) || ar.loop || Math.abs(m.l - sel.x) > 2.7 || Math.abs(m.h - ar.y) > 1.5) continue;
        mu.pegas.add(m.i); ganharMoedas(COIN_RUN); runCoins += COIN_RUN; score += 5; coinSound(); addCombo();
    }
}

/* ---------------- carona: um deles agarra a asa ---------------- */
function ceuGrudado() {
    const g = ar.gruda; if (!g) return;
    g.t++;
    if (g.est === 'vem') { if (g.t > 58) { g.est = 'preso'; g.t = 0; guincho(false, 1.4); shakeMag = 7; hitSound(); selvaAviso('🌀 ELE GRUDOU! TOQUE E GIRE!', 170); } return; }
    if (g.est === 'preso') {
        if (g.t % 40 === 0) { shakeMag = Math.max(shakeMag, 3); guincho(false, 0.6); }
        if (ceuGirando() && ar.giroT > 12) { g.est = 'sai'; g.t = 0; score += 60; addCombo(); addCombo(); killSound(); ar.penas = { l: sel.x + g.lado * 2.2, y: ar.y, z: 0, n: 22 }; selvaAviso('😂 TCHAU!', 50); return; }
        if (g.t > (mu.dificil ? CEU_DIF.gruda : 260)) { g.est = 'sai'; g.t = 0; ceuFerir(); }
    } else if (g.t > 90) ar.gruda = null;
}

/* ---------------- acontecimentos ---------------- */
function ceuEvento(n) {
    if (n === 'gira') selvaDica('gira', '👆 TOQUE: O AVIÃO GIRA E ESPANTA ELES', 130);
    if (n === 'gruda') { const l = hash(mu.dist) > 0.5 ? 1 : -1; ar.gruda = { est: 'vem', t: 0, lado: l }; guincho(false); }
    if (n === 'sombra') { ar.q.est = 'passa'; ar.q.t = 0; }
    if (n[0] === 'Q') { const q = ar.q; q.rodada = Number(n[1]); q.fila = (mu.dificil ? CEU_DIF.luta : CEU_LUTA)[q.rodada].flatMap(a => a === 'd' ? ['d', 'D'] : [a]); q.total = q.fila.length; q.est = 'chega'; q.t = 0; ar.alvo = null; }
}

/* ---------------- o Quetzalcoatlus ----------------
   chega → segue → mira → bote → … → furia → (looping) → passou → bateu → cai
   x, y e z são relativos à posição do jogador na pista: z < 0 é atrás do avião. */
const ceuLutando = () => ['chega', 'segue', 'mira', 'bote', 'furia'].includes(ar.q.est);
function qzMuda(e) { ar.q.est = e; ar.q.t = 0; }
function ceuChefe() {
    const q = ar.q; if (q.est === 'fora') return;
    q.t++; let X = q.x, Y = q.y, Z = q.z, s = 0.05, sz = 0.05, boca = 0.1, arma = 0, bate = 0.7, dobra = 0, yaw = 0, arf = 0;
    if (ceuLutando() && (q.est !== 'chega' || q.t > 44)) {          // enquanto ele ataca, o que vem pela frente espera: a câmera não vê
        const g = gameSpeed; sel.obs.forEach(o => { if (o.d > mu.dist) o.d += g; }); sel.ambar.forEach(o => { if (o.d > mu.dist) o.d += g; }); sel.eventos.forEach(o => { o.d += g; }); ar.total += g; ar.esticou += g;
    }
    if (q.est === 'passa') {
        // só um vulto enorme, visto nos clarões
        if (q.t === 1) { q.x = -26; q.y = 25; q.z = 70; selvaAviso('…', 30); }
        if ([26, 58, 92].includes(q.t)) selvaRaio(200); if (q.t === 34) { guincho(true, 0.9); selvaAviso('O QUE É AQUILO?!', 90); shakeMag = 6; }
        q.x += 0.36; q.z += 0.12; q.yaw = 1.2; q.rol = -0.22; q.bate = 0.6; q.boca = q.t > 30 && q.t < 90 ? 0.8 : 0; if (q.t > 170) qzMuda('fora'); return;
    }
    if (q.est === 'chega') {
        if (q.t === 1) { q.x = 0; q.y = 26; q.z = -34; q.yaw = 0; q.rol = 0; q.mira = null; sel.ensinou.qz ? 0 : selvaAviso('ESSA SOMBRA…', 60); }
        ar.sombra = clamp(q.t / 40, 0, 1) * clamp((120 - q.t) / 40, 0, 1);
        if (q.t === 50) sel.camAlvo = 1;
        if (q.t === 104) { guincho(true, 1.2); shakeMag = 15; selvaAviso(q.rodada ? 'ELE VOLTOU!' : 'QUETZALCOATLUS!', 90); sel.ensinou.qz = true; }
        X = sel.x * 0.5; Y = q.t < 60 ? 22 : ar.y + 4.4; Z = q.t < 60 ? -26 : -13; boca = q.t > 96 && q.t < 165 ? 1 : 0; bate = 1;
        if (q.t > 176) qzMuda('segue');
    } else if (q.est === 'segue') {
        X = sel.x * 0.6 + Math.sin(q.t * 0.05) * 1.6; Y = ar.y + 4.2 + Math.sin(q.t * 0.07) * 0.6; Z = -13;
        if (q.t > 26) { if (q.fila.length) { q.golpe = q.fila.shift(); qzMuda('mira'); guincho(true, 0.45); selvaDica('mira', '🎯 SAIA DA MIRA!', 90); } else { qzMuda('furia'); q.mira = null; guincho(true, 1); selvaAviso('👆 TOQUE NO VERDE!', 76); } }
    } else if (q.est === 'mira') {
        const solta = q.golpe === 's' ? 36 : q.golpe === 'd' ? 28 : 16, T = solta + (mu.dificil ? CEU_DIF.bote : 52);          // do travar à mordida: 1 s. Sair do raio leva 0,4
        if (q.t === 1 || !q.mira) q.mira = [sel.x, ar.y]; if (q.t < solta) { q.mira[0] += (sel.x - q.mira[0]) * 0.16; q.mira[1] += (ar.y - q.mira[1]) * 0.16; }
        if (q.t === solta) { tone({ freq: 760, dur: 0.09, type: 'square', vol: 0.08 }); tone({ freq: 760, dur: 0.09, type: 'square', vol: 0.08, delay: 0.12 }); }
        q.preso = q.t >= solta; X = q.mira[0]; Y = q.mira[1] + 3.6; Z = -11.5; s = 0.1; arma = clamp(q.t / solta, 0, 1); boca = arma; bate = 0.9;
        if (q.t > T) { qzMuda('bote'); noise({ dur: 0.35, vol: 0.2, filter: 500, filterEnd: 2200 }); }
    } else if (q.est === 'bote') {
        X = q.mira[0]; Y = q.mira[1] - 0.6; Z = q.t < 13 ? -5.6 : -13; s = 0.3; sz = q.t < 13 ? 0.3 : 0.09; boca = q.t < 11 ? 1 : 0; dobra = q.t < 14 ? 0.5 : 0;
        if (q.t >= 8 && q.t <= 14 && !ceuGirando() && Math.hypot(sel.x - q.mira[0], (ar.y - q.mira[1]) * 1.15) < 2.6) { ceuFerir(); if (gameOver) return; }
        if (q.t === 11) { noise({ dur: 0.1, vol: 0.3, filter: 2600 }); shakeMag = Math.max(shakeMag, 5); if (mu.inv <= 0) { score += 15; addCombo(); } }
        if (q.t > (q.golpe === 'd' ? 20 : 32)) { q.mira = null; qzMuda(q.golpe === 'd' ? 'segue' : 'segue'); if (q.golpe === 'd') q.t = 20; }
    } else if (q.est === 'furia') {
        X = sel.x; Y = ar.y + (q.t < 34 ? 4 : 2.6); s = 0.12; Z = q.t < 34 ? -13 : -10; sz = 0.07; boca = clamp(q.t / 30, 0, 1); arma = clamp(q.t / 40, 0, 1) * 0.8; bate = 1; dobra = q.t > 40 ? 0.25 : 0;
        if (q.t === 34) { tone({ freq: 1180, dur: 0.12, type: 'triangle', vol: 0.12 }); tone({ freq: 1560, dur: 0.16, type: 'triangle', vol: 0.12, delay: 0.1 }); }
        if (q.t > (mu.dificil ? CEU_DIF.verde : 74)) { ceuFerir(); if (gameOver) return; selvaAviso('👆 ESPERE O VERDE E TOQUE!', 80); q.fila = ['s']; qzMuda('segue'); q.z = -12; }
    } else if (q.est === 'passou') {
        // passou direto por baixo do looping e agora procura o avião olhando para trás
        const T = q.t; q.z += T < 30 ? 0.46 : T < CE_LOOP ? 0.27 : 0.16; q.y += (6.4 - q.y) * 0.04; q.x += (q.rx - q.x) * 0.045; yaw = 0; q.rol += (Math.sin(T * 0.08) * 0.12 - q.rol) * 0.1; boca = T < 24 ? 1 : 0.35; q.olhaX += ((T > 60 ? (T % 70 < 35 ? 2.1 : -2.1) : 0) - q.olhaX) * 0.08; bate = 0.8;
        if (T === CE_LOOP - 8) { sel.camAlvo = 0; selvaAviso('ELE NÃO ESTÁ OLHANDO…', 60); }
        if (mu.dist + q.z >= q.rocha - 2.4) ceuPancada();
        q.boca += (boca - q.boca) * 0.2; q.arma *= 0.9; q.bate = bate; q.dobra = 0; q.yaw += (0 - q.yaw) * 0.1; q.arf *= 0.9; return;
    } else if (q.est === 'bateu') {
        // despenca girando, bate na água e some
        q.vy -= 0.0085; q.y += q.vy; q.z += 0.06 - gameSpeed * 0.55; q.rol += 0.09; q.arf += 0.03; q.boca = 1; q.bate = 0.15; q.dobra = 0.6; q.olhaX *= 0.9;
        if (q.y < 0 && !q.molhou) { q.molhou = true; ar.agua = { l: q.x, z: q.z, n: 70 }; noise({ dur: 1.4, vol: 0.3, filter: 1500, filterEnd: 200 }); shakeMag = 10; }
        if (q.t > 130) { if (q.golpes >= QZ_GOLPES) { if (!ar.final) ceuVitoria(); } else qzMuda('fora'); }
        if (q.golpes >= QZ_GOLPES && q.t === 84) ceuVitoria();
        return;
    }
    if (gameOver) return;
    const ox = q.x; q.x += (X - q.x) * s; q.y += (Y - q.y) * s; q.z += (Z - q.z) * sz;
    q.rol += (clamp((q.x - ox) * -3.2, -0.6, 0.6) - q.rol) * 0.12; q.yaw += (yaw - q.yaw) * 0.1; q.arf += (arf - q.arf) * 0.1; q.boca += (boca - q.boca) * 0.2; q.arma += (arma - q.arma) * 0.16; q.bate = bate; q.dobra = dobra; q.olhaX += (0 - q.olhaX) * 0.1;
}
function ceuLooping() {
    const q = ar.q; ar.loop = 1; ar.giroT = 0; ar.vx *= 0.3; ar.vy = 0; ar.alvo = null; ar.dedo = null; q.rx = (sel.x > 0 ? -1 : 1) * 2.4; q.rocha = mu.dist + 172; qzMuda('passou');
    // o resto do percurso fica para depois do rochedo
    { const L = 212; for (const G of [sel.obs, sel.ambar, sel.eventos]) G.forEach(o => { if (o.d > mu.dist) o.d += L; }); ar.total += L; ar.esticou += L; }
    ar.marcas = [{ d: q.rocha, l: q.rx, ultimo: q.golpes === QZ_GOLPES - 1 }];
    score += 100; addCombo(); addCombo(); addCombo(); selvaAviso('🌀 LOOPIIIING!', 80); dashSound(); noise({ dur: 1.5, vol: 0.16, filter: 400, filterEnd: 3000 });
}
function ceuPancada() {
    const q = ar.q; q.golpes++; qzMuda('bateu'); q.vy = 0.12; q.molhou = false; ar.marcas.forEach(m => { m.caiu = 1; }); ceuEstilhaco({ l: q.rx, d: q.rocha }, 40);
    ar.penas = { l: q.x, y: q.y, z: q.z, n: 40 }; boomSound(); guincho(true, 1.2); shakeMag = 20; hitStop = 6; flash = 0.35; score += 150;
    selvaAviso(q.golpes >= QZ_GOLPES ? '💥 ACABOU!' : `💥 NA PEDRA! ${q.golpes}/${QZ_GOLPES}`, 90); sel.camAlvo = 0;
}

/* ---------------- fim ---------------- */
function ceuVitoria() {
    ar.final = 1; ar.loop = 0; mundoVencer(mu.vidas * 100 + (ar.limpa ? 200 : 0)); deathTimer = 250; setMusicMood('fazenda');
}
function ceuDepois() {
    if (mu.venceu) { ar.final++; mu.dist += gameSpeed; ar.vx += (clamp(-sel.x * 0.03, -0.05, 0.05) - ar.vx) * 0.05; ar.vy += (clamp((8.5 - ar.y) * 0.03, -0.04, 0.05) - ar.vy) * 0.05; sel.x += ar.vx; ar.y += ar.vy; aviaoSom(0.8); ceuChefeCai(); return; }
    // o motor morre, o avião cai na água e o piloto desce de paraquedas
    const t = ++ar.queda; if (t === 1) { ar.gruda = null; ar.loop = 0; ar.giroT = 0; ar.px = sel.x; ar.py = ar.y; ar.vq = 0.05; ar.molhou = false; sel.camAlvo = ceuLutando() ? sel.camAlvo : 0; }
    gameSpeed += (0.2 - gameSpeed) * 0.03; mu.dist += gameSpeed; ar.rpm = Math.max(0.12, 1 - t / 30);
    ar.vq -= 0.0032; ar.y = Math.max(-3, ar.y + ar.vq); if (ar.y < 0.3 && !ar.molhou) { ar.molhou = true; ar.agua = { l: sel.x, z: ar.queda * 0.05, n: 60 }; noise({ dur: 1.2, vol: 0.26, filter: 1400, filterEnd: 200 }); shakeMag = 8; }
    ar.py += t < 26 ? 0.16 - t * 0.004 : -0.022; ar.px += Math.sin(t * 0.03) * 0.01; const q = ar.q; if (ceuLutando() || q.est === 'passou') { q.t++; q.y += 0.05; q.z -= 0.05; q.boca = 0.6; q.arma *= 0.9; q.bate = 1; q.mira = null; }
}
function ceuChefeCai() { const q = ar.q; if (q.est === 'bateu') { q.t++; q.vy -= 0.0085; q.y = Math.max(-9, q.y + q.vy); q.z -= gameSpeed * 0.9; q.rol += 0.05; if (q.y < 0 && !q.molhou) { q.molhou = true; ar.agua = { l: q.x, z: q.z, n: 70 }; } } }

/* ---------------- ronco do motor radial ----------------
   Sete explosões a cada duas voltas: uma serra grave, cortada por outra mais lenta, mais o
   sopro da hélice. rpm de 0 a 1. */
let aviaoNo = null;
function aviaoSom(rpm) {
    const v = !soundEnabled || gamePaused ? 0 : rpm < 0.02 ? 0 : 0.05 + rpm * 0.055;
    if (!aviaoNo) {
        if (!v) return; const ac = getAudio(); if (!ac) return;
        const a = ac.createOscillator(), b = ac.createOscillator(), lfo = ac.createOscillator(), prof = ac.createGain(), corte = ac.createGain(), f = ac.createBiquadFilter(), g = ac.createGain(), s = ac.createBufferSource(), fs = ac.createBiquadFilter(), gs = ac.createGain();
        a.type = 'sawtooth'; b.type = 'square'; lfo.type = 'triangle'; f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 1.2; prof.gain.value = 0.42; corte.gain.value = 0.58; g.gain.value = 0;
        s.buffer = getNoise(ac); s.loop = true; fs.type = 'bandpass'; fs.frequency.value = 320; fs.Q.value = 0.8; gs.gain.value = 0.5;
        lfo.connect(prof); prof.connect(corte.gain); a.connect(corte); b.connect(corte); s.connect(fs); fs.connect(gs); gs.connect(corte); corte.connect(f); f.connect(g); g.connect(masterGain); [a, b, lfo, s].forEach(n => n.start());
        aviaoNo = { a, b, lfo, f, g, ac, v: 0, r: 0 };
    }
    const N = aviaoNo, t = N.ac.currentTime;
    if (Math.abs(N.v - v) > 0.003 || (!v && N.v)) { N.v = v; N.g.gain.setTargetAtTime(v, t, 0.08); }
    if (v && Math.abs(N.r - rpm) > 0.008) { N.r = rpm; const h = 24 + rpm * 74; N.a.frequency.setTargetAtTime(h, t, 0.09); N.b.frequency.setTargetAtTime(h * 0.503, t, 0.09); N.lfo.frequency.setTargetAtTime(h / 3.5, t, 0.09); N.f.frequency.setTargetAtTime(240 + rpm * 420, t, 0.1); }
}

MUNDOS.ceu = {
    id: 'ceu', nome: 'Céu Perdido', icone: '🛩️', chamada: 'Em 3D: fuja da ilha de avião, com os pterossauros atrás',
    vitoria: 'Você fugiu da ilha!', montar3D: p => ceuCena(p), reiniciar: ceuReiniciar, tick: ceuTick, render: () => ceuRender(),
    iniciar: () => { ar.querIntro = true; return abrir3D(MUNDOS.ceu); },
    semSensor: true, setas: true, mouse: true, doisDedos: true, tecla: ceuTecla, dedo: ceuDedo, pular: ceuGirar,
    poderes: { triplo: 'gire quantas vezes quiser, sem esperar', planar: 'o avião responde mais rápido', meteoro: 'girando, você quebra as pedras' },
    trechos: [{ nome: 'A Decolagem', vel: 0.56 }, { nome: 'O Ninhal', vel: 0.6 }, { nome: 'O Rei dos Céus', vel: 0.63 }],
    estrelas: ['Vencer o Quetzalcoatlus', 'Não usar checkpoint', 'Pegar 80% do âmbar'],
    recordeKey: 'recorde_ceu', estrelasKey: 'ceu_estrelas',
    dificil: { vel: 1.2, meta: 'Vencer o Quetzalcoatlus com 1 coração', chamada: '1 coração, sem checkpoint, sem poderes. Agulhas com uma passagem só e um chefão mais rápido' },
    progresso: () => clamp(Math.floor((mu.dist - ar.esticou) / (ar.total - ar.esticou) * 100), 0, 99),
    caiu() { sel.aviso = 0; deathTimer = 130; selvaAviso('🪂 PULOU A TEMPO!', 70); },
    barra() {
        const q = ar.q, p = clamp(Math.floor((mu.dist - ar.esticou) / (ar.total - ar.esticou) * 100), 0, 100);
        return `${coracoes()}<span class="active-powerup">${mu.trecho === 2 && (q.golpes || ceuLutando()) ? '💥 ' + '●'.repeat(q.golpes) + '○'.repeat(QZ_GOLPES - q.golpes) : '🛩️ ' + p + '%'}</span>`;
    }
};
