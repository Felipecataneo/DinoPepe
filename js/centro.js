/* =========================================================================
   CENTRO DE VISITANTES 🏛️  — dentro do prédio abandonado, em 3D
     1. O Saguão  — corrida entre os fósseis; a luz acaba e alguém ronda no balcão
     2. A Cozinha — raptors caçando: aqui não se corre, se esconde
     3. A Fuga    — a matilha atrás, o cerco no saguão e o T-Rex entrando pela parede

   Usa o motor da Selva (selva.js): "sel" é o jogador, sel.rex o T-Rex e sel.obs
   os obstáculos. "ct" guarda o que é desta fase; ct.raps são os três raptors.

   Na Cozinha o Dino anda devagar e:
     • trocar de trilha é saltar a bancada para o corredor do lado;
     • arrastar para baixo (ou segurar ⬇) esconde atrás dela, e ele engatinha;
     • quem está de pé na vista de um raptor enche o alerta (ct.alerta, 0 a 1). Cheio, ele ataca;
     • no corredor do raptor não há onde se esconder.

   Com a câmera (corpo.js), o lugar do corpo é a trilha e agachar é agachar mesmo:
   o Dino fica escondido enquanto a pessoa estiver abaixada (centroCorpo).
   ========================================================================= */
const CENTRO_FAIXA = 2.1, CE_ANDA = 0.076, CE_ENGATINHA = 0.036;
const CE_CORPO = 0.86;          // com o corpo as corridas são mais lentas: mover-se inteiro leva mais tempo que mover o dedo
const CE_PULO = 0.124, CE_LEVE = 0.42;       // e o pulo tem a mesma altura, mas dura ~50 quadros em vez de 38: perdoa quem pula cedo ou tarde
const ct = { cozA: 0, cozB: 0, fim: 0, vel: 0, alerta: 0, baixo: false, luz: 1, raps: [], cena: '', cenaT: 0, ajuda: 0 };

/* Filas como na Selva: da esquerda para a direita da tela, p = bloqueio, t = pule,
   ggg = viga no alto (deslize), o = âmbar. ! = acontecimento:
     !S acaba a luz   !V raptor no balcão   !P a matilha sai da cozinha
     !E / !D bote de 1 trilha pela esquerda / direita   !e / !d de 2 trilhas   !X o cerco */
const CENTRO_ROTA = [
    ['...', 'o..', '.p.', 'o.p', 'ttt', 'pop', 'ggg', '!S', 'opp', 'ttt', 'ppo', 'ggg', '!V', 'pop', 'ttt', 'opp'],
    ['!P', 'opp', 'ttt', 'pop', '!E', 'ppo', 'ggg', '!D', 'pop', 'ttt', '!e', 'opp', 'ggg', 'tpt', '!d', '!X', 'ttt', 'opp', 'ttt', 'pop', 'ggg']
];
const CENTRO_FOLGA = { S: 30, V: 26, P: 72, E: 66, D: 66, e: 66, d: 66, X: 96 };
/* A ronda da cozinha: [metros depois da porta, corredores (1 = esquerda da tela), fareja?].
   'tras' = investida pelas costas; 'freezer' = a última, que acaba dentro da geladeira. */
const CENTRO_RONDA = [
    [9, [0]], [30, [1]], [48, [0, -1], true], [66, 'tras'], [80, [0, 1]], [98, [1, -1], true], [116, 'freezer']
];
const CENTRO_PANELAS = [[24, -1], [42, -1], [62, 1], [75, 0], [93, 1], [111, 0]];      // pisar faz barulho

/* Modo Difícil: filas e rondas sorteadas, raptors que notam mais rápido e um bote que mira onde o Dino está (!A).
   Com o corpo a corrida e os botes são mais lentos: a câmera responde com atraso. */
const CENTRO_DIF = { passo: [15, 18.5], folga: 58, corpo: 0.72, fim: 0.4, nota: 0.045, notaCorpo: 0.034, pega: 48 };
const centroRapido = () => mu.dificil && !cp.usa;
const centroRotaDif = () => { difAntes = ''; const f = difFilas; return [[...f(7), '!S', ...f(5), '!V', ...f(5)], ['!P', ...f(3), '!A', ...f(3), '!A', ...f(2), '!A', '!A', ...f(3), '!X', ...f(7)]]; };
function centroRondaDif() {
    const tras = 1 + Math.floor(Math.random() * 4), um = () => [sorteia([-1, 0, 1])], dois = () => sorteia([[0, 1], [0, -1], [1, -1]]);
    return [9, 30, 48, 66, 80, 98, 116].map((q, i) => i === 6 ? [q, 'freezer'] : i === tras ? [q, 'tras'] : [q, i ? dois() : um(), Math.random() < 0.5]);
}
// do lado de cá ele morde a trilha do Dino; se o Dino está longe, salta por cima da primeira e cai nas outras duas
function centroAlvo(r) {
    const f = sel.faixa, perto = f === r.lado || f === 0 && Math.random() < 0.5;
    return !perto ? [0, -r.lado] : f === r.lado && Math.random() < 0.5 ? [r.lado] : [r.lado, 0];
}
function centroMontar() {
    sel.obs = []; sel.ambar = []; sel.eventos = []; mu.moedas = [];
    let d = 44;
    const gota = (d, l, h) => { const m = { d, l, h, i: mu.moedas.length }; mu.moedas.push(m); sel.ambar.push(m); };
    const filas = (rota, passo, s) => rota.forEach(f => {
        if (f[0] === '!') {
            const k = f[1], lado = 'Ee'.includes(k) ? 1 : -1, dupla = 'ed'.includes(k), e = { d: d - passo + 6, k, lado, alvo: dupla ? [lado, 0] : [lado], mira: k === 'A' };
            if (k === 'X') { e.d = Math.max(e.d, ct.cozB + 40); ct.buraco = Math.round((e.d + 31) / 8.75) * 8.75; ct.cerco = ct.buraco - 7.2; }
            sel.eventos.push(e);
            if ('EDed'.includes(k)) for (let q = 0; q < 5; q++) gota(e.d + 32 + q * 2.6, dupla ? -lado : 0, 0.8);        // o âmbar mostra a trilha segura
            d = e.d + (k === 'A' ? CENTRO_DIF.folga : CENTRO_FOLGA[k] + (mu.dificil && k === 'P' ? 24 : 0)); return;
        }
        if (f === 'ggg') { sel.obs.push({ t: 'g', d, l: 0, n: 3 }); for (let i = 0; i < 3; i++) gota(d - 2 + i * 2, 0, 0.35); }
        else for (let i = 0; i < 3; i++) {
            const l = 1 - i;
            if (f[i] === 'p') sel.obs.push({ t: 'p', d, l, n: 1, cai: s && hash(d + l * 7) > 0.45 });      // na fuga, parte despenca do teto
            if (f[i] === 't') { let n = 1; while (f[i + n] === 't') n++; sel.obs.push({ t: 't', d, l: l - (n - 1) / 2, n }); if (n === 3) for (let q = 0; q < 3; q++) gota(d - 2 + q * 2, 0, 1.5 + (q === 1 ? 0.35 : 0)); i += n - 1; }
            if (f[i] === 'o') for (let q = 0; q < 4; q++) gota(d - 3.3 + q * 2.2, l, 0.8);
        }
        d += passo;
    });
    const dif = mu.dificil, rota = dif ? centroRotaDif() : CENTRO_ROTA, passo = dif ? CENTRO_DIF.passo : [20, 23];
    mu.inicio[0] = 0; filas(rota[0], passo[0], 0);
    ct.cozA = Math.ceil((d - 8) / BLOCO) * BLOCO; ct.cozB = ct.cozA + BLOCO * 4;
    mu.inicio[1] = ct.cozA + 1.5; mu.inicio[2] = ct.cozB + 2;
    (dif ? centroRondaDif() : CENTRO_RONDA).forEach(([q, k, fareja]) => sel.eventos.push({ d: ct.cozA + q, k: 'ronda', quem: k, fareja }));
    CENTRO_PANELAS.forEach(([q, l]) => sel.obs.push({ t: 'k', d: ct.cozA + q, l: dif ? sorteia([-1, 0, 1]) : l, n: 1 }));
    // na cozinha o âmbar fica nos corredores por onde vale a pena passar
    [[5, 0], [17, 1], [36, 0], [54, 1], [72, -1], [86, -1], [104, 0]].forEach(([q, l]) => { for (let i = 0; i < 3; i++) gota(ct.cozA + q + i * 1.5, l, 0.5); });
    d = ct.cozB + 24; filas(rota[1], passo[1], 1);
    ct.fim = Math.ceil((d + 4) / BLOCO) * BLOCO;
    sel.obs.sort((a, b) => a.d - b.d); sel.eventos.sort((a, b) => a.d - b.d);
}

const centroNaCozinha = () => mu.trecho === 1;
const rapNovo = () => ({ est: 'fora', t: 0, x: 0, y: 0, z: -30, yaw: 0, fase: 0, boca: 0, baixo: 0, salto: 0, l: 0 });
function centroReiniciar() {
    zerar3D();
    faixa3 = CENTRO_FAIXA; if (mu.ck !== 1) ct.ajuda = 0;
    centroMontar();
    mu.dist = mu.inicio[mu.ck];
    sel.obs = sel.obs.filter(o => o.d > mu.dist + (mu.ck === 1 ? 4 : 12));
    sel.eventos = sel.eventos.filter(e => e.d >= mu.dist);
    ct.vel = gameSpeed = baseGameSpeed = mundoVel();
    sel.noite = mu.trecho ? 1 : 0; sel.chuva = 0;
    Object.assign(ct, { alerta: 0, baixo: false, luz: mu.trecho ? 0 : 1, raps: [rapNovo(), rapNovo(), rapNovo()], cena: '', cenaT: 0, faixa0: 0, coz: mu.trecho === 1 ? 1 : 0, abre: 0, porta: 0, preso: false, rombo: 0, visto: 0, larga: 0, faixaCai: 0, amanhece: 0, passo: 0, guia: '' });
    comecar3D(); corpoPreparar();
    if (mu.trecho === 1) { setMusicMood('tensao'); if (!cp.usa) selvaDica('coz', '🤫 SEM BARULHO…', 110); }
    if (mu.trecho === 2) { ct.preso = true; ct.porta = 1; }
}

/* ---------------- controles próprios da Cozinha ---------------- */
function centroPular() {
    if (gameOver) return;
    if (ct.cena === 'cerco' || ct.cena === 'saida') return;
    if (!centroNaCozinha()) { selvaPular(); return; }
    // ali o toque levanta o Dino; pular fazia barulho demais
    if (ct.baixo) { ct.baixo = false; sel.abaixaT = 0; }
}

// ao jogar com o corpo: a trilha é onde a pessoa está, e o Dino copia a agachada
function centroCorpo() {
    if (!cp.usa) return;
    const coz = centroNaCozinha(), pulou = cp.pulo && performance.now() - cp.pulo < 400; cp.pulo = 0;
    if (coz) ct.baixo = cp.agacha; else if (pulou) centroPular();
    if (cp.agacha && sel.y <= 0.1) sel.abaixaT = 6;
    const alvo = -corpoTrilha();           // a direita da tela é a trilha -1
    // nas cenas o Dino vai sozinho para o meio
    if (sel.camAlvo || ct.cena === 'cerco' || ct.cena === 'saida' || alvo === sel.faixa) return;
    // na cozinha, uma bancada por vez: só salta a próxima depois de chegar
    if (!coz) sel.faixa = alvo; else if (Math.abs(sel.faixa * faixa3 - sel.x) < 0.3 && sel.y <= 0.05) sel.faixa += Math.sign(alvo - sel.faixa);
}
// de longe não dá para lembrar: com o corpo o aviso vem toda vez; com o dedo, só na primeira
const centroDica = (chave, dedo, corpo, dur) => { if (cp.usa) selvaAviso(corpo, Math.min(dur, 60)); else selvaDica(chave, dedo, dur); };

/* ---------------- passo de jogo ---------------- */
const centroPerto = l => Math.abs(l * faixa3 - sel.x) < 1.15;
function centroTick() {
    uni3.uTempo.value += 1 / 60;
    if (sel.aviso > 0) sel.aviso--;
    if (sel.raio > 0) sel.raio *= 0.9;
    if (gameOver && !mu.venceu) { gameSpeed *= 0.92; mu.dist += gameSpeed; centroRaps(); centroRex(); return; }
    if (corpoSegura()) return;
    const coz = centroNaCozinha();
    centroCorpo();
    if (coz) {
        if (sel.abaixaT > 38 && !sel.segura && !ct.baixo && sel.y <= 0) { ct.baixo = true; }        // arrastou para baixo: fica escondido até tocar
        if (ct.baixo) sel.abaixaT = 3;
        ct.vel = sel.abaixa > 0.5 ? CE_ENGATINHA : CE_ANDA;
    }
    gameSpeed += (ct.vel * (cp.usa && !coz ? mu.dificil ? CENTRO_DIF.corpo : CE_CORPO : 1) - gameSpeed) * (coz ? 0.12 : 0.05);
    const x0 = sel.x, y0 = sel.y;
    if (cp.usa && !coz) {
        if (sel.vy === SELVA_PULO) sel.vy = CE_PULO;
        if ((sel.y > 0 || sel.vy > 0) && !sel.meteoro && !(sel.vy < 0 && temPoder('planar'))) sel.vy += SELVA_G * CE_LEVE;
    }
    // no fim da cozinha a trilha da esquerda é o freezer: a saída fica no meio e na direita
    if (mu.dist > ct.cozB - 8 && mu.dist < ct.cozB + 7 && sel.faixa > 0) sel.faixa = 0;
    corpo3D();
    if (coz) {
        // trocar de corredor é saltar a bancada: mais devagar para o lado e com um pulo junto
        const falta = sel.faixa * faixa3 - x0; sel.x = x0 + clamp(falta, -0.105, 0.105);
        if (sel.faixa !== ct.faixa0) { if (y0 <= 0.05) { sel.vy = 0.132; sel.y = 0.01; } noise({ dur: 0.12, vol: 0.05, filter: 700 }); }
    }
    ct.faixa0 = sel.faixa;
    ct.coz += ((coz ? 1 : 0) - ct.coz) * 0.05;

    // checkpoints nas duas portas
    if (mu.trecho < 2 && mu.dist >= mu.inicio[mu.trecho + 1]) {
        trecho3D(); ct.vel = baseGameSpeed; ct.baixo = false; ct.alerta = 0;
        setMusicMood(mu.trecho === 1 ? 'tensao' : 'selva');
        if (mu.trecho === 1) { ct.raps.forEach(r => rapMuda(r, 'fora')); centroDica('coz', '🤫 SEM BARULHO…', '🤫 SEM BARULHO…', 110); }
    }
    while (sel.eventos.length && mu.dist >= sel.eventos[0].d) centroEvento(sel.eventos.shift());

    if (mu.trecho === 0 && mu.dist > 14 && !cp.usa) selvaDica('faixa', '⬅ ARRASTE ➡', 120);
    // a luz: falha, apaga e só volta de relance
    ct.luz += ((sel.noite > 0.5 ? 0 : 1) - ct.luz) * 0.3;
    for (const o of sel.obs) {
        const z = o.d - mu.dist;
        if (z > 45) break;
        if (o.cai && z < 25 && !o.caiu) { o.caiu = 1; noise({ dur: 0.25, vol: 0.1, filter: 900, filterEnd: 200 }); }
        if (o.caiu && o.caiu < 60) { o.caiu++; if (o.caiu === 24) { noise({ dur: 0.35, vol: 0.24, filter: 220 }); shakeMag = Math.max(shakeMag, 5); } }
        // com o corpo o aviso sai com o tempo de ver, reagir e a câmera perceber
        if ((o.t === 't' || o.t === 'g') && z > 0 && !o.avisou && z < (cp.usa ? gameSpeed * (o.t === 't' ? 60 : 66) : 28)) {
            o.avisou = true;
            if (o.t === 'g') centroDica('desce', '⬇ ARRASTE PARA BAIXO', '⬇️ AGACHE!', 90);
            else centroDica('pula', '⬆ TOQUE PARA PULAR', '⬆️ PULE!', 90);
        }
        if (o.t === 'k') {
            // panelas: não machucam, mas o barulho chama
            if (Math.abs(z) < 0.7 && !o.bateu && centroPerto(o.l) && sel.y < 0.35) { o.bateu = true; ct.alerta = Math.min(0.92, ct.alerta + 0.5); noise({ dur: 0.3, vol: 0.2, filter: 4200 }); tone({ freq: 1180, freqEnd: 760, dur: 0.35, type: 'triangle', vol: 0.12 }); shakeMag = 4; selvaAviso('🍳 CLANG!', 45); }
            continue;
        }
        if (z < -1.2 && !o.passou) { o.passou = true; if (!o.bateu) { score += 10 * (1 + Math.min(combo, 20) * 0.05); addCombo(); } }
        if (Math.abs(z) > 0.75 || o.bateu || mu.inv > 0) continue;
        let bate = false;
        for (let i = 0; i < o.n; i++) if (centroPerto(o.l - (o.n - 1) / 2 + i)) bate = true;
        if (!bate || (o.t === 't' && sel.y > 0.42) || (o.t === 'g' && sel.abaixa > 0.5)) continue;
        o.bateu = true; selvaFerir();
        if (gameOver) return;
    }
    sel.obs = sel.obs.filter(o => o.d - mu.dist > -20);
    ambar3D();

    if (sel.noite > 0.6 && !coz && --sel.raioT <= 0) selvaRaio(240 + Math.random() * 260);
    if (coz) centroAlerta(); else ct.alerta *= 0.94;
    centroCena(); centroRaps(); centroRex();
    if (gameOver) return;
    // passos
    if (sel.y <= 0 && gameSpeed > 0.02 && Math.floor(sel.fase / Math.PI) !== Math.floor((sel.fase - gameSpeed * 1.02) / Math.PI)) noise({ dur: 0.05, vol: coz ? 0.02 : 0.045, filter: 1100 });
    updateCombo();
    score += 0.1;
    checarDesafio();
}

function centroEvento(e) {
    const R = ct.raps;
    if (e.k === 'S') { sel.noite = 1; selvaAviso('ACABOU A LUZ…', 90); noise({ dur: 0.6, vol: 0.2, filter: 300, filterEnd: 60 }); sel.raioT = 60; Object.assign(R[0], rapNovo(), { est: 'cruza', d: mu.dist + 25, x: -7 }); return; }
    if (e.k === 'V') { Object.assign(R[0], rapNovo(), { est: 'balcao', d: mu.dist + 30, x: 7.1, y: 5.12 }); return; }
    if (e.k === 'ronda') { centroRonda(e); return; }
    if (e.k === 'P') { ct.cena = 'matilha'; ct.cenaT = 0; return; }
    if (e.k === 'X') { ct.cena = 'cerco'; ct.cenaT = 0; sel.faixa = 0; return; }
    const r = R.find(q => ['atras', 'fora'].includes(q.est)) || R[0];
    const lado = e.mira ? sel.faixa || sorteia([-1, 1]) : e.lado;
    rapMuda(r, 'lado'); r.lado = lado; r.alvo = e.alvo; r.escolhe = e.mira; r.z = -13; r.x = lado * 4.4; r.y = 0; raptorGrito(1);
    { const t = lado > 0 ? '⚠ PELA ESQUERDA!' : '⚠ PELA DIREITA!'; centroDica('rlado', t, t, 70); }
}
function raptorGrito(v) {
    tone({ freq: 1500, freqEnd: 620, dur: 0.28, type: 'sawtooth', vol: 0.07 * v }); tone({ freq: 2100, freqEnd: 1250, dur: 0.2, type: 'square', vol: 0.025 * v, delay: 0.06 }); noise({ dur: 0.3, vol: 0.08 * v, filter: 2400, filterEnd: 900 });
}

/* ---------------- a Cozinha ---------------- */
function centroRonda(e) {
    const livres = ct.raps.filter(r => r.est === 'fora');
    if (e.quem === 'tras' || e.quem === 'freezer') {
        const r = livres[0] || ct.raps[0]; Object.assign(r, rapNovo(), { est: 'mira', z: -10, l: sel.faixa, x: sel.faixa * faixa3, freezer: e.quem === 'freezer' });
        raptorGrito(1); selvaAviso('ATRÁS DE VOCÊ! TROQUE!', 75); return;
    }
    e.quem.forEach((l, i) => { const r = livres[i] || ct.raps[i]; Object.assign(r, rapNovo(), { est: 'ronda', l, x: l * faixa3, z: 25 + i * 2.5, yaw: Math.PI, fareja: e.fareja ? 70 : 0 }); });
    tone({ freq: 190, freqEnd: 150, dur: 0.25, type: 'square', vol: 0.05 }); tone({ freq: 190, freqEnd: 150, dur: 0.2, type: 'square', vol: 0.05, delay: 0.22 });
    if (!cp.usa) selvaDica('ronda' + (e.quem.length > 1 ? 2 : 1), e.quem.length > 1 ? '⚠ SÃO DOIS!' : '⬅ SAIA DO CORREDOR DELE ➡', 100);
}
// com o corpo: avisa antes de cada raptor e diz quando já dá para levantar
function centroGuia() {
    const vem = ct.raps.filter(r => r.est === 'ronda' && r.z > 0.2 && r.z < 17);
    if (!vem.length) { if (ct.guia && mu.inv <= 0 && ct.raps.some(r => r.est === 'ronda')) selvaAviso('✅ PASSOU!', 45); ct.guia = ''; return; }
    const g = vem.some(r => Math.abs(r.x - sel.x) < 1.05) ? '↔️ SAIA DAÍ!' : vem.some(r => r.z < 13) ? (cp.agacha ? '🤫 FIQUE ABAIXADO' : '⬇️ AGACHE!') : '';
    if (g && (g !== ct.guia || sel.aviso < 2)) { ct.guia = g; selvaAviso(g, 40); }
}
// quem está de pé na vista de um raptor vai sendo notado
function centroAlerta() {
    let ve = null; const nota = mu.dificil ? (cp.usa ? CENTRO_DIF.notaCorpo : CENTRO_DIF.nota) : 0.026 / (1 + Math.min(ct.ajuda, 4) * 0.4);        // a cada derrota ali, eles demoram mais para notar
    if (cp.usa) centroGuia();
    for (const r of ct.raps) {
        if (r.est !== 'ronda' || r.z < 0.2 || r.z > 8.5) continue;
        const mesmo = Math.abs(r.x - sel.x) < 1.05;
        if (!mesmo && !cp.usa) selvaDica('abaixa', '⬇ ESCONDA-SE!', 80);
        if (mesmo || sel.abaixa < 0.45 || sel.y > 0.9) ve = r;
    }
    ct.visto = ve ? 1 : 0;
    ct.alerta = clamp(ct.alerta + (ve ? nota : -0.012), 0, 1);
    if (ve && Math.floor(ct.alerta * 6) !== Math.floor((ct.alerta - nota) * 6)) tone({ freq: 420 + ct.alerta * 500, dur: 0.07, type: 'square', vol: 0.05 });
    if (ct.alerta >= 1 && ve) { rapMuda(ve, 'pula'); ve.x0 = ve.x; ve.z0 = ve.z; raptorGrito(1.4); selvaAviso('ELE TE VIU!', 60); ct.alerta = 0.3; }
}

/* ---------------- os raptors ----------------
   Saguão:  cruza (vulto), balcao
   Cozinha: ronda → (fareja) → fora ; pula = ataque de quem viu → sai ; mira → carga (→ freezer)
   Fuga:    atras ⇄ lado → bote → volta ; cerco ; foge */
function rapMuda(r, e) { r.est = e; r.t = 0; }
function rapSai(r) {
    const l = Math.round((r.est === 'pula' ? r.x0 : r.x) / faixa3); rapMuda(r, 'sai');
    r.x0 = r.x; r.x1 = (l !== sel.faixa ? l : sel.faixa ? 0 : -1) * faixa3;
}
function centroRaps() {
    ct.raps.forEach((r, i) => {
        if (r.est === 'fora') return;
        r.t++; let boca = 0.1, baixo = 0.25, yaw = 0, anda = gameSpeed;
        if (r.est === 'cruza') {
            // um vulto cruza o saguão num clarão
            r.z = r.d - mu.dist; r.x += 0.17; yaw = Math.PI / 2; anda = 0.2;
            if (r.t === 2) raptorGrito(0.7);
            if (r.t === 14) { selvaRaio(200); selvaAviso('O QUE FOI AQUILO?!', 80); }
            if (r.x > 7.4) rapMuda(r, 'fora');
        } else if (r.est === 'balcao') {
            r.d += 0.14; r.z = r.d - mu.dist; anda = 0.14; baixo = 0.5; yaw = 0; r.olha = -0.9; boca = 0.5;
            if (r.t === 20) { selvaRaio(200); raptorGrito(0.8); }
            if (r.z < -8) rapMuda(r, 'fora');
        } else if (r.est === 'ronda') {
            yaw = Math.PI; anda = 0.055; baixo = 0.15; boca = 0.15 + ct.alerta * 0.6; r.olha = clamp((sel.x - r.x) * -0.25, -0.7, 0.7) * (r.z < 9 ? 1 : 0) + Math.sin(r.t * 0.035) * 0.35;
            if (r.fareja > 0 && r.z < 3.4) { r.fareja--; anda = 0; r.para = 1; if (r.fareja === 60) { noise({ dur: 0.3, vol: 0.09, filter: 1300, filterEnd: 500 }); if (!cp.usa) selvaDica('fareja', '🤫 ELE ESTÁ FAREJANDO…', 70); } if (r.fareja === 25) noise({ dur: 0.25, vol: 0.08, filter: 1100, filterEnd: 500 }); } else r.para = 0;
            r.z -= anda + gameSpeed;
            if (anda && r.t % 26 === 0) tone({ freq: 2300, dur: 0.03, type: 'square', vol: 0.02 * clamp(1.3 - Math.abs(r.z) / 22, 0, 1) });        // garras no azulejo
            if (Math.abs(r.z) < 1.25 && Math.abs(r.x - sel.x) < 1.05 && sel.y < 0.9) { selvaFerir(); raptorGrito(1.2); if (!gameOver) rapSai(r); }
            if (r.est === 'ronda' && r.z < -9) { rapMuda(r, 'fora'); if (mu.inv <= 0) { score += 40; addCombo(); } }
        } else if (r.est === 'pula') {
            // salta a bancada em cima de quem ficou à vista
            const k = Math.min(1, r.t / 24); r.x = mix(r.x0, sel.x, k); r.z = mix(r.z0, 0.8, k); r.salto = Math.sin(k * Math.PI); r.y = r.salto * 1.4; yaw = Math.PI; boca = 1; baixo = 0;
            if (r.t >= 22) { selvaFerir(); if (!gameOver) rapSai(r); }
        } else if (r.est === 'sai') {
            // depois da batida: salta a bancada para o corredor do lado e some para trás
            const k = Math.min(1, r.t / 16), k0 = Math.min(1, (r.t - 1) / 16); r.x += (r.x1 - r.x0) * (k - k0); r.salto = Math.sin(k * Math.PI); r.y = r.salto * 1.25; r.z -= gameSpeed + 0.17; yaw = Math.PI; boca = 0.8; baixo = 0; anda = 0.24;
            if (r.z < -9) rapMuda(r, 'fora');
        } else if (r.est === 'mira') {
            // vem pelas costas: marca o corredor em que você está
            r.z = -10; if (r.t < 16) { r.l = sel.faixa; } r.x = r.l * faixa3; boca = 0.8;
            if (r.t % 9 === 0) noise({ dur: 0.05, vol: 0.05 + r.t * 0.001, filter: 1500 });
            if (r.t > (centroRapido() ? CENTRO_DIF.pega : 72)) rapMuda(r, 'carga');
        } else if (r.est === 'carga') {
            anda = 0.4; boca = 0.9; baixo = 0.6; r.z += 0.36;
            if (r.t === 6) raptorGrito(1.3);
            if (Math.abs(r.z) < 1.2 && Math.abs(r.x - sel.x) < 1.05 && sel.y < 0.9) selvaFerir();
            if (r.freezer) {
                const porta = ct.cozB - mu.dist; if (r.z > 3) r.x += (CE_FREEZER - r.x) * 0.05;
                if (r.z > porta - 1) { r.x = CE_FREEZER; }
                if (r.z > porta + 3.2) { rapMuda(r, 'preso'); r.d = ct.cozB + 3.4; ct.preso = true; boomSound(); shakeMag = 12; noise({ dur: 0.5, vol: 0.25, filter: 900, filterEnd: 200 }); selvaAviso('❄️ PRESO NO FREEZER!', 100); score += 100; addCombo(); powerupSound(); }
            } else if (r.z > 34) rapMuda(r, 'fora');
        } else if (r.est === 'preso') {
            r.z = r.d - mu.dist; anda = 0; yaw = Math.PI; boca = Math.sin(r.t * 0.3) * 0.5 + 0.5; if (r.z < -12) rapMuda(r, 'fora');
            if (r.t === 45) { raptorGrito(0.8); noise({ dur: 0.2, vol: 0.2, filter: 300 }); shakeMag = 5; }
        } else if (r.est === 'atras') {
            r.z += (-(6.5 + i * 1.7) + Math.sin(r.t * 0.03 + i) * 0.8 - r.z) * 0.03; r.x += ((i ? -1 : 1) * 1.8 + sel.x * 0.4 - r.x) * 0.04; boca = r.t % 90 < 30 ? 0.8 : 0.2; anda = gameSpeed;
            if (r.t % 210 === 60 + i * 80) raptorGrito(0.6);
        } else if (r.est === 'lado') {
            const mira = centroRapido() ? 44 : 58, bote = centroRapido() ? 82 : 108;
            r.x += (r.lado * 4.5 - r.x) * 0.1; r.z += (2.4 - r.z) * 0.06; boca = 0.5; anda = gameSpeed * 1.15;
            if (r.t === mira) { raptorGrito(1.1); if (r.escolhe) r.alvo = centroAlvo(r); if (r.alvo.length > 1) centroDica('rdupla', '⚠ DUAS TRILHAS!', (r.alvo.includes(r.lado) ? r.lado : -r.lado) > 0 ? 'TUDO PRA DIREITA ➡️' : '⬅️ TUDO PRA ESQUERDA', 70); else centroDica('rmira', 'SAIA DA TRILHA VERMELHA!', '↔️ SAIA DO VERMELHO!', 80); }
            r.mira = r.t > mira; baixo = r.mira ? 0.8 : 0.3;
            if (r.t > bote) { rapMuda(r, 'bote'); r.x0 = r.x; noise({ dur: 0.25, vol: 0.14, filter: 700, filterEnd: 1900 }); }
        } else if (r.est === 'bote') {
            // atravessa as trilhas marcadas no ar
            const longe = !r.alvo.includes(r.lado), fim = longe ? -r.lado * faixa3 * 0.9 : r.alvo.length > 1 ? -r.lado * 0.4 : r.lado * faixa3 * 0.75, k = Math.min(1, r.t / 22); r.mira = r.t < 14;
            r.x = mix(r.x0, fim, k); r.z = mix(2.4, 0.2, k); r.salto = Math.sin(k * Math.PI); r.y = r.salto * 1.5; boca = 1; yaw = -r.lado * 0.7 * (1 - k); baixo = 0;
            if (r.t >= 11 && r.t <= 22 && r.alvo.some(centroPerto)) selvaFerir();
            if (r.t > 22) { r.y = 0; r.salto = 0; rapMuda(r, 'volta'); noise({ dur: 0.12, vol: 0.14, filter: 260 }); if (mu.inv <= 0 && !gameOver) { score += 25; addCombo(); } }
        } else if (r.est === 'volta') {
            r.z -= 0.13; r.x += (r.lado * 3.6 - r.x) * 0.07; r.mira = false; anda = gameSpeed * 0.5; boca = 0.6; if (r.z < -10) rapMuda(r, 'atras');
        } else if (r.est === 'cerco') {
            // rodeia o Dino encurralado, sem tirar os olhos dele
            const a = r.a0 + Math.sin(r.t * 0.016 + i) * 0.3, R = r.raio; r.x += (Math.sin(a) * R - r.x) * 0.06; r.z += (Math.cos(a) * R - r.z) * 0.06; yaw = Math.atan2(sel.x - r.x, -r.z); anda = 0.05; baixo = 0.75; boca = r.t % 60 < 24 ? 0.9 : 0.25;
        } else if (r.est === 'mordido') {
            // na boca do T-Rex: o desenho prende na mandíbula
            boca = 1; anda = 0; r.z -= gameSpeed;
        } else if (r.est === 'voa') {
            r.x += 0.17; r.y = Math.max(0, 3.2 + r.t * 0.05 - r.t * r.t * 0.0042); r.z -= gameSpeed; r.salto = 0; anda = 0; boca = 1; if (r.x > 9) rapMuda(r, 'fora');
        } else if (r.est === 'foge') {
            yaw = r.x > 0 ? 1.2 : -1.2; r.x += Math.sign(yaw) * 0.16; r.z -= 0.05 + gameSpeed; anda = 0.3; if (Math.abs(r.x) > 9) rapMuda(r, 'fora');
        } else if (r.est === 'pegou') {
            r.z += (-1.9 - r.z) * 0.07; r.x += (sel.x + 0.35 - r.x) * 0.1; baixo = 1; boca = deathTimer > 34 ? 1 : 0.2; anda = r.z < -2.4 ? 0.2 : 0;
        }
        r.fase += anda * 1.15; r.anda = anda;
        r.boca += (boca - r.boca) * 0.2; r.baixo += (baixo - r.baixo) * 0.12;
        const dy = Math.atan2(Math.sin(yaw - r.yaw), Math.cos(yaw - r.yaw)); r.yaw += r.t < 2 ? dy : dy * 0.14;
        if (r.est !== 'ronda' && r.est !== 'balcao') r.olha = 0;
    });
}
const CE_FREEZER = 2.9;         // x da porta do freezer, no fim da cozinha

/* ---------------- cenas da Fuga ---------------- */
function centroCena() {
    const R = ct.raps, r = sel.rex; ct.cenaT++;
    if (ct.cena === 'matilha') {
        // olha para trás: a matilha arromba a porta
        if (ct.cenaT === 1) { R.forEach((q, i) => { if (q.est !== 'preso' && i < 3) rapMuda(q, 'fora'); }); sel.camAlvo = 1; sel.faixa = 0; }
        if (ct.cenaT === 26) { const l = R.filter(q => q.est === 'fora').slice(0, 2); l.forEach((q, i) => { Object.assign(q, rapNovo(), { est: 'atras', z: -15 - i * 3, x: i ? -1.2 : 1.2 }); }); raptorGrito(1.5); boomSound(); shakeMag = 12; selvaAviso('TEM MAIS DOIS!', 80); }
        if (ct.cenaT === 128) { sel.camAlvo = 0; selvaAviso('CORRE!', 60); }
        if (ct.cenaT > 170) ct.cena = '';
    } else if (ct.cena === 'cerco') {
        const T = ct.cenaT; sel.faixa = 0; ct.larga += ((T < 372 ? 1 : 0) - ct.larga) * 0.04;
        if (T === 1) { R.forEach(q => { if (q.est !== 'fora') rapMuda(q, 'fora'); }); selvaAviso('', 0); }
        if (T < 372) ct.vel = Math.max(0, Math.min(0.27, (ct.cerco - mu.dist) * 0.035));
        if (T === 60) { [[-0.12, 7.4], [0.5, 5.6], [-0.62, 5.6]].forEach(([a0, raio], i) => Object.assign(R[i], rapNovo(), { est: 'cerco', a0, raio, x: Math.sin(a0) * 9.5, z: Math.cos(a0) * 11 })); raptorGrito(1.2); selvaAviso('CERCADO!', 100); setMusicMood('tensao'); }
        if (T === 118 || T === 160) raptorGrito(0.8);
        if (T === 176 || T === 206) { shakeMag = 7; noise({ dur: 0.3, vol: 0.28, filter: 110 }); }          // passos pesados lá fora
        // a parede vem abaixo e o T-Rex entra mordendo
        if (T === 232) { ct.rombo = 1; Object.assign(r, { x: -17, z: ct.buraco - mu.dist, yaw: Math.PI / 2, boca: 1, fase: 0, grito: 0 }); rexMuda(r, 'invade'); boomSound(); shakeMag = 26; flash = 0.35; noise({ dur: 1.2, vol: 0.4, filter: 700, filterEnd: 80 }); }
        if (T === 262) { rapMuda(R[0], 'mordido'); rapMuda(R[1], 'foge'); rapMuda(R[2], 'foge'); raptorGrito(1.3); shakeMag = 12; }
        if (T === 312) { rapMuda(R[0], 'voa'); raptorGrito(0.8); }
        if (T === 322) { rugido(true); r.grito = 80; shakeMag = 14; }
        const corre = mu.dificil ? CENTRO_DIF.fim : 0.33;
        if (T === 372) { ct.vel = corre; selvaAviso('CORRE PRA SAÍDA!', 90); setMusicMood('selva'); }
        if (T > 372) { ct.vel = corre; if (T === 440) { ct.cena = ''; } }
    } else if (!ct.cena && mu.trecho === 2 && mu.dist > ct.fim - 6) { ct.cena = 'saida'; ct.cenaT = 0; sel.faixa = 0; ct.baixo = false; }
    if (ct.cena === 'saida') {
        const T = ct.cenaT, alem = mu.dist - ct.fim; sel.faixa = 0; ct.vel = alem < 7 ? 0.3 : Math.max(0, 0.3 - (alem - 7) * 0.03);
        if (T === 34) sel.camAlvo = 1;
        if (T === 60) { rexMuda(r, 'porta'); r.d = ct.fim - 9; r.x = 0; r.yaw = 0; }
        if (T === 118) { rugido(true); r.grito = 90; shakeMag = 12; selvaAviso('', 0); }
        if (T === 240) mundoVencer(mu.vidas * 100);
    }
    ct.amanhece += ((mu.trecho === 2 && mu.dist > ct.fim - 60 ? 1 : 0) - ct.amanhece) * 0.02;
    if (ct.rombo) ct.rombo++;
}

/* ---------------- o T-Rex ---------------- */
function centroRex() {
    const r = sel.rex; if (r.est === 'fora') return;
    r.t++; if (r.grito > 0) r.grito--;
    let boca = 0.2, baixo = 0.2, yaw = r.yaw, anda = 0;
    if (r.est === 'invade') {
        // entra pela direita da tela, morde, ergue a cabeça e ruge
        const T = r.t; const alvo = T < 34 ? -5.2 : -4.6; r.x += (alvo - r.x) * (T < 34 ? 0.11 : 0.04); r.z -= gameSpeed; anda = T < 34 ? 0.35 : 0.02;
        baixo = T < 26 ? 0.7 : T < 40 ? 1.35 : 0; boca = T < 30 ? 1 : T < 88 ? 0.25 : r.grito > 0 ? 1 : 0.3; yaw = Math.PI / 2 - (T > 88 ? 0.55 : 0);
        if (T > 146) { rexMuda(r, 'segue'); }
    } else if (r.est === 'segue') {
        // vira e vem atrás, até a porta segurar
        yaw = 0; anda = 0.3; boca = r.t % 100 < 40 ? 0.9 : 0.2; r.x += (sel.x * 0.4 - r.x) * 0.025; r.z += (-13 - r.z) * (r.t < 50 ? 0.02 : 0.035);
        if (Math.floor(r.t / 22) !== Math.floor((r.t - 1) / 22)) { noise({ dur: 0.16, vol: 0.18, filter: 130 }); shakeMag = Math.max(shakeMag, 3); }
    } else if (r.est === 'porta') {
        r.d += (ct.fim + 0.4 - r.d) * 0.035; r.z = r.d - mu.dist; anda = r.t < 90 ? 0.12 : 0; boca = r.grito > 0 ? 1 : 0.3; baixo = r.t < 60 ? 0.5 : 0.15; r.x = 0; yaw = 0;
        if (r.t === 74) { ct.faixaCai = 1; noise({ dur: 0.5, vol: 0.12, filter: 500 }); }
    }
    if (ct.faixaCai) ct.faixaCai++;
    r.fase += anda; r.boca += (boca - r.boca) * 0.2; r.baixo += (baixo - r.baixo) * 0.15;
    const dy = Math.atan2(Math.sin(yaw - r.yaw), Math.cos(yaw - r.yaw)); r.yaw += dy * 0.05;
}

MUNDOS.centro = {
    id: 'centro', nome: 'Centro de Visitantes', icone: '🏛️', chamada: 'Em 3D: esconda-se dos raptors na cozinha',
    vitoria: 'Você saiu vivo!', reiniciar: centroReiniciar, tick: centroTick, pular: centroPular,
    iniciar: () => corpoEscolher(MUNDOS.centro), montar3D: passo => centroMontar3D(passo), render: () => centroRender(),
    caiu() {
        if (mu.trecho === 1 && !mu.dificil) ct.ajuda++;
        sel.aviso = 0; ct.cena = ''; ct.baixo = false; sel.camAlvo = 1; raptorGrito(1.3);
        const r = ct.raps.slice().sort((a, b) => Math.abs(a.z) - Math.abs(b.z)).find(q => q.est !== 'preso' && q.est !== 'fora') || ct.raps.find(q => q.est !== 'preso');
        ct.raps.forEach(q => { if (q !== r && q.est !== 'preso') rapMuda(q, 'fora'); });
        if (r.est === 'fora' || r.z > -1.5 || r.z < -9) { r.z = -8; r.x = sel.x * 0.5; } r.y = 0; r.salto = 0; r.mira = false; r.yaw = 0; rapMuda(r, 'pegou');
        if (sel.rex.est !== 'fora') sel.rex.est = 'fora';
    },
    corpo: { cor: '#8fd0e8', get ja() { return centroNaCozinha() ? '🤫 SEM BARULHO…' : 'JÁ! CORRE!'; }, esconde: true, passos: [['↔️', 'Um passo para o lado troca de trilha'], ['⬇️', 'Agache para se esconder'], ['⬆️', 'Pule as vigas no chão'], ['🤫', 'Fique abaixado até passar']] },
    trechos: [{ nome: 'O Saguão', vel: 0.21 }, { nome: 'A Cozinha', vel: CE_ANDA }, { nome: 'A Fuga', vel: 0.27 }],
    estrelas: ['Sair do prédio', 'Não usar checkpoint', 'Pegar 80% do âmbar'],
    recordeKey: 'recorde_centro', estrelasKey: 'centro_estrelas',
    dificil: { vel: 1.35, meta: 'Sair do prédio com 1 coração', chamada: '1 coração, sem checkpoint, sem poderes. Os raptors notam mais rápido e a ronda muda' },
    progresso: () => clamp(Math.floor(mu.dist / ct.fim * 100), 0, 99),
    barra() {
        const p = clamp(Math.floor(mu.dist / ct.fim * 100), 0, 100), n = Math.ceil(ct.alerta * 5 - 0.05);
        return coracoes() + (mu.trecho === 1 ? `<span class="active-powerup ctOlho${n > 2 ? ' ruim' : ''}">👁️ ${'▮'.repeat(Math.max(0, n))}${'▯'.repeat(5 - Math.max(0, n))}</span>` : `<span class="active-powerup">🏛️ ${p}%</span>`);
    }
};
