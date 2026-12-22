/* =========================================================================
   CANVAS — resolução real do aparelho (HiDPI) e coordenadas lógicas VW/VH
   ========================================================================= */
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d", { alpha: false });

let VW = 800, VH = 400, DPR = 1;
let groundY = 340;

function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    // o jogo ocupa a tela inteira: sem faixa vazia embaixo do cenário
    VW = window.innerWidth;
    VH = window.innerHeight;

    canvas.style.width = VW + "px";
    canvas.style.height = VH + "px";
    canvas.width = Math.round(VW * DPR);
    canvas.height = Math.round(VH * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    const oldGroundY = groundY;
    groundY = VH - clamp(VH * 0.13, 40, 95);
    vignetteCache = null;
    buildScenery();

    // acompanha o novo chão: girar o celular no meio do pulo não deixa
    // o Dino boiando no ar
    if (!gameStarted || !dino.jumping) dino.y = groundY - dino.h;
    else dino.y += groundY - oldGroundY;
    if (gameMode === 'fire') fireLayout();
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

