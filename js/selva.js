/* =========================================================================
   SELVA REAL 🌿  — a fase em 3D de verdade (Three.js, só carregada aqui)
     1. Trilha na Mata — manhã de neblina, entre as pernas dos gigantes
     2. Tempestade     — o T-Rex acha o Dino, a câmera vira e ele caça; ele volta no meio
     3. O Rio          — o Espinossauro: as regras dele estão em rio.js
   Três trilhas: arraste para os lados para trocar, toque para pular, arraste
   para baixo para deslizar. São 3 corações; cada checkpoint devolve um.

   Reaproveita de mundos.js os checkpoints, as estrelas e a tela final (objeto
   "mu"); a lógica anda nos mesmos passos fixos de 1/60s do resto do jogo.
   Eixos: z = para a frente, x = lado. O Dino fica em z=0 e a mata passa por ele.
   ========================================================================= */
let faixa3 = 1.7;               // largura da trilha em metros (o Parque usa outra)
const SELVA_VIDAS = 3, SELVA_G = 0.0086, SELVA_PULO = 0.163, BLOCO = 35, N_BLOCOS = 4;
const sel = {
    pronto: false, carregando: false, faixa: 0, x: 0, y: 0, vy: 0, abaixa: 0, abaixaT: 0, segura: false, fase: 0, tropeco: 0,
    obs: [], ambar: [], cam: 0, camAlvo: 0, chuva: 0, noite: 0, raio: 0, raioT: 200, rex: null, fila: null, eventos: [], total: 0, esticou: 0, aviso: 0
};
const selvaEl = document.getElementById('selva');
const T3 = {};          // cena, câmera, renderizador, peças
const uni3 = { uMolhado: { value: 0 }, uTempo: { value: 0 }, uRolo: { value: 0 } };

/* ---------------- percurso ----------------
   Cada fila tem 3 letras, da esquerda para a direita de quem corre:
   p = pedra (troque de trilha), t = tronco (pule), o = âmbar, . = livre.
   "ggg" = tronco caído no alto (deslize). O número é a distância até a próxima. */
const SELVA_ROTA = [
    ['o..', '.p.', 'ttt', 'o.p', 'ggg', 'p.o', 'ttt', 'pop'],
    ['!0', 'opp', 'ttt', 'pop', 'ggg', 'ppo', 'ttt', 'opp', 'tpt', 'ggg', 'pop', 'ppo', 'ttt',
     '!1', 'pop', 'ggg', 'opp', 'ttt', 'ppo', 'tpo', 'ggg', 'opp', 'ttt', 'pop', 'ggg', 'ppo', 'ttt'],
    ['o.p', 'ttt', 'pop', 'ggg', 'ppo', '!E', 'opp', 'ttt', 'pop', 'ggg', 'ppo', '!E', 'ttt', 'pop', 'opp', 'ttt', 'ppo', '!E']
];
/* Caçadas: a câmera vira e o T-Rex morde trilhas (-1, 0, 1); 'baixo' varre tudo: pule.
   "!0" e "!1" na rota chamam as duas. "!E" é a emboscada do Espinossauro (rio.js).
   A primeira vem cedo (~15 s) para que ninguém termine uma partida sem ver o T-Rex. */
const SELVA_CACADAS = [
    [[0], [-1], [0, 1], 'baixo'],
    [[1], [-1, 0], 'baixo', [0], [-1, 1]]
];
/* ---------------- Modo Difícil ----------------
   Uma vida, sem checkpoint e com a rota sorteada a cada partida: decorar não adianta.
   Todas as filas têm saída a partir de qualquer trilha, então nenhum sorteio é impossível.
   Nas caçadas o T-Rex mira onde o Dino está: 1 = a trilha dele, 2 = a dele e outra. */
const DIF_FILAS = ['ttt', 'ttt', 'ggg', 'ggg', 'opp', 'pop', 'ppo', 'opp', 'pop', 'ppo', 'ptp', 'ptt', 'ttp', 'tpt'];
const DIF_CACADAS = [[1, 1, 2, 'baixo', 2, 1], [2, 'baixo', 1, 2, 'baixo', 2, 2]], DIF_PASSO = 15.5;
const vidasMax = () => mu.dificil ? 1 : SELVA_VIDAS;
let difAntes = '';
// n filas ao acaso, nunca duas iguais seguidas
const difFilas = n => Array.from({ length: n }, () => { let f; do f = sorteia(DIF_FILAS); while (f === difAntes); return difAntes = f; });
function difRota() {
    difAntes = '';
    return [difFilas(8), ['!0', ...difFilas(13), '!1', ...difFilas(14)], [...difFilas(5), '!E', ...difFilas(6), '!E', ...difFilas(6), '!E']];
}
/* Trecho novo nas fases 3D: no Normal é checkpoint e devolve um coração; no Difícil só muda o nome */
function trecho3D() {
    mu.trecho++; baseGameSpeed = mundoVel();
    showPhaseText((mu.dificil ? '👑 ' : '🚩 ') + mundo.trechos[mu.trecho].nome);
    if (mu.dificil) return;
    mu.ck = mu.trecho; mu.vidas = Math.min(SELVA_VIDAS, mu.vidas + 1); toast('🚩 Checkpoint!  +1 ❤️');
}
function coracoes(max = vidasMax()) { const v = Math.max(0, mu.vidas); return `<span class="active-powerup">${'❤️'.repeat(v)}${'🖤'.repeat(max - v)}</span>`; }
function difAlvo(a) {
    if (a === 'baixo') return a;
    const outras = [-1, 0, 1].filter(l => l !== sel.faixa);
    return a === 1 ? [sel.faixa] : [sel.faixa, outras[Math.floor(Math.random() * 2)]].sort((p, q) => p - q);
}
function selvaMontar() {
    sel.obs = []; sel.ambar = []; sel.eventos = []; mu.moedas = [];
    let d = 34;
    const gota = (d, l, h) => { const m = { d, l, h, i: mu.moedas.length }; mu.moedas.push(m); sel.ambar.push(m); };
    (mu.dificil ? difRota() : SELVA_ROTA).forEach((filas, s) => {
        mu.inicio[s] = s ? d - 14 : 0;
        const passo = mu.dificil ? DIF_PASSO : s ? 17 : 18.5;
        filas.forEach(f => {
            if (f[0] === '!') { const e = d - passo + 5; if (f === '!0') mu.inicio[1] = e; sel.eventos.push({ d: e, n: f[1] === 'E' ? 'E' : Number(f[1]) }); d = e + 48; return; }
            if (f === 'ggg') { sel.obs.push({ t: 'g', d, l: 0, n: 3 }); for (let i = 0; i < 3; i++) gota(d - 2 + i * 2, 0, 0.35); }
            else for (let i = 0; i < 3; i++) {
                const l = 1 - i;             // a 1ª letra é a esquerda da tela (+x)
                if (f[i] === 'p') sel.obs.push({ t: 'p', d, l, n: 1 });
                if (f[i] === 't') { let n = 1; while (f[i + n] === 't') n++; sel.obs.push({ t: 't', d, l: l - (n - 1) / 2, n }); if (n === 3) for (let q = 0; q < 3; q++) gota(d - 1.8 + q * 1.8, 0, 1.5 + (q === 1 ? 0.35 : 0)); i += n - 1; }
                if (f[i] === 'o') for (let q = 0; q < 4; q++) gota(d - 3 + q * 2, l, 0.75);
            }
            d += passo;
        });
    });
}

/* ---------------- começo ---------------- */
function iniciarSelva() { return abrir3D(MUNDOS.selva); }
// abre qualquer mundo em 3D: carrega a Three.js e a mata uma vez, e o que for próprio dele em "montar3D"
async function abrir3D(m) {
    if (sel.carregando) return;
    unlockAudio();
    if (!m.semSensor && !cp.ligado && typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') DeviceOrientationEvent.requestPermission().catch(() => {});
    sel.carregando = true;
    const tela = document.getElementById('selvaLoad'), barra = document.getElementById('selvaPct');
    tela.querySelector('b').textContent = m.icone + ' ' + m.nome;
    tela.style.display = 'flex';
    const passo = async p => { barra.style.width = p + '%'; await new Promise(r => setTimeout(r, 30)); };
    try {
        await passo(5);
        if (!window.THREE) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/lib/three.js'; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('sem internet')); }; document.head.appendChild(s); });
        await passo(25);
        if (!sel.pronto) await selvaCena(passo);
        if (vestirRaptor() || !T3.raptor) { if (T3.raptor) { T3.cena.remove(T3.raptor.mesh); T3.raptor.mesh.geometry.dispose(); } T3.raptor = criarBicho('raptor', uni3); T3.cena.add(T3.raptor.mesh); }
        selvaChapeu();
        if (m.montar3D) await m.montar3D(passo);
        await passo(92);
        if (T3.rio) T3.rio.grupo.visible = m.id === 'selva';
        mundo = m;
        gameMode = 'real'; sessionMode = 'mundo';
        ckAbrir();
        selvaMostrar(true);
        mundo.reiniciar();
        gamePaused = true;
        // a Three.js monta as sombras antes de contar as luzes: sem este primeiro desenho sem sombra, ela prepara versões erradas e recompila no meio da corrida
        T3.gl.shadowMap.autoUpdate = false; mundo.render(); T3.gl.shadowMap.autoUpdate = T3.sombra;
        mundo.render(); aquecer3D(); mundo.render(); await passo(100); gamePaused = false;
    } catch (e) {
        console.error(e);
        selvaMostrar(false);
        if (gameMode === 'real') goMenu();
        toast(e.message === 'sem internet' ? 'A primeira vez desta fase precisa de internet' : 'Este aparelho não conseguiu abrir o 3D');
    }
    tela.style.display = 'none';
    sel.carregando = false;
}
function selvaMostrar(v) { selvaEl.style.display = v ? 'block' : 'none'; ['parque', 'neve', 'centro', 'ceu'].forEach(c => selvaEl.classList.toggle(c, v && mundo.id === c)); document.body.classList.toggle('em3d', v); if (!v) { selvaSilencio(); corpoFechar(); } }
function selvaSilencio() { selvaChuvaSom(0); motorSom(0); }

// o que toda fase 3D zera ao começar ou voltar do checkpoint
function zerar3D() {
    if (mu.venceu) { mu.ck = 0; mu.venceu = false; }
    if (mu.ck === 0) { mu.usouCk = false; mu.pegas = new Set(); } else mu.usouCk = true;
    gameOver = false; gameStarted = true; gamePaused = false;
    obstacles = []; coins = []; powerups = []; particles = []; ambient = []; floatingTexts = [];
    activePowerups = { shield: 0, magnet: 0, slowmo: 0, dash: 0 };
    score = 0; combo = 0; comboTimer = 0; runCoins = 0; runMaxCombo = 0; runKills = 0;
    shakeMag = 0; flash = 0; hitStop = 0; deathTimer = 0;
    mu.chefe = null; mu.trex = null; mu.tiros = []; mu.segs = []; mu.ents = [];
    mu.trecho = mu.ck; mu.vidas = vidasMax(); mu.inv = 0; mu.fim = false; mu.novas = 0;
    resize();
    Object.assign(sel, { faixa: 0, x: 0, y: 0, vy: 0, abaixa: 0, abaixaT: 0, segura: false, fase: 0, tropeco: 0, duplo: false, meteoro: false, pedido: 0, cam: 0, camAlvo: 0, aviso: 0, raio: 0, raioT: 220, fila: null, total: 0, esticou: 0, ensinou: sel.ensinou || {} });
    sel.rex = { est: 'fora', ritmo: 0, t: 0, x: 0, z: -14, boca: 0, yaw: 0, baixo: 0, fase: 0, alvo: [], bote: 0, grito: 0 };
}
function comecar3D() {
    poderesReiniciar();
    showPlayUI();
    document.getElementById('duckBtn').style.display = 'flex';
    roarBtn.style.display = 'none';
    setMusicMood('selva');
    if (soundEnabled) bgMusic.play().catch(() => {});
    showPhaseText((mu.dificil ? '👑' : mu.trecho === 0 ? mundo.icone : '🚩') + ' ' + mundo.trechos[mu.trecho].nome);
}
function selvaReiniciar() {
    zerar3D();
    faixa3 = 1.7;
    selvaMontar();
    mu.dist = mu.inicio[mu.ck];
    sel.obs = sel.obs.filter(o => o.d > mu.dist + 8);
    sel.eventos = sel.eventos.filter(e => e.d >= mu.dist);
    gameSpeed = baseGameSpeed = mundoVel();
    sel.chuva = sel.noite = mu.trecho >= 1 ? 1 : 0;
    sel.esp = espNovo(); sel.rio = mu.trecho === 2 ? -1e9 : 1e9;
    if (mu.trecho === 2) rioComecar();
    comecar3D();
    if (mu.trecho === 0) selvaDica('faixa', '⬅ ARRASTE ➡', 170);
}
function selvaDica(chave, texto, dur) {
    if (sel.ensinou[chave]) return;
    sel.ensinou[chave] = true; selvaAviso(texto, dur);
}
function selvaAviso(texto, dur = 80) { document.getElementById('selvaAviso').textContent = texto; sel.aviso = dur; }

/* ---------------- controles ---------------- */
// correndo para +z, a direita da tela é -x; de frente para o Dino, inverte
function selvaLado(dir) {
    if (gameOver || gamePaused || !gameStarted) return;
    const f = clamp(sel.faixa + dir * (sel.camAlvo ? 1 : -1), -1, 1);
    if (f !== sel.faixa) { sel.faixa = f; noise({ dur: 0.12, vol: 0.06, filter: 900 }); }
}
function selvaPular() {
    if (gameOver) return;
    if (sel.y > 0) {
        if (!sel.duplo && temPoder('triplo')) { sel.duplo = true; sel.vy = SELVA_PULO * 0.85; sel.meteoro = false; dblJumpSound(); }
        else sel.pedido = 9;
        return;
    }
    sel.vy = SELVA_PULO; sel.abaixaT = 0; sel.segura = false;
    noise({ dur: 0.16, vol: 0.1, filter: 700, filterEnd: 1800 });
}
function selvaAbaixar(segura) {
    sel.segura = segura; sel.abaixaT = 40;
    if (sel.y > 0) {
        sel.vy = Math.min(sel.vy, -0.16);
        if (sel.y > 0.35 && temPoder('meteoro')) { sel.meteoro = true; sel.vy = -0.26; dashSound(); }
    }
    noise({ dur: 0.25, vol: 0.08, filter: 500 });
}

/* ---------------- passo de jogo ---------------- */
const pertoF = l => Math.abs(l * faixa3 - sel.x) < 1.0;
// avanço, troca de trilha, pulo e agachada: comum às fases 3D
function corpo3D() {
    mu.dist += gameSpeed;
    sel.fase += gameSpeed * 1.02;
    if (mu.inv > 0) mu.inv--;
    cascaTick();
    if (sel.tropeco > 0) sel.tropeco--;

    // corpo
    sel.x += clamp(sel.faixa * faixa3 - sel.x, -faixa3 * 0.088, faixa3 * 0.088);
    if (sel.y > 0 || sel.vy > 0) {
        sel.y += sel.vy; sel.vy -= SELVA_G * (sel.vy < 0 && !sel.meteoro && temPoder('planar') ? 0.45 : 1);
        if (sel.y <= 0) { sel.y = 0; sel.vy = 0; sel.duplo = false; if (sel.meteoro) selvaImpacto(); landSound(0.5); shakeMag = Math.max(shakeMag, 1.5); if (sel.pedido > 0) selvaPular(); }
    }
    if (sel.pedido > 0) sel.pedido--;
    if (sel.abaixaT > 0) sel.abaixaT--;
    const quer = (sel.abaixaT > 0 || sel.segura) && sel.y <= 0.1 ? 1 : 0;
    sel.abaixa += (quer - sel.abaixa) * 0.28;
}
function ambar3D() {
    const ima = temPoder('ima');
    for (const m of sel.ambar) {
        const z = m.d - mu.dist;
        if (ima && z < 7 && z > -0.8) { m.l += (sel.x / faixa3 - m.l) * 0.2; m.h += (sel.y + 0.8 - m.h) * 0.2; }
        if (mu.pegas.has(m.i) || Math.abs(z) > 0.8 || !pertoF(m.l)) continue;
        if (Math.abs(m.h - sel.y - (sel.abaixa > 0.5 ? 0.45 : 0.8)) > 0.85) continue;
        mu.pegas.add(m.i);
        ganharMoedas(COIN_RUN); runCoins += COIN_RUN; score += 5; coinSound(); addCombo();
    }
}
function selvaTick() {
    const r = sel.rex;
    uni3.uTempo.value += 1 / 60;
    if (sel.aviso > 0) sel.aviso--;
    if (gameOver && !mu.venceu) { selvaRexTick(); rioTick(); return; }
    corpo3D();

    // trecho = checkpoint
    if (mu.trecho < 2 && mu.dist >= mu.inicio[mu.trecho + 1]) {
        trecho3D(); gameSpeed = baseGameSpeed;
        if (mu.trecho === 2) rioComecar();
    }
    if (sel.eventos.length && mu.dist >= sel.eventos[0].d) { const n = sel.eventos.shift().n; if (n === 'E') rioEmboscada(); else selvaCacada(n); }
    if (selvaSegura()) selvaEsticar();
    // a margem começa num bloco inteiro, marcado antes de aparecer na neblina
    else if (sel.rio > 1e8 && sel.eventos.length && sel.eventos[0].n === 'E') sel.rio = Math.max(Math.floor(mu.inicio[2] / BLOCO), Math.ceil((mu.dist + 100) / BLOCO)) * BLOCO;
    const clima = mu.trecho >= 1 ? 1 : 0;
    sel.chuva += (clima - sel.chuva) * 0.014; sel.noite += (clima - sel.noite) * 0.014;

    // obstáculos
    for (const o of sel.obs) {
        const z = o.d - mu.dist;
        if (z > 40) continue;
        if (o.t === 't' && z < 26) selvaDica('pula', '⬆ TOQUE PARA PULAR', 90);
        if (o.t === 'g' && z < 26) selvaDica('desce', '⬇ ARRASTE PARA BAIXO', 90);
        if (z < -1.2 && !o.passou) { o.passou = true; if (!o.bateu) { score += 10 * (1 + Math.min(combo, 20) * 0.05); addCombo(); } }
        if (Math.abs(z) > 0.6 || o.bateu || mu.inv > 0) continue;
        let bate3 = false;
        for (let i = 0; i < o.n; i++) if (pertoF(o.l - (o.n - 1) / 2 + i)) bate3 = true;
        if (!bate3) continue;
        if (o.t === 't' && sel.y > 0.42) continue;
        if (o.t === 'g' && sel.abaixa > 0.5) continue;
        o.bateu = true; selvaFerir();
        if (gameOver) return;
    }
    sel.obs = sel.obs.filter(o => o.d - mu.dist > -45);

    ambar3D();

    // passos na lama e trovões
    if (sel.y <= 0 && Math.floor(sel.fase / Math.PI) !== Math.floor((sel.fase - gameSpeed * 1.02) / Math.PI)) noise({ dur: 0.07, vol: 0.05 + sel.chuva * 0.03, filter: 260 + sel.chuva * 900 });
    if (sel.raio > 0) sel.raio *= 0.9;
    if (sel.noite > 0.6 && --sel.raioT <= 0) selvaRaio(200 + Math.random() * 260);
    selvaChuvaSom(sel.chuva * 0.16);
    selvaRexTick(); rioTick();
    if (gameOver) return;
    updateCombo();
    score += 0.1;
    checarDesafio();
}
// meteoro: racha as pedras e troncos logo à frente, em todas as trilhas
function selvaImpacto() {
    sel.meteoro = false; boomSound(); shakeMag = 14; flash = Math.max(flash, 0.2);
    const n = sel.obs.length;
    sel.obs = sel.obs.filter(o => o.t === 'g' || o.d - mu.dist < -1.2 || o.d - mu.dist > 9);
    for (let i = sel.obs.length; i < n; i++) { score += 25; addCombo(); }
    if (sel.obs.length < n) { killSound(); selvaAviso('☄️ QUEBROU!', 40); }
}
function selvaRaio(prox) {
    sel.raio = 1; sel.raioT = prox;
    noise({ dur: 1.9, vol: 0.3, filter: 900, filterEnd: 90, delay: 0.25 });
}
function selvaFerir() {
    if (mu.inv > 0 || mu.venceu || gameOver) return;
    mu.inv = MUNDO_INV;
    if (cascaSegura()) return;
    combo = 0; mu.vidas--; sel.tropeco = 34;
    hitSound(); shakeMag = 11; hitStop = 5; flash = 0.35;
    if (mu.vidas <= 0) {
        endGame();
        if (mundo.caiu && mundo.caiu() !== false) return;
        // tropeçou de vez na tempestade: ele alcança
        const r = sel.rex;
        if (mu.trecho > 0 && r.est.startsWith('fora')) { rexMuda(r, 'pegou'); r.z = -13; r.x = sel.x; sel.camAlvo = 1; rugido(true); }
    }
}

/* ---------------- o T-Rex ---------------- */
function selvaCacada(n) {
    Object.assign(sel.rex, { est: 'surge', t: 0, x: 0, z: -22, fase: 0, ritmo: mu.dificil ? [4, 9][n] : [0, 2][n] });
    sel.camAlvo = 1; sel.faixa = 0;
    sel.fila = (mu.dificil ? DIF_CACADAS : SELVA_CACADAS)[n].slice(); sel.total = sel.fila.length;
}
// enquanto dura uma caçada do meio, o que vem pela frente espera (a câmera não vê)
function selvaSegura() { return rioAtaca() || ['surge', 'corre', 'mira', 'bote'].includes(sel.rex.est); }
function selvaEsticar() {
    const longe = o => { if (o.d - mu.dist > 12) o.d += gameSpeed; };
    sel.obs.forEach(longe); sel.ambar.forEach(longe); sel.eventos.forEach(longe);
    mu.inicio[2] += gameSpeed; sel.esticou += gameSpeed;
}
function rexMuda(r, e) { r.est = e; r.t = 0; }
function selvaRexTick() {
    const r = sel.rex;
    r.t++; r.fase += gameSpeed * 0.42;
    if (r.grito > 0) r.grito--;
    let boca = 0.12, z = r.z, x = r.x, yaw = 0, baixo = 0;
    const cacando = !['fora', 'espreita'].includes(r.est);
    if (cacando && Math.floor(r.fase / Math.PI) !== Math.floor((r.fase - gameSpeed * 0.42) / Math.PI)) { noise({ dur: 0.16, vol: 0.2, filter: 130 }); shakeMag = Math.max(shakeMag, 3); }

    if (r.est === 'fora') {
        // no meio da tempestade ele aparece parado ao lado da trilha, num clarão
        const alvo = sel.eventos.length && sel.eventos[0].n >= 0 ? sel.eventos[0].d - 48 : 0;
        if (alvo && mu.trecho === 1 && mu.dist > alvo - 60 && mu.dist < alvo - 50) { rexMuda(r, 'espreita'); r.d = alvo; }
    } else if (r.est === 'espreita') {
        r.z = z = r.d - mu.dist; r.x = x = -8.2;
        yaw = 2.15; boca = z < 30 ? 1 : 0.1;
        if (r.t === 45 || (z < 27 && !r.gritou)) { selvaRaio(150); if (z < 27) { r.gritou = true; r.grito = 80; rugido(true); shakeMag = 9; } }
        if (z < -30) rexMuda(r, 'fora');
    } else if (r.est === 'surge') {
        z = -9.6; boca = r.t > 50 && r.t < 140 ? 1 : 0.2;
        if (r.t === 20) selvaRaio(120);
        if (r.t === 55) { rugido(true); r.grito = 80; shakeMag = 14; selvaAviso('ELE TE ACHOU!', 80); }
        if (r.t > 190) rexMuda(r, 'corre');
    } else if (r.est === 'corre') {
        z = -9.4; x = sel.x * 0.4;
        if (r.t > 30 - r.ritmo) {
            if (!sel.fila.length) { rexMuda(r, 'desiste'); return; }
            r.ritmo = Math.min(mu.dificil ? 15 : 12, r.ritmo + 1);
            r.alvo = sel.fila.shift(); if (mu.dificil) r.alvo = difAlvo(r.alvo); rexMuda(r, 'mira'); rugido(false);
            if (r.alvo === 'baixo') selvaDica('varre', '⬆ ELE VAI VARRER: PULE!', 80); else selvaDica('mira', 'SAIA DA TRILHA VERMELHA!', 90);
        }
    } else if (r.est === 'mira' || r.est === 'bote') {
        const varre = r.alvo === 'baixo', meio = varre ? 0 : r.alvo.reduce((a, b) => a + b, 0) / r.alvo.length * faixa3;
        const morde = r.est === 'bote', dupla = !varre && r.alvo.length > 1;
        // mordida dupla e varredura passam a cabeça de um lado ao outro
        const lado = varre ? Math.cos(clamp(r.t / 30, 0, 1) * Math.PI) * 1.7 : dupla ? (r.alvo[0] + (r.alvo[1] - r.alvo[0]) * clamp(r.t / 14, 0, 1)) * faixa3 : meio;
        x = morde ? lado : varre ? 1.7 : dupla ? r.alvo[0] * faixa3 : meio;
        z = morde ? -5.0 : -7.8; baixo = varre ? 1.25 : morde ? 0.85 : 0.3; boca = morde ? (r.t < 11 ? 1 : 0) : clamp(r.t / 30, 0, 1);
        if (!morde && r.t > 58 - r.ritmo) { rexMuda(r, 'bote'); noise({ dur: 0.3, vol: 0.2, filter: 500, filterEnd: 1800 }); }
        if (morde) {
            if (varre ? r.t >= 14 && r.t <= 19 && sel.y < 0.45 : r.t >= 9 && r.t <= 17 && r.alvo.some(pertoF)) selvaFerir();
            if (r.t === 12) noise({ dur: 0.09, vol: 0.28, filter: 2600 });
            if (r.t > (varre ? 30 : 24)) { rexMuda(r, 'corre'); if (mu.inv <= 0) { score += 15; addCombo(); } }
        }
    } else if (r.est === 'desiste') {
        // perde o fôlego e some na chuva; a câmera volta para a trilha
        z = -26; boca = r.t < 60 ? 0.9 : 0.2;
        if (r.t === 1) { sel.camAlvo = 0; rugido(true); r.grito = 80; selvaAviso('CORRE! ELE VAI VOLTAR!', 90); }
        if (r.t > 90) rexMuda(r, 'fora');
    }
    if (gameOver && !mu.venceu && cacando) { z = -5.2; x = sel.x; baixo = 1.1; boca = deathTimer > 34 ? 1 : 0; }
    const vel = r.est === 'bote' || r.est === 'mira' ? 0.2 : 0.05;
    if (r.est !== 'espreita') { r.z += (z - r.z) * (r.est === 'bote' ? 0.24 : 0.06); r.x += (x - r.x) * vel; }
    r.boca += (boca - r.boca) * 0.2; r.baixo += (baixo - r.baixo) * 0.15; r.yaw = yaw;
}

/* ---------------- sons contínuos ---------------- */
let chuvaNo = null;
function selvaChuvaSom(v) {
    if (!soundEnabled || gamePaused) v = 0;
    if (!chuvaNo) {
        if (v < 0.01) return;
        const ac = getAudio(); if (!ac) return;
        const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
        s.buffer = getNoise(ac); s.loop = true; f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.4; g.gain.value = 0;
        s.connect(f); f.connect(g); g.connect(masterGain); s.start(); chuvaNo = { g, ac, v: 0 };
    }
    if (Math.abs(chuvaNo.v - v) > 0.004 || (v === 0 && chuvaNo.v)) { chuvaNo.v = v; chuvaNo.g.gain.setTargetAtTime(v, chuvaNo.ac.currentTime, 0.15); }
}

// ronco do motor do jipe (Parque Perdido)
let motorNo = null;
function motorSom(v, giro = 1) {
    if (!soundEnabled || gamePaused) v = 0;
    if (!motorNo) {
        if (v < 0.01) return;
        const ac = getAudio(); if (!ac) return;
        const a = ac.createOscillator(), b = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
        a.type = 'sawtooth'; b.type = 'square'; f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = 0;
        a.connect(f); b.connect(f); f.connect(g); g.connect(masterGain); a.start(); b.start(); motorNo = { a, b, g, ac, v: 0, giro: 0 };
    }
    const t = motorNo.ac.currentTime;
    if (Math.abs(motorNo.v - v) > 0.004 || (v === 0 && motorNo.v)) { motorNo.v = v; motorNo.g.gain.setTargetAtTime(v, t, 0.12); }
    if (v && Math.abs(motorNo.giro - giro) > 0.02) { motorNo.giro = giro; motorNo.a.frequency.setTargetAtTime(46 * giro, t, 0.1); motorNo.b.frequency.setTargetAtTime(23.4 * giro, t, 0.1); }
}

MUNDOS.selva = {
    id: 'selva', nome: 'Selva Real', icone: '🌿', chamada: 'Em 3D: fuja do T-Rex e vença o Espinossauro',
    vitoria: 'Você sobreviveu!', iniciar: iniciarSelva, montar3D: passo => rioCena(passo), reiniciar: selvaReiniciar, tick: () => selvaTick(), render: () => selvaRender(),
    trechos: [{ nome: 'Trilha na Mata', vel: 0.195 }, { nome: 'Tempestade', vel: 0.22 }, { nome: 'O Rio', vel: 0.225 }],
    estrelas: ['Derrubar o Espinossauro', 'Não usar checkpoint', 'Pegar 80% do âmbar'],
    caiu: () => mu.trecho === 2 ? rioCaiu() : false,
    recordeKey: 'recorde_selva', estrelasKey: 'selva_estrelas',
    dificil: { vel: 1.35, meta: 'Vencer com 1 coração', chamada: '1 coração, sem checkpoint, sem poderes. A mata muda a cada partida' },
    // o rio vale os últimos 30%: 10 por batida do Espinossauro
    progresso: () => mu.trecho === 2 ? 70 + sel.esp.golpes * 10 : clamp(Math.floor((mu.dist - sel.esticou) / (mu.inicio[2] - sel.esticou) * 70), 0, 69),
    barra() {
        const p = Math.floor((mu.dist - sel.esticou) / (mu.inicio[2] - sel.esticou) * 100), caca = sel.camAlvo;
        return `${coracoes()}<span class="active-powerup">${mu.trecho === 2 ? '🌳 ' + '●'.repeat(sel.esp.golpes) + '○'.repeat(ESP_GOLPES - sel.esp.golpes) : caca && sel.fila ? '🦖 ' + (sel.total - sel.fila.length) + '/' + sel.total : '🌿 ' + Math.max(0, p) + '%'}</span>`;
    }
};
