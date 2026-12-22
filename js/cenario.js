/* =========================================================================
   CENÁRIO EM CAMADAS (PARALAXE)
   4 profundidades: montanhas distantes, colinas, objetos próximos e chão.
   Cada camada anda numa velocidade diferente => sensação real de distância.
   ========================================================================= */
let nearLayer = [], cloudsFar = [], cloudsNear = [], stars = [];

function makeProp(x) {
    const kinds = THEMES[currentPhase].props;
    return {
        x: x,
        kind: kinds[Math.floor(Math.random() * kinds.length)],
        scale: rand(0.7, 1.25),
        seed: Math.random() * 100
    };
}

function buildScenery() {
    nearLayer = [];
    cloudsFar = []; cloudsNear = []; stars = [];

    const span = VW + 400;
    for (let x = 0; x < span; x += rand(90, 200)) {
        nearLayer.push(makeProp(x));
    }
    const nFar = Math.round(clamp(VW / 220, 5, 14));
    const nNear = Math.round(clamp(VW / 420, 2, 7));
    for (let i = 0; i < nFar; i++) {
        cloudsFar.push({ x: rand(0, span), y: rand(20, VH * 0.32), s: rand(34, 60), a: rand(0.4, 0.7), t: i % 3 });
    }
    for (let i = 0; i < nNear; i++) {
        cloudsNear.push({ x: rand(0, span), y: rand(15, VH * 0.4), s: rand(60, 105), a: rand(0.7, 1), t: i % 3 });
    }
    const nStars = Math.round(clamp(VW * VH / 5200, 80, 320));
    for (let i = 0; i < nStars; i++) {
        stars.push({ x: rand(0, span), y: rand(0, groundY * 0.92), r: rand(0.5, 1.6), tw: rand(0, Math.PI * 2), sp: rand(0.02, 0.06) });
    }
    buildNet();
}

// troca gradualmente os objetos do primeiro plano quando a fase muda
function refreshScenery() {
    // partículas da fase anterior somem depressa em vez de atravessarem o cenário novo
    ambient.forEach(p => { if (p.life > 60) p.life = 30 + Math.random() * 30; });
    nearLayer.forEach(p => {
        if (p.x > VW) {
            const kinds = THEMES[currentPhase].props;
            p.kind = kinds[Math.floor(Math.random() * kinds.length)];
        }
    });
}

function updateScenery() {
    const sp = gameSpeed;
    const recycle = (arr, speed, respawn) => {
        arr.forEach(o => {
            o.x -= sp * speed;
        });
        // reposiciona o que saiu da tela para o fim da fila
        arr.forEach(o => {
            if (o.x + (o.w || o.s || 60) * 2 < -80) {
                let maxX = -Infinity;
                arr.forEach(q => { if (q.x > maxX) maxX = q.x; });
                o.x = maxX + respawn();
                if (o.kind !== undefined) {
                    const kinds = THEMES[currentPhase].props;
                    o.kind = kinds[Math.floor(Math.random() * kinds.length)];
                    o.scale = rand(0.7, 1.25);
                }
            }
        });
    };

    recycle(nearLayer, 0.62, () => rand(90, 200));
    recycle(cloudsFar, 0.06, () => rand(120, 260));
    recycle(cloudsNear, 0.14, () => rand(160, 320));

    stars.forEach(s => {
        s.tw += s.sp;
        s.x -= sp * 0.03;
        if (s.x < -5) s.x = VW + rand(0, 60);
    });
}

/* =========================================================================
   CAMPO DE CONSTELAÇÃO — o fundo da FASE 5 (CIBERESPAÇO)

   Portado do componente ConstellationField do ThreeUI
   (https://github.com/MengTo/threeui — MIT, Copyright (c) 2026 Meng To),
   arquivo src/shaders/neuform-isolated/sources/constellation-field.html.
   O aviso de licença completo está em THIRD-PARTY-LICENSES.md.

   O original é fundo de site: nós à deriva que se ligam quando ficam perto
   e reagem ao mouse. O que mudou para virar fase de jogo:
     - os nós andam com a paralaxe (gameSpeed) e dão a volta na tela, em vez
       de só quicar nas bordas;
     - vivem apenas acima do chão, atrás das montanhas;
     - a gravidade do ponteiro virou gravidade do Dino: a rede entorta por
       onde ele passa;
     - distância ao quadrado no lugar de Math.hypot e menos nós no celular,
       porque o laço de ligações é O(n²) e roda junto com o resto do jogo.
   ========================================================================= */
let netNodes = [];
const NET_LINK = 150;                       // raio de ligação, em px
const NET_LINK_SQ = NET_LINK * NET_LINK;

function netNodeCount() {
    // o laço de ligações cresce ao quadrado: no celular vale menos nó
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 16;
    return VW < 768 ? 26 : 46;
}

function netTop()    { return 8; }
function netBottom() { return Math.max(60, groundY * 0.92); }

function buildNet() {
    netNodes = [];
    const n = netNodeCount(), top = netTop(), bottom = netBottom();
    for (let i = 0; i < n; i++) {
        netNodes.push({
            x: rand(-40, VW + 40),
            y: rand(top, bottom),
            vx: rand(-0.3, 0.3),
            vy: rand(-0.3, 0.3),
            r: rand(1.8, 4.2),
            seed: rand(0, Math.PI * 2)
        });
    }
}

function updateNet() {
    if (currentTheme.netAlpha < 0.01) return;   // fora da fase 5 não custa nada
    const top = netTop(), bottom = netBottom();
    const dx = dino.x + dino.w / 2, dy = dino.y + dino.h / 2;
    netNodes.forEach(nd => {
        // paralaxe: mais devagar que as montanhas, é o fundo de tudo
        nd.x += nd.vx - gameSpeed * 0.08;
        nd.y += nd.vy;
        if (nd.y < top || nd.y > bottom) nd.vy *= -1;
        nd.y = clamp(nd.y, top, bottom);
        if (nd.x < -60) { nd.x = VW + rand(20, 90); nd.y = rand(top, bottom); }
        // atração pelo Dino (era o mouse no original)
        const ax = nd.x - dx, ay = nd.y - dy;
        if (ax * ax + ay * ay < 220 * 220) {
            nd.x -= ax * 0.004;
            nd.y -= ay * 0.004;
        }
        nd.seed += 0.02;
    });
}

function drawNet() {
    const a = currentTheme.netAlpha;
    if (a < 0.01) return;
    const cor = '#7ef0ff';
    ctx.save();
    // ligações primeiro, para os nós ficarem nítidos por cima
    ctx.strokeStyle = cor;
    ctx.lineWidth = 1;
    for (let i = 0; i < netNodes.length; i++) {
        const A = netNodes[i];
        for (let j = i + 1; j < netNodes.length; j++) {
            const B = netNodes[j];
            const ddx = A.x - B.x, ddy = A.y - B.y;
            const d2 = ddx * ddx + ddy * ddy;
            if (d2 >= NET_LINK_SQ) continue;
            const d = Math.sqrt(d2);
            ctx.globalAlpha = (0.10 + (1 - d / NET_LINK) * 0.34) * a;
            ctx.beginPath();
            ctx.moveTo(A.x, A.y);
            ctx.lineTo(B.x, B.y);
            ctx.stroke();
        }
    }
    // núcleo + halo: é o halo que faz o nó "acender" em tela retina
    ctx.fillStyle = cor;
    netNodes.forEach(nd => {
        const pulso = 0.78 + Math.sin(nd.seed) * 0.22;
        ctx.globalAlpha = pulso * 0.16 * a;
        ctx.beginPath(); ctx.arc(nd.x, nd.y, nd.r * 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = pulso * 0.75 * a;
        ctx.beginPath(); ctx.arc(nd.x, nd.y, nd.r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
}

/* ---- desenho do céu, sol/lua e nuvens ---- */
function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, groundY);
    g.addColorStop(0, currentTheme.skyTop);
    g.addColorStop(0.62, currentTheme.skyBottom);
    g.addColorStop(1, currentTheme.horizon);
    ctx.fillStyle = g;
    ctx.fillRect(-20, -20, VW + 40, groundY + 20);

    // estrelas
    if (currentTheme.stars > 0.02) {
        stars.forEach(s => {
            const a = ((Math.sin(s.tw) + 1) / 2) * 0.85 * currentTheme.stars;
            ctx.fillStyle = `rgba(255,255,255,${a})`;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    // sol / lua com halo
    const cx = VW * currentTheme.sunX, cy = groundY * currentTheme.sunY, r = currentTheme.sunR;
    const halo = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 4.5);
    halo.addColorStop(0, rgba(currentTheme.sunColor, 0.45));
    halo.addColorStop(0.4, rgba(currentTheme.sunColor, 0.12));
    halo.addColorStop(1, rgba(currentTheme.sunColor, 0));
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(cx, cy, r * 4.5, 0, Math.PI * 2); ctx.fill();

    if (!currentTheme.moon && r > 5) {
        const R = r * 9;
        ctx.save();
        ctx.translate(cx, cy); ctx.rotate(animFrame * 0.0006);
        ctx.globalAlpha = 0.5;
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(raiosTex(), -R, -R, R * 2, R * 2);
        ctx.restore();
    }

    ctx.fillStyle = currentTheme.sunColor;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();

    if (currentTheme.moon) {
        // crateras dão volume à lua
        ctx.fillStyle = 'rgba(0,0,0,0.10)';
        [[-0.3, -0.2, 0.22], [0.25, 0.15, 0.17], [-0.05, 0.4, 0.13], [0.4, -0.35, 0.1]].forEach(c => {
            ctx.beginPath();
            ctx.arc(cx + c[0] * r, cy + c[1] * r, c[2] * r, 0, Math.PI * 2);
            ctx.fill();
        });
    }
}

function drawCloud(c) {
    const a = c.a * currentTheme.clouds;
    if (a < 0.01) return;
    const w = c.s * 2.6, h = w * 0.47;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.drawImage(nuvem(cenaMix > 0.5 ? currentPhase : cenaDe, c.t), c.x, c.y - h / 2, w, h);
    ctx.restore();
}

/* ---- camadas de relevo: faixas pintadas (ver texturas.js) que se repetem ---- */
function faixa(tex, vel, larg, alt, a) {
    if (a < 0.01) return;
    ctx.globalAlpha = a;
    for (let x = -((worldX * vel) % larg); x < VW + 20; x += larg) ctx.drawImage(tex, x, groundY + 2 - alt, larg + 0.6, alt);
    ctx.globalAlpha = 1;
}
function cruzar(desenha) {
    if (cenaMix < 1) desenha(cenaDe, 1);
    desenha(currentPhase, cenaMix);
}
function drawFarLayer() {
    const alt = clamp(groundY * 0.46, 120, 330);
    cruzar((f, a) => faixa(relevo(f, true), 0.10, alt * 3.2, alt, a));
}
function drawMidLayer() {
    const alt = clamp(groundY * 0.27, 80, 200);
    cruzar((f, a) => faixa(relevo(f, false), 0.28, alt * 4.6, alt, a));
    const hz = Math.max(70, groundY * 0.15);
    const haze = ctx.createLinearGradient(0, groundY - hz, 0, groundY);
    haze.addColorStop(0, rgba(currentTheme.horizon, 0));
    haze.addColorStop(1, rgba(currentTheme.horizon, currentTheme.fog * 0.5));
    ctx.fillStyle = haze;
    ctx.fillRect(-20, groundY - hz, VW + 40, hz);
}
// capim e pedras desfocados passando rente à câmera, só no rodapé
function drawFrente() {
    const alt = Math.min(46, (VH - groundY) * 0.62), larg = alt * 6.4, y = VH - alt + 4;
    cruzar((f, a) => {
        ctx.globalAlpha = 0.8 * a;
        for (let x = -((worldX * 1.6) % larg); x < VW + 20; x += larg) ctx.drawImage(frenteTex(f), x, y, larg + 0.6, alt);
        ctx.globalAlpha = 1;
    });
}

function drawProp(p) {
    const x = p.x, y = groundY + 2, s = p.scale;
    const dark = currentTheme.near;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = dark;

    if (PINTADOS[p.kind]) {
        const [w, h] = PINTADOS[p.kind];
        const f = p.kind === 'bush' && currentPhase === 7 ? 7 : [1, 2, 3, 4, 5, 6, 7].find(q => THEMES[q].props.includes(p.kind));
        // pedra de enfeite fica pequena e apagada: a que machuca é outra
        const pedra = p.kind === 'rock' || p.kind === 'moonrock';
        if (pedra) { ctx.scale(0.6, 0.6); ctx.globalAlpha = 0.6; }
        ctx.drawImage(propTex(p.kind, f), -w / 2, -h, w, h);
    } else if (p.kind === 'burnt') {
        // árvore carbonizada, com brasa nas pontas
        ctx.strokeStyle = '#1a1112'; ctx.lineCap = 'round';
        [[0, 0, -2, -30, 6], [-2, -28, -15, -48, 3], [-2, -24, 11, -44, 3.4], [-9, -39, -8, -54, 2], [6, -36, 19, -40, 2]].forEach(q => {
            ctx.lineWidth = q[4]; ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(q[2], q[3]); ctx.stroke();
        });
        ctx.fillStyle = rgba('#ff7a1f', 0.5 + 0.4 * Math.sin(animFrame * 0.08 + p.seed));
        [[-15, -48], [11, -44], [-8, -54], [19, -40]].forEach(q => { ctx.beginPath(); ctx.arc(q[0], q[1], 1.8, 0, 7); ctx.fill(); });
    } else if (p.kind === 'vent') {
        // chaminé de vapor
        ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-6, -17); ctx.lineTo(6, -17); ctx.lineTo(17, 0); ctx.fill();
        ctx.fillStyle = '#ff7a2a'; ctx.beginPath(); ctx.ellipse(0, -17, 6, 1.8, 0, 0, 7); ctx.fill();
        for (let i = 0; i < 4; i++) {
            const t = ((animFrame * 0.006 + i / 4 + p.seed) % 1);
            ctx.fillStyle = `rgba(190,170,170,${0.22 * (1 - t)})`;
            ctx.beginPath(); ctx.arc(Math.sin(t * 5 + p.seed) * 5, -20 - t * 46, 4 + t * 11, 0, 7); ctx.fill();
        }
    } else if (p.kind === 'fence') {
        ctx.fillStyle = shadeColor(dark, 10);
        for (let i = 0; i < 4; i++) ctx.fillRect(i * 13, -20, 4, 20);
        ctx.fillRect(0, -16, 43, 3);
        ctx.fillRect(0, -8, 43, 3);
    } else if (p.kind === 'cactus') {
        ctx.fillRect(-5, -34, 10, 34);
        ctx.fillRect(-16, -24, 11, 5); ctx.fillRect(-16, -24, 5, 14);
        ctx.fillRect(5, -29, 11, 5); ctx.fillRect(11, -29, 5, 12);
        ctx.fillStyle = rgba('#ffffff', 0.10);
        ctx.fillRect(-5, -34, 3, 34);
    } else if (p.kind === 'skull') {
        ctx.beginPath(); ctx.arc(0, -7, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(-4, -4, 8, 5);
    } else if (p.kind === 'deadtree') {
        ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(0, -28);
        ctx.moveTo(0, -18); ctx.lineTo(-11, -28);
        ctx.moveTo(0, -22); ctx.lineTo(10, -33);
        ctx.moveTo(0, -12); ctx.lineTo(-8, -17);
        ctx.stroke();
    } else if (p.kind === 'mushroom') {
        ctx.fillStyle = shadeColor(dark, 25);
        ctx.fillRect(-2, -8, 4, 8);
        ctx.fillStyle = '#8e44ad';
        ctx.beginPath(); ctx.arc(0, -8, 8, Math.PI, 0); ctx.fill();
    } else if (p.kind === 'crystal') {
        ctx.fillStyle = rgba('#7fd8ff', 0.55);
        ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(-3, -24); ctx.lineTo(3, -30); ctx.lineTo(8, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = rgba('#ffffff', 0.35);
        ctx.beginPath(); ctx.moveTo(-3, -24); ctx.lineTo(3, -30); ctx.lineTo(2, -2); ctx.closePath(); ctx.fill();
    } else if (p.kind === 'flag') {
        ctx.fillStyle = '#cccccc'; ctx.fillRect(-1, -30, 2, 30);
        ctx.fillStyle = '#3498db'; ctx.fillRect(1, -30, 16, 10);
    } else if (p.kind === 'antenna') {
        ctx.strokeStyle = dark; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-9, 0); ctx.lineTo(0, -34); ctx.lineTo(9, 0);
        ctx.moveTo(-5, -16); ctx.lineTo(5, -16);
        ctx.moveTo(-2.5, -25); ctx.lineTo(2.5, -25);
        ctx.stroke();
        // luz de topo piscando, como torre de verdade
        const pisca = 0.3 + 0.7 * Math.abs(Math.sin(worldX * 0.012 + p.seed));
        ctx.fillStyle = rgba('#ff4d6d', pisca);
        ctx.beginPath(); ctx.arc(0, -36, 2.6, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'server') {
        ctx.fillStyle = shadeColor(dark, -14);
        ctx.fillRect(-11, -30, 22, 30);
        ctx.fillStyle = shadeColor(dark, 16);
        ctx.fillRect(-11, -30, 22, 2);
        for (let i = 0; i < 5; i++) {
            const ligado = Math.sin(worldX * 0.02 + p.seed + i * 1.7) > 0;
            ctx.fillStyle = rgba(ligado ? '#7ef0ff' : '#16455c', ligado ? 0.9 : 0.55);
            ctx.fillRect(-7, -26 + i * 5, 6, 2);
            ctx.fillRect(1, -26 + i * 5, 6, 2);
        }
    } else if (p.kind === 'datapylon') {
        ctx.fillStyle = dark;
        ctx.beginPath();
        ctx.moveTo(-8, 0); ctx.lineTo(-4, -38); ctx.lineTo(4, -38); ctx.lineTo(8, 0);
        ctx.closePath(); ctx.fill();
        // faixa de dados subindo pelo pilar
        const faixa = (worldX * 0.6 + p.seed * 40) % 38;
        ctx.fillStyle = rgba('#7ef0ff', 0.5);
        ctx.fillRect(-6, -faixa, 12, 3);
        ctx.fillStyle = rgba('#7ef0ff', 0.22);
        ctx.fillRect(-5, -38, 10, 3);
    }
    ctx.restore();
}

function drawNearLayer() {
    // sombra projetada dos objetos no chão
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#000';
    nearLayer.forEach(p => {
        ctx.beginPath();
        ctx.ellipse(p.x + 4, groundY + 6, 18 * p.scale, 4 * p.scale, 0, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.restore();
    nearLayer.forEach(drawProp);
}

/* ---- chão pintado, que rola na velocidade do Dino ---- */
function drawGround() {
    ctx.fillStyle = shadeColor(currentTheme.soil, -34);
    ctx.fillRect(-20, groundY + 1, VW + 40, VH - groundY + 20);
    cruzar((f, a) => { ctx.globalAlpha = a; desenharChao(f, -20, VW + 20, groundY, worldX - 20); ctx.globalAlpha = 1; });
}

