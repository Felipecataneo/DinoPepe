/* =========================================================================
   INÍCIO / RESET / PAUSA
   ========================================================================= */
document.getElementById("startShipBtn").onclick = startShipMode;
document.getElementById("startFireBtn").onclick = startFireMode;

/* Entrada única do modo corrida. Passa por resetGame() porque "Voltar ao
   menu" não zerava a partida: quem morria, voltava ao menu e clicava em
   Correr recomeçava com a pontuação e os obstáculos da partida anterior. */
function beginRun() {
    unlockAudio();
    gameMode = 'run';
    sessionMode = 'run';
    resetGame();

    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission().catch(console.error);
    }
}

document.getElementById("startBtn").onclick = beginRun;

// volta o cenário para a fase 1 de uma vez, sem transição
function snapTheme(fase = 1) {
    currentPhase = fase; cenaDe = fase; cenaMix = 1;
    ['skyTop', 'skyBottom', 'horizon', 'ground', 'soil', 'far', 'mid', 'near', 'sunColor',
     'fog', 'sunX', 'sunY', 'sunR', 'clouds'].forEach(k => { currentTheme[k] = THEMES[fase][k]; });
    currentTheme.stars = 0;
    currentTheme.moon = false;
    currentTheme.light = THEMES[fase].light;
    currentTheme.netAlpha = 0;
    buildScenery();
}

function resetGame() {
    document.getElementById("pauseScreen").style.display = "none";
    if (gameMode === 'fire') { resetFire(); return; }
    if (gameMode === 'mundo') { mundoReiniciar(); return; }
    if (gameMode === 'real') { mundo.reiniciar(); return; }
    if (sessionMode === 'run' && gameMode === 'ship') { gameMode = 'run'; endCutscene(); }
    if (gameMode === 'ship') {
        gameOver = false; gameStarted = true; gamePaused = false;
        // resetSpace() não zera isto porque a decolagem no meio da corrida
        // precisa carregar os números da partida junto
        runCoins = 0; runMaxCombo = 0; runKills = 0;
        resetSpace();
        startCutscene('warp');           // no replay, só a entrada rápida
        document.getElementById("gameOverScreen").style.display = "none";
        document.getElementById("pauseBtn").style.display = "flex";
        document.getElementById("pauseBtn").textContent = "⏸";
        document.getElementById("shopBtn").style.display = "flex";
        document.getElementById("soundBtn").style.display = "flex";
        if (soundEnabled) bgMusic.play().catch(() => {});
        return;
    }
    gameOver = false;
    gameStarted = true;
    gamePaused = false;
    score = 0;
    ajustarCamera();
    dino.x = dinoCasa();        // a decolagem no meio da corrida larga o Dino noutro lugar
    gameSpeed = 5; baseGameSpeed = 5;
    currentPhase = 1;
    obstacles = []; obstacleTimer = 0;
    particles = []; ambient = [];
    coins = []; coinTimer = 0;
    powerups = []; powerupTimer = 0;
    activePowerups = { shield: 0, magnet: 0, slowmo: 0, dash: 0 };
    floatingTexts = [];
    combo = 0; comboTimer = 0;
    runCoins = 0; runMaxCombo = 0; runKills = 0;
    shakeMag = 0; flash = 0; hitStop = 0; deathTimer = 0;
    activePowerups.shield = startShieldFrames();

    snapTheme();

    dino.y = groundY - dino.h;
    dino.vy = 0;
    dino.jumping = false;
    dino.doubleJumped = false;
    dino.dying = false;
    dino.ducking = false; dino.duck = 0;
    dino.rot = 0;
    dino.squash = 0;
    dino.trail = [];
    jumpBuffer = 0; coyote = 0; jumpHeld = false;
    poderesReiniciar();

    document.getElementById("gameOverScreen").style.display = "none";
    document.getElementById("tutorialScreen").style.display = "none";
    document.getElementById("duckBtn").style.display = "flex";
    document.getElementById("pauseBtn").style.display = "flex";
    document.getElementById("pauseBtn").textContent = "⏸";
    document.getElementById("shopBtn").style.display = "flex";
    document.getElementById("soundBtn").style.display = "flex";

    if (soundEnabled) bgMusic.play().catch(() => {});
}

document.getElementById("restartBtn").onclick = resetGame;

let recarregar = false;          // versão nova esperando a partida acabar (boot.js)
function goMenu() {
    salvarParcial();
    gameStarted = false; gameOver = false; gamePaused = false; endCutscene();
    gameMode = 'run'; sessionMode = 'run';
    selvaMostrar(false);
    document.getElementById("gameOverScreen").style.display = "none";
    document.getElementById("pauseScreen").style.display = "none";
    document.getElementById("tutorialScreen").style.display = "flex";
    document.getElementById("pauseBtn").style.display = "none";
    document.getElementById("shopBtn").style.display = "none";
    document.getElementById("soundBtn").style.display = "none";
    document.getElementById("duckBtn").style.display = "none";
    roarBtn.style.display = "none";
    dino.ducking = false;
    ajustarCamera();
    snapTheme();
    dino.x = dinoCasa();               // o Modo Fogo põe o Dino no meio da tela
    dino.y = groundY - dino.h;
    bgMusic.pause();
    renderPerfis();
    renderMundos();
    renderDesafio();
    if (recarregar) location.reload();
}
document.getElementById("backToMenu").onclick = goMenu;

let overShownAt = 0;
function showGameOver() {
    overShownAt = performance.now();
    if (sessionMode === 'mundo') mundoTelaFinal();
    document.getElementById("gameOverScreen").style.display = "flex";
}

/* Ponto único de pausa. Antes cada lugar (botão, loja, troca de app) mexia
   em gamePaused por conta própria e a tela só mostrava um texto no canvas,
   sem como reiniciar ou sair. */
const pauseBtn = document.getElementById("pauseBtn");
const pauseScreen = document.getElementById("pauseScreen");
function setPaused(v) {
    if (!gameStarted || gameOver) return;
    gamePaused = v;
    pauseBtn.textContent = v ? "▶" : "⏸";
    pauseScreen.style.display = v ? "flex" : "none";
    if (v) {
        salvarParcial();
        document.getElementById("pauseScore").textContent = Math.floor(score).toLocaleString('pt-BR');
        dino.ducking = false; sel.segura = false; selvaSilencio(); jumpHeld = false; ship.thrust = false; fire.aiming = false;
        bgMusic.pause();
    } else if (soundEnabled) bgMusic.play().catch(() => {});
}
pauseBtn.onclick = () => setPaused(!gamePaused);
document.getElementById("resumeBtn").onclick = () => setPaused(false);
document.getElementById("pauseRestartBtn").onclick = resetGame;
document.getElementById("pauseMenuBtn").onclick = goMenu;

// pausa sozinho se o celular tocar / trocar de app
document.addEventListener('visibilitychange', () => {
    if (document.hidden) { salvarParcial(); if (!gamePaused) setPaused(true); }
});
window.addEventListener('pagehide', salvarParcial);

const howToBtn = document.getElementById("howToBtn");
howToBtn.onclick = () => {
    const box = document.getElementById("howTo");
    box.hidden = !box.hidden;
    howToBtn.setAttribute('aria-expanded', String(!box.hidden));
    if (!box.hidden) box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
};

