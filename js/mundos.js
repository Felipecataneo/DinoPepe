/* =========================================================================
   MUNDOS — o motor das fases com começo, meio e chefão
   Um mundo é um percurso fixo em 3 trechos, com checkpoint, moedas contadas,
   plataformas, buracos e 3 estrelas. O que cada um tem de próprio (percurso,
   perigos, chefão, desenho) fica no arquivo dele e se registra em MUNDOS:

     id, nome, icone, chamada     textos do cartão no menu
     fase                         tema de cores (temas.js)
     trechos [{nome, vel}]        vel em px por quadro
     estrelas [3 textos]          a 1ª é vencer, a 2ª sem checkpoint, a 3ª moedas
     recordeKey, estrelasKey      onde salva: NÃO mudar, é o progresso do jogador
     largura, casa()              câmera: px de mundo na tela em pé e x do Dino
     montar(k)                    monta o percurso com o construtor k
     comecar(), checkpoint()      preparação e bônus ao mudar de trecho
     ferir()                      o que uma batida custa (coração, distância...)
     nivel()                      altura do líquido em relação ao chão
     antes(b), depois(b)          lógica própria a cada passo
     barra(), desenhar()          HUD e cena
     dificil {vel, meta, chamada} opcional: a fase tem Modo Difícil (mu.dificil), com a velocidade
                                  multiplicada por vel. Abre para quem já venceu a fase
     progresso()                  0 a 100, para mostrar até onde foi no Difícil

   Medidas em QUADROS de corrida (q), convertidas para px pela velocidade do
   trecho: um buraco de 16q pede o mesmo pulo em qualquer velocidade.
   Referência: o pulo curto dura ~15q e o longo ~39q.
   ========================================================================= */
const MUNDOS = {}, ENTES = {};
let mundo = null;
const MUNDO_INV = 95;

const mu = {
    dist: 0, trecho: 0, segs: [], ents: [], moedas: [], inicio: [0, 0, 0], fimArena: 0,
    inv: 0, ck: 0, usouCk: false, pegas: new Set(), sob: null,
    fim: false, venceu: false, novas: 0, dificil: false, retoma: null, ckVisto: 0,
    // próprios de cada mundo
    vidas: 0, mares: [], chefe: null, tiros: [], relampago: 0, trex: null
};
const vx = wx => wx - mu.dist + dino.x;        // mundo -> tela
const bate = (b, x, y, w, h) => b.x < x + w && b.x + b.w > x && b.y < y + h && b.y + b.h > y;

/* ---------------- sorteios do Modo Difícil ---------------- */
const sorteia = lista => lista[Math.floor(Math.random() * lista.length)];
const sorteiaEntre = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const embaralhar = lista => { for (let i = lista.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [lista[i], lista[j]] = [lista[j], lista[i]]; } return lista; };
// monta n peças ao acaso, nunca a mesma duas vezes seguidas
function sorteiaPecas(lista, n) { let antes = null; for (let i = 0; i < n; i++) { let p; do p = sorteia(lista); while (p === antes); (antes = p)(); } }

/* ---------------- construtor do percurso ---------------- */
function construtor() {
    const k = { c: -400, S: mundoVel(0) };
    k.seg = (q, h = 0, tipo = 'chao', o) => { mu.segs.push({ a: k.c, b: k.c + q * k.S, h, tipo, y: 0, vy: 0, pisado: -1, ...o }); k.c += q * k.S; };
    // chão seguido de chão vira um trecho só (senão a emenda aparece como fresta)
    k.chao = q => { const u = ultimoChao(); if (u && u.b === k.c) { k.c += q * k.S; u.b = k.c; } else k.seg(q); };
    k.vao = q => { k.c += q * k.S; };
    k.ent = (tipo, q, o) => mu.ents.push({ tipo, x: k.c + q * k.S, ...o });
    k.moeda = (q, h) => mu.moedas.push({ x: k.c + q * k.S, h, i: mu.moedas.length });
    k.linha = (q, h, n = 4) => { for (let i = 0; i < n; i++) k.moeda(q + i * 6, h); };
    k.arco = (q, larg, alt) => { for (let i = 0; i < 5; i++) k.moeda(q + larg * i / 4, 45 + Math.sin(i / 4 * Math.PI) * alt); };
    k.trecho = i => { mu.inicio[i] = k.c; k.S = mundoVel(i); };
    return k;
}

// (sem findLast: iPhones antigos não têm)
function ultimoChao() {
    for (let i = mu.segs.length - 1; i >= 0; i--) if (mu.segs[i].tipo === 'chao') return mu.segs[i];
}

/* Piso sob o Dino. As plataformas só seguram por cima (dá para pular
   através), com folga de 12px para perdoar quem chega raspando na beirada. */
function mundoPiso(pesAntes) {
    const ini = mu.dist + 12, fim = mu.dist + 36;
    let melhor = Infinity;
    for (const s of mu.segs) {
        if (s.b < ini || s.a > fim) continue;
        const y = groundY - s.h + s.y;
        if (pesAntes <= y + 12 && y < melhor) { melhor = y; mu.sob = s; }
    }
    return melhor;
}

/* ---------------- começo / checkpoint ---------------- */
/* O checkpoint também fica guardado: o celular descarta a página de quem troca de app.
   Continuar conta como usar checkpoint, então não dá a 2ª estrela. O Difícil não tem. */
function ckGuardar() {
    if ((gameMode !== 'mundo' && gameMode !== 'real') || mu.dificil || mu.venceu || !(mu.ck > 0)) return;
    localStorage.setItem(K('ck_' + mundo.id), JSON.stringify({ ck: mu.ck, pegas: [...mu.pegas] }));
}
function ckLer(id) {
    try { const r = JSON.parse(localStorage.getItem(K('ck_' + id))); return r && (r.ck === 1 || r.ck === 2) && Array.isArray(r.pegas) ? r : null; } catch (e) { return null; }
}
function ckAbrir() {
    const r = mu.retoma; mu.retoma = null;
    mu.ck = r ? r.ck : 0; mu.venceu = false;
    if (r) mu.pegas = new Set(r.pegas);
}
function startMundo(id, dificil = false, continuar = false) {
    // pede ao navegador para não apagar os dados do jogo quando faltar espaço
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    mu.dificil = !!(dificil && MUNDOS[id].dificil);
    mu.retoma = continuar && !mu.dificil ? ckLer(id) : null;
    MUNDOS[id].recorde = undefined;                                // cada dificuldade tem o seu
    if (MUNDOS[id].iniciar) { MUNDOS[id].iniciar(); return; }     // a Selva tem motor próprio, em 3D
    unlockAudio();
    mundo = MUNDOS[id];
    gameMode = 'mundo'; sessionMode = 'mundo';
    ckAbrir();
    mundoReiniciar();
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission().catch(console.error);
    }
}

function mundoReiniciar() {
    if (mu.venceu) { mu.ck = 0; mu.venceu = false; }
    if (mu.ck === 0) { mu.usouCk = false; mu.pegas = new Set(); }
    else mu.usouCk = true;

    gameOver = false; gameStarted = true; gamePaused = false;
    obstacles = []; coins = []; powerups = []; particles = []; ambient = []; floatingTexts = [];
    activePowerups = { shield: 0, magnet: 0, slowmo: 0, dash: 0 };
    score = 0; combo = 0; comboTimer = 0;
    runCoins = 0; runMaxCombo = 0; runKills = 0;
    shakeMag = 0; flash = 0; hitStop = 0; deathTimer = 0;
    jumpBuffer = 0; coyote = 0; jumpHeld = false;

    resize();                       // cada mundo tem a sua câmera
    snapTheme(mundo.fase);
    mu.segs = []; mu.ents = []; mu.mares = []; mu.moedas = []; mu.tiros = [];
    mu.chefe = null; mu.trex = null; mu.sob = null; mu.relampago = 0;
    const k = construtor();
    mundo.montar(k);
    mu.fimArena = k.c;
    mu.trecho = mu.ck;
    mu.dist = mu.inicio[mu.ck];
    mu.inv = 0; mu.fim = false; mu.novas = 0;
    gameSpeed = baseGameSpeed = mundoVel();
    mundo.comecar();

    dino.x = dinoCasa(); dino.y = groundY - dino.h; dino.chao = groundY;
    dino.vy = 0; dino.jumping = false; dino.doubleJumped = false; dino.dying = false; dino.impulso = false;
    dino.ducking = false; dino.duck = 0; dino.rot = 0; dino.squash = 0; dino.trail = [];

    poderesReiniciar();
    showPlayUI();
    document.getElementById('duckBtn').style.display = 'flex';
    roarBtn.style.display = 'none';
    if (soundEnabled) bgMusic.play().catch(() => {});
    showPhaseText((mu.dificil ? '👑' : mu.trecho === 0 ? mundo.icone : '🚩') + ' ' + mundo.trechos[mu.trecho].nome);
}

/* ---------------- dano ---------------- */
function mundoDano(porLiquido) {
    if (mu.fim || mu.venceu) return;
    if (mu.inv <= 0) {
        mu.inv = MUNDO_INV;
        if (!cascaSegura()) {
            combo = 0;
            hitSound();
            shakeMag = Math.max(shakeMag, 9); hitStop = 5; flash = Math.max(flash, 0.3);
            mundo.ferir();
            if (gameOver) return;
        }
    }
    if (porLiquido) {
        // o líquido "cospe" o Dino para cima, com pulo duplo de volta para se salvar
        dino.y = Math.min(dino.y, groundY - mundo.nivel() - dino.h);
        dino.vy = -16.5; dino.impulso = true; dino.jumping = true; dino.doubleJumped = false; coyote = 0;
        createParticles(dino.x + 24, dino.y + dino.h, mundo.respingo, { count: 16, speed: 5, life: 34, angle: -Math.PI / 2, round: true });
    }
}

/* ---------------- passo de jogo ---------------- */
function mundoTick() {
    updateTheme(mundo.fase);
    if (gameOver && !mu.venceu) { dino.update(); if (mundo.derrota) mundo.derrota(); return; }

    mu.dist += gameSpeed;
    worldX += gameSpeed;
    updateScenery();
    updateAmbient();
    if (mu.trecho === 2) mundoArena();
    mundoSegmentos();
    dino.update();
    if (mu.inv > 0) mu.inv--;
    if (mundo.sempre) mundo.sempre();
    if (gameOver) return;

    // novo trecho = checkpoint
    if (mu.trecho < 2 && mu.dist >= mu.inicio[mu.trecho + 1]) {
        mu.trecho++; if (!mu.dificil) mu.ck = mu.trecho;
        baseGameSpeed = gameSpeed = mundoVel();
        showPhaseText((mu.dificil ? '👑 ' : '🚩 ') + mundo.trechos[mu.trecho].nome);
        mundo.checkpoint();
    }

    if (mundo.antes) mundo.antes();
    if (dino.y + dino.h > groundY - mundo.nivel() + 4) mundoDano(true);

    const b = dino.hitbox();
    mundoEntidades(b);
    mundoMoedas(b);
    mundo.depois(b);
    updateCombo();
    score += 0.1;
    checarDesafio();
}

function mundoSegmentos() {
    const v = mu, s = v.sob;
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

/* Entidades: ENTES[tipo] = { caixa(e, falta) => [x, y, w, h] na tela ou null,
   desenhar(e, x), toque(e) (opcional: em vez de machucar) }.
   "falta" = px até alinhar com o Dino. */
function mundoEntidades(b) {
    mu.ents.forEach(e => {
        const falta = e.x - mu.dist, tipo = ENTES[e.tipo];
        if (falta > VW + 700 || e.usado) return;
        const cx = tipo.caixa(e, falta);
        if (cx && bate(b, cx[0], cx[1], cx[2], cx[3])) {
            if (tipo.toque) { e.usado = true; tipo.toque(e); }
            else if (dino.meteoro && QUEBRA.has(e.tipo)) quebrarEnte(e, cx);
            else if (mu.inv <= 0) { e.bateu = true; mundoDano(false); }
        } else if (!e.passou && falta < -40) {
            e.passou = true;
            if (!e.bateu && !tipo.toque) { score += 10 * (1 + Math.min(combo, 20) * 0.05); addCombo(); }
        }
    });
    mu.ents = mu.ents.filter(e => vx(e.x) > -90);
}

function mundoMoedas(b) {
    const ima = temPoder('ima');
    mu.moedas.forEach(m => {
        if (mu.pegas.has(m.i)) return;
        if (ima) {
            const dx = b.x + 4 - vx(m.x) - 14, dy = b.y + 12 - (groundY - m.h - 10);
            if (Math.hypot(dx, dy) < IMA_RAIO) { m.x += gameSpeed + dx * 0.16; m.h -= dy * 0.16; }
        }
        const x = vx(m.x) + 14, y = groundY - m.h - 10;
        if (x > VW + 40 || x < -40 || !bate(b, x - 3, y - 3, 26, 26)) return;
        mu.pegas.add(m.i);
        ganharMoedas(COIN_RUN); runCoins += COIN_RUN; score += 5; coinSound(); addCombo();
        createParticles(x + 10, y + 10, '#FFD700', { count: 7, speed: 2.6, life: 22, size: 2.5 });
    });
}

/* ---------------- arena sem fim do chefão ---------------- */
function mundoArena() {
    const v = mu;
    // chão sem fim enquanto a luta durar
    if (v.fimArena < v.dist + VW * 2) {
        const u = ultimoChao();
        v.fimArena += VW * 3 + 600; u.b = v.fimArena;
    }
}
// abre um buraco na arena logo depois da borda da tela
function mundoRachar(q) {
    const v = mu, a = v.dist + Math.max(VW - dino.x, gameSpeed * 50) + 20, b = a + q * gameSpeed, novos = [];
    v.segs.forEach(s => {
        if (s.b <= a || s.a >= b) { novos.push(s); return; }
        if (s.a < a) novos.push({ ...s, b: a });
        if (s.b > b) novos.push({ ...s, a: b });
    });
    v.segs = novos;
    return a;
}

/* ---------------- vitória, estrelas e telas ---------------- */
function mundoEstrelas(m) { return Number(localStorage.getItem(K(m.estrelasKey))) || 0; }   // 3 bits, um por meta
/* Modo Difícil: tudo dele fica em chaves próprias, sem tocar nas estrelas nem no recorde normais */
const mundoChave = m => m.recordeKey + (mu.dificil ? '_dificil' : '');
const dificilAberto = m => !!m.dificil && (mundoEstrelas(m) & 1) === 1;
const dificilLer = (m, o) => Number(localStorage.getItem(K(m.estrelasKey + '_dificil_' + o))) || 0;       // 'coroa' ou 'pct'
const mundoVel = (i = mu.trecho) => mundo.trechos[i].vel * (mu.dificil ? mundo.dificil.vel : 1);
function mundoRecorde(m) {
    if (m.recorde === undefined) m.recorde = Number(localStorage.getItem(K(mundoChave(m)))) || 0;
    return m.recorde;
}
function salvarRecordeMundo(pts) { mundo.recorde = pts; localStorage.setItem(K(mundoChave(mundo)), pts); }

function mundoVencer(bonus) {
    mu.venceu = true;
    score += 300 + bonus;
    const ganhou = 1 | (mu.usouCk ? 0 : 2) | (mu.pegas.size >= mu.moedas.length * 0.8 ? 4 : 0);
    mu.novas = ganhou;
    if (mu.dificil) localStorage.setItem(K(mundo.estrelasKey + '_dificil_coroa'), 1);
    else { localStorage.setItem(K(mundo.estrelasKey), mundoEstrelas(mundo) | ganhou); localStorage.removeItem(K('ck_' + mundo.id)); }
    unlockAchievement(mundo.id);
    conferirSecreta();
    phaseSound();
    showPhaseText(mundo.icone + ' ' + mundo.vitoria.toUpperCase());
    gameOver = true;
    deathTimer = 130;
    finishScoreboard();
}

function mundoTelaFinal() {
    const el = document.getElementById('goStars');
    document.getElementById('goTitle').textContent = mu.venceu ? mundo.vitoria : mu.dificil && mundo.progresso() < 60 ? 'Fim de jogo' : 'Quase lá!';
    document.getElementById('restartBtn').textContent = mu.venceu ? 'Jogar de novo' : mu.ck > 0 ? '🚩 Do checkpoint' : 'Tentar de novo';
    el.hidden = !mu.venceu && !mu.dificil;
    if (mu.dificil) {
        // sem checkpoint, o que conta é ter ido mais longe
        const p = mu.venceu ? 100 : mundo.progresso(), antes = dificilLer(mundo, 'pct');
        if (p > antes) localStorage.setItem(K(mundo.estrelasKey + '_dificil_pct'), p);
        el.innerHTML = mu.venceu ? `<div>👑 ${mundo.dificil.meta}</div>` : `<div>💀 Você foi até ${p}%${p > antes && antes ? ' · seu melhor!' : antes > p ? ` · melhor: ${antes}%` : ''}</div>`;
        return;
    }
    el.innerHTML = mundo.estrelas.map((t, i) => `<div class="${mu.novas >> i & 1 ? '' : 'off'}">⭐ ${t}${i === 2 ? ` (${mu.pegas.size}/${mu.moedas.length})` : ''}</div>`).join('');
}

function renderMundos() {
    mapaAtualizar();
    // devolve os textos da tela final aos outros modos
    document.getElementById('goTitle').textContent = 'Fim de jogo';
    document.getElementById('restartBtn').textContent = 'Jogar de novo';
    document.getElementById('goStars').hidden = true;
}

function drawMundoBar() {
    const html = mundo.barra(Math.floor(mu.dist / mu.inicio[2] * 100)) + hudPoder();
    const bar = document.getElementById('powerupBar');
    if (mu.html !== html || !bar.firstChild) { mu.html = html; bar.innerHTML = html; }
}

/* ---------------- desenho comum ---------------- */
function desenharSegmentos() {
    mu.segs.forEach(s => {
        const x0 = vx(s.a), x1 = vx(s.b);
        if (x1 < -20 || x0 > VW + 20) return;
        if (mundo.desenharSeg && mundo.desenharSeg(s, x0, x1)) return;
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
        desenharChao(mundo.fase, s.tipo === 'chao' ? a : x0, s.tipo === 'chao' ? b : x1, y, s.tipo === 'chao' ? worldX + a : s.a, esp + 6);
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
    mu.ents.forEach(e => { if (!e.usado && vx(e.x) < VW + 700) ENTES[e.tipo].desenhar(e, vx(e.x)); });
}

ENTES.ptero = {
    // vem mais rápido que o chão, mas cruza o Dino exatamente em e.x
    caixa(e, falta) {
        e.sx = vx(e.x) + falta * 0.45;
        e.sy = groundY - 66 + Math.sin(animFrame * 0.09) * 2;
        return [e.sx + 6, e.sy, 38, 22];
    },
    desenhar(e) { if (e.sx < VW + 60) desenharPtero(e.sx, e.sy, animFrame); }
};

function desenharMoedasMundo() {
    // empresta o desenho das moedas da corrida
    coins = mu.moedas.filter(m => !mu.pegas.has(m.i) && vx(m.x) > -60 && vx(m.x) < VW + 40)
        .map(m => ({ x: vx(m.x) + 14, y: groundY - m.h - 10, w: 20, h: 20, spin: animFrame * 0.1 + m.i * 0.5 }));
    drawCoins();
    coins = [];
}

