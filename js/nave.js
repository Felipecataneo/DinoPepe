/* =========================================================================
   MODO NAVE 🚀
   Um modo à parte do corredor clássico: cutscene de lançamento e depois
   voo livre pelo espaço, desviando de obstáculos e pegando prêmios.
   Segurar = acelerar para cima, soltar = cair. Reaproveita partículas,
   power-ups, moedas, HUD e tela de fim de jogo do modo clássico.
   ========================================================================= */

const SHIP_GRAV = 0.34;
const SHIP_THRUST = -0.80;
const SHIP_MAX_VY = 8.5;
const SHIP_TOP = 128;          // abaixo do HUD, pra nave nunca sumir atrás dele
const SHIP_TOP_BAIXO = 66;     // tela baixa (celular deitado): o HUD vira uma linha só

let gameMode = 'run';          // 'run' | 'ship'
let sessionMode = 'run';       // com o que a partida COMEÇOU (define o recorde)
let bestShip = Number(localStorage.getItem(K("recorde_nave"))) || 0;
let bestVolc = Number(localStorage.getItem(K("recorde_vulcao"))) || 0;
let bestFire = Number(localStorage.getItem(K("recorde_fogo"))) || 0;
function bestOf(modo) { return modo === 'volcano' ? bestVolc : modo === 'ship' ? bestShip : modo === 'fire' ? bestFire : bestScore; }

const ship = {
    x: 0, y: 0, vy: 0, w: 58, h: 30,
    thrust: false, dying: false, rot: 0, flame: 0.35
};

let spaceObs = [], prizes = [], sLayers = [[], [], []], nebulas = [], shooting = [];
let spaceObsTimer = 0, prizeTimer = 0, spacePowTimer = 0;
let spaceSector = 1, spaceSpeed = 6, spaceScroll = 0;
let lastZone = 1, obsCount = 0, warnBeep = 0;

// As bordas da tela são barreiras de energia e MATAM.
// Antes elas só empurravam a nave de volta, então dava para encostar no teto
// (ou no chão) e atravessar o jogo inteiro sem tocar em nada.
/* Com o celular deitado a tela tem ~390px de altura: os 128px fixos punham a
   barreira de cima a um terço da tela. Ali o HUD fica compacto (ver o CSS em
   max-height: 480px) e a barreira sobe junto. */
function hazTop() { return VH < 480 ? SHIP_TOP_BAIXO : SHIP_TOP; }
function hazBot() { return VH - 22; }
let cs = null;                 // estado da cutscene

const SECTORS = {
    1: { name: 'SETOR 1 · ÓRBITA BAIXA 🌍',        neb: ['#2563eb', '#0ea5e9'], kinds: ['asteroid', 'satellite', 'belt'] },
    2: { name: 'SETOR 2 · CINTURÃO DE ROCHAS ☄️',  neb: ['#f59e0b', '#ef4444'], kinds: ['asteroid', 'belt', 'comet'] },
    3: { name: 'SETOR 3 · ZONA ALIENÍGENA 👽',      neb: ['#22c55e', '#14b8a6'], kinds: ['alien', 'asteroid', 'belt'] },
    4: { name: 'SETOR 4 · NÚCLEO PROFUNDO 🌌',      neb: ['#a855f7', '#ec4899'], kinds: ['alien', 'comet', 'belt', 'asteroid'] }
};

/* ---------------- sons próprios do modo ---------------- */
function beepCount(last) { tone({ freq: last ? 880 : 420, dur: 0.22, type: 'square', vol: 0.17 }); }
function rumbleSound() {
    noise({ dur: 1.4, vol: 0.22, filter: 240 });
    tone({ freq: 70, freqEnd: 38, dur: 1.4, type: 'sawtooth', vol: 0.16 });
}
function whooshSound() { noise({ dur: 0.9, vol: 0.18, filter: 260, filterEnd: 3200 }); }
function prizeSound(big) {
    tone({ freq: big ? 784 : 1046, dur: 0.08, type: 'triangle', vol: 0.13 });
    tone({ freq: big ? 1568 : 1568, dur: 0.13, type: 'triangle', vol: 0.11, delay: 0.06 });
}
function boomSound() {
    tone({ freq: 180, freqEnd: 30, dur: 0.7, type: 'sawtooth', vol: 0.28 });
    noise({ dur: 0.8, vol: 0.26, filter: 2200, filterEnd: 120 });
}

/* ---------------- fundo estelar ---------------- */
function initSpaceBackground() {
    sLayers = [[], [], []];
    const conf = [[130, 0.30, 1.1], [75, 0.75, 1.7], [36, 1.7, 2.6]];
    conf.forEach((c, i) => {
        for (let k = 0; k < c[0]; k++) {
            sLayers[i].push({ x: rand(-40, VW + 120), y: rand(0, VH), r: rand(0.4, c[2]), sp: c[1], tw: rand(0, 6.28) });
        }
    });
    nebulas = [];
    for (let i = 0; i < 4; i++) {
        nebulas.push({ x: rand(0, VW + 500), y: rand(60, VH - 60), r: rand(140, 280), sp: rand(0.04, 0.12), idx: i % 2 });
    }
    shooting = [];
}

function updateSpaceBackground() {
    const sp = spaceSpeed;
    sLayers.forEach(layer => layer.forEach(s => {
        s.x -= sp * s.sp;
        s.tw += 0.05;
        if (s.x < -6) { s.x = VW + rand(0, 60); s.y = rand(0, VH); }
    }));
    nebulas.forEach(n => {
        n.x -= sp * n.sp;
        if (n.x + n.r < -60) { n.x = VW + n.r + rand(0, 400); n.y = rand(60, VH - 60); }
    });

    if (Math.random() < 0.006 && shooting.length < 3) {
        shooting.push({ x: rand(VW * 0.4, VW + 80), y: rand(0, VH * 0.5), len: rand(60, 160), life: 40, vx: rand(-16, -10), vy: rand(3, 7) });
    }
    shooting.forEach(m => { m.x += m.vx; m.y += m.vy; m.life--; });
    shooting = shooting.filter(m => m.life > 0 && m.x > -200);
}

function drawSpaceBackground() {
    const g = ctx.createLinearGradient(0, 0, 0, VH);
    g.addColorStop(0, '#04050c');
    g.addColorStop(0.55, '#080b18');
    g.addColorStop(1, '#0d0a1c');
    ctx.fillStyle = g;
    ctx.fillRect(-20, -20, VW + 40, VH + 40);

    // nebulosas: manchas de cor que dão profundidade ao vazio
    const cols = SECTORS[spaceSector].neb;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    nebulas.forEach(n => {
        const rg = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
        rg.addColorStop(0, rgba(cols[n.idx], 0.16));
        rg.addColorStop(0.45, rgba(cols[n.idx], 0.06));
        rg.addColorStop(1, rgba(cols[n.idx], 0));
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();

    sLayers.forEach((layer, i) => {
        const base = 0.30 + i * 0.28;
        layer.forEach(s => {
            const a = base + Math.sin(s.tw) * 0.22;
            ctx.fillStyle = `rgba(255,255,255,${clamp(a, 0.05, 1)})`;
            ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
        });
    });

    shooting.forEach(m => {
        const a = clamp(m.life / 40, 0, 1);
        const gg = ctx.createLinearGradient(m.x, m.y, m.x + m.len, m.y - m.len * 0.4);
        gg.addColorStop(0, `rgba(255,255,255,${a})`);
        gg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = gg; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x + m.len, m.y - m.len * 0.4); ctx.stroke();
    });
}

/* ---------------- desenho do foguete (nariz para cima em coord. local) ----------------
   A mesma função serve para a cutscene (vertical) e para o voo (girada 90°).      */
function drawRocket(cx, cy, angle, scale, flame) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    // chama
    if (flame > 0.01) {
        const f = flame * (0.8 + Math.random() * 0.4);
        const gl = ctx.createRadialGradient(0, 26, 2, 0, 26 + 30 * f, 34 * f);
        gl.addColorStop(0, 'rgba(255,240,190,0.95)');
        gl.addColorStop(0.35, 'rgba(255,150,40,0.7)');
        gl.addColorStop(1, 'rgba(255,60,0,0)');
        ctx.fillStyle = gl;
        ctx.beginPath(); ctx.ellipse(0, 30 + 22 * f, 15 * f + 6, 34 * f + 8, 0, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = 'rgba(255,255,235,0.95)';
        ctx.beginPath();
        ctx.moveTo(-6, 26); ctx.quadraticCurveTo(0, 40 + 40 * f, 6, 26);
        ctx.closePath(); ctx.fill();
    }

    // aletas
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.moveTo(-11, 6); ctx.lineTo(-23, 26); ctx.lineTo(-11, 24); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(11, 6); ctx.lineTo(23, 26); ctx.lineTo(11, 24); ctx.closePath(); ctx.fill();

    // corpo
    const bg = ctx.createLinearGradient(-11, 0, 11, 0);
    bg.addColorStop(0, '#8e9aa8');
    bg.addColorStop(0.35, '#f2f5f9');
    bg.addColorStop(1, '#9aa6b4');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(-11, -16);
    ctx.quadraticCurveTo(-13, 12, -10, 24);
    ctx.lineTo(10, 24);
    ctx.quadraticCurveTo(13, 12, 11, -16);
    ctx.closePath(); ctx.fill();

    // bico
    ctx.fillStyle = '#e74c3c';
    ctx.beginPath();
    ctx.moveTo(-11, -16); ctx.quadraticCurveTo(0, -42, 11, -16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.moveTo(-4, -18); ctx.quadraticCurveTo(-1, -36, 2, -19); ctx.closePath(); ctx.fill();

    // faixa
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(-11.5, 14, 23, 4);

    // bolha do cockpit com o Dino dentro
    ctx.save();
    ctx.beginPath(); ctx.arc(0, -3, 9, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#0f1a2b';
    ctx.fillRect(-10, -13, 20, 20);
    const skin = skinShop.find(s => s.id === currentSkin) || skinShop[0];
    ctx.fillStyle = skin.colors.body;
    ctx.beginPath(); ctx.arc(0, 1, 7.5, 0, Math.PI * 2); ctx.fill();
    if (faceImage) {
        ctx.drawImage(faceImage, -7, -6, 14, 14);
    } else {
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(2.5, -2, 2.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#111';
        ctx.beginPath(); ctx.arc(3.2, -2, 1.3, 0, Math.PI * 2); ctx.fill();
    }
    if (currentHat !== 'none' && hatEmoji[currentHat]) {
        ctx.font = '11px Arial'; ctx.textAlign = 'center';
        ctx.fillText(hatEmoji[currentHat], 0, -4);
        ctx.textAlign = 'left';
    }
    ctx.restore();

    // vidro
    ctx.strokeStyle = '#5b6b7f'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, -3, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(-3.5, -6.5, 3.2, 2, -0.6, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
}

/* =========================================================================
   CUTSCENE DE LANÇAMENTO
   ========================================================================= */
function startCutscene(kind) {
    cs = { t: 0, kind: kind, smoke: [], said: {}, shake: 0 };
    initSpaceBackground();
    if (kind === 'launch') document.body.classList.add('cinematic');
}

function endCutscene() {
    cs = null;
    document.body.classList.remove('cinematic');
}

function csAt(a, b) { return cs.t >= a && cs.t < b; }
function csP(a, b) { return clamp((cs.t - a) / (b - a), 0, 1); }
function ease(t) { return t * t * t; }

function updateCutscene() {
    cs.t++;
    if (cs.shake > 0.1) cs.shake *= 0.9;

    if (cs.kind === 'warp') {
        if (cs.t === 1) whooshSound();
        if (cs.t >= 70) endCutscene();
        return;
    }

    const say = (k, fn) => { if (!cs.said[k]) { cs.said[k] = 1; fn(); } };

    if (csAt(120, 126)) say('c3', () => beepCount(false));
    if (csAt(160, 166)) say('c2', () => beepCount(false));
    if (csAt(200, 206)) say('c1', () => beepCount(false));
    if (cs.t === 240) { beepCount(true); rumbleSound(); cs.shake = 10; }
    if (cs.t === 300) whooshSound();

    // fumaça da ignição
    if (cs.t > 236 && cs.t < 330) {
        for (let i = 0; i < 3; i++) {
            cs.smoke.push({
                x: VW / 2 + rand(-18, 18), y: 0, vx: rand(-3.4, 3.4), vy: rand(-0.6, 1.4),
                r: rand(10, 26), life: 70, max: 70
            });
        }
        cs.shake = Math.max(cs.shake, 7);
    }
    cs.smoke.forEach(s => { s.x += s.vx; s.y += s.vy; s.vx *= 0.97; s.r += 0.9; s.life--; });
    cs.smoke = cs.smoke.filter(s => s.life > 0);

    if (cs.t >= 430) endCutscene();
}

function drawCutscene() {
    const lift = csP(250, 420);          // 0 = no chão, 1 = no espaço
    const alt = ease(lift) * 1700;       // altura já percorrida
    const padY = VH - 70 + alt;          // o chão desce conforme sobe

    ctx.save();
    if (cs.shake > 0.1) ctx.translate((Math.random() - 0.5) * cs.shake, (Math.random() - 0.5) * cs.shake);

    // céu: noite → espaço
    const g = ctx.createLinearGradient(0, 0, 0, VH);
    g.addColorStop(0, lerpColor('#0a1836', '#04050c', lift));
    g.addColorStop(0.6, lerpColor('#1b2f5c', '#080b18', lift));
    g.addColorStop(1, lerpColor('#3a4d7a', '#0d0a1c', lift));
    ctx.fillStyle = g;
    ctx.fillRect(-20, -20, VW + 40, VH + 40);

    // estrelas aparecendo e depois virando riscos de velocidade
    sLayers.forEach((layer, i) => {
        layer.forEach(s => {
            const a = (0.25 + i * 0.25) * (0.25 + lift * 0.75);
            const y = (s.y + alt * (0.15 + i * 0.22)) % (VH + 40) - 20;
            ctx.fillStyle = `rgba(255,255,255,${clamp(a, 0, 1)})`;
            const streak = lift * lift * 26 * (i + 1) * 0.5;
            if (streak > 2) {
                ctx.fillRect(s.x, y, s.r * 1.4, streak);
            } else {
                ctx.beginPath(); ctx.arc(s.x, y, s.r, 0, Math.PI * 2); ctx.fill();
            }
        });
    });

    // ---- chão e plataforma de lançamento ----
    if (padY < VH + 200) {
        ctx.fillStyle = '#101a12';
        ctx.fillRect(-20, padY, VW + 40, VH + 260);
        ctx.fillStyle = '#1c2b1e';
        ctx.fillRect(-20, padY, VW + 40, 6);

        // torre de apoio
        const towerX = VW / 2 + 62;
        ctx.strokeStyle = '#4a5568'; ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(towerX, padY); ctx.lineTo(towerX, padY - 150);
        ctx.moveTo(towerX + 20, padY); ctx.lineTo(towerX + 20, padY - 150);
        ctx.stroke();
        ctx.lineWidth = 2;
        for (let i = 0; i < 7; i++) {
            const yy = padY - 12 - i * 22;
            ctx.beginPath(); ctx.moveTo(towerX, yy); ctx.lineTo(towerX + 20, yy - 12); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(towerX + 20, yy); ctx.lineTo(towerX, yy - 12); ctx.stroke();
        }
        // luz piscando na torre
        const blink = cs.t < 240 ? (Math.floor(cs.t / 14) % 2) : (Math.floor(cs.t / 5) % 2);
        ctx.fillStyle = blink ? '#ff4d4d' : '#5a1414';
        ctx.beginPath(); ctx.arc(towerX + 10, padY - 156, 4, 0, Math.PI * 2); ctx.fill();

        // base
        ctx.fillStyle = '#2d3748';
        ctx.fillRect(VW / 2 - 46, padY - 12, 92, 12);
        ctx.fillStyle = '#1a202c';
        ctx.fillRect(VW / 2 - 40, padY - 6, 80, 6);
    }

    // ---- o Dino correndo até a nave e entrando ----
    const rocketBaseY = padY - 12;
    if (cs.t < 118) {
        const walk = csP(0, 84);
        const dx = -70 + walk * (VW / 2 - 96);
        dino.x = dx; dino.y = rocketBaseY - dino.h;
        dino.runPhase = cs.t * 0.28;
        dino.jumping = false; dino.vy = 0; dino.rot = 0; dino.squash = 0;

        if (cs.t < 84) {
            ctx.save(); ctx.globalAlpha = 1; dino.body(1, null); ctx.restore();
        } else {
            // pulinho para dentro do cockpit
            const j = csP(84, 118);
            const jx = dx + j * 52;
            const jy = rocketBaseY - dino.h - Math.sin(j * Math.PI) * 78 - j * 26;
            const sc = 1 - j * 0.65;
            ctx.save();
            ctx.globalAlpha = 1 - j * 0.7;
            ctx.translate(jx + dino.w / 2, jy + dino.h);
            ctx.scale(sc, sc);
            ctx.rotate(j * 0.7);
            ctx.translate(-(dino.x + dino.w / 2), -(dino.y + dino.h));
            dino.x = jx; dino.y = jy;
            dino.body(1, null);
            ctx.restore();
        }
    }

    // ---- foguete ----
    // o chão cai por causa de 'alt'; além disso o foguete sobe na própria tela,
    // senão ele fica parado no mesmo pixel e a decolagem não se lê
    const rocketY = rocketBaseY - 30 - alt - lift * VH * 0.40;
    let flame = 0;
    if (cs.t >= 236) flame = clamp((cs.t - 236) / 26, 0, 1);
    const wobble = cs.t > 250 ? Math.sin(cs.t * 0.18) * 0.035 * (1 - lift * 0.6) : 0;
    drawRocket(VW / 2, rocketY, wobble, 1.25, flame);

    // ---- fumaça ----
    cs.smoke.forEach(s => {
        const a = (s.life / s.max) * 0.5;
        ctx.fillStyle = `rgba(215,220,230,${a})`;
        ctx.beginPath(); ctx.arc(s.x, rocketBaseY + s.y - alt * 0.35, s.r, 0, Math.PI * 2); ctx.fill();
    });

    ctx.restore();

    // ---- textos da contagem ----
    ctx.textAlign = 'center';
    const bigText = (txt, scale, alpha, color) => {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(VW / 2, VH * 0.34);
        ctx.scale(scale, scale);
        const fs = Math.min(74, VW * 0.155);
        ctx.font = `900 ${fs}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
        ctx.lineWidth = Math.max(5, fs * 0.11);
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(0,0,0,.65)';
        ctx.strokeText(txt, 0, 0);
        ctx.fillStyle = color;
        ctx.fillText(txt, 0, 0);
        ctx.restore();
    };

    if (cs.t < 118) {
        ctx.font = '800 15px system-ui, -apple-system, sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,.75)';
        ctx.fillText('EMBARCANDO...', VW / 2, VH * 0.22);
    }
    [[120, '3'], [160, '2'], [200, '1']].forEach(([t0, n]) => {
        if (csAt(t0, t0 + 40)) {
            const p = csP(t0, t0 + 40);
            bigText(n, 1.6 - p * 0.6, 1 - p * 0.85, '#fff');
        }
    });
    if (csAt(240, 300)) {
        const p = csP(240, 300);
        bigText('DECOLAR!', 1 + p * 0.35, 1 - p, '#ffd24a');
    }

    // clarão final da transição
    if (cs.t > 400) {
        ctx.fillStyle = `rgba(255,255,255,${csP(400, 428)})`;
        ctx.fillRect(0, 0, VW, VH);
    }

    // dica de pular
    if (cs.t < 400) {
        ctx.font = '700 12px system-ui, -apple-system, sans-serif';
        const txt = 'toque para pular a animação';
        const w = ctx.measureText(txt).width + 24;
        ctx.fillStyle = 'rgba(4,6,12,.55)';
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(VW / 2 - w / 2, VH - 42, w, 24, 12)
                      : ctx.rect(VW / 2 - w / 2, VH - 42, w, 24);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.7)';
        ctx.fillText(txt, VW / 2, VH - 26);
    }
    ctx.textAlign = 'left';
}

function drawWarpIn() {
    drawSpaceBackground();
    const p = cs.t / 70;
    ctx.save();
    ctx.globalAlpha = 0.5 * (1 - p);
    ctx.strokeStyle = '#9fd8ff'; ctx.lineWidth = 2;
    for (let i = 0; i < 18; i++) {
        const y = hash(i * 5) * VH;
        const len = 120 + hash(i * 9) * 260;
        ctx.beginPath(); ctx.moveTo(VW * p - len, y); ctx.lineTo(VW * p, y); ctx.stroke();
    }
    ctx.restore();
    const sx = -80 + (ship.x + 80) * ease(p);
    drawRocket(sx, ship.y, Math.PI / 2, 1, 0.5 + 0.5 * (1 - p));
}

/* =========================================================================
   OBSTÁCULOS DO ESPAÇO
   ========================================================================= */
function spaceSectorFor(s) { return s < 600 ? 1 : s < 1600 ? 2 : s < 3200 ? 3 : 4; }

// Sorteia uma faixa (alto / meio / baixo) sem repetir a anterior: o corredor
// seguro nunca fica no mesmo lugar, então parar num ponto fixo não funciona.
function pickZone() {
    // sempre troca de faixa (não dá pra parar num ponto fixo), mas só para uma
    // faixa VIZINHA: exigir ir do teto ao chão de um obstáculo pro outro é
    // fisicamente impossível na velocidade alta.
    const opcoes = lastZone === 1 ? [0, 2] : [1];
    lastZone = opcoes[Math.floor(Math.random() * opcoes.length)];
    return lastZone;
}
function zoneY(z, margin) {
    const top = hazTop() + margin, bot = hazBot() - margin;
    const h = (bot - top) / 3;
    return rand(top + z * h, top + (z + 1) * h);
}

function createSpaceObstacle() {
    const kinds = SECTORS[spaceSector].kinds;
    const top = hazTop(), bot = hazBot();
    obsCount++;

    // a cada 3 obstáculos entra uma formação que fecha uma faixa inteira,
    // obrigando o jogador a sair de onde estiver
    if (obsCount % 4 === 0) {
        if (Math.random() < 0.45) {
            const gapH = clamp((bot - top) * 0.30, 120, 190);
            const gapY = zoneY(pickZone(), gapH / 2 + 10);
            spaceObs.push({ kind: 'belt', x: VW + 40, w: 40, gapY: gapY, gapH: gapH, seed: Math.random() * 100, dead: false, scored: false });
        } else {
            const side = Math.random() < 0.5 ? 1 : -1;   // 1 = cresce do teto
            const cover = rand(0.48, 0.66) * (bot - top);
            spaceObs.push({
                kind: 'wall', side: side, x: VW + 40, w: 42, cover: cover,
                seed: Math.random() * 100, dead: false, scored: false
            });
            lastZone = 1;
        }
        return;
    }

    const kind = kinds[Math.floor(Math.random() * kinds.length)];

    if (kind === 'belt') {
        const gapH = clamp((bot - top) * 0.32, 125, 200);
        const gapY = zoneY(pickZone(), gapH / 2 + 12);
        spaceObs.push({ kind: 'belt', x: VW + 40, w: 40, gapY: gapY, gapH: gapH, seed: Math.random() * 100, dead: false, scored: false });
        return;
    }
    if (kind === 'comet') {
        spaceObs.push({
            kind: 'comet', x: VW + 60, y: zoneY(pickZone(), 14), w: 30, h: 18,
            vy: rand(-1.4, 1.4), boost: 6, frame: 0, dead: false, scored: false
        });
        return;
    }
    if (kind === 'alien') {
        const y = zoneY(pickZone(), 24);
        spaceObs.push({
            kind: 'alien', x: VW + 50, y: y, baseY: y, w: 46, h: 24,
            frame: rand(0, 6), amp: rand(26, 62), dead: false, scored: false
        });
        return;
    }
    if (kind === 'satellite') {
        spaceObs.push({
            kind: 'satellite', x: VW + 50, y: zoneY(pickZone(), 18), w: 54, h: 26,
            frame: rand(0, 6), spin: rand(-0.012, 0.012), dead: false, scored: false
        });
        return;
    }
    const r = rand(16, 34);
    spaceObs.push({
        kind: 'asteroid', x: VW + 60, y: zoneY(pickZone(), r * 0.55), w: r * 2, h: r * 2, r: r,
        vy: rand(-0.9, 0.9), frame: rand(0, 6), spin: rand(-0.05, 0.05),
        seed: Math.random() * 100, dead: false, scored: false
    });
}

function shipBox() {
    return { x: ship.x - 20, y: ship.y - 9, w: 40, h: 18 };
}

function updateSpaceObstacles() {
    spaceObsTimer += spaceSpeed;
    // o espaço entre obstáculos nunca pode ser menor do que o necessário para
    // trocar de faixa a tempo (≈40 quadros, já contando a aceleração da nave)
    const minGap = spaceSpeed * 40;
    const gapPx = Math.max(215, minGap, 430 - score * 0.045);
    if (spaceObsTimer > gapPx) { createSpaceObstacle(); spaceObsTimer = 0; }

    const b = shipBox();
    const top = hazTop(), bot = VH - 24;

    spaceObs.forEach(o => {
        o.x -= spaceSpeed + (o.boost || 0);
        o.frame += 0.12;

        if (o.kind === 'asteroid') {
            o.y += o.vy;
            if (o.y < hazTop() + o.r * 0.6 || o.y > hazBot() - o.r * 0.6) o.vy *= -1;
        } else if (o.kind === 'alien') {
            o.y = o.baseY + Math.sin(o.frame * 0.9) * o.amp;
        } else if (o.kind === 'comet') {
            o.y += o.vy;
            if (animFrame % 2 === 0) {
                createParticles(o.x + 14, o.y, Math.random() < 0.5 ? '#7fd8ff' : '#ffffff',
                    { count: 1, speed: 0.8, life: 16, size: rand(1.5, 3.4), grav: 0, round: true, lift: 0 });
            }
        }

        if (!o.scored && o.x + (o.w || 40) < ship.x) { o.scored = true; score += 12; addCombo(); }

        // colisão
        let hit = false;
        if (o.kind === 'belt') {
            if (b.x < o.x + o.w && b.x + b.w > o.x) {
                if (b.y < o.gapY - o.gapH / 2 || b.y + b.h > o.gapY + o.gapH / 2) hit = true;
            }
        } else if (o.kind === 'wall') {
            if (b.x < o.x + o.w && b.x + b.w > o.x) {
                const edge = o.side === 1 ? hazTop() + o.cover : hazBot() - o.cover;
                if (o.side === 1 ? b.y < edge : b.y + b.h > edge) hit = true;
            }
        } else {
            const ox = o.x - o.w / 2, oy = o.y - o.h / 2;
            const inset = o.kind === 'asteroid' ? o.r * 0.22 : 4;
            if (b.x < ox + o.w - inset && b.x + b.w > ox + inset &&
                b.y < oy + o.h - inset && b.y + b.h > oy + inset) hit = true;
        }

        if (hit && !o.dead && !ship.dying) {
            if (activePowerups.dash > 0) {
                o.dead = true;
                createParticles(o.x, o.y || ship.y, '#ffb300', { count: 18, speed: 5, life: 32 });
                killSound(); shakeMag = Math.max(shakeMag, 7); hitStop = 3;
                score += 60; addCombo();
                createFloatingText(o.x - 30, (o.y || ship.y) - 24, '+60 💥', '#ffb300');
                runKills++;
                unlockAchievement('first_blood');
            } else if (activePowerups.shield > 0) {
                activePowerups.shield = 0;
                o.dead = true;
                createParticles(o.x, o.y || ship.y, '#7fd8ff', { count: 20, speed: 5, life: 30 });
                createFloatingText(ship.x - 40, ship.y - 32, 'ESCUDO QUEBROU!', '#7fd8ff');
                hitSound(); shakeMag = Math.max(shakeMag, 8); hitStop = 6; combo = 0;
            } else {
                endGame();
            }
        }
    });

    spaceObs = spaceObs.filter(o => !o.dead && o.x > -140);
}

function drawSpaceObstacles() {
    spaceObs.forEach(o => {
        if (o.kind === 'belt') {
            const top = o.gapY - o.gapH / 2, bot = o.gapY + o.gapH / 2;
            const drawChunk = (yFrom, yTo) => {
                for (let y = yFrom; y < yTo; y += 26) {
                    const h1 = hash(o.seed + y * 0.31);
                    const r = 11 + h1 * 9;
                    ctx.save();
                    ctx.translate(o.x + 20 + (h1 - 0.5) * 12, y + 13);
                    ctx.rotate(o.frame * 0.2 + h1 * 6);
                    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r);
                    g.addColorStop(0, '#7d6b5d'); g.addColorStop(1, '#33291f');
                    ctx.fillStyle = g;
                    ctx.beginPath();
                    for (let k = 0; k < 7; k++) {
                        const a = (k / 7) * Math.PI * 2;
                        const rr = r * (0.75 + hash(o.seed + k + y) * 0.4);
                        ctx[k ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
                    }
                    ctx.closePath(); ctx.fill();
                    ctx.restore();
                }
            };
            drawChunk(hazTop() - 6, top);
            drawChunk(bot, hazBot() + 6);
            // luzes marcando a passagem
            ctx.fillStyle = 'rgba(61,220,132,.85)';
            ctx.beginPath(); ctx.arc(o.x + 20, top + 6, 3, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(o.x + 20, bot - 6, 3, 0, Math.PI * 2); ctx.fill();
            return;
        }

        if (o.kind === 'wall') {
            const from = o.side === 1 ? hazTop() : hazBot() - o.cover;
            const to = o.side === 1 ? hazTop() + o.cover : hazBot();
            for (let y = from; y < to; y += 25) {
                const h1 = hash(o.seed + y * 0.29);
                const r = 12 + h1 * 9;
                ctx.save();
                ctx.translate(o.x + 21 + (h1 - 0.5) * 14, y + 12);
                ctx.rotate(o.frame * 0.16 + h1 * 6);
                const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r);
                g.addColorStop(0, '#8a7565'); g.addColorStop(1, '#392d22');
                ctx.fillStyle = g;
                ctx.beginPath();
                for (let k = 0; k < 7; k++) {
                    const a = (k / 7) * Math.PI * 2;
                    const rr = r * (0.75 + hash(o.seed + k + y) * 0.4);
                    ctx[k ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
                }
                ctx.closePath(); ctx.fill();
                ctx.restore();
            }
            // luz marcando a beirada segura
            const edge = o.side === 1 ? hazTop() + o.cover : hazBot() - o.cover;
            ctx.fillStyle = 'rgba(61,220,132,.9)';
            ctx.beginPath(); ctx.arc(o.x + 21, edge + (o.side === 1 ? -5 : 5), 3.5, 0, Math.PI * 2); ctx.fill();
            return;
        }

        ctx.save();
        ctx.translate(o.x, o.y);

        if (o.kind === 'asteroid') {
            ctx.rotate(o.frame * (o.spin * 20));
            const g = ctx.createRadialGradient(-o.r * 0.35, -o.r * 0.35, 2, 0, 0, o.r);
            g.addColorStop(0, '#8d7a68'); g.addColorStop(1, '#2f261d');
            ctx.fillStyle = g;
            ctx.beginPath();
            for (let k = 0; k < 9; k++) {
                const a = (k / 9) * Math.PI * 2;
                const rr = o.r * (0.78 + hash(o.seed + k) * 0.38);
                ctx[k ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
            }
            ctx.closePath(); ctx.fill();
            ctx.fillStyle = 'rgba(0,0,0,.32)';
            [[0.25, -0.2, 0.2], [-0.35, 0.28, 0.15], [0.1, 0.45, 0.11]].forEach(c => {
                ctx.beginPath(); ctx.arc(c[0] * o.r, c[1] * o.r, c[2] * o.r, 0, Math.PI * 2); ctx.fill();
            });
        } else if (o.kind === 'satellite') {
            ctx.rotate(Math.sin(o.frame * 0.3) * 0.12);
            ctx.fillStyle = '#1e3a8a';
            ctx.fillRect(-27, -7, 16, 14);
            ctx.fillRect(11, -7, 16, 14);
            ctx.strokeStyle = '#60a5fa'; ctx.lineWidth = 1;
            for (let i = 1; i < 4; i++) {
                ctx.beginPath(); ctx.moveTo(-27 + i * 4, -7); ctx.lineTo(-27 + i * 4, 7); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(11 + i * 4, -7); ctx.lineTo(11 + i * 4, 7); ctx.stroke();
            }
            const g = ctx.createLinearGradient(0, -10, 0, 10);
            g.addColorStop(0, '#e2e8f0'); g.addColorStop(1, '#7c8899');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.roundRect ? ctx.roundRect(-11, -10, 22, 20, 5) : ctx.rect(-11, -10, 22, 20);
            ctx.fill();
            ctx.fillStyle = (Math.floor(o.frame * 2) % 3) ? '#ff4d4d' : '#5a1414';
            ctx.beginPath(); ctx.arc(0, -13, 2.6, 0, Math.PI * 2); ctx.fill();
        } else if (o.kind === 'alien') {
            ctx.fillStyle = `rgba(120,255,170,${0.10 + 0.05 * Math.sin(o.frame * 2)})`;
            ctx.beginPath();
            ctx.moveTo(-9, 7); ctx.lineTo(9, 7); ctx.lineTo(24, 46); ctx.lineTo(-24, 46);
            ctx.closePath(); ctx.fill();
            const dg = ctx.createLinearGradient(0, -16, 0, 0);
            dg.addColorStop(0, 'rgba(200,255,225,.95)'); dg.addColorStop(1, 'rgba(70,200,140,.75)');
            ctx.fillStyle = dg;
            ctx.beginPath(); ctx.arc(0, -1, 10, Math.PI, 0); ctx.fill();
            ctx.fillStyle = '#0b3d2c';
            ctx.beginPath(); ctx.ellipse(-3.5, -5, 2, 3, 0, 0, Math.PI * 2); ctx.ellipse(3.5, -5, 2, 3, 0, 0, Math.PI * 2); ctx.fill();
            const bg = ctx.createLinearGradient(0, -4, 0, 9);
            bg.addColorStop(0, '#a855f7'); bg.addColorStop(1, '#4c1d95');
            ctx.fillStyle = bg;
            ctx.beginPath(); ctx.ellipse(0, 0, 23, 8, 0, 0, Math.PI * 2); ctx.fill();
            for (let i = -2; i <= 2; i++) {
                ctx.fillStyle = ((Math.floor(o.frame * 3) + i + 5) % 5 === 0) ? '#fff45c' : '#6b3fa0';
                ctx.beginPath(); ctx.arc(i * 7.5, 3, 1.9, 0, Math.PI * 2); ctx.fill();
            }
        } else if (o.kind === 'comet') {
            const tg = ctx.createLinearGradient(6, 0, 74, 0);
            tg.addColorStop(0, 'rgba(160,225,255,.85)');
            tg.addColorStop(1, 'rgba(160,225,255,0)');
            ctx.fillStyle = tg;
            ctx.beginPath(); ctx.moveTo(4, -8); ctx.lineTo(76, -1); ctx.lineTo(76, 1); ctx.lineTo(4, 8); ctx.closePath(); ctx.fill();
            ctx.shadowBlur = 18; ctx.shadowColor = '#9fe4ff';
            const g = ctx.createRadialGradient(-3, -3, 1, 0, 0, 12);
            g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#57b7e0');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
            ctx.shadowBlur = 0;
        }
        ctx.restore();
    });
}

/* =========================================================================
   PRÊMIOS
   ========================================================================= */
function createPrize() {
    const top = hazTop() + 34, bot = hazBot() - 34;
    const roll = Math.random();

    if (roll < 0.18) {
        prizes.push({ kind: 'gem', x: VW + 30, y: rand(top, bot), r: 13, spin: 0, got: false });
    } else if (roll < 0.34) {
        prizes.push({ kind: 'star', x: VW + 30, y: rand(top, bot), r: 12, spin: 0, got: false });
    } else if (roll < 0.72) {
        // fileira ondulada de moedas
        const y0 = rand(top + 40, bot - 40);
        const n = 6 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) {
            prizes.push({ kind: 'coin', x: VW + 30 + i * 34, y: y0 + Math.sin(i * 0.7) * 42, r: 10, spin: i * 0.5, got: false });
        }
    } else {
        // arco de moedas
        const y0 = rand(top + 70, bot - 70);
        for (let i = 0; i < 7; i++) {
            const t = i / 6;
            prizes.push({ kind: 'coin', x: VW + 30 + i * 32, y: y0 - Math.sin(t * Math.PI) * 70, r: 10, spin: i * 0.4, got: false });
        }
    }
}

function updatePrizes() {
    prizeTimer += spaceSpeed;
    if (prizeTimer > 560) { createPrize(); prizeTimer = 0; }

    const b = shipBox();
    prizes.forEach(p => {
        p.x -= spaceSpeed;
        p.spin += 0.14;

        if (activePowerups.magnet > 0) {
            const dx = ship.x - p.x, dy = ship.y - p.y;
            if (Math.hypot(dx, dy) < 230) { p.x += dx * 0.11; p.y += dy * 0.11; }
        }

        if (b.x < p.x + p.r && b.x + b.w > p.x - p.r && b.y < p.y + p.r && b.y + b.h > p.y - p.r) {
            p.got = true;
            addCombo();
            if (p.kind === 'coin') {
                ganharMoedas(COIN_SHIP); runCoins += COIN_SHIP; score += 8; prizeSound(false);
                createParticles(p.x, p.y, '#FFD700', { count: 6, speed: 2.4, life: 20, size: 2.4 });
                createFloatingText(p.x - 10, p.y - 12, '+' + COIN_SHIP + ' 🪙', '#FFD700');
            } else if (p.kind === 'star') {
                ganharMoedas(STAR_SHIP); runCoins += STAR_SHIP; score += 30; prizeSound(true);
                createParticles(p.x, p.y, '#ffe680', { count: 14, speed: 3.4, life: 28 });
                createFloatingText(p.x - 18, p.y - 14, '+30 ⭐', '#ffe680');
            } else {
                ganharMoedas(GEM_SHIP); runCoins += GEM_SHIP; score += 80; prizeSound(true);
                createParticles(p.x, p.y, '#7fd8ff', { count: 20, speed: 4.2, life: 34 });
                createFloatingText(p.x - 24, p.y - 16, '+80 💎', '#7fd8ff');
                flash = Math.max(flash, 0.2);
            }
            saveGameData();
        }
    });
    prizes = prizes.filter(p => !p.got && p.x > -40);
}

function drawPrizes() {
    prizes.forEach(p => {
        ctx.save();
        ctx.translate(p.x, p.y);

        if (p.kind === 'coin') {
            const sc = Math.abs(Math.cos(p.spin));
            ctx.scale(Math.max(0.1, sc), 1);
            const g = ctx.createLinearGradient(-10, -10, 10, 10);
            g.addColorStop(0, '#fff6c0'); g.addColorStop(0.45, '#FFD700'); g.addColorStop(1, '#c98f00');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 1.5; ctx.stroke();
        } else if (p.kind === 'star') {
            ctx.rotate(p.spin * 0.5);
            ctx.shadowBlur = 16; ctx.shadowColor = '#ffe680';
            ctx.fillStyle = '#ffe680';
            ctx.beginPath();
            for (let i = 0; i < 10; i++) {
                const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
                const rr = i % 2 ? p.r * 0.45 : p.r;
                ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
            }
            ctx.closePath(); ctx.fill();
            ctx.shadowBlur = 0;
        } else {
            const pulse = 1 + Math.sin(p.spin * 1.6) * 0.08;
            ctx.scale(pulse, pulse);
            ctx.shadowBlur = 22; ctx.shadowColor = '#7fd8ff';
            const g = ctx.createLinearGradient(-p.r, -p.r, p.r, p.r);
            g.addColorStop(0, '#e8fbff'); g.addColorStop(0.5, '#7fd8ff'); g.addColorStop(1, '#2a7fb8');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(0, -p.r); ctx.lineTo(p.r * 0.78, -p.r * 0.2);
            ctx.lineTo(0, p.r); ctx.lineTo(-p.r * 0.78, -p.r * 0.2);
            ctx.closePath(); ctx.fill();
            ctx.shadowBlur = 0;
            ctx.fillStyle = 'rgba(255,255,255,.55)';
            ctx.beginPath();
            ctx.moveTo(0, -p.r); ctx.lineTo(p.r * 0.3, -p.r * 0.2); ctx.lineTo(0, p.r * 0.1); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
    });
}

/* ---------------- power-ups no espaço ---------------- */
function updateSpacePowerups() {
    spacePowTimer += spaceSpeed;
    if (spacePowTimer > 2600 && Math.random() < 0.02) {
        const types = ['shield', 'magnet', 'slowmo', 'dash'];
        powerups.push({
            x: VW + 30, y: rand(hazTop() + 46, hazBot() - 46), w: 30, h: 30,
            type: types[Math.floor(Math.random() * types.length)], float: 0
        });
        spacePowTimer = 0;
    }

    const b = shipBox();
    powerups.forEach(p => {
        p.x -= spaceSpeed;
        p.float += 0.09;
        if (activePowerups.magnet > 0) {
            const dx = ship.x - p.x, dy = ship.y - p.y;
            if (Math.hypot(dx, dy) < 180) { p.x += dx * 0.08; p.y += dy * 0.08; }
        }
        if (b.x < p.x + p.w && b.x + b.w > p.x && b.y < p.y + p.h && b.y + b.h > p.y) {
            activePowerups[p.type] = powerupDur();
            powerupSound();
            createParticles(p.x + 15, p.y + 15, '#ffd700', { count: 14, speed: 3.5 });
            createFloatingText(ship.x - 30, ship.y - 34, p.type === 'dash' ? 'TURBO!' : p.type.toUpperCase() + '!', '#fff');
            p.collected = true;
            flash = Math.max(flash, 0.18);
            if (p.type === 'dash') { dashSound(); shakeMag = Math.max(shakeMag, 5); }
        }
    });
    powerups = powerups.filter(p => !p.collected && p.x + p.w > 0);

    Object.keys(activePowerups).forEach(k => { if (activePowerups[k] > 0) activePowerups[k]--; });
}

/* =========================================================================
   NAVE: física, desenho e ciclo do modo
   ========================================================================= */
function updateShip() {
    if (ship.dying) {
        ship.vy += 0.5;
        ship.y += ship.vy;
        ship.rot += 0.14;
        ship.x -= 1.4;
        if (animFrame % 3 === 0) {
            createParticles(ship.x, ship.y, Math.random() < 0.5 ? '#ff7043' : '#555', { count: 2, speed: 1.6, life: 26, round: true });
        }
        return;
    }

    ship.vy += SHIP_GRAV;
    if (ship.thrust) ship.vy += SHIP_THRUST;
    ship.vy = clamp(ship.vy, -SHIP_MAX_VY, SHIP_MAX_VY);
    ship.y += ship.vy;

    // encostar na barreira é fatal (o escudo aguenta uma, como nos obstáculos)
    const half = 9;
    if (ship.y - half <= hazTop() || ship.y + half >= hazBot()) {
        if (activePowerups.shield > 0) {
            activePowerups.shield = 0;
            ship.y = clamp(ship.y, hazTop() + half + 14, hazBot() - half - 14);
            ship.vy = ship.y < VH / 2 ? 2.5 : -2.5;
            combo = 0;
            createParticles(ship.x, ship.y, '#7fd8ff', { count: 20, speed: 5, life: 30 });
            createFloatingText(ship.x - 40, ship.y - 32, 'ESCUDO QUEBROU!', '#7fd8ff');
            hitSound(); shakeMag = Math.max(shakeMag, 8); hitStop = 6;
        } else {
            flash = 0.7;
            endGame();
            return;
        }
    }

    // aviso sonoro discreto ao chegar perto da barreira
    const dNear = Math.min(ship.y - half - hazTop(), hazBot() - half - ship.y);
    if (dNear < 34 && warnBeep <= 0) {
        tone({ freq: 620, dur: 0.06, type: 'square', vol: 0.07 });
        warnBeep = 14;
    }
    if (warnBeep > 0) warnBeep--;

    // chama acompanha a aceleração
    const target = ship.thrust ? 1 : 0.32;
    ship.flame += (target - ship.flame) * 0.22;

    if (ship.thrust && animFrame % 2 === 0) {
        createParticles(ship.x - 26, ship.y + 4, Math.random() < 0.5 ? '#ffb74d' : '#fff3c4',
            { count: 1, speed: 1.4, life: 16, size: rand(2, 4), grav: 0, round: true, lift: 0, angle: Math.PI });
    }
}

function drawHazards() {
    const half = 9;
    [[hazTop(), 1], [hazBot(), -1]].forEach(([y, dir]) => {
        const dist = Math.abs(ship.y + (-dir) * half - y);
        const warn = clamp(1 - dist / 110, 0, 1);

        const g = ctx.createLinearGradient(0, y, 0, y + dir * 52);
        g.addColorStop(0, `rgba(255,60,100,${0.42 + warn * 0.4})`);
        g.addColorStop(1, 'rgba(255,60,100,0)');
        ctx.fillStyle = g;
        ctx.fillRect(-10, dir > 0 ? y : y - 52, VW + 20, 52);

        ctx.save();
        ctx.shadowBlur = 12 + warn * 16;
        ctx.shadowColor = '#ff3b6b';
        ctx.fillStyle = `rgba(255,${90 + warn * 60},${140},${0.9})`;
        ctx.fillRect(-10, y - 1.5, VW + 20, 3);
        ctx.restore();

        // hachuras correndo, para ler que a barreira é "viva"
        ctx.save();
        ctx.globalAlpha = 0.30 + warn * 0.45;
        ctx.strokeStyle = '#ff5c8a';
        ctx.lineWidth = 2;
        const sp = 26, off = spaceScroll % sp;
        for (let x = -sp; x < VW + sp; x += sp) {
            ctx.beginPath();
            ctx.moveTo(x - off, y);
            ctx.lineTo(x - off + 11, y + dir * 11);
            ctx.stroke();
        }
        ctx.restore();
    });
}

function drawShip() {
    if (activePowerups.shield > 0) {
        const flick = activePowerups.shield < 60 && animFrame % 10 < 5 ? 0.3 : 1;
        const sg = ctx.createRadialGradient(ship.x, ship.y, 16, ship.x, ship.y, 40);
        sg.addColorStop(0, 'rgba(80,180,255,0)');
        sg.addColorStop(0.78, `rgba(80,180,255,${0.16 * flick})`);
        sg.addColorStop(1, `rgba(160,220,255,${0.45 * flick})`);
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(ship.x, ship.y, 40, 0, Math.PI * 2); ctx.fill();
    }

    const tilt = ship.dying ? ship.rot : clamp(ship.vy / SHIP_MAX_VY, -1, 1) * 0.34;
    drawRocket(ship.x, ship.y, Math.PI / 2 + tilt, 1, ship.dying ? 0.1 : ship.flame);

    if (activePowerups.dash > 0) {
        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 2;
        for (let i = 1; i <= 3; i++) {
            ctx.globalAlpha = 0.28 / i;
            drawRocket(ship.x - i * 22, ship.y, Math.PI / 2 + tilt, 1 - i * 0.06, 0);
        }
        ctx.restore();
    }
}

function resetSpace() {
    spaceObs = []; prizes = []; powerups = [];
    spaceObsTimer = 0; prizeTimer = 0; spacePowTimer = 0;
    spaceSector = 1; spaceSpeed = 6; spaceScroll = 0;
    lastZone = 1; obsCount = 0; warnBeep = 0;
    activePowerups = { shield: 0, magnet: 0, slowmo: 0, dash: 0 };
    particles = []; floatingTexts = [];
    combo = 0; comboTimer = 0;
    score = 0;
    shakeMag = 0; flash = 0; hitStop = 0; deathTimer = 0;
    ship.x = Math.max(84, VW * 0.2);
    ship.y = VH * 0.5;
    ship.vy = 0; ship.thrust = false; ship.dying = false; ship.rot = 0; ship.flame = 0.35;
    initSpaceBackground();
    createFloatingText(ship.x - 30, VH * 0.5 - 70, '⚠️ NÃO ENCOSTE NAS BARREIRAS', '#ff5c8a');
}

function spaceTick() {
    const sec = spaceSectorFor(score);
    if (sec !== spaceSector) { spaceSector = sec; showPhaseText(SECTORS[sec].name); }

    // Tela estreita = menos tempo de reação. A velocidade acompanha a largura
    // disponível, e a rampa tem teto — senão no setor 4 o obstáculo cruzava a
    // tela do celular em 0,3s e não dava pra desviar.
    const fit = clamp(VW / 620, 0.55, 1.15);
    const base = (6 + Math.min(score / 90, 26) * 0.42) * fit;
    if (activePowerups.dash > 0) spaceSpeed = base * 1.85;
    else if (activePowerups.slowmo > 0) spaceSpeed = base * 0.55;
    else spaceSpeed = base;

    setMusicMood('espaco');
    spaceScroll += spaceSpeed;
    updateSpaceBackground();
    updateShip();

    if (!gameOver) {
        updateSpaceObstacles();
        updatePrizes();
        updateSpacePowerups();
        updateCombo();
        score += 0.16;
        if (score >= 1000) unlockAchievement('survivor');
        if (spaceSector >= 4) unlockAchievement('speed_demon');
        checarDesafio();
    }
}

function spaceRender() {
    drawSpaceBackground();
    drawPrizes();
    drawPowerups();
    drawSpaceObstacles();
    drawHazards();
    drawParticles();
    drawShip();
    drawFloatingTexts();
}

// Aos 3000 pontos a corrida não vira "fase espaço": o Dino embarca de
// verdade. A cutscene já mostra ele correndo até o foguete, então emenda.
function launchToSpace() {
    document.getElementById('duckBtn').style.display = 'none';
    dino.ducking = false;
    const pontos = score;
    gameMode = 'ship';
    ajustarCamera();
    resetSpace();
    score = pontos;
    spaceSector = spaceSectorFor(score);
    startCutscene('launch');
    showPhaseText('🚀 DECOLAGEM!');
}

function startShipMode() {
    sessionMode = 'ship';
    gameMode = 'ship';
    document.getElementById('duckBtn').style.display = 'none';
    gameStarted = true;
    gamePaused = false;
    gameOver = false;
    document.getElementById('tutorialScreen').style.display = 'none';
    document.getElementById('gameOverScreen').style.display = 'none';
    document.getElementById('shopBtn').style.display = 'flex';
    document.getElementById('soundBtn').style.display = 'flex';
    document.getElementById('pauseBtn').style.display = 'flex';
    document.getElementById('pauseBtn').textContent = '⏸';
    document.getElementById('pauseScreen').style.display = 'none';
    ajustarCamera();
    runCoins = 0; runMaxCombo = 0; runKills = 0;
    resetSpace();
    startCutscene('launch');
    unlockAudio();
    if (soundEnabled) bgMusic.play().catch(() => {});
}

