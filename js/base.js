/* =========================================================================
   CANVAS — resolução real do aparelho (HiDPI) e coordenadas lógicas VW/VH
   ========================================================================= */
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d", { alpha: false });

let VW = 800, VH = 400, DPR = 1;
let groundY = 340;

/* CÂMERA — no celular em pé o Dino ficava minúsculo embaixo de um céu vazio.
   Quem corre (corrida e Vulcão) usa a câmera aproximada: em pé, a tela sempre
   mostra ~290px de mundo, então o tempo de reação é igual em qualquer aparelho.
   Nave e Fogo precisam da tela inteira e continuam em 1:1. VW/VH já saem
   divididos pelo zoom, então o resto do jogo não precisa saber dele. */
let ZOOM = 1;
function modoCorrida() { return gameMode === 'run' || gameMode === 'mundo'; }
function zoomIdeal() {
    if (!modoCorrida()) return 1;
    const w = window.innerWidth, h = window.innerHeight;
    const larg = gameMode === 'mundo' && mundo.largura;
    if (larg && h > w) return clamp(w / larg, 0.8, 1.8);
    return h > w ? clamp(w / 290, 1, 1.8) : clamp(h / 560, 1, 1.8);
}
function dinoCasa() { return gameMode === 'mundo' && mundo.casa ? mundo.casa() : VW < 480 ? 28 : 80; }
function ajustarCamera() { if (zoomIdeal() !== ZOOM) resize(); }

function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    // o jogo ocupa a tela inteira: sem faixa vazia embaixo do cenário
    const W = window.innerWidth, H = window.innerHeight;
    ZOOM = zoomIdeal();
    VW = W / ZOOM;
    VH = H / ZOOM;

    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR * ZOOM, 0, 0, DPR * ZOOM, 0, 0);

    const oldGroundY = groundY;
    // em pé sobra altura: chão mais alto tira céu vazio e afasta o botão do Dino
    groundY = VH - (modoCorrida() && VH > VW ? clamp(VH * 0.2, 60, 130) : clamp(VH * 0.13, 40, 95));
    vignetteCache = null;
    buildScenery();

    // acompanha o novo chão: girar o celular no meio do pulo não deixa
    // o Dino boiando no ar
    if (!gameStarted || !dino.jumping) dino.y = groundY - dino.h;
    else dino.y += groundY - oldGroundY;
    if (gameMode === 'real') selvaTamanho();
    if (gameMode === 'fire') fireLayout();
    else if (modoCorrida()) dino.x = dinoCasa();
}

/* =========================================================================
   CONSTANTES DE FÍSICA
   Gravidade assimétrica (sobe leve, cai pesado) + coyote time + jump buffer
   + pulo variável (segurar = mais alto). É o que faz o pulo "sentir" bem.
   ========================================================================= */
const STEP_MS = 1000 / 60;
const GRAVITY_UP = 0.60;
const GRAVITY_DOWN = 0.98;
const JUMP_FORCE = -13.2;
const JUMP_CUT = 0.38;
const COYOTE_FRAMES = 7;
const BUFFER_FRAMES = 9;

const MAX_PARTICLES = 160;
const MAX_COINS = 30;
const MAX_POWERUPS = 5;
const MAX_AMBIENT = 60;

let gameSpeed = 5;
let baseGameSpeed = 5;
let gameStarted = false;
let gamePaused = false;
let gameOver = false;
let score = 0;
let animFrame = 0;

let worldX = 0;          // distância percorrida (para texturas paralaxe)
let hitStop = 0;         // congela o mundo alguns frames no impacto
let shakeMag = 0;        // tremida de câmera
let flash = 0;           // clarão branco/vermelho
let deathTimer = 0;

