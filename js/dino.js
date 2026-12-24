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
    duck: 0, ducking: false, impulso: false,
    terceiro: false, planando: false, meteoro: false, gelo: 0,      // poderes.js
    chao: 0,          // altura do piso sob os pés (Infinity = buraco)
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
            createDust(this.x + this.w / 2, this.y + this.h, 0.8);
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
        // meteoro só com altura de sobra e chão embaixo: arrastar para agachar não dispara
        const alto = this.chao - this.y - this.h;
        if (this.ducking && this.jumping && !this.meteoro && alto > 50 && alto < 900 && temPoder('meteoro')) { this.meteoro = true; dashSound(); }
        if (this.meteoro) this.vy = Math.max(this.vy, 15);
        cascaTick();

        const rising = this.vy < 0;
        this.vy += rising ? GRAVITY_UP : GRAVITY_DOWN;
        this.planando = !rising && jumpHeld && this.jumping && !this.ducking && temPoder('planar');
        if (this.planando) this.vy = Math.min(this.vy, 2.6);
        // pulo variável: soltar cedo corta a subida
        if (!rising) this.impulso = false;
        if (rising && !jumpHeld && !this.impulso && this.vy < JUMP_FORCE * JUMP_CUT) this.vy = JUMP_FORCE * JUMP_CUT;
        const pesAntes = this.y + this.h;
        this.y += this.vy;

        // na corrida o piso é sempre o chão; nos mundos há plataformas e buracos
        this.chao = gameMode === 'mundo' ? mundoPiso(pesAntes) : groundY;
        const floor = this.chao - this.h;
        if (this.y >= floor) {
            const impact = clamp(this.vy / 16, 0, 1.4);
            if (this.jumping && impact > 0.15) {
                landSound(impact);
                createDust(this.x + this.w / 2, this.chao, impact);
                this.squash = 0.5 + impact * 0.5;
                if (impact > 0.9) shakeMag = Math.max(shakeMag, 2.5);
            }
            this.y = floor;
            this.vy = 0;
            this.jumping = false;
            this.doubleJumped = false;
            this.terceiro = false;
            if (this.meteoro) impactoMeteoro();
            coyote = COYOTE_FRAMES;
            if (jumpBuffer > 0) { jumpBuffer = 0; this.doJump(false); }
            if (gameStarted) {
                this.runPhase += gameSpeed * 0.055;
                // poeirinha constante enquanto corre
                if (animFrame % Math.max(3, Math.round(14 - gameSpeed)) === 0) {
                    createDust(this.x + 10, this.chao, 0.18);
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

    // tronco + cauda + pescoço num contorno só (coordenadas locais do Dino)
    contorno(w) {
        ctx.beginPath();
        ctx.moveTo(-27, 24 + w);
        ctx.bezierCurveTo(-14, 26 + w * 0.8, -4, 22 + w * 0.2, 7, 20);
        ctx.bezierCurveTo(15, 16, 21, 18, 25, 12);
        ctx.bezierCurveTo(27, 8, 28, 5, 32, 4);
        ctx.lineTo(42, 14);
        ctx.bezierCurveTo(40, 19, 38, 21, 38, 26);
        ctx.bezierCurveTo(39, 36, 33, 46, 22, 47);
        ctx.bezierCurveTo(10, 47, 4, 41, -5, 34 + w * 0.4);
        ctx.bezierCurveTo(-13, 30 + w * 0.8, -20, 28 + w, -27, 24 + w);
        ctx.closePath();
    },

    body(alpha, flatColor) {
        const skin = skinShop.find(s => s.id === currentSkin) || skinShop[0];
        const cor = flatColor || skin.colors.body;
        const crista = flatColor || skin.colors.crest;
        const escuro = shadeColor(cor, -30), claro = shadeColor(cor, 24), breu = shadeColor(cor, -48);
        const barriga = flatColor || lerpColor(cor, '#fff2cf', 0.62);
        // a luz de contorno puxa a cor do céu da fase: é o que "cola" o Dino no cenário
        const contra = lerpColor(currentTheme.horizon, '#ffffff', 0.35);

        const grounded = !this.jumping && !this.dying;
        const ph = this.runPhase;
        const bob = grounded ? Math.sin(ph * 2) * 1.3 : 0;
        const w = grounded ? Math.sin(ph) * 4.5 : clamp(-this.vy * 0.75, -9, 9);

        ctx.save();
        ctx.globalAlpha = alpha;
        this.drawLeg(this.x + 15, this.y + 38 + bob, ph + Math.PI, escuro, grounded, breu);

        ctx.translate(this.x, this.y + bob);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';

        /* --- espinhos: atrás do contorno, do pescoço à cauda --- */
        ctx.fillStyle = crista;
        [[-16, 25, 4, .8], [-8, 23, 5, .5], [0, 21.5, 6.5, .1], [8, 20, 8, 0], [16, 17.5, 8, 0], [22.5, 14, 6.5, 0], [26, 8, 5, 0]].forEach(([x, y, t, k]) => {
            y += w * k;
            ctx.beginPath(); ctx.moveTo(x - t * 0.7, y + 3); ctx.quadraticCurveTo(x - t * 0.8, y - t * 0.6, x - t * 0.9, y - t * 1.15);
            ctx.quadraticCurveTo(x + t * 0.3, y - t * 0.6, x + t * 0.75, y + 2); ctx.closePath(); ctx.fill();
        });

        /* --- corpo --- */
        const g = ctx.createLinearGradient(0, 8, 0, 48);
        g.addColorStop(0, claro); g.addColorStop(0.42, cor); g.addColorStop(1, escuro);
        this.contorno(w);
        ctx.fillStyle = flatColor || g;
        ctx.fill();
        if (!flatColor) {
            ctx.save();
            this.contorno(w); ctx.clip();
            // barriga clara com placas
            ctx.fillStyle = barriga;
            ctx.beginPath(); ctx.moveTo(43, 14); ctx.bezierCurveTo(33, 22, 36, 38, 20, 41.5); ctx.bezierCurveTo(8, 43, 0, 38, -10, 32 + w * 0.7);
            ctx.lineTo(-4, 52); ctx.lineTo(46, 52); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = rgba(breu, 0.28); ctx.lineWidth = 0.9;
            for (let i = 0; i < 8; i++) { const t = i / 7; ctx.beginPath(); ctx.moveTo(35 - t * 24, 22 + Math.sqrt(t) * 20); ctx.lineTo(43 - t * 26, 22 + t * 27); ctx.stroke(); }
            // escamas: fileiras de arquinhos no dorso
            ctx.strokeStyle = rgba(breu, 0.36); ctx.lineWidth = 0.8;
            ctx.beginPath();
            for (let l = 0; l < 5; l++) for (let x = -14 + (l % 2) * 2.2; x < 34; x += 4.4) {
                const y = 23 + l * 3.4 - Math.max(0, x - 14) * 0.38 + (x < 4 ? w * (4 - x) / 26 : 0);
                ctx.moveTo(x - 1.9, y); ctx.arc(x, y, 1.9, Math.PI, 0, true);
            }
            ctx.stroke();
            // listras de camuflagem
            ctx.fillStyle = rgba(breu, 0.34);
            for (let i = 0; i < 6; i++) {
                const x = -13 + i * 7.4, y = (i < 2 ? 25 : 21 - i * 0.9) + (i < 2 ? w * 0.5 : 0);
                ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.quadraticCurveTo(x + 5, y + 5, x + 1.5, y + 11 + (i % 2) * 3); ctx.quadraticCurveTo(x + 0.5, y + 3, x - 2.6, y - 5); ctx.fill();
            }
            // sombra própria embaixo
            const so = ctx.createLinearGradient(0, 34, 0, 50);
            so.addColorStop(0, 'rgba(0,0,0,0)'); so.addColorStop(1, 'rgba(0,0,0,0.34)');
            ctx.fillStyle = so; ctx.fillRect(-30, 30, 80, 24);
            // luz de contorno só no dorso
            ctx.beginPath(); ctx.moveTo(-27, 24 + w); ctx.bezierCurveTo(-14, 26 + w * 0.8, -4, 22 + w * 0.2, 7, 20); ctx.bezierCurveTo(15, 16, 21, 18, 25, 12); ctx.bezierCurveTo(27, 8, 28, 5, 32, 4);
            ctx.strokeStyle = rgba(contra, 0.6); ctx.lineWidth = 2; ctx.stroke();
            ctx.restore();
        }

        this.cabeca(cor, claro, escuro, breu, barriga, contra, flatColor);

        /* --- bracinho com garras --- */
        const bal = grounded ? Math.sin(ph + 1) * 2.6 : -4;
        ctx.strokeStyle = escuro; ctx.lineWidth = 4.4;
        ctx.beginPath(); ctx.moveTo(31, 28); ctx.lineTo(35, 34 + bal * 0.4); ctx.stroke();
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(35, 34 + bal * 0.4); ctx.lineTo(41, 32.5 + bal); ctx.stroke();
        ctx.strokeStyle = flatColor || '#f4ead2'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(41.5, 32 + bal); ctx.lineTo(44.2, 33.6 + bal); ctx.moveTo(41, 33.4 + bal); ctx.lineTo(42.8, 36 + bal); ctx.stroke();

        ctx.translate(-this.x, -this.y - bob);
        this.drawLeg(this.x + 23, this.y + 38 + bob, ph, cor, grounded, escuro);
        ctx.restore();
        ctx.globalAlpha = 1;
    },

    cabeca(cor, claro, escuro, breu, barriga, contra, flat) {
        ctx.save();
        ctx.translate(35, 11);
        // olha para onde vai: sobe com o pulo, baixa na queda
        ctx.rotate(this.dying ? -0.4 : clamp(this.vy * 0.022, -0.2, 0.26));
        const boca = this.dying ? 6 : this.jumping ? 4.5 : 0.9 + Math.max(0, Math.sin(this.runPhase)) * 1.3;

        // mandíbula
        ctx.fillStyle = flat || '#7a1f2b';
        ctx.beginPath(); ctx.moveTo(1, 3); ctx.lineTo(18, 3.5); ctx.lineTo(16, 5 + boca); ctx.lineTo(1, 7); ctx.fill();
        if (!flat && boca > 3) { ctx.fillStyle = '#e8697d'; ctx.beginPath(); ctx.ellipse(10, 4.6 + boca * 0.6, 6, 1.6, 0.12, 0, 7); ctx.fill(); }
        ctx.fillStyle = flat || lerpColor(escuro, barriga, 0.3);
        ctx.beginPath(); ctx.moveTo(-5, 3); ctx.quadraticCurveTo(4, 5 + boca * 0.4, 16.5, 4.6 + boca); ctx.quadraticCurveTo(17.5, 7.4 + boca, 13, 8.6 + boca); ctx.quadraticCurveTo(2, 11.5 + boca * 0.4, -7, 8); ctx.closePath(); ctx.fill();

        // crânio e focinho
        const g = ctx.createLinearGradient(0, -11, 0, 7);
        g.addColorStop(0, claro); g.addColorStop(1, cor);
        ctx.fillStyle = flat || g;
        const cranio = () => {
            ctx.beginPath(); ctx.moveTo(-10, 5); ctx.bezierCurveTo(-13, -5, -7, -11.5, 1, -11.5);
            ctx.bezierCurveTo(7, -11.5, 8, -7.5, 13, -6.8); ctx.bezierCurveTo(19, -6.2, 21, -2, 19.6, 3);
            ctx.quadraticCurveTo(13, 5.4, 4, 4.6); ctx.quadraticCurveTo(-3, 8, -10, 5); ctx.closePath();
        };
        cranio(); ctx.fill();
        if (!flat) {
            ctx.save(); cranio(); ctx.clip();
            ctx.fillStyle = rgba(breu, 0.24);
            [[-6, 1, 1.3], [-2, 3, 1], [-8, -3, 1.1], [9, -4, 1], [12, -1, .9], [-4, -8, 1.2]].forEach(q => { ctx.beginPath(); ctx.arc(q[0], q[1], q[2], 0, 7); ctx.fill(); });
            ctx.strokeStyle = rgba(contra, 0.6); ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.moveTo(-10, -6); ctx.bezierCurveTo(-6, -11.5, -3, -11.5, 1, -11.5); ctx.bezierCurveTo(7, -11.5, 8, -7.5, 13, -6.8); ctx.stroke();
            ctx.restore();
            // dentes e narina
            ctx.fillStyle = '#fffbea';
            for (let i = 0; i < 5; i++) { const x = 7 + i * 2.7; ctx.beginPath(); ctx.moveTo(x - 1.1, 4.2 - i * 0.2); ctx.lineTo(x, 7 - i * 0.2); ctx.lineTo(x + 1.1, 4.1 - i * 0.2); ctx.fill(); }
            ctx.fillStyle = breu; ctx.beginPath(); ctx.ellipse(16.4, -3, 1.3, 0.9, 0.5, 0, 7); ctx.fill();
        }

        /* --- rosto: foto do Pedro ou olho desenhado --- */
        if (faceImage && !flat) {
            ctx.save();
            ctx.beginPath(); ctx.arc(-1, -2, 10.5, 0, 7); ctx.clip();
            ctx.drawImage(faceImage, -11.5, -12.5, 21, 21);
            ctx.restore();
            ctx.strokeStyle = escuro; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(-1, -2, 10.5, 0, 7); ctx.stroke();
        } else if (!flat) {
            const x = 3, y = -5;
            ctx.strokeStyle = '#17130f';
            if (this.dying) { ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x - 3, y - 3); ctx.lineTo(x + 3, y + 3); ctx.moveTo(x + 3, y - 3); ctx.lineTo(x - 3, y + 3); ctx.stroke(); }
            else if (this.blink > 0) { ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x - 3.5, y); ctx.lineTo(x + 3.5, y + 0.4); ctx.stroke(); }
            else {
                const o = ctx.createRadialGradient(x + 0.6, y, 0.5, x, y, 4);
                o.addColorStop(0, '#fff3a0'); o.addColorStop(1, '#f0a21c');
                ctx.fillStyle = '#17130f'; ctx.beginPath(); ctx.arc(x, y, 4.3, 0, 7); ctx.fill();
                ctx.fillStyle = o; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 7); ctx.fill();
                ctx.fillStyle = '#17130f'; ctx.beginPath(); ctx.ellipse(x + 0.9, y, 1.2, 2.7, 0, 0, 7); ctx.fill();
                ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + 1.9, y - 1.4, 0.9, 0, 7); ctx.fill();
            }
            // pálpebra pesada: olhar de predador
            ctx.strokeStyle = breu; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.moveTo(x - 4.6, y - 3.8); ctx.quadraticCurveTo(x + 1, y - 5, x + 5.4, y - 1.8); ctx.stroke();
        }

        if (currentHat !== 'none' && hatEmoji[currentHat] && !flat) {
            ctx.font = "22px Arial"; ctx.textAlign = 'center';
            ctx.fillText(hatEmoji[currentHat], -1, -7);
            ctx.textAlign = 'left';
        }
        ctx.restore();
    },

    drawLeg(hipX, hipY, phase, color, grounded, sombra) {
        let fx, fy, pe = 0;
        const groundLine = this.y + this.h;
        if (grounded) {
            // ciclo de corrida: o pé descreve uma elipse achatada
            fx = hipX + Math.cos(phase) * 11;
            fy = groundLine - 2 - Math.max(0, Math.sin(phase)) * 13;
            pe = Math.max(0, Math.sin(phase)) * 0.8;
        } else {
            // no ar as pernas recolhem, e esticam ao descer
            const t = clamp(this.vy / 12, -1, 1);
            fx = hipX + 5 - t * 4;
            fy = groundLine - 13 + t * 9;
            pe = 0.3 - t * 0.4;
        }
        const j = ik(hipX, hipY, fx, fy, 13, 13, 1);
        // coxa grossa afinando até o tornozelo
        const membro = (x0, y0, x1, y1, r0, r1) => {
            const a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
            ctx.beginPath(); ctx.moveTo(x0 + c * r0, y0 + s * r0); ctx.lineTo(x1 + c * r1, y1 + s * r1);
            ctx.lineTo(x1 - c * r1, y1 - s * r1); ctx.lineTo(x0 - c * r0, y0 - s * r0); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.arc(x0, y0, r0, 0, 7); ctx.arc(x1, y1, r1, 0, 7); ctx.fill();
        };
        const g = ctx.createLinearGradient(0, hipY - 6, 0, groundLine);
        g.addColorStop(0, color); g.addColorStop(1, sombra || color);
        ctx.fillStyle = g;
        membro(hipX, hipY, j.x, j.y, 7.4, 4.2);
        membro(j.x, j.y, fx, fy, 3.9, 2.5);
        // pé de três dedos com garras
        ctx.save();
        ctx.translate(fx, fy); ctx.rotate(pe);
        ctx.beginPath(); ctx.moveTo(-3.5, -2); ctx.quadraticCurveTo(5, -3.5, 9.5, 1.2); ctx.quadraticCurveTo(3, 2.8, -3.5, 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#f4ead2';
        [5.5, 9].forEach(x => { ctx.beginPath(); ctx.moveTo(x - 1, -0.6); ctx.lineTo(x + 3, 2); ctx.lineTo(x - 1, 2.2); ctx.fill(); });
        ctx.restore();
    },

    draw() {
        brilhoIma();
        const feetY = this.y + this.h;
        const piso = gameMode === 'mundo' ? this.chao : groundY;
        const above = clamp(piso - feetY, 0, 200);

        /* sombra: encolhe e clareia conforme sobe — leitura de altura */
        const k = 1 - above / 190;
        ctx.save();
        ctx.globalAlpha = 0.05 + 0.28 * Math.max(0, k);
        ctx.fillStyle = '#000';
        ctx.beginPath();
        if (piso < VH) ctx.ellipse(this.x + this.w / 2, piso + 5, 21 * (0.5 + 0.5 * Math.max(0, k)), 5 * (0.45 + 0.55 * Math.max(0, k)), 0, 0, Math.PI * 2);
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
        desenharPoder(this);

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

