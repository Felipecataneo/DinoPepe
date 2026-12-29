/* =========================================================================
   PARQUE PERDIDO 🚙  — fuga de jipe, em 3D
     1. O Passeio       — pôr do sol, portão do parque, gigantes na planície
     2. A Cerca Caiu    — falta luz, o T-Rex sai do cercado e corre atrás
     3. Ponte Quebrada  — ataques em dupla e o salto sobre o abismo
   O T-Rex aparece o tempo todo no retrovisor. De vez em quando ele emparelha
   com o jipe e morde as trilhas pintadas de vermelho.

   Usa o motor da Selva (selva.js): "sel" é o jogador, sel.rex o T-Rex e
   sel.obs os obstáculos. Aqui fica só o que é próprio desta fase.
   ========================================================================= */
const PARQUE_FAIXA = 2.2;
const pq = { luz: 1, larga: 0, lado: 0, vel: 0, cercado: 0, vao: 0, voo: 0, motor: 0 };

/* Filas como na Selva: 3 letras da esquerda para a direita da tela, p = bloqueio,
   t = tronco (pule), ggg = árvore tombada no alto (abaixe a cabeça), o = âmbar.
   ! = acontecimento:  !Q cerca cai   !E / !D ataque de 1 trilha pela esquerda / direita
                       !e / !d ataque de 2 trilhas   !P ponte */
const PARQUE_ROTA = [
    ['...', 'o..', '.p.', 'o.p', 'ttt', 'pop'],
    ['!Q', 'opp', 'ttt', 'pop', 'ggg', '!E', 'ppo', 'pop', 'ttt', '!D', 'opp', 'tpo', 'ggg', 'pop', '!e', 'ppo', 'ttt', 'opp'],
    ['pop', 'ggg', '!d', 'opp', 'ttt', 'ppo', '!E', 'pop', 'ggg', 'tpt', '!e', 'opp', 'ttt', '!d', '!E', '!P']
];
/* Modo Difícil: filas sorteadas (as da Selva) e ataques que miram onde o jipe está.
   !A = ele escolhe a trilha   !V = varre as três: pule */
const PARQUE_DIF = { passo: 23, folga: 80, lado: 56, mira: 38, varre: 22 };       // varre: quem pula logo que lê o aviso (até 0,45 s) escapa
const parqueRotaDif = () => { difAntes = ''; const f = difFilas; return [f(8), ['!Q', ...f(4), '!A', ...f(4), '!V', ...f(4), '!A', ...f(3)], [...f(3), '!A', ...f(3), '!V', ...f(4), '!A', '!A', ...f(4), '!V', ...f(2), '!P']]; };
// ele vem pelo lado do jipe e morde a trilha dele; de longe não alcança, então varre
function parqueAlvo(r) {
    if (r.varre || sel.faixa === -r.lado) return [-1, 0, 1];
    return sel.faixa === 0 || Math.random() < 0.5 ? [r.lado, 0] : [r.lado];
}
const parqueVelPonte = () => Math.max(0.42, mundoVel(2));
const PARQUE_FOLGA = { Q: 100, E: 80, D: 80, e: 80, d: 80, P: 70 };

function parqueMontar() {
    sel.obs = []; sel.ambar = []; sel.eventos = []; mu.moedas = [];
    let d = 60;
    const gota = (d, l, h) => { const m = { d, l, h, i: mu.moedas.length }; mu.moedas.push(m); sel.ambar.push(m); };
    (mu.dificil ? parqueRotaDif() : PARQUE_ROTA).forEach((filas, s) => {
        mu.inicio[s] = s ? d - 18 : 0;
        const passo = mu.dificil ? PARQUE_DIF.passo + s : 23 + s * 2;
        filas.forEach(f => {
            if (f[0] === '!') {
                const k = f[1], lado = 'Ee'.includes(k) ? 1 : -1, dupla = 'ed'.includes(k);
                const e = { d: d - passo + 6, k, lado, alvo: dupla ? [lado, 0] : [lado] };
                if (k === 'Q') { pq.cercado = Math.ceil((e.d + 34) / BLOCO) * BLOCO; e.d = pq.cercado - 34; }      // o T-Rex espera num fim de cerca
                if (k === 'P') { pq.vao = Math.ceil((e.d + 60) / BLOCO) * BLOCO; pq.a = pq.vao + 6; pq.b = pq.vao + 29; }   // a = beira de cá, b = beira de lá
                sel.eventos.push(e);
                // o âmbar mostra a trilha segura do ataque
                if ('EDed'.includes(k)) for (let q = 0; q < 6; q++) gota(e.d + 40 + q * 3, dupla ? -lado : 0, 0.8);
                d = e.d + (PARQUE_FOLGA[k] || PARQUE_DIF.folga); return;
            }
            if (f === 'ggg') { sel.obs.push({ t: 'g', d, l: 0, n: 3 }); for (let i = 0; i < 3; i++) gota(d - 2 + i * 2, 0, 0.35); }
            else for (let i = 0; i < 3; i++) {
                const l = 1 - i;
                if (f[i] === 'p') sel.obs.push({ t: 'p', d, l, n: 1 });
                if (f[i] === 't') { let n = 1; while (f[i + n] === 't') n++; sel.obs.push({ t: 't', d, l: l - (n - 1) / 2, n }); if (n === 3) for (let q = 0; q < 3; q++) gota(d - 2.4 + q * 2.4, 0, 1.5 + (q === 1 ? 0.35 : 0)); i += n - 1; }
                if (f[i] === 'o') for (let q = 0; q < 4; q++) gota(d - 3.6 + q * 2.4, l, 0.8);
            }
            d += passo;
        });
    });
}

function parqueReiniciar() {
    zerar3D();
    faixa3 = PARQUE_FAIXA;
    parqueMontar();
    mu.dist = mu.inicio[mu.ck];
    sel.obs = sel.obs.filter(o => o.d > mu.dist + 12);
    sel.eventos = sel.eventos.filter(e => e.d >= mu.dist);
    gameSpeed = baseGameSpeed = mundoVel();
    sel.chuva = sel.noite = mu.trecho >= 1 ? 1 : 0;
    Object.assign(pq, { luz: 1, larga: 0, lado: 0, vel: gameSpeed, voo: 0, ponte: false, motor: 1 });
    if (mu.trecho === 2) { sel.rex.est = 'atras'; sel.rex.z = -26; }
    comecar3D();
    if (mu.trecho === 0) document.getElementById('phaseText').classList.remove('show');       // o portão já mostra o nome
}

const parquePerto = l => Math.abs(l * faixa3 - sel.x) < 1.45;
function parqueTick() {
    const r = sel.rex;
    uni3.uTempo.value += 1 / 60;
    if (sel.aviso > 0) sel.aviso--;
    if (gameOver && !mu.venceu) { gameSpeed *= 0.94; mu.dist += gameSpeed; parqueRexTick(); return; }
    // velocidade com inércia: o apagão freia, a fuga acelera
    gameSpeed += (pq.vel - gameSpeed) * 0.05;
    if (pq.voo) { sel.y = 0; sel.vy = 0; }
    corpo3D();
    if (pq.voo) parqueVoo();

    if (mu.trecho < 2 && mu.dist >= mu.inicio[mu.trecho + 1]) {
        trecho3D(); pq.vel = baseGameSpeed;
    }
    if (sel.eventos.length && mu.dist >= sel.eventos[0].d) parqueEvento(sel.eventos.shift());
    // escurece antes da cerca cair; a chuva só vem depois
    const noite = clamp((mu.dist - (pq.cercado - 210)) / 130, 0, 1);
    sel.noite += (noite - sel.noite) * 0.03;
    sel.chuva += ((mu.trecho >= 1 ? 1 : 0) - sel.chuva) * 0.012;

    if (mu.trecho === 0 && mu.dist > 40) selvaDica('faixa', '⬅ ARRASTE ➡', 130);
    for (const o of sel.obs) {
        const z = o.d - mu.dist;
        if (z > 45) continue;
        if (o.t === 't' && z < 34) selvaDica('pula', '⬆ TOQUE PARA PULAR', 90);
        if (o.t === 'g' && z < 34) selvaDica('cabeca', '⬇ ABAIXE A CABEÇA', 90);
        if (z < -2 && !o.passou) { o.passou = true; if (!o.bateu) { score += 10 * (1 + Math.min(combo, 20) * 0.05); addCombo(); } }
        if (z > (o.t === 'g' ? 0.9 : 1.5) || z < -0.8 || o.bateu || mu.inv > 0) continue;
        let bate3 = false;
        for (let i = 0; i < o.n; i++) if (parquePerto(o.l - (o.n - 1) / 2 + i)) bate3 = true;
        if (!bate3 || (o.t === 't' && sel.y > 0.45) || (o.t === 'g' && sel.abaixa > 0.5)) continue;
        o.bateu = true; selvaFerir();
        if (gameOver) return;
    }
    sel.obs = sel.obs.filter(o => o.d - mu.dist > -45);
    ambar3D();

    if (sel.raio > 0) sel.raio *= 0.9;
    if (sel.chuva > 0.5 && --sel.raioT <= 0) selvaRaio(220 + Math.random() * 280);
    selvaChuvaSom(sel.chuva * 0.13);
    motorSom(pq.motor * 0.055, 0.7 + gameSpeed * 2.4 + (sel.y > 0 ? 0.35 : 0));
    parqueRexTick();
    if (gameOver) return;
    updateCombo();
    score += 0.1;
    checarDesafio();
}

function parqueEvento(e) {
    const r = sel.rex;
    if (e.k === 'Q') { rexMuda(r, 'espreita'); r.d = pq.cercado + 3; r.x = 6.3; r.z = r.d - mu.dist; r.gritou = false; return; }
    if (e.k === 'P') { rexMuda(r, 'atras'); selvaAviso('A PONTE CAIU! ACELERA!', 110); pq.vel = parqueVelPonte(); pq.ponte = true; return; }
    if (r.est !== 'atras') { r.z = -26; }
    rexMuda(r, 'lado'); r.lado = mu.dificil ? sel.faixa || sorteia([-1, 1]) : e.lado; r.alvo = e.alvo; r.varre = e.k === 'V'; rugido(false);
    selvaDica('lado', r.lado > 0 ? '⚠ ELE VEM PELA ESQUERDA!' : '⚠ ELE VEM PELA DIREITA!', 80);
}

/* ---------------- o T-Rex ----------------
   espreita → (cerca) → atras ⇄ lado → mira → bote → volta ; no fim: salto → beira */
function parqueRexTick() {
    const r = sel.rex;
    r.t++; r.fase += Math.max(gameSpeed, 0.12) * 0.36;
    if (r.grito > 0) r.grito--;
    const correndo = ['atras', 'lado', 'mira', 'bote', 'volta', 'pegou', 'salto'].includes(r.est);
    if (correndo && Math.floor(r.fase / Math.PI) !== Math.floor((r.fase - Math.max(gameSpeed, 0.12) * 0.36) / Math.PI)) {
        const p = clamp(1.15 + r.z / 34, 0.12, 1); noise({ dur: 0.16, vol: 0.2 * p, filter: 130 }); shakeMag = Math.max(shakeMag, 3 * p);
    }
    let z = r.z, x = r.x, yaw = 0, boca = 0.12, baixo = 0.1, vz = 0.05, vx = 0.06, larga = 0;

    if (r.est === 'espreita') {
        r.z = z = r.d - mu.dist; yaw = -2.0; baixo = 0;
        if (r.t === 1) { selvaAviso('ACABOU A LUZ…', 90); noise({ dur: 0.5, vol: 0.2, filter: 300, filterEnd: 60 }); }
        // os faróis falham e o jipe quase para na frente dele
        pq.luz = r.t < 70 ? (hash(Math.floor(r.t / 5)) > 0.55 ? 1 : 0.1) : 1;
        pq.vel = r.t < 40 ? 0.2 : r.t < 200 ? 0.055 : 0.34; pq.motor = r.t < 200 ? 0.4 : 1.3;
        if (r.t === 78) selvaRaio(90);
        if (r.t === 120) { selvaRaio(200); rugido(true); r.grito = 80; shakeMag = 16; }
        boca = r.t > 112 && r.t < 200 ? 1 : 0.15;
        if (r.t === 200) selvaAviso('ACELERA!', 80);
        if (r.t > 205) { x = 2.6; vx = 0.05; boca = 0.9; baixo = 0.5; }
        if (z < -7) { rexMuda(r, 'atras'); pq.vel = mundoVel(); pq.motor = 1; selvaAviso('👀 OLHE O RETROVISOR!', 110); }
    } else if (r.est === 'atras') {
        // cada coração perdido deixa ele mais perto
        z = -(8.5 + mu.vidas * 3.3) + Math.sin(r.t * 0.02) * 2; x = sel.x * 0.5; vz = 0.02; boca = r.t % 170 < 45 ? 0.9 : 0.15;
        if (r.t % 170 === 5 && r.t > 100) rugido(false);
        if (pq.ponte && mu.dist > pq.a - 1.5) { rexMuda(r, 'salto'); pq.voo = 1; parqueDecolar(); }
    } else if (r.est === 'lado') {
        const dif = mu.dificil, junto = dif ? 14 : 26;
        larga = 1; x = r.lado * 5.1; vx = 0.09; boca = 0.5; z = r.t < junto ? -12 : -1.6; vz = r.t < junto ? 0.06 : dif ? 0.075 : 0.055;
        if (r.t > (dif ? PARQUE_DIF.lado : 84)) { rexMuda(r, 'mira'); rugido(true); r.grito = 45; if (dif) r.alvo = parqueAlvo(r); if (r.alvo.length > 2) selvaAviso('⬆ ELE VAI VARRER: PULE!', 50); else if (r.alvo.length > 1) selvaDica('dupla', '⚠ DUAS TRILHAS!', 70); else selvaDica('mira', 'SAIA DA TRILHA VERMELHA!', 80); }
    } else if (r.est === 'mira') {
        larga = 1; x = r.lado * 5.1; z = -1.6; boca = clamp(r.t / 30, 0, 1); baixo = 0.35;
        if (r.t > (!mu.dificil ? 46 : r.alvo.length > 2 ? PARQUE_DIF.varre : PARQUE_DIF.mira)) { rexMuda(r, 'bote'); noise({ dur: 0.3, vol: 0.2, filter: 500, filterEnd: 1800 }); }
    } else if (r.est === 'bote') {
        const varre = r.alvo.length > 2;
        larga = 1; x = r.lado * (varre ? 3.4 - 4.4 * clamp(r.t / 22, 0, 1) : r.alvo.length > 1 ? 2.5 : 4.0); vx = 0.2; z = -2.6; boca = r.t < 13 ? 1 : 0; baixo = 1.05; yaw = -r.lado * (r.alvo.length > 1 ? 0.34 : 0.3);
        if (varre ? r.t >= 12 && r.t <= 17 && sel.y < 0.6 : r.t >= 11 && r.t <= 19 && sel.y < 1.3 && r.alvo.some(parquePerto)) selvaFerir();
        if (r.t === 14) noise({ dur: 0.09, vol: 0.28, filter: 2600 });
        if (r.t > 28 && !gameOver) { rexMuda(r, 'volta'); if (mu.inv <= 0) { score += 25; addCombo(); } }
    } else if (r.est === 'volta') {
        larga = r.t < 24 ? 1 : 0; x = r.lado * 4.8; z = -16; vz = 0.035; vx = 0.12; boca = 0.6;
        if (r.t > 60) rexMuda(r, 'atras');
    } else if (r.est === 'salto') {
        // chega à beira do abismo e não passa
        const beira = pq.a - 3.4 - mu.dist; z = Math.min(r.z + 0.02, beira); vz = 1; x = r.x * 0.97; boca = 0.8;
        if (beira <= r.z) { rexMuda(r, 'beira'); r.d = pq.a - 3.4; r.x = r.x * 0.97; }
    } else if (r.est === 'beira') {
        r.z = z = r.d - mu.dist; x = r.x; baixo = 0; boca = r.t > 20 && r.t < 110 ? 1 : 0.2;
        if (r.t === 26) { rugido(true); r.grito = 85; selvaRaio(200); shakeMag = 10; }
    } else if (r.est === 'pegou') {
        z = -4.4; x = sel.x + 1.2; baixo = 1.0; boca = deathTimer > 30 ? 1 : 0; vz = 0.09; vx = 0.1;
    }
    if (r.est !== 'espreita' && r.est !== 'beira') r.z += (z - r.z) * vz;
    if (r.est !== 'beira') r.x += (x - r.x) * vx;
    r.boca += (boca - r.boca) * 0.2; r.baixo += (baixo - r.baixo) * 0.15; r.yaw += (yaw - r.yaw) * (r.est === 'espreita' && r.t < 3 ? 1 : 0.14);
    pq.larga += (larga - pq.larga) * 0.05; pq.lado += (larga * (r.lado || 0) - pq.lado) * 0.05;
}

/* ---------------- a ponte ---------------- */
const VOO_G = 0.0046;
function parqueDecolar() {
    pq.v0 = VOO_G * 0.5 * (pq.b - pq.a + 7) / parqueVelPonte(); pq.t = 0; pq.vel = gameSpeed = parqueVelPonte(); pq.pousou = false;
    sel.camAlvo = 1; sel.faixa = 0; sel.abaixaT = 0; sel.segura = false;
    boomSound(); flash = 0.15; rugido(true); selvaAviso('SEGURA!!!', 70);
}
function parqueVoo() {
    if (!pq.pousou) {
        pq.t++; sel.y = Math.max(0, pq.v0 * pq.t - VOO_G * pq.t * pq.t / 2);
        if (pq.t > 10 && sel.y <= 0) { pq.pousou = true; pq.t = 0; landSound(1); boomSound(); shakeMag = 16; pq.vel = 0; }
        return;
    }
    sel.y = 0; gameSpeed *= 0.93; pq.t++; pq.motor = 0.5;
    if (pq.t === 150) mundoVencer(mu.vidas * 100);
}

MUNDOS.parque = {
    id: 'parque', nome: 'Parque Perdido', icone: '🚙', chamada: 'Em 3D: fuja de jipe com o T-Rex no retrovisor',
    vitoria: 'Você escapou!', reiniciar: parqueReiniciar, tick: parqueTick,
    iniciar: () => abrir3D(MUNDOS.parque), montar3D: passo => parqueCena(passo), render: () => parqueRender(),
    caiu() { sel.aviso = 0; rexMuda(sel.rex, 'pegou'); sel.rex.z = Math.max(sel.rex.z, -13); sel.camAlvo = 1; pq.voo = 0; if (mu.trecho === 0) { sel.rex.est = 'fora'; sel.camAlvo = 0; } else rugido(true); },
    trechos: [{ nome: 'O Passeio', vel: 0.27 }, { nome: 'A Cerca Caiu', vel: 0.31 }, { nome: 'Ponte Quebrada', vel: 0.335 }],
    estrelas: ['Saltar a ponte', 'Não usar checkpoint', 'Pegar 80% do âmbar'],
    recordeKey: 'recorde_parque', estrelasKey: 'parque_estrelas',
    dificil: { vel: 1.35, meta: 'Saltar a ponte com 1 coração', chamada: '1 coração, sem checkpoint, sem poderes. A estrada muda e o T-Rex morde onde você está' },
    progresso: () => clamp(Math.floor(mu.dist / (pq.vao + BLOCO) * 100), 0, 99),
    barra() {
        const r = sel.rex, p = clamp(Math.floor(mu.dist / (pq.vao + BLOCO) * 100), 0, 100);
        const perto = r.est === 'atras' ? ` 🦖 ${Math.max(1, Math.round(-r.z - 4))}m` : '';
        return `${coracoes()}<span class="active-powerup">🚙 ${p}%${perto}</span>`;
    }
};
