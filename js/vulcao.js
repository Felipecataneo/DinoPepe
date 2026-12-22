/* =========================================================================
   MUNDO DO VULCÃO 🌋
   Uma fase com começo, meio e chefão, em vez de corrida infinita:
     1. Chão que Racha — buracos de lava e pontes que desabam depois de pisadas
     2. Maré de Lava  — a lava sobe e cobre o chão: só escapa quem vai por cima
     3. Magmassauro   — desvie dos ataques e pegue o cristal de gelo para revidar
   O percurso é fixo (dá para aprender), com checkpoint no início de cada
   trecho e 3 corações. As medidas são em QUADROS de corrida (q), convertidos
   para px pela velocidade do trecho: assim um buraco de 16q pede o mesmo pulo
   em qualquer velocidade. Referência: o pulo curto dura ~15q e o longo ~39q.
   ========================================================================= */
const VULC_TRECHOS = [
    { nome: 'Chão que Racha', vel: 5.0 },
    { nome: 'Maré de Lava',   vel: 5.4 },
    { nome: 'Magmassauro',    vel: 5.4 }
];
const VULC_VIDAS = 3, VULC_INV = 95, LAVA_BASE = -30, CHEFE_HP = 4;
const VULC_ESTRELAS = ['Vencer o Magmassauro', 'Não usar checkpoint', 'Pegar 80% das moedas'];

const vulc = {
    dist: 0, trecho: 0, segs: [], ents: [], mares: [], moedas: [], inicio: [0, 0, 0],
    vidas: VULC_VIDAS, inv: 0, ck: 0, usouCk: false, pegas: new Set(),
    chefe: null, tiros: [], fim: false, venceu: false, novas: 0, relampago: 0
};
const vx = wx => wx - vulc.dist + dino.x;        // mundo -> tela

/* ---------------- montagem do percurso ---------------- */
function vulcMontar() {
    const v = vulc;
    v.segs = []; v.ents = []; v.mares = []; v.moedas = [];
    let c = -400, S = VULC_TRECHOS[0].vel;
    const seg = (q, h = 0, tipo = 'chao') => { v.segs.push({ a: c, b: c + q * S, h, tipo, y: 0, vy: 0, pisado: -1 }); c += q * S; };
    // chão seguido de chão vira um trecho só (senão a emenda aparece como fresta)
    const chao = q => { const u = ultimoChao(); if (u && u.b === c) { c += q * S; u.b = c; } else seg(q); };
    const vao = q => { c += q * S; };
    const ponte = q => seg(q, 0, 'ponte'), pedra = (q, h) => seg(q, h, 'pedra');
    const ent = (tipo, q, o) => v.ents.push({ tipo, x: c + q * S, ...o });
    const moeda = (q, h) => v.moedas.push({ x: c + q * S, h, i: v.moedas.length });
    const linha = (q, h, n = 4) => { for (let i = 0; i < n; i++) moeda(q + i * 6, h); };
    const arco = (q, larg, alt) => { for (let i = 0; i < 5; i++) moeda(q + larg * i / 4, 45 + Math.sin(i / 4 * Math.PI) * alt); };

    /* peças: cada uma começa e termina em chão firme */
    const P = {
        rocha(n = 1) { for (let i = 0; i < n; i++) { ent('rocha', 45 + i * 62); arco(33 + i * 62, 26, 62); } chao(62 + n * 62); },
        buraco(q = 16) { chao(34); arco(-5, q + 10, 58); vao(q); chao(40); },
        ponte(n) { chao(30); vao(6); for (let i = 0; i < n; i++) { linha(6, 40, 3); ponte(36); if (i < n - 1) vao(9); } vao(7); chao(42); },
        degraus() { chao(30); vao(9); pedra(24, 34); vao(13); moeda(12, 118); pedra(24, 74); vao(13); moeda(12, 160); pedra(24, 112); vao(16); chao(48); },
        geiser(n = 1) { for (let i = 0; i < n; i++) { ent('geiser', 50 + i * 66); moeda(50 + i * 66, 128); } chao(66 + n * 66); },
        ptero() { ent('ptero', 58); linha(48, 14, 4); chao(98); },
        bomba(n = 2) { for (let i = 0; i < n; i++) ent('bomba', 70 + i * 60); chao(82 + n * 60); },
        mare(alt) {
            v.mares.push({ a: c + 58 * S, b: c + 78 * S, c: c + 208 * S, d: c + 232 * S, aviso: c + 4 * S });
            const x0 = c;
            [[46, 46], [105, 46], [164, 46]].forEach(([q, l], i) => {
                const h = 56 + (alt ? (i % 2) * 34 : 0);
                v.segs.push({ a: x0 + q * S, b: x0 + (q + l) * S, h, tipo: 'pedra', y: 0, vy: 0, pisado: -1 });
                linha(q + 13, h + 40, 4);
            });
            chao(262);
        }
    };

    chao(90 + 400 / S);
    P.rocha(); P.buraco(12); P.buraco(17); P.ptero(); P.ponte(2); P.rocha(2); P.degraus();
    P.geiser(); P.ponte(3); P.bomba(2); P.buraco(24); P.ptero(); P.ponte(4); chao(40);
    v.inicio[1] = c; S = VULC_TRECHOS[1].vel;

    chao(60);
    P.mare(false); P.geiser(2); P.degraus(); P.mare(true); P.ptero(); P.bomba(3); P.ponte(3);
    P.mare(true); P.rocha(2); P.buraco(26); P.geiser(1); P.ponte(4); chao(50);
    v.inicio[2] = c;
    chao(400);           // a arena do chefão se estende sozinha (ver vulcArena)
    v.fimArena = c;
}

// (sem findLast: iPhones antigos não têm)
function ultimoChao() {
    for (let i = vulc.segs.length - 1; i >= 0; i--) if (vulc.segs[i].tipo === 'chao') return vulc.segs[i];
}

/* ---------------- lava e piso ---------------- */
// altura da lava em relação ao chão: negativa = lá embaixo, nos buracos
function lavaNivel() {
    const d = vulc.dist;
    for (const m of vulc.mares) {
        if (d < m.a || d > m.d) continue;
        const t = d < m.b ? (d - m.a) / (m.b - m.a) : d > m.c ? (m.d - d) / (m.d - m.c) : 1;
        return LAVA_BASE + t * (28 - LAVA_BASE);
    }
    return LAVA_BASE;
}

/* Piso sob o Dino. As plataformas só seguram por cima (dá para pular
   através), com folga de 12px para perdoar quem chega raspando na beirada. */
function vulcPiso(pesAntes) {
    const ini = vulc.dist + 12, fim = vulc.dist + 36;
    let melhor = Infinity;
    for (const s of vulc.segs) {
        if (s.b < ini || s.a > fim) continue;
        const y = groundY - s.h + s.y;
        if (pesAntes <= y + 12 && y < melhor) { melhor = y; vulc.sob = s; }
    }
    return melhor;
}

/* ---------------- começo / checkpoint ---------------- */
function startVolcano() {
    unlockAudio();
    gameMode = 'volcano'; sessionMode = 'volcano';
    vulc.ck = 0; vulc.venceu = false;
    vulcReiniciar();
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission().catch(console.error);
    }
}

function vulcReiniciar() {
    const v = vulc;
    if (v.venceu) { v.ck = 0; v.venceu = false; }
    if (v.ck === 0) { v.usouCk = false; v.pegas = new Set(); }
    else v.usouCk = true;

    gameOver = false; gameStarted = true; gamePaused = false;
    obstacles = []; coins = []; powerups = []; particles = []; ambient = []; floatingTexts = [];
    activePowerups = { shield: 0, magnet: 0, slowmo: 0, dash: 0 };
    score = 0; combo = 0; comboTimer = 0;
    runCoins = 0; runMaxCombo = 0; runKills = 0;
    shakeMag = 0; flash = 0; hitStop = 0; deathTimer = 0;
    jumpBuffer = 0; coyote = 0; jumpHeld = false;

    ajustarCamera();
    snapTheme(6);
    vulcMontar();
    v.trecho = v.ck;
    v.dist = v.inicio[v.ck];
    v.vidas = VULC_VIDAS; v.inv = 0; v.fim = false; v.novas = 0;
    v.chefe = null; v.tiros = []; v.sob = null;
    if (v.trecho === 2) vulcChamarChefe();
    gameSpeed = baseGameSpeed = VULC_TRECHOS[v.trecho].vel;

    dino.x = dinoCasa(); dino.y = groundY - dino.h; dino.chao = groundY;
    dino.vy = 0; dino.jumping = false; dino.doubleJumped = false; dino.dying = false; dino.impulso = false;
    dino.ducking = false; dino.duck = 0; dino.rot = 0; dino.squash = 0; dino.trail = [];

    showPlayUI();
    document.getElementById('duckBtn').style.display = 'flex';
    roarBtn.style.display = 'none';
    if (soundEnabled) bgMusic.play().catch(() => {});
    showPhaseText(v.trecho === 0 ? '🌋 ' + VULC_TRECHOS[0].nome : '🚩 ' + VULC_TRECHOS[v.trecho].nome);
}

/* ---------------- dano ---------------- */
function vulcDano(porLava) {
    const v = vulc;
    if (v.fim || v.venceu) return;
    if (v.inv <= 0) {
        v.vidas--;
        v.inv = VULC_INV;
        combo = 0;
        hitSound();
        shakeMag = Math.max(shakeMag, 9); hitStop = 5; flash = Math.max(flash, 0.3);
        createFloatingText(dino.x, dino.y - 18, '-1 ❤️', '#ff6b6b');
        if (v.vidas <= 0) { endGame(); return; }
    }
    if (porLava) {
        // a lava "cospe" o Dino para cima, com pulo duplo de volta para se salvar
        dino.y = Math.min(dino.y, groundY - lavaNivel() - dino.h);
        dino.vy = -16.5; dino.impulso = true; dino.jumping = true; dino.doubleJumped = false; coyote = 0;
        createParticles(dino.x + 24, dino.y + dino.h, '#ff8a1f', { count: 16, speed: 5, life: 34, angle: -Math.PI / 2, round: true });
    }
}
const bate = (b, x, y, w, h) => b.x < x + w && b.x + b.w > x && b.y < y + h && b.y + b.h > y;

/* ---------------- passo de jogo ---------------- */
function vulcTick() {
    const v = vulc;
    updateTheme(6);
    if (gameOver && !v.venceu) { dino.update(); return; }

    v.dist += gameSpeed;
    worldX += gameSpeed;
    updateScenery();
    updateAmbient();
    if (v.trecho === 2) vulcArena();
    vulcSegmentos();
    dino.update();
    if (v.inv > 0) v.inv--;
    if (v.relampago > 0) v.relampago--;
    else if (Math.random() < 0.004) v.relampago = 16;
    if (gameOver) return;

    // novo trecho = checkpoint e um coração de volta
    if (v.trecho < 2 && v.dist >= v.inicio[v.trecho + 1]) {
        v.trecho++; v.ck = v.trecho;
        baseGameSpeed = VULC_TRECHOS[v.trecho].vel; gameSpeed = baseGameSpeed;
        v.vidas = Math.min(VULC_VIDAS, v.vidas + 1);
        showPhaseText('🚩 ' + VULC_TRECHOS[v.trecho].nome);
        toast('🚩 Checkpoint!  +1 ❤️');
        if (v.trecho === 2) vulcChamarChefe();
    }

    v.mares.forEach(m => {
        if (!m.avisou && v.dist > m.aviso && v.dist < m.c) {
            m.avisou = true;
            createFloatingText(dino.x, groundY - 190, '⚠️ A LAVA VAI SUBIR!', '#ffcf5a');
            rumbleSound(); shakeMag = Math.max(shakeMag, 5);
        }
    });
    if (dino.y + dino.h > groundY - lavaNivel() + 4) vulcDano(true);

    const b = dino.hitbox();
    vulcEntidades(b);
    vulcMoedas(b);
    if (v.chefe) vulcChefeTick(b);
    updateCombo();
    score += 0.1;
    checarDesafio();
}

function vulcSegmentos() {
    const v = vulc, s = v.sob;
    // ponte: racha ao ser pisada e desaba ~meio segundo depois
    if (s && s.tipo === 'ponte' && s.pisado < 0 && !dino.jumping && v.dist + 36 > s.a && v.dist + 12 < s.b) { s.pisado = 0; noise({ dur: 0.25, vol: 0.12, filter: 500 }); }
    v.segs.forEach(q => {
        if (q.pisado < 0) return;
        q.pisado++;
        if (q.pisado === 26) { createDust(vx((q.a + q.b) / 2), groundY + 10, 1.2); noise({ dur: 0.4, vol: 0.16, filter: 260 }); }
        if (q.pisado > 26) { q.vy += 0.5; q.y += q.vy; }
    });
    v.segs = v.segs.filter(q => vx(q.b) > -120 && q.y < VH);
}

function vulcEntidades(b) {
    const v = vulc;
    v.ents.forEach(e => {
        const falta = e.x - v.dist;                  // px até alinhar com o Dino
        if (falta > VW + 700) return;
        let cx = null;                               // caixa de colisão na tela
        if (e.tipo === 'rocha') cx = [vx(e.x) + 13, groundY - 32, 26, 32];
        else if (e.tipo === 'geiser') {
            e.h = clamp((gameSpeed * 48 - falta) / (gameSpeed * 16), 0, 1) * 78;
            if (e.h > 8) {
                cx = [vx(e.x) + 16, groundY - e.h, 18, e.h];
                if (!e.som) { e.som = true; noise({ dur: 0.7, vol: 0.13, filter: 900, filterEnd: 2600 }); }
                if (animFrame % 3 === 0) createParticles(vx(e.x) + 25, groundY - e.h, '#ffb347', { count: 1, speed: 2.5, angle: -Math.PI / 2, life: 26, round: true });
            }
        } else if (e.tipo === 'ptero') {
            // vem mais rápido que o chão, mas cruza o Dino exatamente em e.x
            e.sx = vx(e.x) + falta * 0.45;
            e.sy = groundY - 66 + Math.sin(animFrame * 0.09) * 2;
            cx = [e.sx + 6, e.sy, 38, 22];
        } else if (e.tipo === 'bomba') {
            const t = clamp(1 - (falta - gameSpeed * 34) / (gameSpeed * 46), 0, 1);     // cai com ~34q de folga para pular
            e.t = t;
            if (t >= 1 && !e.caiu) {
                e.caiu = true; shakeMag = Math.max(shakeMag, 6); killSound();
                createParticles(vx(e.x) + 26, groundY - 10, '#ff8a1f', { count: 14, speed: 5, life: 30 });
            }
            if (e.caiu) cx = [vx(e.x) + 14, groundY - 27, 24, 27];
        }
        if (cx && bate(b, cx[0], cx[1], cx[2], cx[3])) { if (v.inv <= 0) { e.bateu = true; vulcDano(false); } }
        else if (!e.passou && falta < -40) {
            e.passou = true;
            if (!e.bateu) { score += 10 * (1 + Math.min(combo, 20) * 0.05); addCombo(); }
        }
    });
    v.ents = v.ents.filter(e => vx(e.x) > -90);
}

function vulcMoedas(b) {
    vulc.moedas.forEach(m => {
        if (vulc.pegas.has(m.i)) return;
        const x = vx(m.x) + 14, y = groundY - m.h - 10;
        if (x > VW + 40 || x < -40 || !bate(b, x - 3, y - 3, 26, 26)) return;
        vulc.pegas.add(m.i);
        ganharMoedas(COIN_RUN); runCoins += COIN_RUN; score += 5; coinSound(); addCombo();
        createParticles(x + 10, y + 10, '#FFD700', { count: 7, speed: 2.6, life: 22, size: 2.5 });
    });
}

/* ---------------- MAGMASSAURO ---------------- */
function vulcChamarChefe() {
    vulc.chefe = { hp: CHEFE_HP, est: 'entra', t: 0, fila: [], y: 1, boca: 0, hit: 0, ataque: null, rodada: 0, ensinou: {} };
    vulc.tiros = [];
}
function chefeX() { return Math.min(VW - 62, dino.x + 440); }
function chefeBoca() { return { x: chefeX() - 50, y: groundY - 128 + vulc.chefe.boca * 22 }; }

function vulcArena() {
    const v = vulc;
    // chão sem fim enquanto a luta durar
    if (v.fimArena < v.dist + VW * 2) {
        const u = ultimoChao();
        v.fimArena += VW * 3 + 600; u.b = v.fimArena;
    }
}
// abre um buraco na arena logo depois da borda da tela
function vulcRachar(q) {
    const v = vulc, a = v.dist + Math.max(VW - dino.x, gameSpeed * 50) + 20, b = a + q * gameSpeed, novos = [];
    v.segs.forEach(s => {
        if (s.b <= a || s.a >= b) { novos.push(s); return; }
        if (s.a < a) novos.push({ ...s, b: a });
        if (s.b > b) novos.push({ ...s, a: b });
    });
    v.segs = novos;
    return a;
}

function chefeMuda(c, est) { c.est = est; c.t = 0; }

function vulcChefeTick(b) {
    const v = vulc, c = v.chefe, raiva = CHEFE_HP - c.hp;
    c.t++;
    if (c.hit > 0) c.hit--;
    const meta = c.est === 'aviso' ? (c.ataque === 'alto' ? -0.5 : 1) : 0;
    c.boca += (meta - c.boca) * 0.14;
    if (c.est !== 'morre') c.y += ((c.est === 'entra' && c.t < 30 ? 1 : 0) - c.y) * 0.05;

    if (c.est === 'entra') {
        if (c.t === 1) { rumbleSound(); shakeMag = 12; }
        if (c.t > 110) { chefeRodada(c); }
    } else if (c.est === 'pausa') {
        if (c.t > 26 - raiva * 3) {
            if (c.fila.length) {
                c.ataque = c.fila.shift(); chefeMuda(c, 'aviso');
                tone({ freq: c.ataque === 'alto' ? 620 : 240, dur: 0.22, type: 'sawtooth', vol: 0.12 });
                if (!c.ensinou[c.ataque]) {
                    c.ensinou[c.ataque] = true;
                    createFloatingText(dino.x, groundY - 150, c.ataque === 'alto' ? '⬇ AGACHE!' : '⬆ PULE!', '#fff');
                }
            } else {
                v.tiros.push({ tipo: 'gelo', x: VW + 20, y: groundY - 118, t: 0 });
                chefeMuda(c, 'gelo');
                if (!c.ensinou.gelo) { c.ensinou.gelo = true; createFloatingText(dino.x, groundY - 170, '💎 PEGUE O CRISTAL!', '#a8ecff'); }
            }
        }
    } else if (c.est === 'aviso') {
        if (c.t > 38 - raiva * 3) {
            const m = chefeBoca(), vel = 6.4 + raiva * 0.35;
            const bola = (alto, atraso) => v.tiros.push({ tipo: 'fogo', alto, atraso, x: m.x, y: m.y, vel, t: 0 });
            if (c.ataque === 'racha') { v.racha = vulcRachar(18 + raiva * 2); shakeMag = 10; rumbleSound(); }
            else {
                bola(c.ataque === 'alto', 0);
                if (c.ataque === 'duplo') bola(false, 46);
                dashSound();
            }
            chefeMuda(c, 'ataca');
        }
    } else if (c.est === 'ataca') {
        const livre = c.ataque === 'racha' ? v.dist > v.racha + 24 * gameSpeed : !v.tiros.some(t => t.tipo === 'fogo');
        if (livre) chefeMuda(c, 'pausa');
    } else if (c.est === 'gelo') {
        if (!v.tiros.length) chefeRodada(c);         // deixou passar: mais uma rodada
    } else if (c.est === 'congelado') {
        if (c.t > 70) chefeRodada(c);
    } else if (c.est === 'morre') {
        c.y += 0.006;
        if (c.t % 7 === 0) createParticles(chefeX() + rand(-40, 40), groundY - rand(20, 150), c.t % 2 ? '#ffb300' : '#ff5a1f', { count: 12, speed: 6, life: 40 });
        if (c.t % 14 === 0) { shakeMag = Math.max(shakeMag, 7); boomSound(); }
        if (c.t === 100) vulcVencer();
    }

    v.tiros.forEach(t => {
        if (t.atraso > 0) { t.atraso--; return; }
        t.t++;
        if (t.tipo === 'fogo') {
            t.x -= t.vel;
            const alvo = t.alto ? groundY - 58 : groundY - 13;
            t.y += (alvo - t.y) * 0.2;
            if (animFrame % 2 === 0) createParticles(t.x + 8, t.y, Math.random() < 0.5 ? '#ff8c00' : '#ffd24a', { count: 1, speed: 1, life: 16, grav: -0.03, round: true, lift: 0 });
            if (bate(b, t.x - 9, t.y - 9, 18, 18) && v.inv <= 0) { t.fim = true; vulcDano(false); }
            if (t.x < dino.x - 30 && !t.fim) { t.fim = true; score += 15; addCombo(); }
        } else if (t.tipo === 'gelo') {
            t.x -= 4.6; t.y = groundY - 118 + Math.sin(t.t * 0.08) * 8;
            if (bate(b, t.x - 18, t.y - 18, 36, 36)) {
                t.fim = true; powerupSound();
                createParticles(t.x, t.y, '#bdf1ff', { count: 16, speed: 4, life: 28 });
                v.tiros.push({ tipo: 'lanca', x: dino.x + 46, y: dino.y + 12, t: 0 });
            } else if (t.x < -30) t.fim = true;
        } else {                                       // lança de gelo: voa até o chefão
            const ax = chefeX() - 10, ay = groundY - 95, d = Math.hypot(ax - t.x, ay - t.y);
            if (d < 20) {
                t.fim = true; c.hp--; c.hit = 14; score += 100;
                shakeMag = 13; hitStop = 5; flash = 0.35; killSound();
                createParticles(ax, ay, '#dff8ff', { count: 30, speed: 7, life: 38 });
                createFloatingText(ax - 50, ay - 60, '+100 ❄️', '#a8ecff');
                chefeMuda(c, c.hp > 0 ? 'congelado' : 'morre');
            } else { t.x += (ax - t.x) / d * 15; t.y += (ay - t.y) / d * 15; }
        }
    });
    v.tiros = v.tiros.filter(t => !t.fim);
}

function chefeRodada(c) {
    const ordem = [['baixo', 'alto'], ['racha', 'baixo', 'alto'], ['duplo', 'alto', 'racha'], ['alto', 'duplo', 'racha', 'baixo']];
    c.fila = ordem[CHEFE_HP - c.hp].slice();
    // repetiu a rodada (perdeu o cristal)? embaralha para não decorar
    if (c.rodada === c.hp) c.fila.sort(() => Math.random() - 0.5);
    c.rodada = c.hp;
    chefeMuda(c, 'pausa');
}

/* ---------------- vitória, estrelas e telas ---------------- */
function vulcEstrelas() { return Number(localStorage.getItem(K('vulcao_estrelas'))) || 0; }   // 3 bits, um por meta

function vulcVencer() {
    const v = vulc;
    v.venceu = true;
    score += 300 + v.vidas * 100;
    const ganhou = 1 | (v.usouCk ? 0 : 2) | (v.pegas.size >= v.moedas.length * 0.8 ? 4 : 0);
    v.novas = ganhou;
    localStorage.setItem(K('vulcao_estrelas'), vulcEstrelas() | ganhou);
    unlockAchievement('vulcao');
    phaseSound();
    showPhaseText('🌋 VULCÃO VENCIDO!');
    gameOver = true;
    deathTimer = 130;
    finishScoreboard();
}

function vulcTelaFinal() {
    const v = vulc, el = document.getElementById('goStars');
    document.getElementById('goTitle').textContent = v.venceu ? 'Vulcão vencido!' : 'Quase lá!';
    document.getElementById('restartBtn').textContent = v.venceu ? 'Jogar de novo' : v.ck > 0 ? '🚩 Do checkpoint' : 'Tentar de novo';
    el.hidden = !v.venceu;
    el.innerHTML = VULC_ESTRELAS.map((t, i) => `<div class="${v.novas >> i & 1 ? '' : 'off'}">⭐ ${t}${i === 2 ? ` (${v.pegas.size}/${v.moedas.length})` : ''}</div>`).join('');
}

function renderVulcCard() {
    const e = vulcEstrelas();
    document.getElementById('volcStars').innerHTML = [0, 1, 2].map(i => `<span class="${e >> i & 1 ? '' : 'off'}">⭐</span>`).join('');
    document.getElementById('volcInfo').textContent = !e ? 'Fase nova: 3 trechos e um chefão'
        : e === 7 ? '3 estrelas! Tudo conquistado' : 'Falta: ' + VULC_ESTRELAS.filter((_, i) => !(e >> i & 1)).join(' · ');
    // devolve os textos da tela final aos outros modos
    document.getElementById('goTitle').textContent = 'Fim de jogo';
    document.getElementById('restartBtn').textContent = 'Jogar de novo';
    document.getElementById('goStars').hidden = true;
}

function drawVulcBar() {
    const v = vulc;
    const fim = v.inicio[2], p = v.trecho === 2 ? 100 : Math.floor(v.dist / fim * 100);
    const html = `<span class="active-powerup">${'❤️'.repeat(Math.max(0, v.vidas))}${'🖤'.repeat(VULC_VIDAS - Math.max(0, v.vidas))}</span>` +
        `<span class="active-powerup">${v.trecho === 2 ? '🦖 chefão' : '🌋 ' + p + '%'}</span>`;
    const bar = document.getElementById('powerupBar');
    if (vulc.html !== html || bar.dataset.v !== 'v') { vulc.html = html; bar.dataset.v = 'v'; bar.innerHTML = html; }
}

/* =========================================================================
   DESENHO DO VULCÃO
   ========================================================================= */
// a montanha: cone pintado pixel a pixel, com rios de lava descendo
function coneTex() {
    return textura('cone', () => {
        const W = 640, H = 400;
        return pintar(W, H, (x, y, s) => {
            const t = y / H, meio = W / 2 + (ruido(y * 0.4, 9) - 0.5) * 16;
            const meia = 46 + Math.pow(t, 1.55) * 262 + (ruido(y * 1.3, x < meio ? 30 : 60) - 0.5) * 20;
            const dx = x - meio, borda = 5 + (ruido(x * 2, 4) - 0.5) * 16 + Math.abs(dx) * 0.05;
            if (Math.abs(dx) > meia || y < borda) return 0;
            const u = dx / meia;
            const luz = (ruido(x * 0.9 + 3, y * 0.6) - ruido(x * 0.9 - 3, y * 0.6 + 3)) * 2.6;
            const l = clamp(0.72 + luz + u * 0.26, 0.25, 1.4);
            s[0] = 78 * l; s[1] = 47 * l; s[2] = 50 * l;
            // rios: faixas que serpenteiam a partir da cratera
            let calor = 0;
            for (let i = 0; i < 4; i++) {
                const cx = (i - 1.5) * 0.34 + (ruido(y * 0.9, 40 + i * 37) - 0.5) * 0.5, alcance = 0.55 + hash(i * 3.3) * 0.45;
                const larg = (0.075 - t * 0.045) * clamp((alcance - t) * 5, 0, 1);
                if (larg > 0) calor = Math.max(calor, 1 - Math.abs(u - cx) / larg / 1.6);
            }
            if (calor > 0) { const q = Math.min(1, calor * 1.6); s[0] += (255 - s[0]) * q; s[1] += (70 + calor * 150 - s[1]) * q; s[2] += (20 + calor * 50 - s[2]) * q; }
            const nev = Math.pow(t, 2.4) * 0.72;                    // some na névoa quente
            s[0] += (196 - s[0]) * nev; s[1] += (88 - s[1]) * nev; s[2] += (48 - s[2]) * nev;
            return clamp(meia - Math.abs(dx), 0, 1);
        });
    });
}

function desenharCone() {
    const h = clamp(groundY * 0.52, 170, 380), w = h * 1.6, cx = VW * 0.62, topo = groundY - h;
    const pulso = 0.75 + 0.25 * Math.sin(animFrame * 0.05);
    if (vulc.relampago > 0) {
        const a = vulc.relampago / 16, r = h * 0.8;
        const g = ctx.createRadialGradient(cx, topo - 50, 5, cx, topo - 50, r);
        g.addColorStop(0, `rgba(210,190,255,${0.5 * a})`); g.addColorStop(1, 'rgba(210,190,255,0)');
        ctx.fillStyle = g; ctx.fillRect(cx - r, topo - 50 - r, r * 2, r * 2);
        if (vulc.relampago > 9) {                                   // raio dentro da fumaça
            ctx.strokeStyle = '#efe6ff'; ctx.lineWidth = 1.8;
            let x = cx + 34, y = topo - 130; ctx.beginPath(); ctx.moveTo(x, y);
            for (let i = 0; i < 6; i++) { x += (hash(i * 3 + Math.floor(animFrame / 60)) - 0.5) * 34; y += 20; ctx.lineTo(x, y); }
            ctx.stroke();
        }
    }
    // coluna de fumaça
    for (let i = 0; i < 9; i++) {
        const t = (animFrame * 0.0012 + i / 9) % 1, r = 26 + t * 95;
        ctx.globalAlpha = 0.75 * Math.sin(t * Math.PI);
        ctx.drawImage(nuvem(6, i % 3), cx - r * 1.3 + t * 60, topo - t * h * 0.95 - r * 0.6, r * 2.6, r * 1.3);
    }
    ctx.globalAlpha = 1;
    const g = ctx.createRadialGradient(cx, topo + 4, 4, cx, topo + 4, h * 0.6);
    g.addColorStop(0, `rgba(255,150,50,${0.75 * pulso})`); g.addColorStop(0.4, `rgba(255,80,20,${0.24 * pulso})`); g.addColorStop(1, 'rgba(255,60,10,0)');
    ctx.fillStyle = g; ctx.fillRect(cx - h * 0.6, topo - h * 0.6, h * 1.2, h * 1.2);
    // fagulhas da cratera em arco
    ctx.fillStyle = '#ffc35a';
    for (let i = 0; i < 14; i++) {
        const t = (animFrame * 0.011 + hash(i)) % 1, a = (hash(i * 7) - 0.5) * 90;
        ctx.globalAlpha = 1 - t;
        ctx.fillRect(cx + a * t, topo + 4 - Math.sin(t * 2.6) * (30 + hash(i * 3) * 50), 2.4, 2.4);
    }
    ctx.globalAlpha = 1;
    ctx.drawImage(coneTex(), cx - w / 2, topo, w, h + 4);
}

// superfície de lava: rio que rola, crosta escura e brilho para cima
function desenharLava(y, fundo) {
    const g = ctx.createLinearGradient(0, y, 0, y + 60);
    g.addColorStop(0, '#ffd257'); g.addColorStop(0.12, '#ff8a1c'); g.addColorStop(0.55, '#d8360c'); g.addColorStop(1, '#6e1408');
    const onda = x => Math.sin((x + worldX) * 0.045 + animFrame * 0.05) * 2.4 + Math.sin((x + worldX) * 0.021 - animFrame * 0.03) * 2;
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-10, VH + 10);
    for (let x = -10; x <= VW + 20; x += 10) ctx.lineTo(x, y + onda(x));
    ctx.lineTo(VW + 20, VH + 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(60,14,8,0.5)';
    const P = 46, off = (worldX * 0.9) % P, base = Math.floor(worldX * 0.9 / P);
    for (let i = 0; i < VW / P + 2; i++) {
        const r = hash(base + i), x = i * P - off + r * 20;
        ctx.beginPath(); ctx.ellipse(x, y + 13 + r * 24, 9 + r * 15, 2.4 + r * 2.6, 0, 0, 7); ctx.fill();
        // bolha
        const t = (animFrame * 0.013 + r * 5) % 1;
        if (r > 0.5) { ctx.save(); ctx.globalAlpha = 0.7; ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(x + 14, y + 2 + onda(x + 14), t * 5, Math.PI, 0); ctx.fill(); ctx.restore(); }
    }
    if (fundo) return;
    const b = ctx.createLinearGradient(0, y - 80, 0, y);
    b.addColorStop(0, 'rgba(255,110,20,0)'); b.addColorStop(1, 'rgba(255,120,30,0.36)');
    ctx.fillStyle = b; ctx.fillRect(-10, y - 80, VW + 20, 80);
}

function desenharSegmentos() {
    vulc.segs.forEach(s => {
        const x0 = vx(s.a), x1 = vx(s.b);
        if (x1 < -20 || x0 > VW + 20) return;
        const treme = s.pisado >= 0 && s.pisado < 27 ? Math.sin(animFrame * 1.7) * 1.8 : 0;
        const y = groundY - s.h + s.y + treme, esp = s.tipo === 'chao' ? VH - y + 10 : s.tipo === 'ponte' ? 20 : 24;
        const a = Math.max(x0, -24), b = Math.min(x1, VW + 24);
        ctx.save();
        // borda de baixo/lados irregular: recorta a textura do chão
        ctx.beginPath(); ctx.moveTo(a, y - 14); ctx.lineTo(b, y - 14); ctx.lineTo(b, y + 4);
        if (s.tipo === 'chao') { for (let i = 1; i < 6; i++) ctx.lineTo(b - (b === x1 ? 3 + hash(i + s.b) * 9 : 0), y + i * esp / 5); for (let i = 5; i > 0; i--) ctx.lineTo(a + (a === x0 ? 3 + hash(i + s.a) * 9 : 0), y + i * esp / 5); }
        else {
            const n = 7, L = x1 - x0;
            ctx.beginPath(); ctx.moveTo(x0, y - 14); ctx.lineTo(x1, y - 14); ctx.lineTo(x1, y + 5);
            for (let i = n - 1; i > 0; i--) ctx.lineTo(x0 + L * i / n, y + esp * (0.6 + hash(i + s.a) * 0.6) * Math.sin(i / n * Math.PI) + 5);
            ctx.lineTo(x0, y + 5);
        }
        ctx.closePath(); ctx.clip();
        desenharChao(6, s.tipo === 'chao' ? a : x0, s.tipo === 'chao' ? b : x1, y, s.tipo === 'chao' ? worldX + a : s.a, esp + 6);
        if (s.tipo !== 'chao') { const g = ctx.createLinearGradient(0, y, 0, y + esp); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(255,90,20,0.35)'); ctx.fillStyle = g; ctx.fillRect(x0, y, x1 - x0, esp + 8); }
        if (s.tipo === 'pedra') {                          // plataforma clara: tem que saltar do fundo
            ctx.fillStyle = 'rgba(255,214,170,0.1)'; ctx.fillRect(x0, y, x1 - x0, esp + 8);
            ctx.fillStyle = '#e9c39a'; ctx.fillRect(x0, y, x1 - x0, 5);
        }
        // beiradas incandescentes
        ctx.strokeStyle = 'rgba(255,120,30,0.55)'; ctx.lineWidth = 5;
        if (s.tipo === 'chao') { ctx.beginPath(); if (a === x0) { ctx.moveTo(x0 + 3, y + 14); ctx.lineTo(x0 + 6, VH); } if (b === x1) { ctx.moveTo(x1 - 3, y + 14); ctx.lineTo(x1 - 6, VH); } ctx.stroke(); }
        ctx.restore();
        ctx.fillStyle = 'rgba(255,190,130,0.55)'; ctx.fillRect(a, y - 0.5, b - a, 1.8);
        if (s.tipo === 'ponte') {
            // rachaduras: quanto mais perto de cair, mais acesas
            const f = s.pisado < 0 ? 0.45 : 1, n = Math.max(2, Math.round((x1 - x0) / 34));
            ctx.strokeStyle = `rgba(255,${s.pisado < 0 ? 130 : 210},60,${f})`; ctx.lineWidth = s.pisado < 0 ? 1.5 : 2.6;
            ctx.beginPath();
            for (let i = 1; i <= n; i++) { const x = x0 + (x1 - x0) * i / (n + 1); ctx.moveTo(x, y); ctx.lineTo(x + 5, y + 6); ctx.lineTo(x - 3, y + 11); ctx.lineTo(x + 2, y + 17); }
            ctx.stroke();
        }
    });
}

function desenharPtero(x, y, q) {
    const a = Math.sin(q * 0.28);
    ctx.save(); ctx.translate(x + 25, y + 11);
    const asa = (sombra) => {
        ctx.fillStyle = sombra ? '#4a2a2c' : '#a4574a';
        ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(2, -20 * a - 6, 24, -26 * a - 2); ctx.quadraticCurveTo(17, -9 * a, 15, 2); ctx.quadraticCurveTo(8, -3 * a, 8, 4); ctx.closePath(); ctx.fill();
        if (!sombra) { ctx.strokeStyle = 'rgba(60,20,20,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(17, -17 * a); ctx.moveTo(0, 1); ctx.lineTo(12, -6 * a); ctx.stroke(); }
    };
    ctx.save(); ctx.translate(-2, -2); asa(true); ctx.restore();
    const g = ctx.createLinearGradient(0, -7, 0, 8); g.addColorStop(0, '#d98a5e'); g.addColorStop(1, '#6e3430');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(20, 1); ctx.quadraticCurveTo(4, -9, -10, -5); ctx.quadraticCurveTo(-16, 5, -4, 7); ctx.quadraticCurveTo(8, 8, 20, 1); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-6, -5); ctx.lineTo(8, -13); ctx.lineTo(-11, -8); ctx.lineTo(-30, 1); ctx.lineTo(-11, 3); ctx.closePath(); ctx.fill();   // crista, cabeça e bico
    ctx.strokeStyle = '#3b1a18'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-29, 1); ctx.lineTo(-13, -1.5); ctx.stroke();
    ctx.fillStyle = '#ffe14d'; ctx.beginPath(); ctx.arc(-11, -4, 1.9, 0, 7); ctx.fill();
    ctx.fillStyle = '#200'; ctx.beginPath(); ctx.arc(-11.6, -4, 0.9, 0, 7); ctx.fill();
    asa(false);
    ctx.restore();
}

function desenharEntidades() {
    vulc.ents.forEach(e => {
        const x = vx(e.x);
        if (e.tipo === 'ptero') { if (e.sx < VW + 60) desenharPtero(e.sx, e.sy, animFrame); return; }
        if (x > VW + 60) return;
        if (e.tipo === 'rocha') ctx.drawImage(propTex('lavarock', 6), x - 1, groundY - 43, 54, 45);
        else if (e.tipo === 'geiser') {
            const cx = x + 25, h = e.h || 0;
            if (h > 4) {
                const g = ctx.createLinearGradient(0, groundY - h, 0, groundY);
                g.addColorStop(0, 'rgba(255,240,170,0.95)'); g.addColorStop(0.4, '#ffa12e'); g.addColorStop(1, '#e0400c');
                ctx.fillStyle = 'rgba(255,120,30,0.25)'; ctx.beginPath(); ctx.ellipse(cx, groundY - h / 2, 24, h * 0.62, 0, 0, 7); ctx.fill();
                ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - 9, groundY);
                for (let i = 1; i <= 5; i++) ctx.lineTo(cx - 8 - Math.sin(animFrame * 0.5 + i * 2) * 3, groundY - h * i / 5);
                ctx.quadraticCurveTo(cx, groundY - h - 16, cx + 8, groundY - h);
                for (let i = 5; i > 0; i--) ctx.lineTo(cx + 8 + Math.sin(animFrame * 0.5 + i * 2.4) * 3, groundY - h * i / 5);
                ctx.lineTo(cx + 9, groundY); ctx.fill();
            }
            ctx.fillStyle = '#2a1d20'; ctx.beginPath(); ctx.moveTo(cx - 24, groundY + 3); ctx.quadraticCurveTo(cx - 13, groundY - 10, cx - 9, groundY - 9); ctx.lineTo(cx + 9, groundY - 9); ctx.quadraticCurveTo(cx + 13, groundY - 10, cx + 24, groundY + 3); ctx.fill();
            ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.ellipse(cx, groundY - 9, 9, 2.4 + Math.sin(animFrame * 0.3), 0, 0, 7); ctx.fill();
        } else if (e.tipo === 'bomba') {
            const cx = x + 26, t = e.t || 0;
            if (t > 0 && t < 1) {                                    // alvo no chão + meteoro caindo
                ctx.strokeStyle = `rgba(255,210,90,${0.5 + 0.4 * Math.sin(animFrame * 0.5)})`; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.ellipse(cx, groundY + 2, 26 - t * 8, 6, 0, 0, 7); ctx.stroke();
                const k = 1 - t, mx = cx + k * 150, my = groundY - 14 - k * groundY;
                const g = ctx.createLinearGradient(mx, my, mx + 40, my - 90); g.addColorStop(0, 'rgba(255,170,50,0.9)'); g.addColorStop(1, 'rgba(255,60,0,0)');
                ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(mx - 13, my); ctx.lineTo(mx + 34, my - 92); ctx.lineTo(mx + 13, my + 3); ctx.fill();
                ctx.fillStyle = '#3a2220'; ctx.beginPath(); ctx.arc(mx, my, 14, 0, 7); ctx.fill();
                ctx.strokeStyle = '#ffab3d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(mx - 9, my - 4); ctx.lineTo(mx, my + 1); ctx.lineTo(mx + 3, my + 10); ctx.stroke();
            } else if (e.caiu) ctx.drawImage(propTex('lavarock', 6), x + 3, groundY - 35, 46, 38);
        }
    });
}

function desenharMoedasVulc() {
    // empresta o desenho das moedas da corrida
    coins = vulc.moedas.filter(m => !vulc.pegas.has(m.i) && vx(m.x) > -60 && vx(m.x) < VW + 40)
        .map(m => ({ x: vx(m.x) + 14, y: groundY - m.h - 10, w: 20, h: 20, spin: animFrame * 0.1 + m.i * 0.5 }));
    drawCoins();
    coins = [];
}

function desenharChefe() {
    const c = vulc.chefe;
    if (!c) return;
    const gelo = c.est === 'congelado', q = gelo ? 0 : animFrame;
    const x = chefeX() + (c.hit > 0 ? Math.sin(animFrame * 2) * 5 : 0), y = groundY + c.y * 230 + Math.sin(q * 0.045) * 3;
    const pele = gelo ? '#5d94b5' : '#4b2d30', luz = gelo ? '#d9f6ff' : '#8d4a3c', veio = gelo ? '#e9fbff' : '#ff9a2e';
    ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    const corpo = () => {
        ctx.beginPath(); ctx.moveTo(-46, 30); ctx.bezierCurveTo(-50, -30, -40, -78, -12, -96);
        ctx.bezierCurveTo(8, -120, 42, -116, 62, -86); ctx.bezierCurveTo(92, -40, 104, 0, 110, 40); ctx.closePath();
    };
    // placas de rocha nas costas
    ctx.fillStyle = gelo ? '#3f6f8d' : '#2a1719';
    [[4, -110, 22], [34, -112, 28], [62, -88, 26], [82, -52, 22]].forEach(([px, py, t], i) => {
        ctx.beginPath(); ctx.moveTo(px - t * 0.6, py + 14); ctx.lineTo(px + t * 0.45, py - t); ctx.lineTo(px + t * 0.8, py + 18); ctx.fill();
    });
    const g = ctx.createLinearGradient(-50, -110, 90, 20);
    g.addColorStop(0, luz); g.addColorStop(0.45, pele); g.addColorStop(1, gelo ? '#2f5873' : '#1d1012');
    corpo(); ctx.fillStyle = g; ctx.fill();
    ctx.save(); corpo(); ctx.clip();
    for (let i = 0; i < 46; i++) {                                    // pele de pedra
        ctx.fillStyle = hash(i * 2.1) > 0.5 ? 'rgba(255,220,190,0.07)' : 'rgba(0,0,0,0.2)';
        ctx.beginPath(); ctx.ellipse(-50 + hash(i) * 160, -115 + hash(i * 3.7) * 150, 4 + hash(i * 9) * 10, 3 + hash(i * 5) * 5, hash(i * 6) * 3, 0, 7); ctx.fill();
    }
    const brilho = 0.65 + 0.35 * Math.sin(q * 0.09);                  // magma correndo nas rachaduras
    const veios = () => { ctx.beginPath(); [[-30, -70, -14, -46, -26, -22, -10, 6], [8, -98, 14, -66, 34, -44, 28, -8], [52, -86, 50, -56, 68, -30, 62, 4], [-14, -46, 10, -38, 34, -44]].forEach(v => { ctx.moveTo(v[0], v[1]); for (let i = 2; i < v.length; i += 2) ctx.lineTo(v[i], v[i + 1]); }); };
    veios(); ctx.globalAlpha = 0.4 * brilho; ctx.strokeStyle = veio; ctx.lineWidth = 10; ctx.stroke();
    ctx.globalAlpha = brilho; ctx.lineWidth = 2.8; ctx.stroke(); ctx.globalAlpha = 1;
    ctx.restore();

    // braço
    ctx.strokeStyle = pele; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(-18, -44); ctx.lineTo(-40, -26 + Math.sin(q * 0.07) * 4); ctx.stroke();
    ctx.strokeStyle = '#e9dcc0'; ctx.lineWidth = 3.4; [-7, 0, 7].forEach(d => { ctx.beginPath(); ctx.moveTo(-43, -24 + d); ctx.lineTo(-54, -18 + d * 1.4); ctx.stroke(); });

    // cabeça: baixa para cuspir rente ao chão, ergue para cuspir alto
    ctx.translate(-12, -104 + c.boca * 22);
    ctx.rotate(-c.boca * 0.22);
    const abre = c.est === 'aviso' ? 8 + clamp(c.t / 30, 0, 1) * 13 : gelo ? 12 : 5 + Math.sin(q * 0.06) * 2;
    ctx.fillStyle = gelo ? '#9fdcf5' : '#ff7a1c';                      // garganta em brasa
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-44, 4); ctx.lineTo(-40, 6 + abre); ctx.lineTo(8, 20); ctx.fill();
    ctx.fillStyle = gelo ? '#3f6f8d' : '#3a2124';
    ctx.beginPath(); ctx.moveTo(18, 6); ctx.quadraticCurveTo(-10, 12 + abre * 0.6, -44, 7 + abre); ctx.quadraticCurveTo(-46, 17 + abre, -34, 20 + abre); ctx.quadraticCurveTo(0, 32 + abre * 0.5, 24, 20); ctx.fill();
    const gc = ctx.createLinearGradient(0, -30, 0, 10); gc.addColorStop(0, luz); gc.addColorStop(1, pele);
    ctx.fillStyle = gc;
    ctx.beginPath(); ctx.moveTo(30, 14); ctx.bezierCurveTo(34, -18, 12, -32, -8, -28); ctx.bezierCurveTo(-18, -26, -24, -16, -40, -14); ctx.bezierCurveTo(-56, -12, -56, 2, -50, 7); ctx.quadraticCurveTo(-20, 9, 4, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = gelo ? '#cfeffc' : '#1f1113';                     // chifres
    [[2, -27, 14, -56], [16, -22, 38, -44]].forEach(h => { ctx.beginPath(); ctx.moveTo(h[0] - 6, h[1]); ctx.quadraticCurveTo(h[0], h[1] - 18, h[2], h[3]); ctx.quadraticCurveTo(h[0] + 12, h[1] - 10, h[0] + 7, h[1] + 3); ctx.fill(); });
    ctx.fillStyle = '#fff3d6';
    for (let i = 0; i < 6; i++) { const px = -46 + i * 8; ctx.beginPath(); ctx.moveTo(px - 3, 6); ctx.lineTo(px, 14); ctx.lineTo(px + 3, 6); ctx.fill(); }
    for (let i = 0; i < 5; i++) { const px = -40 + i * 8; ctx.beginPath(); ctx.moveTo(px - 2.6, 9 + abre); ctx.lineTo(px, 3 + abre); ctx.lineTo(px + 2.6, 9 + abre); ctx.fill(); }
    ctx.shadowBlur = 14; ctx.shadowColor = veio; ctx.fillStyle = gelo ? '#fff' : '#ffd84a';
    ctx.beginPath(); ctx.moveTo(-20, -15); ctx.quadraticCurveTo(-10, -22, -2, -12); ctx.quadraticCurveTo(-12, -8, -20, -15); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#200a08'; ctx.beginPath(); ctx.ellipse(-11, -14, 1.8, 4, 0.2, 0, 7); ctx.fill();
    if (c.est === 'aviso') {                                          // carga do tiro crescendo na boca
        const r = 5 + clamp(c.t / 34, 0, 1) * 11, a = ctx.createRadialGradient(-46, 9, 1, -46, 9, r * 2.4);
        a.addColorStop(0, '#fff6c8'); a.addColorStop(0.35, 'rgba(255,170,40,0.95)'); a.addColorStop(1, 'rgba(255,80,0,0)');
        ctx.fillStyle = a; ctx.beginPath(); ctx.arc(-46, 9, r * 2.4, 0, 7); ctx.fill();
    }
    ctx.restore();

    if (c.est !== 'morre' && c.y < 0.3) {                              // vida em gomos
        for (let i = 0; i < CHEFE_HP; i++) {
            ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x - 46 + i * 24, groundY - 196, 22, 8);
            if (i < c.hp) { ctx.fillStyle = '#ff5c3a'; ctx.fillRect(x - 45 + i * 24, groundY - 195, 20, 6); }
        }
    }
}

function desenharTiros() {
    vulc.tiros.forEach(t => {
        if (t.atraso > 0) return;
        if (t.tipo === 'fogo') {
            const g = ctx.createRadialGradient(t.x, t.y, 2, t.x, t.y, 24);
            g.addColorStop(0, '#fffbe0'); g.addColorStop(0.3, '#ffc02e'); g.addColorStop(0.55, 'rgba(255,90,10,0.9)'); g.addColorStop(1, 'rgba(255,60,0,0)');
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(t.x, t.y, 24, 0, 7); ctx.fill();
        } else {
            const r = t.tipo === 'gelo' ? 15 : 11;
            const g = ctx.createRadialGradient(t.x, t.y, 2, t.x, t.y, r * 2.4);
            g.addColorStop(0, 'rgba(190,240,255,0.8)'); g.addColorStop(1, 'rgba(120,210,255,0)');
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(t.x, t.y, r * 2.4, 0, 7); ctx.fill();
            ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(t.tipo === 'gelo' ? Math.sin(t.t * 0.07) * 0.3 : Math.PI / 2);
            ctx.fillStyle = '#7fdcff'; ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.62, -r * 0.2); ctx.lineTo(0, r); ctx.lineTo(-r * 0.62, -r * 0.2); ctx.fill();
            ctx.fillStyle = '#e6faff'; ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(0, r); ctx.lineTo(-r * 0.62, -r * 0.2); ctx.fill();
            ctx.restore();
        }
    });
}

function vulcRender() {
    const nivel = lavaNivel(), lavaY = groundY - nivel, mare = nivel > 0;
    drawSky();
    desenharCone();
    drawFarLayer();
    cloudsFar.forEach(drawCloud);
    drawMidLayer();
    desenharChefe();
    ctx.fillStyle = '#2a0d0c'; ctx.fillRect(-20, groundY, VW + 40, VH - groundY + 20);     // parede do fundo dos buracos
    desenharLava(groundY + 30, true);          // o rio do fundo, visto pelos buracos
    // os enfeites ficam só onde há chão embaixo
    nearLayer.forEach(p => { if (vulc.segs.some(s => s.tipo === 'chao' && vx(s.a) + 24 < p.x && vx(s.b) - 24 > p.x)) drawProp(p); });
    desenharSegmentos();
    desenharMoedasVulc();
    desenharEntidades();
    if (nivel > LAVA_BASE) { ctx.globalAlpha = mare ? 0.96 : 1; desenharLava(lavaY, false); ctx.globalAlpha = 1; }
    desenharTiros();
    drawAmbient();
    drawParticles();
    // piscando = invencível
    if (vulc.inv <= 0 || gameOver || animFrame % 8 < 5) dino.draw();
    if (!mare) drawFrente();
}
