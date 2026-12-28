/* =========================================================================
   HUD / COLISÃO / FIM DE JOGO
   ========================================================================= */
const hudCache = {};
function drawScore() {
    const sc = Math.floor(score);
    if (hudCache.sc !== sc) {
        hudCache.sc = sc;
        document.getElementById('scoreVal').textContent = sc.toLocaleString('pt-BR');
    }
    if (hudCache.coins !== totalCoins) {
        hudCache.coins = totalCoins;
        document.getElementById('coinVal').textContent = totalCoins.toLocaleString('pt-BR');
    }
    const bestNow = bestOf(sessionMode);
    if (hudCache.best !== bestNow) {
        hudCache.best = bestNow;
        document.getElementById('bestVal').textContent = bestNow.toLocaleString('pt-BR');
    }
    if (hudCache.lvl !== playerLevel) {
        hudCache.lvl = playerLevel;
        document.getElementById('lvlVal').textContent = playerLevel;
    }
    if (hudCache.xp !== playerXP) {
        hudCache.xp = playerXP;
        document.getElementById('xpFill').style.width = (xpInto() / 10) + '%';
    }
    if (hudCache.combo !== combo) {
        hudCache.combo = combo;
        const chip = document.getElementById('comboChip');
        chip.textContent = 'x' + combo + ' 🔥';
        chip.classList.toggle('on', combo > 1);
        chip.classList.toggle('hot', combo >= 10);
    }
}

function checkCollision() {
    const b = dino.hitbox();
    for (let o of obstacles) {
        if (b.x < o.x + o.w && b.x + b.w > o.x && b.y < o.y + o.h && b.y + b.h > o.y) {
            if (activePowerups.dash > 0) {
                matarGrupo(o);
                createParticles(o.x + o.w / 2, o.y + o.h / 2, '#ffb300', { count: 18, speed: 5, life: 34 });
                createParticles(o.x + o.w / 2, o.y + o.h / 2, '#ffffff', { count: 8, speed: 7, life: 20, size: 2 });
                killSound();
                shakeMag = Math.max(shakeMag, 7);
                hitStop = 3;
                flash = Math.max(flash, 0.22);
                score += 50;
                addCombo();
                createFloatingText(o.x, o.y - 20, `+50 KILL! 💀`, "#FF5252");
                runKills++;
                unlockAchievement('first_blood');
                return false;
            }
            if (dino.meteoro) { quebrarObstaculo(o); return false; }
            if (activePowerups.shield > 0) {
                // o escudo aguenta uma pancada e some
                activePowerups.shield = 0;
                matarGrupo(o);
                createParticles(o.x + o.w / 2, o.y + o.h / 2, '#7fd8ff', { count: 20, speed: 5, life: 30 });
                createFloatingText(dino.x, dino.y - 24, "ESCUDO QUEBROU!", "#7fd8ff");
                hitSound();
                shakeMag = Math.max(shakeMag, 8);
                hitStop = 6;
                combo = 0;
                return false;
            }
            if (cascaSegura()) { matarGrupo(o); return false; }
            return true;
        }
    }
    return false;
}

function endGame() {
    if (gameOver) return;
    gameOver = true;
    bgMusic.pause();

    if (gameMode === 'fire') {
        boomSound();
        fire.aiming = false;
        shakeMag = 16; hitStop = 8; flash = 0.5;
        deathTimer = 70;
        finishScoreboard();
        return;
    }

    if (gameMode === 'ship') {
        boomSound();
        ship.dying = true;
        ship.vy = -5;
        shakeMag = 18;
        hitStop = 9;
        flash = 0.6;
        deathTimer = 70;
        createParticles(ship.x, ship.y, '#ffb300', { count: 26, speed: 7, life: 44 });
        createParticles(ship.x, ship.y, '#ff5252', { count: 18, speed: 5, life: 38 });
        createParticles(ship.x, ship.y, '#ffffff', { count: 12, speed: 9, life: 22, size: 2 });
        finishScoreboard();
        return;
    }

    if (gameMode === 'real') {
        mu.fim = true; boomSound(); selvaSilencio();
        shakeMag = 16; hitStop = 8; flash = 0.5; deathTimer = 70;
        finishScoreboard();
        return;
    }

    if (gameMode === 'mundo') mu.fim = true;
    hitSound();
    dino.dying = true;
    dino.vy = -7.5;
    dino.rot = 0;
    shakeMag = 14;
    hitStop = 8;
    flash = 0.5;
    deathTimer = 60;

    createParticles(dino.x + dino.w / 2, dino.y + dino.h / 2, '#ff5252', { count: 20, speed: 5, life: 40 });
    createDust(dino.x + dino.w / 2, groundY, 1.4);

    finishScoreboard();
}

function finishScoreboard() {
    const finalScoreNum = Math.floor(score);

    // bônus de partida: é ele que torna a loja alcançável
    // o combo é teto-limitado: no Modo Nave ele encadeia quase infinito
    // (fileiras de moedas renovam o timer) e sozinho pagava a loja inteira
    // no espaço a pontuação sobe bem mais rápido, então o divisor é maior
    // no Modo Fogo a pontuação é ~5x a da corrida (medido com bots), então o
    // divisor e o XP acompanham para a loja não sair em meia dúzia de partidas
    const divisor = sessionMode === 'fire' ? 12 : (sessionMode === 'ship' || gameMode === 'ship') ? 6 : 3;
    const bonus = Math.floor(finalScoreNum / divisor) + Math.min(runMaxCombo, 25) * 6;
    const xpGain = Math.floor(finalScoreNum / (sessionMode === 'fire' ? 30 : 10));
    ganharMoedas(bonus);
    playerXP += xpGain;
    const antesLevel = playerLevel;
    playerLevel = Math.floor(playerXP / 1000) + 1;
    localStorage.setItem(K("xp"), playerXP);

    document.getElementById("goPayCoins").textContent = '+' + bonus.toLocaleString('pt-BR') + ' 🪙';
    document.getElementById("goPayXp").textContent = '+' + xpGain + ' XP';
    const up = document.getElementById("goLevelUp");
    up.classList.toggle('on', playerLevel > antesLevel);
    if (playerLevel > antesLevel) up.textContent = `⬆ LEVEL ${playerLevel}! ${levelPerks()}`;

    const prev = bestOf(sessionMode);
    const isRecord = finalScoreNum > prev;
    if (isRecord) {
        if (sessionMode === 'ship') {
            bestShip = finalScoreNum;
            localStorage.setItem(K("recorde_nave"), bestShip);
        } else if (sessionMode === 'fire') {
            bestFire = finalScoreNum;
            localStorage.setItem(K("recorde_fogo"), bestFire);
        } else if (sessionMode === 'mundo') {
            salvarRecordeMundo(finalScoreNum);
        } else {
            bestScore = finalScoreNum;
        }
    }
    // salva sempre: antes só salvava em recorde e o bônus da partida se
    // perdia ao fechar o jogo ou trocar de perfil
    saveGameData();

    document.getElementById("goGap").innerHTML = (!isRecord && prev > finalScoreNum)
        ? `Faltaram <b>${(prev - finalScoreNum + 1).toLocaleString('pt-BR')}</b> pontos para bater o recorde` : '';

    document.getElementById("goModeTag").textContent =
        sessionMode === 'fire' ? `🔥 Modo Fogo · onda ${fire.wave}`
        : sessionMode === 'mundo' ? `${mu.dificil ? '👑 Difícil · ' : mundo.icone + ' '}${mundo.trechos[mu.trecho].nome}`
        : sessionMode === 'ship' ? '🚀 Modo Nave'
        : gameMode === 'ship' ? '🦖 Corrida → 🚀 Espaço'
        : '🦖 Corrida';
    document.getElementById("finalScoreBig").textContent = finalScoreNum.toLocaleString('pt-BR');
    document.getElementById("goCoins").textContent = totalCoins.toLocaleString('pt-BR');
    document.getElementById("goBest").textContent = bestOf(sessionMode).toLocaleString('pt-BR');
    document.getElementById("goCombo").textContent = "x" + runMaxCombo;
    document.getElementById("goLevel").textContent = playerLevel;
    document.getElementById("recordBadge").classList.toggle("on", isRecord);

    document.getElementById("pauseBtn").style.display = "none";
    document.getElementById("shopBtn").style.display = "none";
}


