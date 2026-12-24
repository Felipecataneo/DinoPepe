/* =========================================================================
   CORPO 📷 — jogar com o corpo, pela câmera
   A câmera filma, o "corpo.worker.js" acha ombros, punhos e quadril, e aqui
   isso vira comando: inclinar, agachar, pular e levantar os braços.
   Só a parte de cima do corpo é necessária, então dá para jogar a ~1 m.

   A imagem não sai do aparelho: não é gravada nem enviada, e o detector tem a
   rede bloqueada (ver corpo.worker.js).
   ========================================================================= */
const cp = {
    ligado: false, pronto: false, erro: '', video: null, fluxo: null, w: null, ocupado: false, sessao: 0,
    base: null, amostras: [], dica: '', seguido: 0,         // calibração
    usa: false, espera: '', conta: 0, perdido: false,       // a partida: joga com o corpo? o que falta para começar? saiu da imagem?
    lado: 0,                                                // trilha pedida (corpoTrilha): -1 esquerda da tela, 0 meio, 1 direita
    visto: 0, pts: null, asp: 0.75, dir: 0, agacha: false, bracos: false, bracosT: 0, pulo: 0, puloT: 0, fundo: 0, sobeT: 0, dy: 0, armado: true, ms: 0, trava: null
};
const corpoEl = document.getElementById('corpo'), corpoTela = document.getElementById('corpoTela'), corpoCv = document.getElementById('corpoPontos');

/* ---------------- liga e desliga ---------------- */
async function corpoAbrir() {
    corpoFechar();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof Worker === 'undefined') throw new Error('sem camera');
    const s = cp.sessao, fluxo = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } });
    // saiu da tela enquanto o aparelho pedia permissão: solta a câmera na hora
    if (s !== cp.sessao) { fluxo.getTracks().forEach(t => t.stop()); throw new Error('cancelado'); }
    const v = cp.video = document.getElementById('corpoVideo');
    Object.assign(cp, { fluxo, ligado: true, pronto: false, erro: '', ocupado: false, base: null, amostras: [], pts: null, visto: performance.now(), dir: 0, agacha: false, bracos: false, bracosT: 0, pulo: 0, armado: true, ms: 0 });
    v.srcObject = fluxo; v.play().catch(() => {});
    fluxo.getVideoTracks()[0].addEventListener('ended', () => { if (s === cp.sessao) corpoCaiu('A câmera foi desligada'); });
    const w = cp.w = new Worker('js/corpo.worker.js');
    w.onmessage = e => { if (w === cp.w) corpoResposta(e.data); };
    w.onerror = () => { if (w === cp.w) corpoCaiu('A câmera não funcionou neste aparelho'); };
    w.postMessage({ abrir: true });
    corpoEl.style.display = 'block';
    corpoAcordada();
    corpoOlhar(s);
}
function corpoFechar() {
    cp.sessao++;
    if (cp.fluxo) cp.fluxo.getTracks().forEach(t => t.stop());
    if (cp.w) cp.w.terminate();
    if (cp.video) cp.video.srcObject = null;
    if (cp.trava) cp.trava.release().catch(() => {});
    Object.assign(cp, { ligado: false, pronto: false, fluxo: null, w: null, trava: null, base: null, pts: null, dir: 0, agacha: false, bracos: false, pulo: 0, usa: false, espera: '', perdido: false, lado: 0 });
    corpoEl.classList.remove('grande'); document.getElementById('corpoDica').textContent = '';
    corpoEl.style.display = 'none'; document.body.classList.remove('comCorpo');
}
// a câmera falhou no meio: o jogo continua no toque
function corpoCaiu(motivo) { if (!cp.ligado) return; corpoFechar(); toast(motivo + '. Continue com o dedo'); if (gameMode === 'real') document.getElementById('duckBtn').style.display = 'flex'; }
// longe da tela ninguém toca nela: sem isto o celular apaga no meio da descida
function corpoAcordada() {
    if (!navigator.wakeLock || document.hidden) return;
    const s = cp.sessao;
    navigator.wakeLock.request('screen').then(t => { if (s === cp.sessao) cp.trava = t; else t.release(); }).catch(() => {});
}
document.addEventListener('visibilitychange', () => { if (cp.ligado && !document.hidden) { cp.video.play().catch(() => {}); corpoAcordada(); } });

/* ---------------- quadros da câmera ---------------- */
let corpoMini = null;
async function corpoQuadro(v, k) {
    const w = Math.round(v.videoWidth * k), h = Math.round(v.videoHeight * k);
    if (!cp.semBitmap) try { return await createImageBitmap(v, { resizeWidth: w, resizeHeight: h }); } catch (e) { cp.semBitmap = true; }
    if (!corpoMini) corpoMini = document.createElement('canvas');
    corpoMini.width = w; corpoMini.height = h;
    const c = corpoMini.getContext('2d', { willReadFrequently: true }); c.drawImage(v, 0, 0, w, h); return c.getImageData(0, 0, w, h);
}
// uma leitura de cada vez, assim que o quadro chega: cada espera aqui vira atraso no pulo.
// Se o aparelho dá conta com folga, lê todos os quadros (30 por segundo); senão, até ~25
async function corpoOlhar(s) {
    const v = cp.video; let ult = -1, tAnt = 0, quadro = 0, tQuadro = -1e9, ultHora = 0, acorda = null;
    if (v.requestVideoFrameCallback) {
        const chegou = () => { if (s !== cp.sessao) return; quadro++; tQuadro = performance.now(); if (acorda) acorda(); v.requestVideoFrameCallback(chegou); };
        v.requestVideoFrameCallback(chegou);
    }
    while (s === cp.sessao) {
        const t = performance.now(), qual = t - tQuadro < 300 ? 'q' + quadro : v.currentTime, novo = qual !== ult;
        if (!novo || !cp.pronto || cp.ocupado || document.hidden || v.readyState < 2 || !v.videoWidth || t - tAnt < (cp.ms < 22 ? 24 : 38)) {
            await new Promise(r => { const f = setTimeout(r, 8); if (!novo) acorda = () => { clearTimeout(f); acorda = null; r(); }; });
            continue;
        }
        ult = qual; tAnt = t; cp.ocupado = true;
        const hora = ultHora = Math.max(ultHora + 1, qual === v.currentTime ? t : tQuadro);      // quando o quadro chegou, não quando foi lido
        try {
            const img = await corpoQuadro(v, 256 / Math.max(v.videoWidth, v.videoHeight));
            if (s !== cp.sessao) return;
            cp.asp = v.videoWidth / v.videoHeight; cp.w.postMessage({ img, t: hora }, img.close ? [img] : [img.data.buffer]);
        } catch (e) { cp.ocupado = false; }
    }
}
function corpoResposta(m) {
    if (m.pronto) { cp.pronto = true; return; }
    if (m.erro) { console.error('corpo:', m.erro); corpoCaiu('A câmera não funcionou neste aparelho'); return; }
    cp.ocupado = false; cp.ms += (m.ms - cp.ms) * 0.1;
    corpoLer(m.pts, cp.asp, m.t);
    corpoDesenhar();
    corpoDeLonge();
}

/* ---------------- dos pontos aos comandos ----------------
   pts = [nariz, ombro E, ombro D, punho E, punho D, quadril E, quadril D], cada
   um [x, y, confiança] de 0 a 1 na imagem crua. Aqui x é espelhado, para que
   a direita do jogador seja a direita da tela, e a unidade é o tamanho dele. */
function corpoLer(pts, asp, t) {
    if (!pts || Math.min(pts[1][2], pts[2][2]) < 0.5) { cp.pts = null; cp.bracos = false; cp.amostras.length = 0; return; }
    const P = pts.map(([x, y, c]) => ({ x: (1 - x) * asp, y, c })), [nariz, a, b] = P, E = a.x < b.x ? a : b, D = a.x < b.x ? b : a;
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    // de lado (postura de surfe) os ombros se juntam na imagem: a altura do pescoço segura a medida
    const esc = Math.max(Math.hypot(a.x - b.x, a.y - b.y), 1.25 * Math.hypot(nariz.x - mx, nariz.y - my), 0.03);
    const incl = (D.y - E.y) / Math.max(D.x - E.x, esc * 0.5);
    const dt = Math.max(0.01, (t - (cp.t || 0)) / 1000), sumiu = t - cp.visto > 500;
    cp.t = t; cp.visto = t; cp.pts = P;
    cp.bracos = P[3].c > 0.4 && P[4].c > 0.4 && P[3].y < nariz.y && P[4].y < nariz.y;
    cp.bracosT = cp.bracos ? cp.bracosT + Math.min(dt, 0.2) : 0;
    if (!cp.base) { corpoCalibrar({ x: mx, y: my, esc, incl, asp, t }); return; }

    const B = cp.base, lado = (mx - B.x) / B.esc * 1.35 + (incl - B.incl) * 1.3, dy = (my - B.y) / B.esc;
    const m = Math.abs(lado), cru = m < 0.13 ? 0 : Math.sign(lado) * Math.min(1, (m - 0.13) / 0.72);
    cp.dir = sumiu ? cru : cp.dir + (cru - cp.dir) * 0.55;
    cp.agacha = dy > (cp.agacha ? 0.2 : 0.32);
    // pulo: vale o impulso (ombros subindo rápido, a caminho de passar da altura normal), sem esperar o corpo chegar lá em cima.
    // Quem ficou agachado e se levanta também sobe rápido, e braços erguidos puxam os ombros: nesses casos vale só a altura.
    // O piso no tempo evita que dois quadros colados pareçam um movimento brusco
    if (dy > 0.2) { cp.fundo = cp.fundo || t; cp.sobeT = t; } else if (t - cp.sobeT > 450) cp.fundo = 0;
    const levanta = cp.fundo && cp.sobeT - cp.fundo > 420;
    const alto = cp.bracos ? -0.27 : -0.18, vy = (dy - cp.dy) / Math.max(dt, 0.033), impulso = !cp.bracos && !levanta && vy < -1.2 && dy < 0.02 && dy + vy * 0.12 < -0.26;
    if (cp.armado && !sumiu && (impulso || dy < alto && cp.dy - dy > 0.02)) { cp.pulo = cp.puloT = t; cp.armado = false; }
    if (dy > -0.09 && t - cp.puloT > 350) cp.armado = true;
    cp.dy = dy;
    // acompanha devagar quem vai saindo do lugar
    if (m < 0.4 && !cp.lado) { B.x += (mx - B.x) * 0.012; B.incl += (incl - B.incl) * 0.012; }
    if (Math.abs(dy) < 0.16) { B.y += (my - B.y) * 0.015; B.esc += (esc - B.esc) * 0.01; }
}
// um segundo parado define o "em pé, reto" de quem joga
function corpoCalibrar(q) {
    const A = cp.amostras; A.push(q); while (A.length && q.t - A[0].t > 1000) A.shift();
    cp.dica = q.esc < 0.085 ? 'Chegue mais perto' : q.esc > 0.55 ? 'Afaste um pouco' : q.x / q.asp < 0.24 || q.x / q.asp > 0.76 ? 'Fique no meio da imagem' : q.y < 0.16 ? 'Abaixe a câmera ou afaste-se' : q.y > 0.86 ? 'Levante a câmera ou afaste-se' : cp.bracos ? 'Abaixe os braços' : '';
    if (cp.dica) { A.length = 0; cp.seguido = 0; return; }
    const faixa = k => Math.max(...A.map(s => s[k])) - Math.min(...A.map(s => s[k])), quieto = Math.max(faixa('x'), faixa('y')) < q.esc * 0.22;
    if (!quieto) { A.splice(0, A.length - 1); cp.dica = 'Fique parado…'; cp.seguido = 0; return; }
    cp.seguido = A.length < 2 ? 0 : (q.t - A[0].t) / 900; cp.dica = 'Isso! Parado…';
    if (cp.seguido < 1 || A.length < 6) return;
    const med = k => A.reduce((s, v) => s + v[k], 0) / A.length;
    cp.base = { x: med('x'), y: med('y'), esc: med('esc'), incl: med('incl') };
    Object.assign(cp, { dir: 0, agacha: false, pulo: 0, fundo: 0, dy: 0, armado: true, amostras: [], seguido: 1 });
}
function corpoRecalibrar() { cp.base = null; cp.amostras = []; cp.seguido = 0; cp.dir = 0; cp.agacha = false; cp.pulo = 0; cp.lado = 0; }
// quem se agacha de verdade perto do celular pode sair por baixo da imagem: nas fases de se esconder isso ainda é estar agachado
const corpoSumiu = () => performance.now() - cp.visto > (cp.agacha && mundo.corpo.esconde ? 6000 : 1200);

/* ---------------- a partida com o corpo ----------------
   O mundo que aceita a câmera tem "corpo": { cor, ja (o grito de largada),
   passos [[ícone, texto]], esconde }. Ele chama corpoEscolher() no lugar de
   abrir3D(), corpoPreparar() ao reiniciar e corpoSegura() a cada passo. */
let corpoMundo = null;
function corpoEscolher(m) {
    unlockAudio(); corpoMundo = m;
    const tit = document.getElementById('corpoTitulo'); tit.textContent = m.icone + ' ' + m.nome; tit.style.color = m.corpo.cor;
    document.getElementById('corpoPassos').innerHTML = m.corpo.passos.map(([i, t]) => `<div><b>${i}</b>${t}</div>`).join('');
    corpoTela.style.display = 'flex';
}
// a primeira reação de quem nega a câmera sem querer é tentar de novo: a escolha continua ali
document.getElementById('corpoSim').onclick = async () => {
    const bt = document.getElementById('corpoSim'); if (bt.disabled) return;
    bt.disabled = true; bt.textContent = 'Abrindo a câmera…';
    try { await corpoAbrir(); corpoTela.style.display = 'none'; cp.usa = true; abrir3D(corpoMundo); }
    catch (e) {
        corpoFechar();
        if (e.message !== 'cancelado') toast(e.name === 'NotAllowedError' ? 'Sem permissão para a câmera. Libere no navegador ou jogue com o dedo' : 'Não achei uma câmera aqui. Dá para jogar com o dedo ou teclado');
    }
    bt.disabled = false; bt.textContent = '📷 Com o corpo';
};
document.getElementById('corpoNao').onclick = () => { corpoFechar(); corpoTela.style.display = 'none'; abrir3D(corpoMundo); };
document.getElementById('corpoVoltar').onclick = () => { corpoFechar(); corpoTela.style.display = 'none'; };

// com a câmera, a corrida só parte depois de medir quem está jogando. Devolve se é com o corpo
function corpoPreparar() {
    cp.usa = cp.usa && cp.ligado; cp.perdido = false; cp.conta = 0;
    document.body.classList.toggle('comCorpo', cp.usa);
    cp.espera = cp.usa ? 'corpo' : '';
    corpoEl.classList.toggle('grande', cp.usa);
    if (cp.usa) corpoRecalibrar();
    return cp.usa;
}
// true = o jogo fica parado: ainda medindo e contando, ou o jogador saiu da imagem
function corpoSegura() {
    if (!cp.usa || gameOver) return false;
    const dica = document.getElementById('corpoDica');
    if (cp.espera === 'corpo') {
        dica.textContent = !cp.pronto ? 'Preparando a câmera…' : performance.now() - cp.visto > 700 ? 'Apareça na câmera' : cp.dica;
        corpoEl.style.setProperty('--sobe', cp.seguido);
        if (cp.base) { cp.espera = 'conta'; cp.conta = 165; corpoEl.classList.remove('grande'); corpoEl.style.setProperty('--sobe', 0); dica.textContent = ''; powerupSound(); }
        return true;
    }
    if (cp.espera) {
        const n = Math.ceil(cp.conta / 55); if (cp.conta % 55 === 0) { selvaAviso(String(n), 50); tone({ freq: 520, dur: 0.12, type: 'triangle', vol: 0.12 }); }
        if (--cp.conta <= 0) { cp.espera = ''; cp.conta = 0; cp.pulo = 0; selvaAviso(mundo.corpo.ja, 90); tone({ freq: 880, dur: 0.3, type: 'triangle', vol: 0.14 }); cp.visto = performance.now(); mu.inv = 30; }
        return true;
    }
    if (!cp.perdido && corpoSumiu()) { cp.perdido = true; cp.conta = 0; selvaSilencio(); corpoEl.classList.add('grande'); }
    if (!cp.perdido) return false;
    dica.textContent = 'Volte para a câmera';
    if (cp.pts && performance.now() - cp.visto < 300) { if (++cp.conta > 40) { cp.perdido = false; cp.conta = 0; mu.inv = 60; cp.pulo = 0; dica.textContent = ''; corpoEl.classList.remove('grande'); } } else cp.conta = 0;
    return true;
}
/* Nas fases de três trilhas, onde o corpo está diz a trilha: reto é o meio, um
   passo ou uma inclinação é o lado. Sair de uma trilha pede menos do que entrar,
   para o tremor da leitura não ficar trocando; agachado o corpo balança mais, e
   as duas marcas se afastam. */
function corpoTrilha() {
    const m = cp.dir * (cp.lado || Math.sign(cp.dir)), entra = cp.agacha ? 0.66 : 0.4, sai = cp.agacha ? 0.08 : 0.2;
    if (cp.lado && m < sai) cp.lado = 0;
    if (!cp.lado && Math.abs(cp.dir) > entra) cp.lado = Math.sign(cp.dir);
    return cp.lado;
}

/* ---------------- à distância ----------------
   Na tela final, braços para o alto por um segundo jogam de novo. */
function corpoDeLonge() {
    const aberto = id => document.getElementById(id).style.display === 'flex';
    if (!aberto('gameOverScreen') || aberto('shopScreen') || aberto('modal') || performance.now() - overShownAt < 1200) return;
    corpoEl.style.setProperty('--sobe', Math.min(1, cp.bracosT));
    if (cp.bracosT >= 1) { cp.bracosT = 0; corpoEl.style.setProperty('--sobe', 0); resetGame(); }
}

/* ---------------- esqueleto por cima da imagem ---------------- */
function corpoDesenhar() {
    const c = corpoCv.getContext('2d'), H = 200, W = Math.round(H * cp.asp);
    if (corpoCv.width !== W || corpoCv.height !== H) { corpoCv.width = W; corpoCv.height = H; corpoEl.style.setProperty('--asp', cp.asp); }
    c.clearRect(0, 0, W, H);
    if (!cp.pts) return;
    const p = cp.pts.map(q => [q.x * H, q.y * H, q.c]), liga = (i, j) => { if (Math.min(p[i][2], p[j][2]) < 0.4) return; c.beginPath(); c.moveTo(p[i][0], p[i][1]); c.lineTo(p[j][0], p[j][1]); c.stroke(); };
    c.lineCap = 'round'; c.lineWidth = 5; c.strokeStyle = cp.base ? (cp.agacha ? '#ffc93c' : cp.bracos ? '#ff7ad9' : '#3ddc84') : '#ffffff';
    [[1, 2], [1, 3], [2, 4], [1, 5], [2, 6], [5, 6]].forEach(a => liga(...a));
    c.fillStyle = '#fff'; p.forEach(q => { if (q[2] < 0.4) return; c.beginPath(); c.arc(q[0], q[1], 4.5, 0, 7); c.fill(); });
}
