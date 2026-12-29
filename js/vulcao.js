/* =========================================================================
   MUNDO DO VULCÃO 🌋  (o motor comum está em mundos.js)
     1. Chão que Racha — buracos de lava e pontes que desabam depois de pisadas
     2. Maré de Lava  — a lava sobe e cobre o chão: só escapa quem vai por cima
     3. Magmassauro   — desvie dos ataques e pegue o cristal de gelo para revidar
   São 3 corações, e cada checkpoint devolve um.
   ========================================================================= */
const VULC_VIDAS = 3, LAVA_BASE = -30, CHEFE_HP = 4;

/* Modo Difícil: peças sorteadas e mais juntas; o Magmassauro avisa menos, cospe mais rápido e embaralha.
   [começo, desconto por pedrada] em quadros */
const VULC_DIF = { aperto: 0.73, pausa: [18, 2], aviso: [31, 2], bola: 7.6, ordem: [['baixo', 'alto', 'duplo'], ['racha', 'baixo', 'alto', 'duplo'], ['duplo', 'alto', 'racha', 'baixo'], ['alto', 'duplo', 'racha', 'baixo', 'alto']] };

/* ---------------- montagem do percurso ---------------- */
function vulcMontar(k) {
    const v = mu, { seg, chao, vao, ent, moeda, linha, arco } = k;
    const ponte = q => seg(q, 0, 'ponte'), pedra = (q, h) => seg(q, h, 'pedra');
    const dif = v.dificil, e = q => dif ? Math.round(q * VULC_DIF.aperto) : q;       // e(): a folga entre um perigo e outro

    /* peças: cada uma começa e termina em chão firme */
    const P = {
        rocha(n = 1) { for (let i = 0; i < n; i++) { ent('rocha', e(45) + i * e(62)); arco(e(45) - 12 + i * e(62), 26, 62); } chao(e(62) + n * e(62)); },
        buraco(q = 16) { chao(e(34)); arco(-5, q + 10, 58); vao(q); chao(e(40)); },
        ponte(n) { chao(e(30)); vao(6); for (let i = 0; i < n; i++) { linha(6, 40, 3); ponte(36); if (i < n - 1) vao(9); } vao(7); chao(e(42)); },
        degraus() { chao(e(30)); vao(9); pedra(24, 34); vao(13); moeda(12, 118); pedra(24, 74); vao(13); moeda(12, 160); pedra(24, 112); vao(16); chao(e(48)); },
        geiser(n = 1) { for (let i = 0; i < n; i++) { ent('geiser', e(50) + i * e(66)); moeda(e(50) + i * e(66), 128); } chao(e(66) + n * e(66)); },
        ptero() { ent('ptero', e(58)); linha(e(58) - 10, 14, 4); chao(e(98)); },
        bomba(n = 2) { for (let i = 0; i < n; i++) ent('bomba', e(70) + i * e(60)); chao(e(82) + n * e(60)); },
        mare(alt) {
            const x0 = k.c, S = k.S;
            v.mares.push({ a: x0 + 58 * S, b: x0 + 78 * S, c: x0 + 208 * S, d: x0 + 232 * S, aviso: x0 + 4 * S });
            (dif ? [[46, 40], [104, 38], [160, 50]] : [[46, 46], [105, 46], [164, 46]]).forEach(([q, l], i) => {
                const h = 56 + (alt ? (i % 2) * 34 : 0);
                v.segs.push({ a: x0 + q * S, b: x0 + (q + l) * S, h, tipo: 'pedra', y: 0, vy: 0, pisado: -1 });
                linha(q + 13, h + 40, 4);
            });
            chao(262);
        }
    };

    chao(90 + 400 / k.S);
    if (dif) {
        const { rocha, geiser, ptero, degraus, bomba, mare } = P, comum = [() => rocha(2), () => rocha(3), () => P.buraco(sorteiaEntre(14, 26)), () => ptero(), () => P.ponte(sorteiaEntre(2, 4)), () => degraus(), () => geiser(2), () => bomba(3)];
        sorteiaPecas(comum, 13); chao(40); k.trecho(1);
        chao(50); for (let i = 0; i < 3; i++) { mare(true); sorteiaPecas(comum, 3); } chao(50); k.trecho(2);
        chao(400); return;
    }
    P.rocha(); P.buraco(12); P.buraco(17); P.ptero(); P.ponte(2); P.rocha(2); P.degraus();
    P.geiser(); P.ponte(3); P.bomba(2); P.buraco(24); P.ptero(); P.ponte(4); chao(40);
    k.trecho(1);

    chao(60);
    P.mare(false); P.geiser(2); P.degraus(); P.mare(true); P.ptero(); P.bomba(3); P.ponte(3);
    P.mare(true); P.rocha(2); P.buraco(26); P.geiser(1); P.ponte(4); chao(50);
    k.trecho(2);
    chao(400);           // a arena do chefão se estende sozinha (ver mundoArena)
}

/* ---------------- lava e piso ---------------- */
// altura da lava em relação ao chão: negativa = lá embaixo, nos buracos
function lavaNivel() {
    const d = mu.dist;
    for (const m of mu.mares) {
        if (d < m.a || d > m.d) continue;
        const t = d < m.b ? (d - m.a) / (m.b - m.a) : d > m.c ? (m.d - d) / (m.d - m.c) : 1;
        return LAVA_BASE + t * (28 - LAVA_BASE);
    }
    return LAVA_BASE;
}

/* ---------------- perigos ---------------- */
ENTES.rocha = {
    caixa: e => [vx(e.x) + 13, groundY - 32, 26, 32],
    desenhar(e, x) { ctx.drawImage(propTex('lavarock', 6), x - 1, groundY - 43, 54, 45); }
};
ENTES.geiser = {
    caixa(e, falta) {
        e.h = clamp((gameSpeed * 48 - falta) / (gameSpeed * 16), 0, 1) * 78;
        if (e.h <= 8) return null;
        if (!e.som) { e.som = true; noise({ dur: 0.7, vol: 0.13, filter: 900, filterEnd: 2600 }); }
        if (animFrame % 3 === 0) createParticles(vx(e.x) + 25, groundY - e.h, '#ffb347', { count: 1, speed: 2.5, angle: -Math.PI / 2, life: 26, round: true });
        return [vx(e.x) + 16, groundY - e.h, 18, e.h];
    },
    desenhar(e, x) {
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
    }
};
ENTES.bomba = {
    caixa(e, falta) {
        const t = e.t = clamp(1 - (falta - gameSpeed * 34) / (gameSpeed * 46), 0, 1);     // cai com ~34q de folga para pular
        if (t >= 1 && !e.caiu) {
            e.caiu = true; shakeMag = Math.max(shakeMag, 6); killSound();
            createParticles(vx(e.x) + 26, groundY - 10, '#ff8a1f', { count: 14, speed: 5, life: 30 });
        }
        return e.caiu ? [vx(e.x) + 14, groundY - 27, 24, 27] : null;
    },
    desenhar(e, x) {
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
};

/* ---------------- MAGMASSAURO ---------------- */
function vulcChamarChefe() {
    mu.chefe = { hp: CHEFE_HP, est: 'entra', t: 0, fila: [], y: 1, boca: 0, hit: 0, ataque: null, rodada: 0, ensinou: {} };
    mu.tiros = [];
}
function chefeX() { return Math.min(VW - 62, dino.x + 440); }
function chefeBoca() { return { x: chefeX() - 50, y: groundY - 128 + mu.chefe.boca * 22 }; }

function chefeMuda(c, est) { c.est = est; c.t = 0; }

function vulcChefeTick(b) {
    const v = mu, c = v.chefe, raiva = CHEFE_HP - c.hp, D = v.dificil ? VULC_DIF : null;
    c.t++;
    if (c.hit > 0) c.hit--;
    const meta = c.est === 'aviso' ? (c.ataque === 'alto' ? -0.5 : 1) : 0;
    c.boca += (meta - c.boca) * 0.14;
    if (c.est !== 'morre') c.y += ((c.est === 'entra' && c.t < 30 ? 1 : 0) - c.y) * 0.05;

    if (c.est === 'entra') {
        if (c.t === 1) { rumbleSound(); shakeMag = 12; }
        if (c.t > 110) { chefeRodada(c); }
    } else if (c.est === 'pausa') {
        if (c.t > (D ? D.pausa[0] - raiva * D.pausa[1] : 26 - raiva * 3)) {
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
        if (c.t > (D ? D.aviso[0] - raiva * D.aviso[1] : 38 - raiva * 3)) {
            const m = chefeBoca(), vel = (D ? D.bola : 6.4) + raiva * 0.35;
            const bola = (alto, atraso) => v.tiros.push({ tipo: 'fogo', alto, atraso, x: m.x, y: m.y, vel, t: 0 });
            if (c.ataque === 'racha') { v.racha = mundoRachar(18 + raiva * 2); shakeMag = 10; rumbleSound(); }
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
        if (c.t === 100) mundoVencer(mu.vidas * 100);
    }

    v.tiros.forEach(t => {
        if (t.atraso > 0) { t.atraso--; return; }
        t.t++;
        if (t.tipo === 'fogo') {
            t.x -= t.vel;
            const alvo = t.alto ? groundY - 58 : groundY - 13;
            t.y += (alvo - t.y) * 0.2;
            if (animFrame % 2 === 0) createParticles(t.x + 8, t.y, Math.random() < 0.5 ? '#ff8c00' : '#ffd24a', { count: 1, speed: 1, life: 16, grav: -0.03, round: true, lift: 0 });
            if (bate(b, t.x - 9, t.y - 9, 18, 18) && v.inv <= 0) { t.fim = true; mundoDano(false); }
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
    c.fila = (mu.dificil ? VULC_DIF.ordem : ordem)[CHEFE_HP - c.hp].slice();
    // repetiu a rodada (perdeu o cristal)? embaralha para não decorar
    if (mu.dificil) embaralhar(c.fila); else if (c.rodada === c.hp) c.fila.sort(() => Math.random() - 0.5);
    c.rodada = c.hp;
    chefeMuda(c, 'pausa');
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
    if (mu.relampago > 0) {
        const a = mu.relampago / 16, r = h * 0.8;
        const g = ctx.createRadialGradient(cx, topo - 50, 5, cx, topo - 50, r);
        g.addColorStop(0, `rgba(210,190,255,${0.5 * a})`); g.addColorStop(1, 'rgba(210,190,255,0)');
        ctx.fillStyle = g; ctx.fillRect(cx - r, topo - 50 - r, r * 2, r * 2);
        if (mu.relampago > 9) {                                   // raio dentro da fumaça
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

function desenharChefe() {
    const c = mu.chefe;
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
    mu.tiros.forEach(t => {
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
    nearLayer.forEach(p => { if (mu.segs.some(s => s.tipo === 'chao' && vx(s.a) + 24 < p.x && vx(s.b) - 24 > p.x)) drawProp(p); });
    desenharSegmentos();
    desenharMoedasMundo();
    desenharEntidades();
    if (nivel > LAVA_BASE) { ctx.globalAlpha = mare ? 0.96 : 1; desenharLava(lavaY, false); ctx.globalAlpha = 1; }
    desenharTiros();
    drawAmbient();
    drawParticles();
    // piscando = invencível
    if (mu.inv <= 0 || gameOver || animFrame % 8 < 5) dino.draw();
    if (!mare) drawFrente();
}

MUNDOS.vulcao = {
    id: 'vulcao', nome: 'Mundo do Vulcão', icone: '🌋', chamada: '3 trechos e um chefão de magma',
    vitoria: 'Vulcão vencido!', fase: 6, respingo: '#ff8a1f',
    trechos: [
        { nome: 'Chão que Racha', vel: 5.0 },
        { nome: 'Maré de Lava',   vel: 5.4 },
        { nome: 'Magmassauro',    vel: 5.4 }
    ],
    estrelas: ['Vencer o Magmassauro', 'Não usar checkpoint', 'Pegar 80% das moedas'],
    recordeKey: 'recorde_vulcao', estrelasKey: 'vulcao_estrelas',
    dificil: { vel: 1.2, meta: 'Vencer o Magmassauro com 1 coração', chamada: '1 coração, sem checkpoint, sem poderes. O caminho muda e o chefão embaralha os ataques' },
    // o chefão vale os últimos 32%: 8 por pedra de gelo
    progresso: () => mu.trecho === 2 ? Math.min(99, 68 + (CHEFE_HP - (mu.chefe ? mu.chefe.hp : CHEFE_HP)) * 8) : clamp(Math.floor(mu.dist / mu.inicio[2] * 68), 0, 67),
    get largura() { return mu.dificil ? 340 : 0; },              // mais rápido, a câmera abre: o tempo de ver é o mesmo (0 = o padrão)
    montar: vulcMontar,
    comecar() { mu.vidas = vidasMax(); if (mu.trecho === 2) vulcChamarChefe(); },
    checkpoint() {
        if (!mu.dificil) { mu.vidas = Math.min(VULC_VIDAS, mu.vidas + 1); toast('🚩 Checkpoint!  +1 ❤️'); }
        if (mu.trecho === 2) vulcChamarChefe();
    },
    ferir() {
        mu.vidas--;
        createFloatingText(dino.x, dino.y - 18, '-1 ❤️', '#ff6b6b');
        if (mu.vidas <= 0) endGame();
    },
    nivel: lavaNivel,
    sempre() {
        if (mu.relampago > 0) mu.relampago--;
        else if (Math.random() < 0.004) mu.relampago = 16;
    },
    antes() {
        mu.mares.forEach(m => {
            if (!m.avisou && mu.dist > m.aviso && mu.dist < m.c) {
                m.avisou = true;
                createFloatingText(dino.x, groundY - 190, '⚠️ A LAVA VAI SUBIR!', '#ffcf5a');
                rumbleSound(); shakeMag = Math.max(shakeMag, 5);
            }
        });
    },
    depois(b) { if (mu.chefe) vulcChefeTick(b); },
    barra(p) {
        return coracoes() +
            `<span class="active-powerup">${mu.trecho === 2 ? '🦖 chefão' : '🌋 ' + p + '%'}</span>`;
    },
    desenhar: vulcRender
};
