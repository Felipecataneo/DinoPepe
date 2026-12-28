/* =========================================================================
   LOOP — timestep fixo.
   Antes o jogo somava velocidade por frame: em tela de 120Hz ele rodava
   com o dobro da velocidade. Agora o mundo anda em passos de 1/60s reais,
   e o desenho acontece quantas vezes a tela permitir.
   ========================================================================= */
function tick() {
    animFrame++;

    if (shakeMag > 0.1) shakeMag *= 0.88; else shakeMag = 0;
    if (flash > 0.01) flash *= 0.86; else flash = 0;

    if (hitStop > 0) { hitStop--; return; }

    // --- modo nave ---
    if (gameMode === 'ship') {
        if (cs) { if (!gamePaused) updateCutscene(); return; }
        if (!gamePaused) spaceTick();
        if (gameOver && deathTimer > 0) {
            deathTimer--;
            if (deathTimer === 0) showGameOver();
        }
        updateParticles();
        updateFloatingTexts();
        return;
    }

    // --- modo fogo ---
    if (gameMode === 'fire') {
        if (!gamePaused) fireTick();
        if (gameOver && deathTimer > 0) {
            deathTimer--;
            if (deathTimer === 0) showGameOver();
        }
        updateParticles();
        updateFloatingTexts();
        return;
    }

    // --- mundos (vulcão, vale...) e a selva em 3D ---
    if (gameMode === 'mundo' || gameMode === 'real') {
        if (gameMode === 'real') { if (!gamePaused) mundo.tick(); } else if (!gamePaused) mundoTick();
        if (mu.ck !== mu.ckVisto) { mu.ckVisto = mu.ck; salvarParcial(); }
        if (gameOver && deathTimer > 0) {
            deathTimer--;
            if (deathTimer === 0) showGameOver();
        }
        updateParticles();
        updateFloatingTexts();
        return;
    }

    updateTheme();

    const running = gameStarted && !gamePaused && !gameOver;

    if (running) {
        worldX += gameSpeed;
        updateScenery();
        updateNet();
        updateAmbient();
    }

    if (gameStarted && !gamePaused) dino.update();

    if (running) {
        updateObstacles();
        updateCoins();
        updatePowerups();
        updateCombo();
        score += 0.1;

        if (checkCollision()) endGame();

        if (score >= 1000) unlockAchievement('survivor');
        if (currentPhase >= 4) unlockAchievement('speed_demon');

        checarDesafio();
        if (score >= 3000) { launchToSpace(); return; }
    }

    if (gameOver && deathTimer > 0) {
        deathTimer--;
        if (deathTimer === 0) showGameOver();
    }

    updateParticles();
    updateFloatingTexts();
}

function drawBackdrop() {
    drawSky();
    drawNet();
    cloudsFar.forEach(c => drawCloud(c));
    drawFarLayer();
    drawMidLayer();
    cloudsNear.forEach(c => drawCloud(c));
    drawNearLayer();
    drawGround();
    drawAmbient();
}

let vignetteCache = null;
function drawVignette() {
    if (!vignetteCache) {
        const g = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.35, VW / 2, VH / 2, Math.max(VW, VH) * 0.75);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,0.22)');
        vignetteCache = g;
    }
    ctx.fillStyle = vignetteCache;
    ctx.fillRect(0, 0, VW, VH);
}

function drawSpeedLines() {
    if (activePowerups.dash <= 0) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 12; i++) {
        const y = hash(i * 3 + Math.floor(animFrame / 4)) * VH;
        const len = 40 + hash(i * 7) * 90;
        const x = (VW - ((animFrame * 22 + i * 130) % (VW + 200)));
        ctx.globalAlpha = 0.15 + hash(i) * 0.25;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
    }
    ctx.restore();
}

function render() {
    if (gameMode === 'real') { mundo.render(); drawScore(); drawMundoBar(); return; }
    ctx.setTransform(DPR * ZOOM, 0, 0, DPR * ZOOM, 0, 0);

    ctx.save();
    if (shakeMag > 0.1) {
        ctx.translate((Math.random() - 0.5) * shakeMag, (Math.random() - 0.5) * shakeMag);
    }

    if (gameMode === 'ship') {
        if (cs) {
            if (cs.kind === 'warp') drawWarpIn(); else drawCutscene();
        } else {
            spaceRender();
        }
        ctx.restore();
        drawVignette();
        if (flash > 0.01) {
            ctx.fillStyle = `rgba(255,255,255,${flash * 0.6})`;
            ctx.fillRect(0, 0, VW, VH);
        }
        drawScore();
        drawPowerupBar();
        return;
    }

    if (gameMode === 'fire') {
        fireRender();
        ctx.restore();
        drawVignette();
        if (flash > 0.01) {
            ctx.fillStyle = `rgba(255,255,255,${flash * 0.6})`;
            ctx.fillRect(0, 0, VW, VH);
        }
        drawScore();
        drawFireBar();
        return;
    }

    if (gameMode === 'mundo') mundo.desenhar(); else {
    drawBackdrop();
    drawCoins();
    drawPowerups();
    drawObstacles();
    drawParticles();
    dino.draw();
    drawFrente();
    drawSpeedLines();
    }
    drawFloatingTexts();

    // luz ambiente da fase: unifica as cores da cena
    ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = currentTheme.light;
    ctx.fillRect(0, 0, VW, VH);
    ctx.globalCompositeOperation = 'source-over';

    ctx.restore();

    drawVignette();

    if (flash > 0.01) {
        ctx.fillStyle = `rgba(255,255,255,${flash * 0.6})`;
        ctx.fillRect(0, 0, VW, VH);
    }

    drawScore();
    if (gameMode === 'mundo') drawMundoBar(); else drawPowerupBar();
}

let lastTime = 0, accumulator = 0;
function loop(now) {
    requestAnimationFrame(loop);
    if (!lastTime) lastTime = now;
    let dt = now - lastTime;
    lastTime = now;
    if (dt > 250) dt = STEP_MS;      // aba voltou do background: não acelera tudo
    accumulator += dt;

    let steps = 0;
    while (accumulator >= STEP_MS && steps < 5) {
        tick();
        accumulator -= STEP_MS;
        steps++;
    }
    if (steps >= 5) accumulator = 0;

    render();
}

