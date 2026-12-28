/* =========================================================================
   PODERES DAS SKINS
   Cada skin de progresso.js tem uma lista "poderes". Valem na corrida, nos
   mundos e na Selva Real; na nave e no Modo Fogo a skin é só visual.
     ima     moedas próximas vêm até o Dino
     triplo  um pulo a mais no ar (na Selva, pulo duplo)
     planar  segurar o pulo na descida abre as asas (na Selva, cai devagar)
     meteoro agachar no ar mergulha e quebra o que está perto no chão
     casca   aguenta uma batida e se refaz sozinha
   No Modo Difícil nenhum vale: lá conta só o jogador.
   ========================================================================= */
const PODERES = {
    ima:     { icone: '🧲', nome: 'Ímã',         como: 'As moedas perto vêm até você' },
    triplo:  { icone: '🦘', nome: 'Pulo triplo', como: 'Toque mais uma vez no ar' },
    planar:  { icone: '🪽', nome: 'Planar',      como: 'Segure o pulo para planar' },
    meteoro: { icone: '☄️', nome: 'Meteoro',     como: 'Agache no ar e quebre obstáculos' },
    casca:   { icone: '🧊', nome: 'Casca',       como: 'Aguenta 1 batida e volta em 20s' }
};
const CASCA_RECARGA = 1200, IMA_RAIO = 120, METEORO_RAIO = 190, ESTRELAS_SECRETA = 6;

function skinAtual() { return skinShop.find(s => s.id === currentSkin) || skinShop[0]; }
const semPoderes = () => mu.dificil && (gameMode === 'real' || gameMode === 'mundo');
function temPoder(p) { return (modoCorrida() || gameMode === 'real') && !semPoderes() && skinAtual().poderes.includes(p); }

function poderesReiniciar() {
    dino.terceiro = false; dino.planando = false; dino.meteoro = false; dino.gelo = 0;
    const s = skinAtual(); if (!s.poderes.length || semPoderes()) return;
    // explica o poder nas duas primeiras partidas com cada skin
    const k = K('poder_' + s.id), n = Number(localStorage.getItem(k)) || 0;
    if (n < 2) { localStorage.setItem(k, n + 1); const p = PODERES[s.poderes[0]], daFase = gameMode === 'real' && mundo.poderes && mundo.poderes[s.poderes[0]]; toast(`${p.icone} ${p.nome}: ${daFase ? daFase : gameMode === 'real' && s.poderes[0] === 'planar' ? 'você cai mais devagar' : p.como.toLowerCase()}`); }
}

/* ---------------- casca de gelo ---------------- */
function cascaTick() {
    if (dino.gelo > 0 && --dino.gelo === 0 && temPoder('casca')) { powerupSound(); createParticles(dino.x + 24, dino.y + 30, '#d8f6ff', { count: 12, speed: 3, life: 26 }); }
}
function cascaSegura() {
    if (dino.gelo > 0 || !temPoder('casca')) return false;
    dino.gelo = CASCA_RECARGA;
    noise({ dur: 0.35, vol: 0.2, filter: 5200, filterEnd: 1500 }); tone({ freq: 1900, freqEnd: 500, dur: 0.25, type: 'triangle', vol: 0.12 });
    shakeMag = Math.max(shakeMag, 7); hitStop = 5;
    createParticles(dino.x + 24, dino.y + 30, '#bfefff', { count: 24, speed: 6, life: 34 });
    if (gameMode === 'real') selvaAviso('🧊 A CASCA SEGUROU!', 60); else createFloatingText(dino.x, dino.y - 24, 'A CASCA SEGUROU!', '#bfefff');
    return true;
}
function hudPoder() {
    if (!temPoder('casca')) return '';
    return `<span class="active-powerup">🧊 ${dino.gelo > 0 ? Math.ceil(dino.gelo / 60) + 's' : 'pronta'}</span>`;
}

/* ---------------- meteoro ---------------- */
const QUEBRA = new Set(['rocha', 'bomba', 'tronco', 'compy', 'trice']);
function estilhacar(x, y) {
    createParticles(x, y, '#ff8a1f', { count: 14, speed: 6, life: 32 }); createParticles(x, y, '#8a6a4a', { count: 10, speed: 5, life: 36 });
    score += 25; addCombo(); createFloatingText(x - 14, y - 26, '+25 ☄️', '#ffb35c');
}
function quebrarObstaculo(o) { matarGrupo(o); estilhacar(o.x + o.w / 2, o.y + o.h / 2); killSound(); }
function quebrarEnte(e, cx) { e.usado = true; estilhacar(cx[0] + cx[2] / 2, cx[1] + cx[3] / 2); killSound(); }
function impactoMeteoro() {
    dino.meteoro = false;
    boomSound(); shakeMag = Math.max(shakeMag, 10); hitStop = 3; flash = Math.max(flash, 0.15);
    createDust(dino.x + 24, dino.chao, 1.6);
    for (let i = 0; i < 5; i++) createParticles(dino.x + 24 + i * 34, dino.chao - 4, i % 2 ? '#ffcf5a' : '#ff5a1f', { count: 5, speed: 4, life: 24, angle: -Math.PI / 2 });
    const a = dino.x - 20, b = dino.x + METEORO_RAIO;
    if (gameMode === 'run') obstacles.forEach(o => { if (!o.dead && o.x < b && o.x + o.w > a && o.y + o.h > groundY - 60) quebrarObstaculo(o); });
    else mu.ents.forEach(e => {
        if (e.usado || !QUEBRA.has(e.tipo)) return;
        const cx = ENTES[e.tipo].caixa(e, e.x - mu.dist);
        if (cx && cx[0] < b && cx[0] + cx[2] > a) quebrarEnte(e, cx);
    });
}

/* ---------------- skin secreta ---------------- */
function estrelasTotais() { return Object.values(MUNDOS).reduce((t, m) => { const e = mundoEstrelas(m); return t + (e & 1) + (e >> 1 & 1) + (e >> 2 & 1); }, 0); }
function conferirSecreta() {
    if (estrelasTotais() < ESTRELAS_SECRETA || ownedSkins.includes('rex')) return;
    ownedSkins.push('rex'); saveGameData();
    setTimeout(() => toast('🦖 Skin secreta liberada: Filhote de T-Rex!'), 2400);
}

/* ---------------- desenho sobre o Dino (coordenadas do corpo) ---------------- */
function desenharPoder(d) {
    const s = skinAtual(), { body, crest } = s.colors;
    if (d.dying) return;
    if (d.planando && d.jumping) {                    // asas: membrana entre dedos, batendo de leve
        const f = Math.sin(animFrame * 0.25) * 4;
        ctx.save(); ctx.translate(d.x + 18, d.y + 24);
        for (const k of [0.72, 1]) {
            const g = ctx.createLinearGradient(0, 0, -44, -26); g.addColorStop(0, rgba(body, 0.95)); g.addColorStop(1, rgba(crest, 0.75));
            ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(8, 0); ctx.quadraticCurveTo(-6, -34 * k - f, -46 * k, -30 * k - f);
            ctx.quadraticCurveTo(-34 * k, -16, -40 * k, -8 - f * 0.5); ctx.quadraticCurveTo(-24 * k, -6, -22 * k, 6); ctx.quadraticCurveTo(-8, 0, 8, 0); ctx.fill();
            ctx.strokeStyle = shadeColor(body, -35); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(8, 0); ctx.quadraticCurveTo(-6, -34 * k - f, -46 * k, -30 * k - f); ctx.moveTo(2, -4); ctx.lineTo(-40 * k, -8 - f * 0.5); ctx.moveTo(4, -2); ctx.lineTo(-22 * k, 6); ctx.stroke();
        }
        ctx.restore();
    }
    if (d.meteoro) {
        const g = ctx.createRadialGradient(d.x + 24, d.y + 34, 6, d.x + 24, d.y + 14, 50); g.addColorStop(0, 'rgba(255,240,150,0.75)'); g.addColorStop(0.45, 'rgba(255,110,20,0.5)'); g.addColorStop(1, 'rgba(255,60,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(d.x + 24, d.y + 14, 34, 54, 0, 0, 7); ctx.fill();
    }
    if (temPoder('casca') && d.gelo === 0) {          // placas de gelo no contorno
        ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(225,250,255,0.8)'; ctx.fillStyle = 'rgba(170,230,255,0.16)';
        ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.2, r = i % 2 ? 37 : 33; ctx.lineTo(d.x + 22 + Math.cos(a) * r, d.y + 30 + Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
}
function brilhoIma() {
    if (!temPoder('ima') || gameOver) return;
    const t = (animFrame % 50) / 50;
    ctx.strokeStyle = `rgba(255,225,110,${0.3 * t})`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(dino.x + 24, dino.y + 32, 88 - t * 52, 0, 7); ctx.stroke();
}
