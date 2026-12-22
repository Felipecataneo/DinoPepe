/* =========================================================================
   PARTÍCULAS DE AMBIENTE (pólen, areia, vaga-lumes, poeira espacial)
   ========================================================================= */
let ambient = [];
function spawnAmbient() {
    if (ambient.length >= MAX_AMBIENT) return;
    const kind = THEMES[currentPhase].ambient;
    const p = { kind: kind, x: VW + rand(0, 40), y: rand(10, groundY - 5), life: rand(200, 500) };
    if (kind === 'pollen') { p.r = rand(1, 2.6); p.sp = rand(0.25, 0.6); p.bob = rand(0, 6.28); p.color = '#fff6b0'; }
    else if (kind === 'sand') { p.r = rand(6, 26); p.sp = rand(1.1, 2.2); p.color = '#e6c48a'; p.y = rand(groundY - 90, groundY - 2); }
    else if (kind === 'firefly') { p.r = rand(1.4, 2.8); p.sp = rand(0.2, 0.5); p.bob = rand(0, 6.28); p.color = '#c9ff6b'; }
    else if (kind === 'ember') { p.r = rand(0.8, 2.4); p.sp = rand(0.3, 1.1); p.bob = rand(0, 6.28); p.sobe = rand(0.3, 1.1); p.y = rand(groundY * 0.4, groundY); p.color = Math.random() < 0.3 ? '#8d8084' : '#ff9a3c'; }
    else if (kind === 'data') { p.r = rand(1.4, 3); p.sp = rand(0.5, 1.5); p.color = '#7ef0ff'; }
    else { p.r = rand(0.6, 2); p.sp = rand(0.8, 2.4); p.color = '#dfe8ff'; }
    ambient.push(p);
}

function updateAmbient() {
    if (Math.random() < 0.35) spawnAmbient();
    ambient.forEach(p => {
        p.life--;
        p.x -= gameSpeed * 0.22 * p.sp + p.sp;
        if (p.bob !== undefined) { p.bob += 0.04; p.y += Math.sin(p.bob) * 0.5; }
        if (p.sobe) p.y -= p.sobe;
    });
    ambient = ambient.filter(p => p.life > 0 && p.x > -40);
}

function drawAmbient() {
    ctx.save();
    ambient.forEach(p => {
        const fade = clamp(p.life / 80, 0, 1);
        if (p.kind === 'sand') {
            ctx.globalAlpha = 0.16 * fade;
            ctx.strokeStyle = p.color; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.r, p.y + 1); ctx.stroke();
        } else if (p.kind === 'firefly') {
            const pulse = 0.4 + 0.6 * Math.abs(Math.sin(p.bob * 1.7));
            ctx.globalAlpha = 0.75 * fade * pulse;
            ctx.shadowBlur = 10; ctx.shadowColor = p.color;
            ctx.fillStyle = p.color;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
            ctx.shadowBlur = 0;
        } else if (p.kind === 'data') {
            // bits caindo: traço vertical curto, tipo chuva de código
            ctx.globalAlpha = 0.5 * fade;
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x, p.y, p.r * 0.7, p.r * 2.4);
        } else {
            ctx.globalAlpha = 0.55 * fade;
            ctx.fillStyle = p.color;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        }
    });
    ctx.restore();
}

/* =========================================================================
   PARTÍCULAS DE AÇÃO (poeira, faíscas, destroços)
   ========================================================================= */
let particles = [];
function createParticles(x, y, color, opts) {
    opts = opts || {};
    const n = opts.count || 8;
    for (let i = 0; i < n; i++) {
        if (particles.length >= MAX_PARTICLES) return;
        const ang = opts.angle !== undefined ? opts.angle + rand(-0.6, 0.6) : rand(0, Math.PI * 2);
        const spd = opts.speed !== undefined ? opts.speed * rand(0.5, 1.3) : rand(1, 4);
        particles.push({
            x: x + rand(-3, 3), y: y + rand(-3, 3),
            vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - (opts.lift || 1.5),
            life: opts.life || 30, maxLife: opts.life || 30,
            size: opts.size || rand(2, 4.5),
            color: color,
            grav: opts.grav !== undefined ? opts.grav : 0.18,
            round: !!opts.round,
            drag: opts.drag || 1
        });
    }
}

// poeira macia sob os pés: expande e some, como poeira de verdade
function createDust(x, y, strength) {
    const n = Math.round(2 + strength * 5);
    for (let i = 0; i < n; i++) {
        if (particles.length >= MAX_PARTICLES) return;
        particles.push({
            x: x + rand(-6, 6), y: y + rand(-2, 2),
            vx: rand(-1.6, -0.2) - gameSpeed * 0.12, vy: rand(-1.2, -0.1),
            life: 26 + strength * 14, maxLife: 26 + strength * 14,
            size: rand(2.5, 5) * (0.8 + strength),
            color: shadeColor(currentTheme.soil, 30),
            grav: -0.01, round: true, drag: 0.94, grow: 0.14
        });
    }
}

function updateParticles() {
    particles = particles.filter(p => {
        p.x += p.vx; p.y += p.vy;
        p.vy += p.grav;
        if (p.drag !== 1) { p.vx *= p.drag; p.vy *= p.drag; }
        if (p.grow) p.size += p.grow;
        p.life--;
        return p.life > 0;
    });
}

function drawParticles() {
    particles.forEach(p => {
        ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1) * (p.round ? 0.5 : 1);
        ctx.fillStyle = p.color;
        if (p.round) {
            ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
        } else {
            ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        }
    });
    ctx.globalAlpha = 1;
}

/* =========================================================================
   TEXTOS FLUTUANTES
   ========================================================================= */
let floatingTexts = [];
function createFloatingText(x, y, text, color) {
    floatingTexts.push({ x, y, text, color, life: 45, max: 45, dy: -1.4 });
}
function updateFloatingTexts() {
    floatingTexts.forEach(t => { t.y += t.dy; t.dy *= 0.97; t.life--; });
    floatingTexts = floatingTexts.filter(t => t.life > 0);
}
function drawFloatingTexts() {
    ctx.font = "800 16px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
    ctx.textAlign = 'left';
    floatingTexts.forEach(t => {
        const a = clamp(t.life / t.max, 0, 1);
        ctx.globalAlpha = a;
        ctx.lineWidth = 4;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(0,0,0,0.85)';
        ctx.strokeText(t.text, t.x, t.y);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
        ctx.globalAlpha = 1;
    });
}

