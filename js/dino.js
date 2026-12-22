/* =========================================================================
   O DINO — anatomia, ciclo de corrida com IK, squash & stretch, sombra
   ========================================================================= */
let faceImage = null;

// cinemática inversa de 2 ossos: acha o joelho dado quadril e pé
function ik(hx, hy, fx, fy, l1, l2, bend) {
    let dx = fx - hx, dy = fy - hy;
    let d = Math.hypot(dx, dy);
    d = Math.min(d, l1 + l2 - 0.001) || 0.001;
    const cos = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
    const a = Math.acos(cos);
    const base = Math.atan2(dy, dx);
    const ang = base + a * bend;
    return { x: hx + Math.cos(ang) * l1, y: hy + Math.sin(ang) * l1 };
}

let jumpBuffer = 0, coyote = 0, jumpHeld = false;

const dino = {
    x: 80, y: 0, w: 48, h: 62,
    vy: 0, jumping: false, doubleJumped: false,
    runPhase: 0, blink: 0, blinkTimer: 120,
    duck: 0, ducking: false,
    squash: 0, rot: 0, dying: false,
    trail: [],

    hitbox() {
        // caixa menor que o desenho: perdoa encostões e evita frustração.
        // Agachado, o topo desce: é assim que se passa por baixo dos voadores.
        const topo = 10 + this.duck * 26;
        return { x: this.x + 10, y: this.y + topo, w: this.w - 20, h: this.h - topo - 4 };
    },

    doJump(isDouble) {
        this.vy = isDouble ? JUMP_FORCE * 0.86 : JUMP_FORCE;
        this.jumping = true;
        coyote = 0;
        if (isDouble) {
            this.doubleJumped = true;
            dblJumpSound();
            createParticles(this.x + this.w / 2, this.y + this.h, '#ffffff',
                { count: 10, angle: Math.PI / 2, speed: 2.4, life: 22, round: true, size: 3 });
        } else {
            this.doubleJumped = false;
            jumpSound();
            createDust(this.x + this.w / 2, groundY, 0.8);
        }
    },

    update() {
        if (this.dying) {
            // cai tombando para fora da tela e para (não fica somando pra sempre)
            if (this.y < VH + 200) {
                this.vy += GRAVITY_DOWN * 0.8;
                this.y += this.vy;
                this.rot += 0.11;
            }
            return;
        }

        // agachar: no chão encolhe, no ar acelera a queda
        const alvoDuck = this.ducking && !this.dying ? 1 : 0;
        this.duck += (alvoDuck - this.duck) * 0.35;
        if (this.duck < 0.01) this.duck = 0;
        if (this.ducking && this.jumping && this.vy < 8) this.vy += 1.1;

        const rising = this.vy < 0;
        this.vy += rising ? GRAVITY_UP : GRAVITY_DOWN;
        // pulo variável: soltar cedo corta a subida
        if (rising && !jumpHeld && this.vy < JUMP_FORCE * JUMP_CUT) this.vy = JUMP_FORCE * JUMP_CUT;
        this.y += this.vy;

        const floor = groundY - this.h;
        if (this.y >= floor) {
            const impact = clamp(this.vy / 16, 0, 1.4);
            if (this.jumping && impact > 0.15) {
                landSound(impact);
                createDust(this.x + this.w / 2, groundY, impact);
                this.squash = 0.5 + impact * 0.5;
                if (impact > 0.9) shakeMag = Math.max(shakeMag, 2.5);
            }
            this.y = floor;
            this.vy = 0;
            this.jumping = false;
            this.doubleJumped = false;
            coyote = COYOTE_FRAMES;
            if (jumpBuffer > 0) { jumpBuffer = 0; this.doJump(false); }
            if (gameStarted) {
                this.runPhase += gameSpeed * 0.055;
                // poeirinha constante enquanto corre
                if (animFrame % Math.max(3, Math.round(14 - gameSpeed)) === 0) {
                    createDust(this.x + 10, groundY, 0.18);
                }
            }
        } else {
            if (coyote > 0) coyote--;
            this.jumping = true;
        }

        if (jumpBuffer > 0) jumpBuffer--;
        if (this.squash > 0) this.squash *= 0.82;

        // piscada esporádica: detalhe pequeno que dá vida ao bicho
        if (this.blink > 0) this.blink--;
        else if (--this.blinkTimer <= 0) { this.blink = 7; this.blinkTimer = 100 + Math.random() * 180; }

        // rastro para o efeito de dash
        if (activePowerups.dash > 0) {
            this.trail.push({ x: this.x, y: this.y, life: 12 });
            if (this.trail.length > 8) this.trail.shift();
        }
        this.trail.forEach(t => t.life--);
        this.trail = this.trail.filter(t => t.life > 0);
    },

    body(alpha, flatColor) {
        const bx = this.x, by = this.y;
        const skin = skinShop.find(s => s.id === currentSkin) || skinShop[0];
        const bodyColor = flatColor || skin.colors.body;
        const crestColor = flatColor || skin.colors.crest;
        const dark = shadeColor(bodyColor, -32);
        const light = shadeColor(bodyColor, 26);

        const grounded = !this.jumping && !this.dying;
        const ph = this.runPhase;
        const bob = grounded ? Math.sin(ph * 2) * 1.3 : 0;

        ctx.globalAlpha = alpha;

        /* --- cauda: forma cheia e afilada, saindo atrás do quadril --- */
        const tailWag = grounded ? Math.sin(ph) * 4.5 : clamp(-this.vy * 0.55, -7, 7);
        ctx.fillStyle = bodyColor;
        ctx.beginPath();
        ctx.moveTo(bx + 12, by + 27 + bob);
        ctx.quadraticCurveTo(bx - 4, by + 24 + tailWag * 0.6 + bob, bx - 19, by + 25 + tailWag + bob);
        ctx.quadraticCurveTo(bx - 4, by + 35 + tailWag * 0.6 + bob, bx + 12, by + 40 + bob);
        ctx.closePath();
        ctx.fill();
        // sombra na parte de baixo da cauda dá volume
        ctx.fillStyle = rgba('#000000', 0.16);
        ctx.beginPath();
        ctx.moveTo(bx + 12, by + 40 + bob);
        ctx.quadraticCurveTo(bx - 4, by + 35 + tailWag * 0.6 + bob, bx - 19, by + 25 + tailWag + bob);
        ctx.quadraticCurveTo(bx - 3, by + 32 + tailWag * 0.6 + bob, bx + 12, by + 35 + bob);
        ctx.closePath();
        ctx.fill();

        /* --- perna de trás (mais escura, atrás do corpo) --- */
        this.drawLeg(bx + 17, by + 40 + bob, ph + Math.PI, dark, grounded);

        /* --- corpo --- */
        const BCX = bx + 20, BCY = by + 33, BRX = 16, BRY = 13.5;
        const bg = ctx.createLinearGradient(bx, by + 17 + bob, bx, by + 48 + bob);
        bg.addColorStop(0, light);
        bg.addColorStop(0.45, bodyColor);
        bg.addColorStop(1, dark);
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.ellipse(BCX, BCY + bob, BRX, BRY, -0.08, 0, Math.PI * 2);
        ctx.fill();

        // barriga clara
        ctx.fillStyle = rgba('#ffffff', 0.18);
        ctx.beginPath();
        ctx.ellipse(BCX + 2, BCY + 5 + bob, 11, 7.5, -0.05, 0, Math.PI * 2);
        ctx.fill();

        /* --- crista: espinhos assentados na curva das costas --- */
        ctx.fillStyle = crestColor;
        for (let i = 0; i < 5; i++) {
            const sx = bx + 7 + i * 6;
            const nx = clamp((sx - BCX) / BRX, -1, 1);
            const sy = BCY + bob - BRY * Math.sqrt(Math.max(0, 1 - nx * nx)) + 1;
            const size = 4.4 - Math.abs(i - 1.5) * 0.55;
            ctx.beginPath();
            ctx.moveTo(sx - size, sy + size * 0.5);
            ctx.lineTo(sx - size * 0.5, sy - size * 1.6);   // ponta inclinada para trás
            ctx.lineTo(sx + size, sy + size * 0.5);
            ctx.closePath();
            ctx.fill();
        }

        /* --- pescoço --- */
        ctx.strokeStyle = bodyColor;
        ctx.lineCap = 'round';
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.moveTo(bx + 27, by + 28 + bob);
        ctx.lineTo(bx + 33, by + 16 + bob);
        ctx.stroke();

        /* --- braço curto --- */
        ctx.strokeStyle = dark;
        ctx.lineWidth = 4;
        const armSwing = grounded ? Math.sin(ph + 1) * 3 : -4;
        ctx.beginPath();
        ctx.moveTo(bx + 28, by + 32 + bob);
        ctx.lineTo(bx + 34, by + 35 + armSwing + bob);
        ctx.stroke();

        /* --- cabeça --- */
        const hx = bx + 35, hy = by + 12 + bob;
        const hg = ctx.createLinearGradient(hx, hy - 11, hx, hy + 11);
        hg.addColorStop(0, light);
        hg.addColorStop(1, bodyColor);
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.ellipse(hx, hy, 12, 10.5, 0, 0, Math.PI * 2);
        ctx.fill();
        // focinho
        ctx.beginPath();
        ctx.moveTo(hx + 4, hy - 5);
        ctx.quadraticCurveTo(hx + 17, hy - 4, hx + 16, hy + 3);
        ctx.quadraticCurveTo(hx + 12, hy + 7, hx + 3, hy + 6);
        ctx.closePath();
        ctx.fill();
        // narina + boca
        ctx.fillStyle = dark;
        ctx.beginPath(); ctx.arc(hx + 13, hy - 1.5, 1.2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = dark; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(hx + 5, hy + 4.5); ctx.lineTo(hx + 14.5, hy + 3); ctx.stroke();

        /* --- rosto: foto do Pedro ou olho desenhado --- */
        if (faceImage) {
            ctx.save();
            ctx.beginPath(); ctx.arc(hx, hy, 10, 0, Math.PI * 2); ctx.clip();
            ctx.drawImage(faceImage, hx - 10, hy - 10, 20, 20);
            ctx.restore();
            ctx.strokeStyle = rgba('#000000', 0.25);
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(hx, hy, 10, 0, Math.PI * 2); ctx.stroke();
        } else {
            const ex = hx + 4, ey = hy - 3.5;
            if (this.blink > 0 || this.dying) {
                ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 1.8;
                ctx.beginPath();
                if (this.dying) { ctx.moveTo(ex - 3, ey - 3); ctx.lineTo(ex + 3, ey + 3); ctx.moveTo(ex + 3, ey - 3); ctx.lineTo(ex - 3, ey + 3); }
                else { ctx.moveTo(ex - 3.5, ey); ctx.lineTo(ex + 3.5, ey); }
                ctx.stroke();
            } else {
                ctx.fillStyle = '#fff';
                ctx.beginPath(); ctx.arc(ex, ey, 4, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#1b1b1b';
                ctx.beginPath(); ctx.arc(ex + 1.2, ey + 0.3, 2, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = 'rgba(255,255,255,0.9)';
                ctx.beginPath(); ctx.arc(ex + 2.2, ey - 1.2, 0.8, 0, Math.PI * 2); ctx.fill();
            }
            // sobrancelha dá expressão
            ctx.strokeStyle = shadeColor(bodyColor, -45); ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(ex - 4, ey - 6); ctx.lineTo(ex + 4, ey - 7.5); ctx.stroke();
        }

        /* --- perna da frente --- */
        this.drawLeg(bx + 25, by + 40 + bob, ph, bodyColor, grounded);

        /* --- chapéu --- */
        if (currentHat !== 'none' && hatEmoji[currentHat]) {
            ctx.font = "22px Arial";
            ctx.textAlign = 'center';
            ctx.fillText(hatEmoji[currentHat], hx - 1, hy - 6);
            ctx.textAlign = 'left';
        }

        ctx.globalAlpha = 1;
    },

    drawLeg(hipX, hipY, phase, color, grounded) {
        let fx, fy;
        const groundLine = this.y + this.h;
        if (grounded) {
            // ciclo de corrida: o pé descreve uma elipse achatada
            fx = hipX + Math.cos(phase) * 8;
            fy = groundLine - Math.max(0, Math.sin(phase)) * 11;
        } else {
            // no ar as pernas recolhem, e esticam ao descer
            const t = clamp(this.vy / 12, -1, 1);
            fx = hipX + 5 - t * 4;
            fy = groundLine - 13 + t * 9;
        }
        const knee = ik(hipX, hipY, fx, fy, 12, 12, 1);

        ctx.strokeStyle = color;
        ctx.lineCap = 'round';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(hipX, hipY);
        ctx.lineTo(knee.x, knee.y);
        ctx.stroke();
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(knee.x, knee.y);
        ctx.lineTo(fx, fy);
        ctx.stroke();

        // pé
        ctx.fillStyle = '#ff8c42';
        ctx.beginPath();
        ctx.ellipse(fx + 2, fy + 1, 7, 3, 0, 0, Math.PI * 2);
        ctx.fill();
    },

    draw() {
        const feetY = this.y + this.h;
        const above = clamp(groundY - feetY, 0, 200);

        /* sombra: encolhe e clareia conforme sobe — leitura de altura */
        const k = 1 - above / 190;
        ctx.save();
        ctx.globalAlpha = 0.05 + 0.28 * Math.max(0, k);
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.ellipse(this.x + this.w / 2, groundY + 5, 21 * (0.5 + 0.5 * Math.max(0, k)), 5 * (0.45 + 0.55 * Math.max(0, k)), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        /* rastro do dash */
        if (this.trail.length) {
            this.trail.forEach((t, i) => {
                ctx.save();
                const ox = this.x, oy = this.y;
                this.x = t.x; this.y = t.y;
                this.body(0.10 * (i / this.trail.length), '#ffe680');
                this.x = ox; this.y = oy;
                ctx.restore();
            });
        }

        ctx.save();

        // squash & stretch em torno dos pés
        const stretch = this.dying ? 1 : clamp(1 + (-this.vy) * 0.010, 0.86, 1.16);
        let sy = this.squash > 0.02 ? 1 - this.squash * 0.22 : stretch;
        let sx = 1 / sy;
        if (this.duck > 0.01) { sy *= 1 - this.duck * 0.42; sx *= 1 + this.duck * 0.26; }
        const lean = this.dying ? 0 : clamp((gameSpeed - 5) * 0.012, 0, 0.14);

        ctx.translate(this.x + this.w / 2, feetY);
        ctx.rotate(this.rot + lean);
        ctx.scale(sx, sy);
        ctx.translate(-(this.x + this.w / 2), -feetY);

        this.body(1, null);

        ctx.restore();

        /* escudo por cima de tudo */
        if (activePowerups.shield > 0) {
            const cx = this.x + this.w / 2, cy = this.y + this.h / 2;
            const flick = activePowerups.shield < 60 && animFrame % 10 < 5 ? 0.25 : 1;
            ctx.save();
            const sg = ctx.createRadialGradient(cx, cy, 18, cx, cy, 36);
            sg.addColorStop(0, 'rgba(80,180,255,0)');
            sg.addColorStop(0.75, `rgba(80,180,255,${0.18 * flick})`);
            sg.addColorStop(1, `rgba(160,220,255,${0.45 * flick})`);
            ctx.fillStyle = sg;
            ctx.beginPath(); ctx.arc(cx, cy, 36, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = `rgba(200,240,255,${(0.5 + Math.sin(animFrame * 0.15) * 0.25) * flick})`;
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(cx, cy, 36, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
        }
    }
};

