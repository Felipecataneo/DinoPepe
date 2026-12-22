/* =========================================================================
   DESAFIO DO DIA — sorteado pela data, igual para o dia todo, some quando
   cumprido. Dá moedas e XP, então conversa com a economia nova.
   ========================================================================= */
const DESAFIOS = [
    { id: 'moedas',  meta: [30, 45, 65],  premio: 220, txt: n => `Junte ${n} moedas numa partida só`,   ler: () => runCoins },
    { id: 'pontos',  meta: [700, 1100, 1600], premio: 260, txt: n => `Faça ${n} pontos numa partida`,   ler: () => Math.floor(score) },
    { id: 'combo',   meta: [12, 18, 25],  premio: 240, txt: n => `Chegue a um combo de x${n}`,          ler: () => runMaxCombo },
    { id: 'espaco',  meta: [500, 900, 1400], premio: 300, txt: n => `Faça ${n} pontos no Modo Nave`,    ler: () => gameMode === 'ship' ? Math.floor(score) : 0 },
    { id: 'fogo',    meta: [4, 6, 8],     premio: 280, txt: n => `Chegue à onda ${n} no Modo Fogo`,     ler: () => gameMode === 'fire' ? fire.wave : 0 },
    { id: 'destruir',meta: [4, 7, 10],    premio: 250, txt: n => `Destrua ${n} inimigos com o Dash`,    ler: () => runKills }
];

let runKills = 0;

function hojeChave() {
    const d = new Date();
    return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
}

function desafioDeHoje() {
    const chave = hojeChave();
    const h = hash(Number(chave) % 100000);
    const base = DESAFIOS[Math.floor(h * DESAFIOS.length) % DESAFIOS.length];
    const nivel = Math.floor(hash(Number(chave) * 7 % 100000) * 3) % 3;
    return { ...base, chave, n: base.meta[nivel] };
}

let desafioOk = null;   // cache: evita ler o localStorage 60x por segundo
function desafioFeito(d) {
    if (desafioOk === null) desafioOk = localStorage.getItem(K('desafio_' + d.chave)) === '1';
    return desafioOk;
}

let desafioAtual = desafioDeHoje();

function checarDesafio() {
    if (!gameStarted || gameOver || desafioFeito(desafioAtual)) return;
    // pontos, combo e moedas sobem muito mais rápido no Modo Fogo: lá só vale o desafio dele
    if (gameMode === 'fire' && desafioAtual.id !== 'fogo') return;
    if (desafioAtual.ler() >= desafioAtual.n) {
        localStorage.setItem(K('desafio_' + desafioAtual.chave), '1');
        desafioOk = true;
        ganharMoedas(desafioAtual.premio);
        playerXP += 150;
        playerLevel = Math.floor(playerXP / 1000) + 1;
        localStorage.setItem(K('xp'), playerXP);
        saveGameData();
        toast(`🎯 Desafio do dia! +${desafioAtual.premio} 🪙  +150 XP`);
        powerupSound();
        flash = Math.max(flash, 0.25);
        createFloatingText(VW / 2 - 70, VH * 0.35, 'DESAFIO CUMPRIDO!', '#3ddc84');
    }
}

function renderDesafio() {
    const el = document.getElementById('desafioCard');
    if (!el) return;
    desafioAtual = desafioDeHoje();
    desafioOk = null;
    const feito = desafioFeito(desafioAtual);
    el.classList.toggle('feito', feito);
    el.innerHTML =
        `<div class="dc-top"><span>🎯 Desafio do dia</span>` +
        `<span class="dc-premio">${feito ? '✓ resgatado' : '+' + desafioAtual.premio + ' 🪙'}</span></div>` +
        `<div class="dc-txt">${desafioAtual.txt(desafioAtual.n)}</div>`;
}

