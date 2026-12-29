/* =========================================================================
   VALE DOS DINOSSAUROS 🦖  (o motor comum está em mundos.js)
   Aqui não há corações: um T-Rex corre atrás o tempo todo, e o que se perde
   numa batida é DISTÂNCIA. Correr limpo abre vantagem de novo, devagar.
     1. Mata Fechada      — troncos, bandos, chifres e galhos baixos
     2. Rio dos Gigantes  — atravessar pulando nas costas dos pescoçudos
     3. Fuga do T-Rex     — ele alcança e morde: pule a mordida baixa, agache da
        alta, e puxe o cipó para derrubar pedras nele. Três pedradas e a ponte
        do desfiladeiro resolve o resto.
   ========================================================================= */
const TREX_MAX = 230, TREX_CUSTO = 75, TREX_RECUPERA = 0.11, TREX_HP = 3, AGUA_NIVEL = -22;
const TREX_COLA = 100;        // distância em que ele fica durante a fuga

/* Modo Difícil: o T-Rex já começa colado, então o primeiro tropeço é o último. Peças sorteadas e mais
   juntas, e na fuga ele avisa menos e embaralha. [começo, desconto por pedrada] em quadros */
const VALE_DIF = { aperto: 0.76, pausa: [16, 2], aviso: [35, 2], ordem: [['baixo', 'alto', 'tronco', 'baixo'], ['galho', 'baixo', 'alto', 'tronco', 'alto'], ['alto', 'compy', 'baixo', 'galho', 'baixo', 'alto']] };
const trexVantagem = () => mu.dificil ? TREX_CUSTO : TREX_MAX;       // no Difícil só cabe uma batida

function valeMontar(k) {
    const { seg, chao, vao, ent, moeda, linha, arco } = k;
    // costas dos gigantes: plataforma que sobe e desce devagar
    const costas = (q, h, i) => seg(q, h, 'costas', { h0: h, osc: i * 2.1, vira: i % 2 });
    const dif = mu.dificil, e = q => dif ? Math.round(q * VALE_DIF.aperto) : q;       // e(): a folga entre um perigo e outro
    const P = {
        tronco(n = 1) { for (let i = 0; i < n; i++) { ent('tronco', e(45) + i * e(62)); arco(e(45) - 12 + i * e(62), 26, 62); } chao(e(62) + n * e(62)); },
        compys(n) { for (let i = 0; i < n; i++) ent('compy', e(50) + i * e(56)); linha(e(50) + n * e(56) - 28, 40, 3); chao(e(66) + n * e(56)); },
        galho(n = 1) { for (let i = 0; i < n; i++) { ent('galho', e(52) + i * e(70)); linha(e(52) - 9 + i * e(70), 12, 4); } chao(e(74) + n * e(70)); },
        trice() { ent('trice', e(62)); arco(e(62) - 14, 34, 78); chao(e(118)); },
        ptero() { ent('ptero', e(58)); linha(e(58) - 10, 14, 4); chao(e(98)); },
        buraco(q) { chao(e(34)); arco(-5, q + 10, 58); vao(q); chao(e(42)); },
        ponte(n) { chao(e(30)); vao(5); for (let i = 0; i < n; i++) { linha(8, 40, 3); seg(36, 0, 'ponte'); if (i < n - 1) vao(8); } vao(6); chao(e(44)); },
        gigantes(n) {
            chao(e(36)); vao(9);
            for (let i = 0; i < n; i++) { linha(8, 78 + (i % 2) * 22, 3); costas(34, 26 + (i % 2) * 22, i); vao((i < n - 1 ? 11 : 13) + (dif ? sorteiaEntre(0, 4) : 0)); }
            chao(e(48));
        }
    };
    chao(100 + 400 / k.S);
    if (dif) {
        const comum = [() => P.tronco(2), () => P.tronco(3), () => P.compys(3), () => P.galho(2), () => P.trice(), () => P.ptero(), () => P.buraco(sorteiaEntre(14, 25)), () => P.ponte(sorteiaEntre(3, 4))];
        sorteiaPecas(comum, 13); chao(30); k.trecho(1);
        chao(50); for (let i = 0; i < 3; i++) { P.gigantes(sorteiaEntre(3, 5)); sorteiaPecas(comum, 3); } chao(50); k.trecho(2);
        chao(400); return;
    }
    P.tronco(); P.galho(); P.compys(2); P.buraco(14); P.trice(); P.tronco(2); P.ptero(); P.buraco(21);
    P.compys(3); P.galho(2); P.trice(); P.ponte(3); P.tronco(); chao(30);
    k.trecho(1);
    chao(60);
    P.gigantes(3); P.compys(2); P.galho(); P.gigantes(4); P.trice(); P.ptero(); P.ponte(4);
    P.tronco(2); P.gigantes(5); P.galho(2); P.buraco(25); P.compys(3); chao(50);
    k.trecho(2);
    chao(400);           // a arena se estende sozinha (ver mundoArena)
}

/* ---------------- perigos ---------------- */
ENTES.tronco = {
    caixa: e => [vx(e.x) + 8, groundY - 27, 34, 27],
    desenhar(e, x) {
        ctx.save(); ctx.translate(x + 25, groundY - 14);
        const g = ctx.createLinearGradient(0, -15, 0, 16);
        g.addColorStop(0, '#a98254'); g.addColorStop(0.5, '#6b4a2b'); g.addColorStop(1, '#2f1f12');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-20, -14); ctx.lineTo(17, -14); ctx.quadraticCurveTo(26, 0, 17, 15); ctx.lineTo(-20, 15); ctx.fill();
        ctx.strokeStyle = 'rgba(30,18,8,0.5)'; ctx.lineWidth = 1.2; ctx.beginPath();
        [-8, -2, 5, 10].forEach((y, i) => { ctx.moveTo(-14, y); ctx.quadraticCurveTo(2, y + (i % 2 ? 2 : -2), 19, y); }); ctx.stroke();
        ctx.fillStyle = '#d3ad78'; ctx.beginPath(); ctx.ellipse(-19, 0.5, 7, 14.5, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = '#8b6238'; [11, 7, 3].forEach(r => { ctx.beginPath(); ctx.ellipse(-19, 0.5, r * 0.45, r, 0, 0, 7); ctx.stroke(); });
        ctx.fillStyle = '#6fa03c'; ctx.beginPath(); ctx.ellipse(1, -14, 13, 3.4, 0, 0, 7); ctx.ellipse(12, -13, 7, 3, 0, 0, 7); ctx.fill();
        ctx.restore();
    }
};
// filhotes de Compsognato em disparada, na direção contrária
ENTES.compy = {
    caixa(e, falta) { e.sx = vx(e.x) + falta * 0.4; return [e.sx + 14, groundY - 24, 22, 24]; },
    desenhar(e) {
        if (e.sx > VW + 60) return;
        const p = animFrame * 0.45 + e.x, pulo = Math.abs(Math.sin(p)) * 2.5;
        ctx.save(); ctx.translate(e.sx + 25, groundY - pulo); ctx.lineCap = 'round';
        ctx.strokeStyle = '#7a4a1e'; ctx.lineWidth = 2.6;
        [0, Math.PI].forEach(o => { ctx.beginPath(); ctx.moveTo(2, -12); ctx.lineTo(4 + Math.cos(p + o) * 3, -6); ctx.lineTo(Math.cos(p + o) * 8, pulo - Math.max(0, Math.sin(p + o)) * 5); ctx.stroke(); });
        const g = ctx.createLinearGradient(0, -28, 0, -8); g.addColorStop(0, '#f0b04a'); g.addColorStop(1, '#a5561f');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(26, -19 + Math.sin(p) * 2); ctx.quadraticCurveTo(12, -20, 5, -18); ctx.quadraticCurveTo(-3, -18, -7, -25);
        ctx.quadraticCurveTo(-9, -29, -13, -28); ctx.lineTo(-21, -24); ctx.lineTo(-12, -21.5); ctx.quadraticCurveTo(-8, -11, 0, -9.5); ctx.quadraticCurveTo(11, -10, 26, -19 + Math.sin(p) * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(80,35,10,0.6)'; ctx.lineWidth = 1.6; ctx.beginPath(); [3, 8, 13].forEach(x => { ctx.moveTo(x, -18); ctx.lineTo(x + 1, -13); }); ctx.stroke();
        ctx.fillStyle = '#1b120a'; ctx.beginPath(); ctx.arc(-12.5, -25.5, 1.4, 0, 7); ctx.fill();
        ctx.restore();
    }
};
// Triceratope investindo: largo, pede o pulo longo
ENTES.trice = {
    caixa(e, falta) { e.sx = vx(e.x) + falta * 0.25; return [e.sx - 8, groundY - 42, 60, 42]; },
    desenhar(e) {
        if (e.sx > VW + 90) return;
        const p = animFrame * 0.26, y = Math.abs(Math.sin(p)) * 2;
        if (animFrame % 5 === 0 && !gamePaused) createDust(e.sx + 60, groundY, 0.5);
        ctx.save(); ctx.translate(e.sx + 22, groundY - y); ctx.lineCap = 'round';
        ctx.lineWidth = 10; [[-4, 0, '#3f4a3a'], [30, 2, '#3f4a3a'], [2, 3.1, '#5d6b50'], [36, 5, '#5d6b50']].forEach(([x, f, c]) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(x, -17); ctx.lineTo(x + Math.cos(p + f) * 6, y - 5 - Math.max(0, Math.sin(p + f)) * 5); ctx.stroke(); });
        const g = ctx.createLinearGradient(0, -52, 0, -8); g.addColorStop(0, '#a9b586'); g.addColorStop(0.55, '#6c7a58'); g.addColorStop(1, '#38422f');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(66, -22); ctx.quadraticCurveTo(48, -48, 16, -47); ctx.quadraticCurveTo(-12, -44, -14, -24); ctx.quadraticCurveTo(-6, -9, 22, -10); ctx.quadraticCurveTo(46, -9, 66, -22); ctx.fill();
        ctx.fillStyle = 'rgba(40,50,30,0.25)'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(2 + hash(i) * 44, -42 + hash(i * 3) * 22, 1.5 + hash(i * 7) * 2.6, 0, 7); ctx.fill(); }
        ctx.fillStyle = '#c9743c'; ctx.beginPath(); ctx.moveTo(-6, -14); ctx.quadraticCurveTo(12, -36, 2, -58); ctx.quadraticCurveTo(-14, -56, -19, -34); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#f2dfae'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(3 + i * 0.6 - (i > 2 ? (i - 2) * 2 : 0), -56 + i * 9, 2.4, 0, 7); ctx.fill(); }
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-6, -40); ctx.quadraticCurveTo(-26, -42, -36, -22); ctx.quadraticCurveTo(-37, -13, -29, -13); ctx.quadraticCurveTo(-8, -10, -4, -22); ctx.fill();
        ctx.fillStyle = '#fff4d8';
        [[-15, -40, -36, -57], [-9, -41, -28, -63], [-31, -29, -41, -39]].forEach(h => { ctx.beginPath(); ctx.moveTo(h[0] - 3, h[1] + 3); ctx.quadraticCurveTo(h[0] - 12, h[1] - 3, h[2], h[3]); ctx.quadraticCurveTo(h[0] - 4, h[1] - 10, h[0] + 4, h[1] - 2); ctx.fill(); });
        ctx.fillStyle = '#1a140c'; ctx.beginPath(); ctx.arc(-18, -30, 2, 0, 7); ctx.fill();
        ctx.restore();
    }
};
// galho tombado com cortina de folhas até a altura da cabeça: só passa agachando
ENTES.galho = {
    caixa: e => [vx(e.x) + 8, groundY - 300, 34, 258],
    desenhar(e, x) {
        ctx.save(); ctx.translate(x + 25, groundY);
        ctx.strokeStyle = '#4a3420'; ctx.lineWidth = 13; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(60, -VH); ctx.quadraticCurveTo(26, -260, 2, -66); ctx.stroke();
        ctx.strokeStyle = '#7b5a38'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(56, -VH); ctx.quadraticCurveTo(22, -260, -2, -68); ctx.stroke();
        ctx.drawImage(folhagemTex(), -36, -306, 72, 268);
        ctx.restore();
    }
};
function folhagemTex() {
    return textura('folhagem', () => {
        const c = novaTela(216, 804), k = c.getContext('2d'); k.scale(3, 3);
        for (let i = 0; i < 620; i++) {
            const t = i / 620, y = 4 + hash(i * 1.7) * 250, larg = 15 + Math.sin(y * 0.09) * 5, x = 36 + (hash(i * 3.3) - 0.5) * 2 * larg;
            k.save(); k.translate(x, y); k.rotate(1.2 + (hash(i * 5.1) - 0.5) * 1.5);
            k.fillStyle = shadeColor('#4f8a35', Math.round(t * 46 - 32));
            k.beginPath(); k.ellipse(5, 0, 7.5, 2.4, 0, 0, 7); k.fill(); k.restore();
        }
        return c;
    });
}
// cipó da fuga: tocar nele solta a pedra sobre o T-Rex
ENTES.cipo = {
    caixa: e => [vx(e.x) + 6, groundY - 142, 38, 48],
    toque() {
        const t = mu.trex;
        valeMuda(t, 'pedra'); powerupSound(); addCombo();
        createParticles(dino.x + 30, dino.y + 10, '#b9f07a', { count: 14, speed: 4, life: 26 });
    },
    desenhar(e, x) {
        const o = Math.sin(animFrame * 0.06) * 5, y = groundY - 118;
        ctx.strokeStyle = '#6f9c3a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + 25, -10); ctx.quadraticCurveTo(x + 25 - o, y * 0.6, x + 25 + o, y); ctx.stroke();
        const g = ctx.createRadialGradient(x + 25 + o, y, 3, x + 25 + o, y, 34); g.addColorStop(0, 'rgba(255,240,130,0.85)'); g.addColorStop(1, 'rgba(255,240,130,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + 25 + o, y, 34, 0, 7); ctx.fill();
        ctx.strokeStyle = '#f7d54a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x + 25 + o, y, 12, 0, 7); ctx.stroke();
        ctx.strokeStyle = '#a77b16'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x + 25 + o, y, 14.6, 0, 7); ctx.stroke();
    }
};

/* ---------------- o T-REX ---------------- */
function valeMuda(t, est) { t.est = est; t.t = 0; }

function valeRodada(t) {
    const ordem = [['baixo', 'alto'], ['tronco', 'baixo', 'galho', 'alto'], ['alto', 'baixo', 'compy', 'baixo', 'alto']];
    t.fila = (mu.dificil ? VALE_DIF.ordem : ordem)[TREX_HP - t.hp].slice();
    // perdeu o cipó e repetiu a rodada? embaralha para não decorar
    if (mu.dificil) embaralhar(t.fila); else if (t.rodada === t.hp) t.fila.sort(() => Math.random() - 0.5);
    t.rodada = t.hp;
    valeMuda(t, 'pausa');
}
function valeDica(t, chave, texto, cor) {
    if (t.ensinou[chave]) return;
    t.ensinou[chave] = true;
    createFloatingText(dino.x, groundY - 160, texto, cor || '#fff');
}
function rugido(forte) {
    tone({ freq: 150, freqEnd: 48, dur: 0.75, type: 'sawtooth', vol: forte ? 0.22 : 0.12 });
    noise({ dur: 0.7, vol: forte ? 0.2 : 0.1, filter: 700, filterEnd: 160 });
}

function valeTrex(b) {
    const t = mu.trex, fuga = mu.trecho === 2, raiva = TREX_HP - t.hp, D = mu.dificil ? VALE_DIF : null;
    t.t++;
    if (t.hit > 0) t.hit--;
    if (!fuga) {
        // trechos 1 e 2: só persegue; a vantagem cresce devagar
        t.meta = Math.min(trexVantagem(), t.meta + TREX_RECUPERA);
        if (t.t % 540 === 200) rugido(false);
    }
    // em pé quase não há tela atrás do Dino: encurta a distância MOSTRADA (não a
    // real) para o focinho já aparecer no primeiro tropeço
    const visto = fuga ? t.meta : t.meta * Math.min(1, (dino.x + 10) / TREX_MAX);
    t.d += (visto - t.d) * 0.06;
    // passadas que fazem o chão tremer, mais fortes de perto
    if (animFrame % 19 === 0 && t.d < 190 && t.est !== 'tonto') {
        noise({ dur: 0.12, vol: 0.05 + (190 - t.d) / 1900, filter: 120 });
        shakeMag = Math.max(shakeMag, 0.8 + (190 - t.d) / 90);
    }
    let boca = 0.25 + Math.sin(animFrame * 0.07) * 0.1, baixa = 0, bote = 0;

    if (fuga) {
        if (t.est === 'chega') {
            t.meta = TREX_COLA;
            if (t.t === 1) { rugido(true); shakeMag = 12; }
            boca = t.t < 70 ? 1 : boca;
            if (t.t > 100) valeRodada(t);
        } else if (t.est === 'pausa') {
            t.meta = TREX_COLA;
            if (t.t > (D ? D.pausa[0] - raiva * D.pausa[1] : 26 - raiva * 3)) {
                if (t.fila.length) {
                    t.ataque = t.fila.shift();
                    if (t.ataque === 'baixo' || t.ataque === 'alto') {
                        valeMuda(t, 'aviso'); rugido(false);
                        valeDica(t, t.ataque, t.ataque === 'alto' ? '⬇ AGACHE!' : '⬆ PULE!');
                    } else { t.x = valeNaFrente(t.ataque); valeMuda(t, 'desvio'); }
                } else {
                    t.x = valeNaFrente('cipo'); valeMuda(t, 'cipo');
                    valeDica(t, 'cipo', '🌿 PULE E PUXE O CIPÓ!', '#fff08a');
                }
            }
        } else if (t.est === 'aviso') {
            // cabeça rente ao chão = pule; erguida = agache
            t.meta = 62; baixa = t.ataque === 'baixo' ? 1 : -0.7; boca = clamp(t.t / 26, 0, 1);
            if (t.t > (D ? D.aviso[0] - raiva * D.aviso[1] : 44 - raiva * 3)) { valeMuda(t, 'morde'); dashSound(); }
        } else if (t.est === 'morde') {
            baixa = t.ataque === 'baixo' ? 1 : -0.7;
            bote = Math.sin(clamp(t.t / 24, 0, 1) * Math.PI); boca = t.t < 10 ? 1 : 0;
            if (t.t >= 6 && t.t <= 15) {
                const cx = t.ataque === 'baixo' ? [groundY - 24, 24] : [groundY - 160, 118];
                if (bate(b, dino.x - 10, cx[0], 60, cx[1]) && mu.inv <= 0) { t.acertou = true; mundoDano(false); }
            }
            if (t.t === 11) { noise({ dur: 0.08, vol: 0.2, filter: 2400 }); }
            if (t.t > 26) { if (!t.acertou) { score += 15; addCombo(); } t.acertou = false; valeMuda(t, 'pausa'); }
        } else if (t.est === 'desvio' || t.est === 'cipo') {
            t.meta = TREX_COLA;
            if (mu.dist > t.x + 40) { if (t.est === 'cipo') valeRodada(t); else valeMuda(t, 'pausa'); }
        } else if (t.est === 'pedra') {
            t.meta = 78; boca = 0.8;
            if (t.t === 26) {
                t.hp--; t.hit = 16; score += 100;
                shakeMag = 15; hitStop = 6; flash = 0.3; boomSound();
                const x = trexX() - 20;
                createParticles(x, groundY - 120, '#b9a488', { count: 26, speed: 6, life: 40 });
                createFloatingText(Math.max(10, x), groundY - 190, '+100 🪨', '#ffe9a8');
                valeMuda(t, 'tonto');
            }
        } else if (t.est === 'tonto') {
            t.meta = 110; baixa = 0.6; boca = 0.6;
            if (t.t > 80) {
                if (t.hp > 0) valeRodada(t);
                else { valeDesfiladeiro(t); valeMuda(t, 'ponte'); rugido(true); createFloatingText(dino.x, groundY - 160, '🌉 CORRA PARA A PONTE!', '#fff'); }
            }
        } else if (t.est === 'ponte') {
            t.meta = 64; boca = 0.9;
            // o Dino passou e a ponte se foi: o próximo a pisar é ele
            if (trexMundo() > t.x + 30) { valeMuda(t, 'queda'); rugido(true); }
        } else if (t.est === 'queda') {
            t.vy += 0.42; t.y += t.vy; t.rot += 0.012; boca = 1; t.meta += 1.2;
            if (t.t === 46) { shakeMag = 18; boomSound(); createParticles(trexX() - 60, groundY + 10, '#9fe3ef', { count: 40, speed: 8, life: 46, angle: -Math.PI / 2, round: true }); }
            if (t.t === 62) mundoVencer(Math.min(300, runMaxCombo * 10));
        }
    }
    t.boca += (boca - t.boca) * 0.25;
    t.baixa += (baixa - t.baixa) * 0.16;
    t.bote = bote;
}
function trexX() { return dino.x - mu.trex.d; }                  // ponta do focinho, na tela
function trexMundo() { return mu.dist - mu.trex.d - 70; }        // pés, no mundo
// coloca um perigo na arena logo além da borda da tela
function valeNaFrente(tipo) {
    const x = mu.dist + Math.max(VW - dino.x + 40, gameSpeed * 58);
    mu.ents.push({ tipo, x });
    return x;
}
// abre o desfiladeiro: pontezinhas coladas que caem depois de pisadas
function valeDesfiladeiro(t) {
    const n = 5, q = 13;
    t.x = mundoRachar(n * q);
    for (let i = 0; i < n; i++) mu.segs.push({ a: t.x + i * q * gameSpeed, b: t.x + (i + 1) * q * gameSpeed, h: 0, tipo: 'ponte', y: 0, vy: 0, pisado: -1 });
}

/* =========================================================================
   DESENHO DO VALE
   ========================================================================= */
function desenharAgua(y) {
    const g = ctx.createLinearGradient(0, y, 0, y + 80);
    g.addColorStop(0, '#8fe6e4'); g.addColorStop(0.15, '#38a9b8'); g.addColorStop(1, '#0d4657');
    const onda = x => Math.sin((x + worldX) * 0.05 + animFrame * 0.06) * 1.8 + Math.sin((x + worldX) * 0.017 - animFrame * 0.03) * 1.6;
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-10, VH + 10);
    for (let x = -10; x <= VW + 20; x += 10) ctx.lineTo(x, y + onda(x));
    ctx.lineTo(VW + 20, VH + 10); ctx.fill();
    ctx.fillStyle = 'rgba(235,255,250,0.5)';
    const P = 34, off = worldX % P, base = Math.floor(worldX / P);
    for (let i = 0; i < VW / P + 2; i++) {
        const r = hash(base + i), x = i * P - off + r * 18, yy = y + 5 + r * 30;
        ctx.globalAlpha = 0.35 + 0.3 * Math.sin(animFrame * 0.05 + r * 9);
        ctx.fillRect(x, yy, 8 + r * 16, 1.6);
    }
    ctx.globalAlpha = 1;
}

/* Pescoçudo dentro do rio: as costas são a plataforma (de x0 a x1). O pescoço
   fica atrás do Dino e não encosta: é cenário, não perigo. */
function desenharGigante(s, x0, x1) {
    const y = groundY - s.h, L = x1 - x0, m = (x0 + x1) / 2, fundo = groundY - AGUA_NIVEL + 34;
    const bal = Math.sin(animFrame * 0.03 + s.osc) * 7;
    ctx.save(); ctx.translate(m, 0); if (s.vira) ctx.scale(-1, 1);
    const cor = s.vira ? ['#9fb0a6', '#5f7a74', '#2c4545'] : ['#b7a98a', '#7d6d55', '#40372c'];
    const g = ctx.createLinearGradient(0, y - 90, 0, fundo); g.addColorStop(0, cor[0]); g.addColorStop(0.55, cor[1]); g.addColorStop(1, cor[2]);
    // pescoço e cabeça
    ctx.strokeStyle = g; ctx.lineCap = 'round';
    const px = L * 0.5 + 34 + bal, py = y - 96;
    [[24, 0], [18, 0.35], [14, 0.65]].forEach(([w], i) => { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(L * 0.42 + i * 6, y + 18 - i * 14); ctx.quadraticCurveTo(L * 0.5 + 26, y - 14 - i * 8, px, py); ctx.stroke(); });
    ctx.fillStyle = cor[0]; ctx.beginPath(); ctx.ellipse(px + 9, py - 1, 15, 8, 0.12, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(px + 2, py - 7, 7, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#16211f'; ctx.beginPath(); ctx.arc(px + 6, py - 4, 1.8, 0, 7); ctx.fill();
    // corpo: topo chato para ler como piso
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-L / 2 - 46, fundo); ctx.quadraticCurveTo(-L / 2 - 16, y + 12, -L / 2 + 4, y + 1);
    ctx.lineTo(L / 2 - 4, y + 1); ctx.quadraticCurveTo(L / 2 + 22, y + 10, L / 2 + 20, fundo); ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = 'rgba(20,30,25,0.22)';
    for (let i = 0; i < 20; i++) { ctx.beginPath(); ctx.ellipse((hash(i * 3 + s.osc) - 0.5) * L, y + 10 + hash(i * 7) * 50, 4 + hash(i) * 9, 3 + hash(i * 5) * 4, 0, 0, 7); ctx.fill(); }
    ctx.restore();
    // musgo marca onde pisar
    ctx.fillStyle = '#a5d653'; ctx.beginPath(); ctx.moveTo(-L / 2, y); ctx.lineTo(L / 2, y);
    for (let i = 8; i >= 0; i--) ctx.lineTo(-L / 2 + L * i / 8, y + 5 + hash(i + s.osc) * 6);
    ctx.fill();
    ctx.restore();
}

function desenharPonteMadeira(s, x0, x1) {
    const treme = s.pisado >= 0 && s.pisado < 27 ? Math.sin(animFrame * 1.7) * 1.8 : 0, y = groundY + s.y + treme;
    ctx.strokeStyle = '#c9a56a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x0, y - 22); ctx.quadraticCurveTo((x0 + x1) / 2, y - 14, x1, y - 22);
    for (let x = x0; x <= x1; x += (x1 - x0) / 5) { ctx.moveTo(x, y - 20); ctx.lineTo(x, y); } ctx.stroke();
    const n = Math.max(3, Math.round((x1 - x0) / 13)), w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
        const cai = s.pisado > 26 ? hash(i + s.a) * s.y * 0.5 : 0;
        ctx.save(); ctx.translate(x0 + w * (i + 0.5), y + cai); ctx.rotate(cai * 0.02 * (hash(i * 3 + s.a) - 0.5));
        ctx.fillStyle = shadeColor('#9a6d3c', Math.round(hash(i + s.a) * 24 - 12)); ctx.fillRect(-w / 2 + 0.7, 0, w - 1.4, 8);
        ctx.fillStyle = 'rgba(255,230,180,0.45)'; ctx.fillRect(-w / 2 + 0.7, 0, w - 1.4, 1.8);
        if (s.pisado >= 0) { ctx.strokeStyle = '#2b1808'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(2, 4); ctx.lineTo(-1, 8); ctx.stroke(); }
        ctx.restore();
    }
}

function desenharTrex() {
    const t = mu.trex;
    if (!t || t.y > VH) return;
    const x = trexX() + t.bote * (t.d + 26);
    if (x < -30) return;
    const p = animFrame * 0.165, anda = t.est === 'queda' ? 0 : 1, bob = Math.abs(Math.sin(p)) * 5 * anda;
    // origem = pés; o focinho fica a ~+118 da origem com a cabeça na altura normal
    ctx.save(); ctx.translate(x - 118 + (t.hit > 0 ? Math.sin(animFrame * 2) * 5 : 0), groundY + 4 + t.y); ctx.rotate(t.rot);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; if (!t.rot) { ctx.beginPath(); ctx.ellipse(0, 2, 70, 7, 0, 0, 7); ctx.fill(); }
    const cor = '#7d4a2f', claro = '#c98a55', escuro = '#3a1f16';
    const perna = (hx, f, c, c2) => {
        const fx = hx + 4 + Math.cos(p + f) * 34 * anda, fy = -4 - Math.max(0, Math.sin(p + f)) * 26 * anda, j = ik(hx, -78 - bob, fx, fy, 46, 44, 1);
        const g = ctx.createLinearGradient(0, -100, 0, 0); g.addColorStop(0, c); g.addColorStop(1, c2);
        ctx.strokeStyle = g; ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse((hx * 1.4 + j.x) / 2.4, (-78 - bob + j.y) / 2, 23, 32, Math.atan2(j.y + 78, j.x - hx) - 1.57, 0, 7); ctx.fill();
        ctx.lineWidth = 17; ctx.beginPath(); ctx.moveTo(j.x, j.y); ctx.lineTo(fx, fy - 4); ctx.stroke();
        ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(fx - 4, fy); ctx.lineTo(fx + 22, fy + 1); ctx.stroke();
        ctx.fillStyle = '#efe2c2'; [14, 23].forEach(d => { ctx.beginPath(); ctx.moveTo(fx + d, fy - 5); ctx.lineTo(fx + d + 12, fy + 4); ctx.lineTo(fx + d, fy + 5); ctx.fill(); });
    };
    perna(-8, Math.PI, '#5a3423', '#2c1710');
    ctx.save(); ctx.translate(0, -bob);
    const w = Math.sin(p) * 8, hb = t.baixa, cx = 58, cy = -150 + (hb > 0 ? hb * 92 : hb * 26);        // base da cabeça
    const corpo = () => {
        ctx.beginPath(); ctx.moveTo(-170, -108 + w); ctx.bezierCurveTo(-110, -112 + w * 0.6, -70, -128, -28, -130);
        ctx.bezierCurveTo(4, -134, 22, -140 + Math.max(0, hb) * 30, cx - 8, cy - 26); ctx.lineTo(cx + 10, cy + 26);
        ctx.bezierCurveTo(56, -96 + Math.max(0, hb) * 26, 44, -66, 6, -60); ctx.bezierCurveTo(-36, -52, -70, -84, -170, -108 + w); ctx.closePath();
    };
    const g = ctx.createLinearGradient(0, -150, 0, -50); g.addColorStop(0, claro); g.addColorStop(0.45, cor); g.addColorStop(1, escuro);
    corpo(); ctx.fillStyle = g; ctx.fill();
    ctx.save(); corpo(); ctx.clip();
    ctx.fillStyle = 'rgba(244,214,160,0.38)'; ctx.beginPath(); ctx.moveTo(-60, -74); ctx.quadraticCurveTo(10, -88, 60, -112); ctx.lineTo(70, -40); ctx.lineTo(-60, -40); ctx.fill();
    ctx.fillStyle = 'rgba(38,18,10,0.42)';                              // listras
    for (let i = 0; i < 10; i++) { const sx = -140 + i * 20, sy = -134 + (i < 5 ? (5 - i) * 5 : 0); ctx.beginPath(); ctx.moveTo(sx - 4, sy - 12); ctx.quadraticCurveTo(sx + 9, sy + 14, sx + 3, sy + 34 + (i % 2) * 10); ctx.quadraticCurveTo(sx, sy + 12, sx - 9, sy - 8); ctx.fill(); }
    ctx.strokeStyle = 'rgba(30,14,8,0.22)'; ctx.lineWidth = 1.1; ctx.beginPath();
    for (let l = 0; l < 8; l++) for (let sx = -120 + (l % 2) * 5; sx < 70; sx += 10) { const sy = -126 + l * 8; ctx.moveTo(sx - 4, sy); ctx.arc(sx, sy, 4, Math.PI, 0, true); }
    ctx.stroke(); ctx.restore();
    // bracinho ridículo
    ctx.strokeStyle = escuro; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(38, -88); ctx.lineTo(50, -74 + Math.sin(p * 2) * 3); ctx.stroke();
    ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(50, -74 + Math.sin(p * 2) * 3); ctx.lineTo(61, -78 + Math.sin(p * 2) * 3); ctx.stroke();

    // cabeça (o focinho aponta para o Dino)
    ctx.translate(cx, cy); ctx.rotate(hb * 0.1 + (t.est === 'tonto' ? Math.sin(animFrame * 0.2) * 0.12 : 0));
    const ab = t.boca * 26;
    ctx.fillStyle = '#7c1f2a'; ctx.beginPath(); ctx.moveTo(-4, 4); ctx.lineTo(56, 6); ctx.lineTo(50, 10 + ab); ctx.lineTo(-4, 20); ctx.fill();
    if (ab > 6) { ctx.fillStyle = '#d9606f'; ctx.beginPath(); ctx.ellipse(28, 9 + ab * 0.55, 20, 4.5, 0.2, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#5d3524'; ctx.beginPath(); ctx.moveTo(-16, 8); ctx.quadraticCurveTo(16, 14 + ab * 0.5, 52, 10 + ab); ctx.quadraticCurveTo(57, 18 + ab, 46, 23 + ab); ctx.quadraticCurveTo(8, 32 + ab * 0.5, -18, 26); ctx.fill();
    const gc = ctx.createLinearGradient(0, -34, 0, 14); gc.addColorStop(0, claro); gc.addColorStop(1, cor);
    ctx.fillStyle = gc; ctx.beginPath(); ctx.moveTo(-26, 18); ctx.bezierCurveTo(-34, -14, -20, -34, 4, -34); ctx.bezierCurveTo(16, -35, 20, -27, 32, -25); ctx.bezierCurveTo(54, -23, 64, -12, 60, 7); ctx.quadraticCurveTo(38, 12, 12, 9); ctx.quadraticCurveTo(-6, 20, -26, 18); ctx.fill();
    ctx.strokeStyle = 'rgba(255,232,190,0.55)'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-24, -16); ctx.bezierCurveTo(-18, -32, -8, -33, 4, -33); ctx.bezierCurveTo(16, -34, 20, -26, 32, -24); ctx.stroke();
    ctx.fillStyle = 'rgba(38,18,10,0.4)'; [[-12, -4, 3], [-4, 4, 2.4], [30, -10, 2.4], [38, -4, 2], [22, -16, 2.6], [-16, -14, 2.6]].forEach(q => { ctx.beginPath(); ctx.arc(q[0], q[1], q[2], 0, 7); ctx.fill(); });
    ctx.fillStyle = '#fff6dc';
    for (let i = 0; i < 8; i++) { const dx = 16 + i * 5.6; ctx.beginPath(); ctx.moveTo(dx - 2.6, 8.5); ctx.lineTo(dx, 16 + (i % 3) * 2.4); ctx.lineTo(dx + 2.6, 8.5); ctx.fill(); }
    for (let i = 0; i < 6; i++) { const dx = 20 + i * 5.6, dy = 13 + ab * (0.55 + i * 0.075); ctx.beginPath(); ctx.moveTo(dx - 2.4, dy); ctx.lineTo(dx, dy - 7); ctx.lineTo(dx + 2.4, dy); ctx.fill(); }
    ctx.fillStyle = escuro; ctx.beginPath(); ctx.ellipse(54, -11, 3, 2, 0.5, 0, 7); ctx.fill();
    const bravo = t.est === 'aviso' || t.est === 'morde';
    ctx.fillStyle = '#1c0e08'; ctx.beginPath(); ctx.ellipse(7, -17, 8, 6.4, 0.1, 0, 7); ctx.fill();
    ctx.fillStyle = bravo ? '#ff4a26' : '#ffc83a'; ctx.beginPath(); ctx.arc(8, -17, 4.8, 0, 7); ctx.fill();
    ctx.fillStyle = '#1c0e08'; ctx.beginPath(); ctx.ellipse(9.4, -17, 1.4, 4, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = escuro; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-4, -26); ctx.lineTo(18, -20); ctx.stroke();
    if (t.est === 'tonto') { ctx.font = '15px Arial'; for (let i = 0; i < 3; i++) { const a = animFrame * 0.1 + i * 2.1; ctx.fillText('⭐', -4 + Math.cos(a) * 30, -44 + Math.sin(a) * 7); } }
    ctx.restore(); ctx.restore();
    ctx.save(); ctx.translate(x - 118 + (t.hit > 0 ? 3 : 0), groundY + 4 + t.y); ctx.rotate(t.rot); perna(8, 0, claro, cor); ctx.restore();

    if (t.est === 'pedra' && t.t <= 26) {                                 // pedra caindo na cabeça
        const k = t.t / 26, py = -40 + k * k * (groundY - 130);
        ctx.save(); ctx.translate(Math.max(34, x - 40), py); ctx.rotate(k * 3); ctx.drawImage(propTex('rock', 2), -40, -30, 80, 56); ctx.restore();
    }
}

// silhuetas de pescoçudos passeando no horizonte
function desenharManada() {
    const c = lerpColor(currentTheme.horizon, currentTheme.far, 0.72), P = 460, off = (worldX * 0.16) % P, base = Math.floor(worldX * 0.16 / P);
    ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineCap = 'round';
    const chao = groundY - clamp(groundY * 0.12, 36, 88);
    for (let i = -1; i < VW / P + 1; i++) {
        const r = hash(base + i + 0.5), e = 0.8 + r * 0.5, x = i * P - off + r * 160, p = animFrame * 0.025 + r * 9;
        ctx.save(); ctx.translate(x, chao); ctx.scale(e, e);
        ctx.beginPath(); ctx.ellipse(0, -46, 40, 19, 0, 0, 7); ctx.fill();
        ctx.lineWidth = 9; [-24, -14, 16, 26].forEach((l, q) => { ctx.beginPath(); ctx.moveTo(l, -40); ctx.lineTo(l + Math.sin(p + q * 1.6) * 6, 30); ctx.stroke(); });
        ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(30, -54); ctx.quadraticCurveTo(58, -74, 64 + Math.sin(p) * 3, -112); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(72 + Math.sin(p) * 3, -114, 12, 6, 0.1, 0, 7); ctx.fill();
        ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-34, -50); ctx.quadraticCurveTo(-66, -44, -88, -28 + Math.sin(p * 1.4) * 4); ctx.stroke();
        ctx.restore();
    }
}

function valeRender() {
    const agua = groundY - AGUA_NIVEL;
    drawSky();
    cloudsFar.forEach(drawCloud);
    drawFarLayer();
    desenharManada();
    drawMidLayer();
    cloudsNear.forEach(drawCloud);
    ctx.fillStyle = '#123a3f'; ctx.fillRect(-20, groundY, VW + 40, VH - groundY + 20);
    desenharAgua(agua);
    mu.segs.forEach(s => { if (s.tipo === 'costas' && vx(s.b) > -90 && vx(s.a) < VW + 90) desenharGigante(s, vx(s.a), vx(s.b)); });
    ctx.save(); ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.rect(-10, agua + 8, VW + 20, VH); ctx.clip(); desenharAgua(agua + 10); ctx.restore();
    nearLayer.forEach(p => { if (mu.segs.some(s => s.tipo === 'chao' && vx(s.a) + 24 < p.x && vx(s.b) - 24 > p.x)) drawProp(p); });
    desenharTrex();
    desenharSegmentos();
    desenharMoedasMundo();
    desenharEntidades();
    drawAmbient();
    drawParticles();
    if (mu.inv <= 0 || gameOver || animFrame % 8 < 5) dino.draw();
    drawFrente();
}

MUNDOS.vale = {
    id: 'vale', nome: 'Vale dos Dinossauros', icone: '🦖', chamada: 'Fuja do T-Rex: cada tropeço o aproxima',
    vitoria: 'Você escapou!', fase: 7, respingo: '#a8eef0',
    trechos: [
        { nome: 'Mata Fechada',     vel: 5.2 },
        { nome: 'Rio dos Gigantes', vel: 5.4 },
        { nome: 'Fuga do T-Rex',    vel: 5.6 }
    ],
    estrelas: ['Escapar do T-Rex', 'Não usar checkpoint', 'Pegar 80% das moedas'],
    recordeKey: 'recorde_vale', estrelasKey: 'vale_estrelas',
    dificil: { vel: 1.2, meta: 'Escapar sem nenhum tropeço', chamada: 'Tropeçou, acabou. Sem checkpoint, sem poderes, e o caminho muda a cada partida' },
    // a fuga vale os últimos 30%: 9 por pedrada
    progresso: () => mu.trecho === 2 ? Math.min(99, 70 + (TREX_HP - (mu.trex ? mu.trex.hp : TREX_HP)) * 9) : clamp(Math.floor(mu.dist / mu.inicio[2] * 70), 0, 69),
    // a câmera abre um pouco e o Dino vem para a frente: tem que caber alguém atrás dele
    get largura() { return mu.dificil ? 440 : 380; },            // mais rápido, a câmera abre: o tempo de ver é o mesmo
    casa: () => VW < 480 ? VW * 0.3 : clamp(VW * 0.27, 200, 300),
    montar: valeMontar,
    comecar() {
        mu.trex = { d: trexVantagem(), meta: trexVantagem(), est: 'chega', t: 0, hp: TREX_HP, fila: [], ensinou: {}, rodada: 0, boca: 0, baixa: 0, bote: 0, hit: 0, y: 0, vy: 0, rot: 0, x: 0, folego: mu.dificil ? 0 : 2 };
    },
    checkpoint() {
        const t = mu.trex;
        t.meta = trexVantagem(); t.folego = mu.dificil ? 0 : 2; valeMuda(t, 'chega');
        if (!mu.dificil) toast(mu.trecho === 2 ? '🚩 Checkpoint! Ele vem com tudo' : '🚩 Checkpoint! Vantagem total');
    },
    /* Na perseguição a batida custa distância. Na fuga ele já está colado, então
       o que conta é quantas batidas ainda dá para aguentar. */
    ferir() {
        const t = mu.trex;
        createFloatingText(dino.x, dino.y - 18, 'TROPEÇOU!', '#ffb36b');
        rugido(true);
        if (mu.trecho === 2) { if (--t.folego < 0) endGame(); return; }
        t.meta -= TREX_CUSTO;
        if (t.meta <= 0) endGame();
    },
    derrota() {                                 // a bocada final
        const t = mu.trex;
        t.d += (4 - t.d) * 0.14; t.boca += ((deathTimer > 34 ? 1 : 0) - t.boca) * 0.3; t.baixa += (0.7 - t.baixa) * 0.1;
    },
    nivel: () => AGUA_NIVEL,
    antes() { mu.segs.forEach(s => { if (s.tipo === 'costas') s.h = s.h0 + Math.sin(mu.dist * 0.0095 + s.osc) * 11; }); },
    depois: valeTrex,
    desenharSeg(s, x0, x1) {
        if (s.tipo === 'ponte') desenharPonteMadeira(s, x0, x1);
        return s.tipo !== 'chao';
    },
    barra(p) {
        const t = mu.trex, fuga = mu.trecho === 2;
        // casas entre o T-Rex e o Dino: quanto menos, pior
        const n = fuga ? Math.max(0, t.folego + 1) : Math.max(0, Math.ceil(t.meta / TREX_CUSTO)), total = 4;
        return `<span class="active-powerup${n <= 1 ? ' perigo' : ''}">🦖${'🦴'.repeat(total - n)}${'🟩'.repeat(n)}🏃</span>` +
            `<span class="active-powerup">${fuga ? '🪨 ' + (TREX_HP - t.hp) + '/' + TREX_HP : '🌴 ' + p + '%'}</span>`;
    },
    desenhar: valeRender
};
