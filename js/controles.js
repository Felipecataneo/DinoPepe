/* =========================================================================
   CONTROLES
   ========================================================================= */
function pressJump() {
    // durante a animação de lançamento, tocar pula a cena
    if (cs) { if (cs.kind === 'launch' && cs.t < 400) endCutscene(); return; }
    if (!gameStarted || gameOver || gamePaused) return;
    // no Modo Fogo o "pulo" (espaço, ou balançar o celular) é o rugido
    if (gameMode === 'fire') { tryRoar(); return; }
    if (gameMode === 'ship') { ship.thrust = true; return; }
    if (gameMode === 'real') { if (mundo.pular) mundo.pular(); else selvaPular(); return; }
    if (dino.ducking && !dino.jumping) return;
    jumpHeld = true;
    if (!dino.jumping || coyote > 0) dino.doJump(false);
    else if (!dino.doubleJumped) { dino.doJump(true); dino.terceiro = temPoder('triplo'); }
    else if (dino.terceiro) { dino.terceiro = false; dino.doJump(true); }
    else jumpBuffer = BUFFER_FRAMES;
}
function releaseJump() { jumpHeld = false; ship.thrust = false; }

// no avião as setas dirigem: só o espaço conta como toque
const setasGuiam = () => gameMode === 'real' && !!mundo.setas;
function digitando(e) { return e.target && e.target.tagName === 'INPUT'; }

document.addEventListener("keydown", e => {
    if (digitando(e)) return;
    if (e.code === "Space" || e.code === "ArrowUp") { e.preventDefault(); if (!e.repeat && !(e.code === "ArrowUp" && setasGuiam())) pressJump(); }
});

// atalhos de menu: antes, no desktop, tudo fora o pulo exigia o mouse
document.addEventListener("keydown", e => {
    if (e.repeat) return;
    const aberto = id => document.getElementById(id).style.display === 'flex';
    if (aberto('modal')) {
        if (e.code === 'Escape') closeModal(false);
        else if (e.code === 'Enter' || e.code === 'NumpadEnter') closeModal(true);
        return;
    }
    if (digitando(e)) return;
    const enter = e.code === 'Enter' || e.code === 'NumpadEnter';
    if (aberto('shopScreen')) { if (e.code === 'Escape') shopScreen.style.display = 'none'; return; }
    if (aberto('gameOverScreen')) {
        // a folga evita reiniciar sem querer para quem estava martelando o pulo
        if ((enter || e.code === 'Space') && performance.now() - overShownAt > 600) resetGame();
        return;
    }
    if (!gameStarted) { if (enter) beginRun(); return; }
    if (e.code === 'KeyP' || e.code === 'Escape') setPaused(!gamePaused);
    else if (enter && gamePaused) setPaused(false);
});
document.addEventListener("keydown", e => {
    if (gameMode !== 'real' || e.repeat || digitando(e)) return;
    if (mundo.tecla) { mundo.tecla(e.code, true); return; }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') selvaLado(-1);
    if (e.code === 'ArrowRight' || e.code === 'KeyD') selvaLado(1);
});
document.addEventListener("keyup", e => {
    if (gameMode === 'real' && mundo.tecla) mundo.tecla(e.code, false);
    if (e.code === "Space" || e.code === "ArrowUp") releaseJump();
    if (e.code === "ArrowDown" || e.code === "KeyS") setDuck(false);
});
document.addEventListener("keydown", e => {
    if (digitando(e)) return;
    if (e.code === "ArrowDown" || e.code === "KeyS") { e.preventDefault(); if (!setasGuiam()) setDuck(true); }
});

function setDuck(v) {
    if (gameMode === 'real') { if (v && !gameOver && !gamePaused) selvaAbaixar(true); else sel.segura = false; return; }
    if (!modoCorrida() || gameOver || gamePaused || !gameStarted) { dino.ducking = false; return; }
    dino.ducking = v;
    if (v) { jumpHeld = false; jumpBuffer = 0; }
}

// botão de agachar para quem joga no toque
const duckBtn = document.getElementById('duckBtn');
['touchstart', 'mousedown'].forEach(ev =>
    duckBtn.addEventListener(ev, e => { e.preventDefault(); setDuck(true); }, { passive: false }));
['touchend', 'touchcancel', 'mouseup', 'mouseleave'].forEach(ev =>
    duckBtn.addEventListener(ev, () => setDuck(false)));
let mouseArrasta = false;
canvas.addEventListener("mousedown", e => {
    // no avião o mouse faz o papel do dedo: arrastar dirige, clicar gira
    if (gameMode === 'real' && mundo.mouse) { mouseArrasta = swipeAtivo = true; swipeDucked = false; swipeX = e.clientX; swipeY = e.clientY; mundo.dedo(0, 0); return; }
    if (gameMode === 'fire') fireDown(e.clientX, e.clientY); else pressJump();
});
canvas.addEventListener("mousemove", e => { if (mouseArrasta && gameMode === 'real') { if (mundo.dedo && mundo.dedo(e.clientX - swipeX, e.clientY - swipeY)) swipeDucked = true; } else if (gameMode === 'fire') fireMove(e.clientX, e.clientY); });
window.addEventListener("mouseup", () => { if (mouseArrasta) { mouseArrasta = false; soltarToque(); } releaseJump(); fireUp(); });
/* Toque na tela: tocar pula na hora (sem atraso), e arrastar o dedo para
   baixo agacha. Como o toque já disparou o pulo, o arrasto precisa cancelá-lo
   — mas só numa janela curta, quando o Dino mal saiu do chão, senão a volta
   ao chão fica visível. O botão ⬇ continua valendo para quem preferir. */
const SWIPE_DIST = 34;      // px para baixo
const SWIPE_MS = 260;       // janela para o arrasto contar
let swipeX = 0, swipeY = 0, swipeT = 0, swipeAtivo = false, swipeDucked = false, swipeId;
// no avião um polegar dirige e o outro toca: quem arrasta é sempre o primeiro dedo
const doisDedos = () => gameMode === 'real' && !!mundo.doisDedos;

canvas.addEventListener("touchstart", e => {
    e.preventDefault();
    const t = e.changedTouches[0];
    if (swipeAtivo && doisDedos() && t.identifier !== swipeId) { pressJump(); return; }
    swipeId = t.identifier;
    swipeY = t.clientY;
    swipeT = Date.now();
    if (gameMode === 'fire') { fireDown(t.clientX, t.clientY); return; }
    swipeAtivo = true;
    swipeDucked = false;
    swipeX = t.clientX;
    // na selva o toque só vira pulo ao soltar: antes disso pode ser um arrasto
    if (gameMode === 'real') { if (mundo.dedo) mundo.dedo(0, 0); return; }
    pressJump();
}, { passive: false });

canvas.addEventListener("touchmove", e => {
    if (gameMode === 'fire') {
        e.preventDefault();
        const t = e.changedTouches[0];
        fireMove(t.clientX, t.clientY);
        return;
    }
    if (gameMode === 'real') {
        e.preventDefault();
        if (!swipeAtivo) return;
        const t = doisDedos() ? Array.from(e.changedTouches).find(q => q.identifier === swipeId) : e.changedTouches[0]; if (!t) return;
        const dx = t.clientX - swipeX, dy = t.clientY - swipeY;
        if (mundo.dedo) { if (mundo.dedo(dx, dy)) swipeDucked = true; return; }     // a neve vira conforme a distância do dedo
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
        // depois de trocar de trilha, continuar arrastando troca de novo
        if (Math.abs(dx) > Math.abs(dy)) { selvaLado(Math.sign(dx)); swipeX = t.clientX + Math.sign(dx) * 30; swipeY = t.clientY; swipeDucked = true; }
        else { swipeAtivo = false; if (dy > 0) selvaAbaixar(false); else pressJump(); }
        return;
    }
    if (!swipeAtivo || swipeDucked || !modoCorrida()) return;
    const t = e.changedTouches[0];
    if (t.clientY - swipeY < SWIPE_DIST) return;
    if (Date.now() - swipeT > SWIPE_MS) { swipeAtivo = false; return; }
    e.preventDefault();
    swipeDucked = true;
    cancelarPuloParaAgachar();
    setDuck(true);
}, { passive: false });

function soltarToque(e) {
    if (e && doisDedos() && swipeAtivo && !Array.from(e.changedTouches || []).some(t => t.identifier === swipeId)) return;
    if (gameMode === 'real') { if (swipeAtivo && !swipeDucked) pressJump(); if (mundo.dedo) mundo.dedo(null); swipeAtivo = false; swipeDucked = false; return; }
    releaseJump();
    fireUp();
    if (swipeDucked) setDuck(false);
    swipeAtivo = false;
    swipeDucked = false;
}
window.addEventListener("touchend", soltarToque);
window.addEventListener("touchcancel", soltarToque);

// desfaz um pulo que acabou de começar, para o arrasto virar agachada
function cancelarPuloParaAgachar() {
    if (!modoCorrida()) return;
    if (dino.jumping && dino.vy < 0) {
        dino.vy = 2;                 // já começa a descer
        dino.doubleJumped = true;    // e não emenda pulo duplo
    }
    jumpBuffer = 0;
    jumpHeld = false;
}

/* --- pulo por movimento do celular --- */
let lastOrientation = { beta: 0, gamma: 0 };
let lastJump = 0;
let orientationSupported = false;
let lastAcceleration = { x: 0, y: 0, z: 0 };

if (window.DeviceOrientationEvent) {
    window.addEventListener("deviceorientation", e => {
        if (!gameStarted || gameOver || gamePaused || (gameMode === 'real' && (mundo.semSensor || cp.ligado))) return;
        if (e.beta === null) return;
        orientationSupported = true;
        const now = Date.now();
        const beta = e.beta || 0;
        const betaDelta = lastOrientation.beta - beta;
        if (betaDelta > 15 && now - lastJump > 400) {
            pressJump();
            setTimeout(releaseJump, 180);
            lastJump = now;
        }
        lastOrientation = { beta, gamma: e.gamma || 0 };
    });
}

window.addEventListener("devicemotion", e => {
    if (orientationSupported || !gameStarted || gameOver || gamePaused || (gameMode === 'real' && (mundo.semSensor || cp.ligado))) return;
    if (!e.accelerationIncludingGravity) return;
    const acc = e.accelerationIncludingGravity;
    const now = Date.now();
    const isLandscape = window.innerWidth > window.innerHeight;
    const shakeForce = isLandscape
        ? Math.abs(acc.x - lastAcceleration.x)
        : Math.max(Math.abs(acc.y - lastAcceleration.y), Math.abs(acc.z - lastAcceleration.z));

    if (shakeForce > 10 && now - lastJump > 400) {
        pressJump();
        setTimeout(releaseJump, 180);
        lastJump = now;
    }
    lastAcceleration = { x: acc.x, y: acc.y, z: acc.z };
});

