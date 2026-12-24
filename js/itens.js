/* =========================================================================
   POWER-UPS
   ========================================================================= */
let activePowerups = { shield: 0, magnet: 0, slowmo: 0, dash: 0 };
let powerups = [];
let powerupTimer = 0;

function createPowerup() {
    if (powerups.length >= MAX_POWERUPS) return;
    const types = ['shield', 'magnet', 'slowmo', 'dash'];
    powerups.push({
        x: VW + 30,
        y: groundY - 80 - Math.random() * 60,
        w: 30, h: 30,
        type: types[Math.floor(Math.random() * types.length)],
        float: 0
    });
}

function updatePowerups() {
    powerupTimer++;
    if (powerupTimer > 600 && Math.random() < 0.01) { createPowerup(); powerupTimer = 0; }

    const box = dino.hitbox();
    powerups.forEach(p => {
        p.x -= gameSpeed;
        p.float += 0.09;

        if (activePowerups.magnet > 0) {
            const dx = dino.x - p.x, dy = dino.y - p.y;
            if (Math.hypot(dx, dy) < 170) { p.x += dx * 0.08; p.y += dy * 0.08; }
        }

        if (box.x < p.x + p.w && box.x + box.w > p.x && box.y < p.y + p.h && box.y + box.h > p.y) {
            activePowerups[p.type] = powerupDur();
            powerupSound();
            createParticles(p.x + p.w / 2, p.y + p.h / 2, '#ffd700', { count: 14, speed: 3.5 });
            createFloatingText(dino.x, dino.y - 20, p.type.toUpperCase() + "!", "#fff");
            p.collected = true;
            flash = Math.max(flash, 0.18);
            if (p.type === 'dash') { dashSound(); shakeMag = Math.max(shakeMag, 5); }
        }
    });

    powerups = powerups.filter(p => !p.collected && p.x + p.w > 0);

    Object.keys(activePowerups).forEach(k => { if (activePowerups[k] > 0) activePowerups[k]--; });

    if (activePowerups.dash > 0) gameSpeed = Math.max(15, baseGameSpeed * 1.8);
    else if (activePowerups.slowmo > 0) gameSpeed = baseGameSpeed * 0.5;
    else gameSpeed = baseGameSpeed;
}

function drawPowerups() {
    powerups.forEach(p => {
        const y = p.y + Math.sin(p.float) * 6;
        const cx = p.x + p.w / 2, cy = y + p.h / 2;
        const pulse = 0.6 + 0.4 * Math.sin(p.float * 2);

        ctx.save();
        // aura
        const aura = ctx.createRadialGradient(cx, cy, 2, cx, cy, 26);
        aura.addColorStop(0, 'rgba(255,225,120,0.45)');
        aura.addColorStop(1, 'rgba(255,225,120,0)');
        ctx.fillStyle = aura;
        ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2); ctx.fill();

        // anel giratório
        ctx.strokeStyle = `rgba(255,255,255,${0.35 * pulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 16, 16 * Math.abs(Math.cos(p.float * 1.5)), 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.font = '22px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const icon = p.type === 'shield' ? '🛡️' : p.type === 'magnet' ? '🧲' : p.type === 'slowmo' ? '⏱️' : '⚡';
        ctx.fillText(icon, cx, cy + 1);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.restore();
    });
}

function drawPowerupBar() {
    let html = '';
    if (activePowerups.shield > 0) html += `<span class="active-powerup">🛡️ ${Math.ceil(activePowerups.shield / 60)}s</span>`;
    if (activePowerups.magnet > 0) html += `<span class="active-powerup">🧲 ${Math.ceil(activePowerups.magnet / 60)}s</span>`;
    if (activePowerups.slowmo > 0) html += `<span class="active-powerup">⏱️ ${Math.ceil(activePowerups.slowmo / 60)}s</span>`;
    if (activePowerups.dash > 0) html += `<span class="active-powerup dash">⚡ ${Math.ceil(activePowerups.dash / 60)}s</span>`;
    html += hudPoder();
    const bar = document.getElementById('powerupBar');
    if (bar.innerHTML !== html) bar.innerHTML = html;
}

/* =========================================================================
   MOEDAS
   ========================================================================= */
let coins = [];
let coinTimer = 0;

function createCoin() {
    if (coins.length >= MAX_COINS) return;
    const pattern = Math.random();
    if (pattern < 0.4) {
        coins.push({ x: VW + 30, y: groundY - 60 - Math.random() * 80, w: 20, h: 20, spin: Math.random() * 6 });
    } else if (pattern < 0.75) {
        const startY = groundY - 100;
        for (let i = 0; i < 5; i++) {
            coins.push({ x: VW + 30 + i * 38, y: startY, w: 20, h: 20, spin: i * 0.5 });
        }
    } else {
        // arco de moedas acompanhando a curva do pulo
        for (let i = 0; i < 6; i++) {
            const t = i / 5;
            coins.push({
                x: VW + 30 + i * 36,
                y: groundY - 45 - Math.sin(t * Math.PI) * 85,
                w: 20, h: 20, spin: i * 0.4
            });
        }
    }
}

function updateCoins() {
    coinTimer++;
    if (coinTimer > 120) { createCoin(); coinTimer = 0; }

    const box = dino.hitbox();
    coins.forEach(c => {
        c.x -= gameSpeed;
        c.spin += 0.14;

        const raio = activePowerups.magnet > 0 ? 220 : temPoder('ima') ? IMA_RAIO : 0;
        if (raio) {
            // desconta a rolagem: sem isso o puxão empata com o chão e a moeda para atrás do Dino
            const dx = box.x + box.w / 2 - c.x - c.w / 2, dy = box.y + box.h / 2 - c.y - c.h / 2;
            if (Math.hypot(dx, dy) < raio) { c.x += gameSpeed + dx * 0.16; c.y += dy * 0.16; }
        }

        if (box.x < c.x + c.w && box.x + box.w > c.x && box.y < c.y + c.h && box.y + box.h > c.y) {
            ganharMoedas(COIN_RUN); runCoins += COIN_RUN; score += 5; coinSound();
            addCombo();
            createParticles(c.x + c.w / 2, c.y + c.h / 2, '#FFD700', { count: 7, speed: 2.6, life: 22, size: 2.5 });
            createFloatingText(c.x, c.y, "+" + COIN_RUN + " 🪙", "#FFD700");
            c.collected = true;
            saveGameData();

        }
    });

    coins = coins.filter(c => !c.collected && c.x + c.w > 0);
}

function drawCoins() {
    coins.forEach(c => {
        const cx = c.x + c.w / 2, cy = c.y + c.h / 2;
        const scale = Math.abs(Math.cos(c.spin));
        const edge = scale < 0.25;

        // sombra no chão
        ctx.globalAlpha = 0.12;
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.ellipse(cx, groundY + 5, 7, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(Math.max(0.08, scale), 1);

        const g = ctx.createLinearGradient(-10, -10, 10, 10);
        g.addColorStop(0, '#fff6c0');
        g.addColorStop(0.45, '#FFD700');
        g.addColorStop(1, '#c98f00');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();

        ctx.strokeStyle = edge ? '#a87400' : '#b8860b';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        if (!edge) {
            ctx.strokeStyle = 'rgba(255,255,255,0.65)';
            ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.arc(0, 0, 6.5, Math.PI * 0.9, Math.PI * 1.6); ctx.stroke();
            ctx.fillStyle = '#a87400';
            ctx.font = 'bold 11px Arial';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('$', 0, 0.5);
            ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        }
        ctx.restore();
    });
}

