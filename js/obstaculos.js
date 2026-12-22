/* =========================================================================
   OBSTÁCULOS
   ========================================================================= */
let obstacles = [];
let obstacleTimer = 0;

function createObstacle() {
    let types;
    if (currentPhase === 1) types = [{ w: 26, h: 36, t: 'stump' }, { w: 34, h: 46, t: 'haybale' }, { w: 34, h: 24, t: 'bird' }];
    else if (currentPhase === 2) types = [{ w: 26, h: 46, t: 'cactus' }, { w: 40, h: 26, t: 'vulture' }, { w: 30, h: 30, t: 'boulder' }];
    else if (currentPhase === 3) types = [{ w: 30, h: 32, t: 'ghost' }, { w: 32, h: 28, t: 'log' }, { w: 26, h: 40, t: 'gravestone' }];
    else if (currentPhase === 4) types = [{ w: 34, h: 34, t: 'meteor' }, { w: 42, h: 22, t: 'ufo' }, { w: 28, h: 38, t: 'crystalspike' }];
    // o ciberespaço tinha cenário próprio mas reaproveitava os inimigos da fase 4
    else types = [{ w: 40, h: 22, t: 'drone' }, { w: 22, h: 48, t: 'firewall' }, { w: 30, h: 30, t: 'virus' }];

    const type = types[Math.floor(Math.random() * types.length)];
    const flying = ['bird', 'vulture', 'ghost', 'ufo', 'meteor', 'drone'].includes(type.t);
    // Um terço dos voadores vem na altura da cabeça: só passa agachando.
    // (Antes todos passavam alto e eram inofensivos para quem ficava no chão.)
    const rasante = flying && Math.random() < 0.34;
    let obsY;
    if (rasante) obsY = groundY - 42 - type.h;
    else if (flying) obsY = groundY - 66 - Math.random() * 74;
    else obsY = groundY - type.h;

    const frame = Math.random() * 6;
    const grupo = rasante ? ++grupoSeq : 0;
    obstacles.push({
        x: VW + 20, y: obsY, baseY: obsY, w: type.w, h: type.h,
        type: type.t, flying: flying, rasante: rasante, frame: frame,
        seed: Math.random() * 100, scored: false, dead: false, grupo: grupo
    });

    /* O rasante sozinho dava para pular por cima (o pulo simples sobe ~150px
       e ele tem ~75), então agachar era opcional. Agora ele vem em coluna, até
       acima do alcance do pulo duplo: a única passagem é por baixo. O vão entre
       um e outro é menor que o Dino, e todos oscilam juntos (mesmo frame). */
    if (rasante) {
        const passo = type.h + COLUNA_VAO;
        const teto = Math.max(10, groundY - COLUNA_ALTURA);
        for (let y = obsY - passo; y + type.h > teto; y -= passo) {
            obstacles.push({
                x: VW + 20, y: y, baseY: y, w: type.w, h: type.h,
                type: type.t, flying: true, rasante: true, frame: frame,
                seed: Math.random() * 100, scored: true, dead: false, grupo: grupo, extra: true
            });
        }
    }
}

const COLUNA_VAO = 24;        // vão vertical entre os voadores (o Dino tem 48 de caixa)
const COLUNA_ALTURA = 300;    // o pulo duplo segurado leva os pés a ~265px
let grupoSeq = 0;

// a coluna conta como um inimigo só: destruir ou bater em um derruba todos
function matarGrupo(o) {
    o.dead = true;
    if (!o.grupo) return;
    obstacles.forEach(q => {
        if (q.grupo === o.grupo && !q.dead) {
            q.dead = true;
            createParticles(q.x + q.w / 2, q.y + q.h / 2, '#ffb300', { count: 6, speed: 4, life: 26 });
        }
    });
}

function updateObstacles() {
    obstacleTimer++;
    const spawnRate = Math.max(48, 92 - Math.floor(score / 100) * 1.2);
    if (obstacleTimer > spawnRate) { createObstacle(); obstacleTimer = 0; }

    obstacles.forEach(o => {
        o.x -= gameSpeed;
        o.frame += 0.2;

        if (o.flying && o.type !== 'meteor') o.y = o.baseY + Math.sin(o.frame * 0.7) * (o.rasante ? 3 : 8);
        if (o.type === 'meteor') {
            o.y = o.baseY + Math.sin(o.frame * 0.4) * 4;
            // rastro de fogo
            if (animFrame % 2 === 0 && !o.extra) {
                createParticles(o.x + o.w * 0.8, o.y + o.h / 2, Math.random() < 0.5 ? '#ff8c00' : '#ffd24a',
                    { count: 1, speed: 1.2, life: 18, size: rand(2, 4), grav: -0.02, round: true, lift: 0 });
            }
        }

        if (!o.scored && o.x + o.w < dino.x) {
            o.scored = true;
            score += 10 * (1 + Math.min(combo, 20) * 0.05);
            addCombo();
        }
    });

    obstacles = obstacles.filter(o => o.x + o.w > -40 && !o.dead);

    baseGameSpeed = Math.min(5 + Math.floor(score / 100) * 0.45, speedCap());
}

/* O obstáculo nasce na borda direita, então em tela estreita sobra menos
   tempo para reagir: com o celular em pé eram 0,27s no fim da corrida, contra
   1,24s no desktop. O teto garante pelo menos REACT_MIN frames entre o
   obstáculo aparecer e chegar no Dino; daí em diante a dificuldade continua
   subindo só pelo intervalo de spawn. */
const REACT_MIN = 33;
function speedCap() {
    return Math.max(7, (VW + 20 - (dino.x + dino.w - 10)) / REACT_MIN);
}

function drawObstacles() { obstacles.forEach(drawObstacleSprite); }

// separado do laço para o Modo Fogo desenhar os mesmos bichos
function drawObstacleSprite(o) {
    {
        const cx = o.x + o.w / 2, cy = o.y + o.h / 2;

        // sombra no chão (mais fraca quanto mais alto o inimigo estiver)
        const above = clamp(groundY - (o.y + o.h), 0, 180);
        ctx.globalAlpha = o.extra ? 0 : 0.06 + 0.18 * (1 - above / 180);
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.ellipse(cx, groundY + 5, o.w * 0.5 * (1 - above / 320), 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        ctx.save();
        ctx.translate(cx, cy);

        if (o.type === 'stump') {
            const g = ctx.createLinearGradient(-o.w / 2, 0, o.w / 2, 0);
            g.addColorStop(0, '#6b4423'); g.addColorStop(0.5, '#8b5a2b'); g.addColorStop(1, '#5a3819');
            ctx.fillStyle = g;
            ctx.fillRect(-o.w / 2, -o.h / 2, o.w, o.h);
            ctx.fillStyle = '#a9743f';
            ctx.beginPath(); ctx.ellipse(0, -o.h / 2, o.w / 2, 4, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#7a5228'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.ellipse(0, -o.h / 2, o.w / 4, 2, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = 'rgba(0,0,0,0.18)';
            ctx.fillRect(o.w / 2 - 5, -o.h / 2, 5, o.h);
        } else if (o.type === 'haybale') {
            const g = ctx.createLinearGradient(0, -o.h / 2, 0, o.h / 2);
            g.addColorStop(0, '#e0b656'); g.addColorStop(1, '#9c7a2c');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.roundRect ? ctx.roundRect(-o.w / 2, -o.h / 2, o.w, o.h, 6) : ctx.rect(-o.w / 2, -o.h / 2, o.w, o.h);
            ctx.fill();
            ctx.strokeStyle = 'rgba(90,60,10,0.45)'; ctx.lineWidth = 1.2;
            for (let i = -1; i <= 1; i++) {
                ctx.beginPath(); ctx.moveTo(-o.w / 2, i * 9); ctx.lineTo(o.w / 2, i * 9); ctx.stroke();
            }
            ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(-6, -o.h / 2); ctx.lineTo(-6, o.h / 2); ctx.moveTo(7, -o.h / 2); ctx.lineTo(7, o.h / 2); ctx.stroke();
        } else if (o.type === 'cactus') {
            const g = ctx.createLinearGradient(-o.w / 2, 0, o.w / 2, 0);
            g.addColorStop(0, '#2e8b57'); g.addColorStop(0.4, '#3faa6a'); g.addColorStop(1, '#1e5f3b');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.roundRect ? ctx.roundRect(-6, -o.h / 2, 12, o.h, 6) : ctx.rect(-6, -o.h / 2, 12, o.h);
            ctx.fill();
            ctx.beginPath();
            ctx.roundRect ? ctx.roundRect(-15, -8, 9, 5, 3) : ctx.rect(-15, -8, 9, 5); ctx.fill();
            ctx.fillRect(-15, -8, 5, 12);
            ctx.beginPath();
            ctx.roundRect ? ctx.roundRect(6, -14, 9, 5, 3) : ctx.rect(6, -14, 9, 5); ctx.fill();
            ctx.fillRect(10, -14, 5, 11);
            // espinhos
            ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1;
            for (let i = 0; i < 6; i++) {
                const yy = -o.h / 2 + 5 + i * 7;
                ctx.beginPath(); ctx.moveTo(-6, yy); ctx.lineTo(-9, yy - 2); ctx.moveTo(6, yy); ctx.lineTo(9, yy - 2); ctx.stroke();
            }
        } else if (o.type === 'boulder') {
            const g = ctx.createRadialGradient(-5, -6, 3, 0, 0, o.w / 2 + 6);
            g.addColorStop(0, '#a99277'); g.addColorStop(1, '#5f5044');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(-15, 12); ctx.lineTo(-16, -3); ctx.lineTo(-6, -14);
            ctx.lineTo(8, -13); ctx.lineTo(16, -1); ctx.lineTo(13, 12);
            ctx.closePath(); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.14)';
            ctx.beginPath(); ctx.moveTo(-6, -14); ctx.lineTo(8, -13); ctx.lineTo(2, -5); ctx.closePath(); ctx.fill();
        } else if (o.type === 'gravestone') {
            ctx.fillStyle = '#8d99a6';
            ctx.beginPath();
            ctx.moveTo(-o.w / 2, o.h / 2);
            ctx.lineTo(-o.w / 2, -o.h / 2 + 8);
            ctx.arc(0, -o.h / 2 + 8, o.w / 2, Math.PI, 0);
            ctx.lineTo(o.w / 2, o.h / 2);
            ctx.closePath(); ctx.fill();
            ctx.fillStyle = 'rgba(0,0,0,0.22)';
            ctx.fillRect(o.w / 2 - 5, -o.h / 2 + 6, 5, o.h - 6);
            ctx.strokeStyle = '#5d6873'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, 6); ctx.moveTo(-6, -2); ctx.lineTo(6, -2); ctx.stroke();
        } else if (o.type === 'log') {
            const g = ctx.createLinearGradient(0, -o.h / 2, 0, o.h / 2);
            g.addColorStop(0, '#6d5039'); g.addColorStop(1, '#3e2d20');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.roundRect ? ctx.roundRect(-o.w / 2, -o.h / 2, o.w, o.h, 8) : ctx.rect(-o.w / 2, -o.h / 2, o.w, o.h);
            ctx.fill();
            ctx.fillStyle = '#8a6b4d';
            ctx.beginPath(); ctx.ellipse(-o.w / 2 + 2, 0, 4, o.h / 2 - 1, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#4caf50';
            ctx.beginPath(); ctx.ellipse(2, -o.h / 2 + 2, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
        } else if (o.type === 'crystalspike') {
            const g = ctx.createLinearGradient(-10, 0, 10, 0);
            g.addColorStop(0, 'rgba(140,220,255,0.9)');
            g.addColorStop(0.5, 'rgba(220,245,255,0.95)');
            g.addColorStop(1, 'rgba(90,160,220,0.9)');
            ctx.fillStyle = g;
            ctx.shadowBlur = 14; ctx.shadowColor = 'rgba(120,220,255,0.7)';
            ctx.beginPath();
            ctx.moveTo(-10, o.h / 2); ctx.lineTo(-4, -o.h / 2); ctx.lineTo(3, -o.h / 2 + 4); ctx.lineTo(10, o.h / 2);
            ctx.closePath(); ctx.fill();
            ctx.shadowBlur = 0;
        } else if (o.type === 'bird' || o.type === 'vulture') {
            const flap = Math.sin(o.frame * 1.6);
            const main = o.type === 'bird' ? '#e74c3c' : '#4a3f35';
            // asa de trás
            ctx.fillStyle = shadeColor(main, -25);
            ctx.beginPath();
            ctx.moveTo(0, -2); ctx.quadraticCurveTo(-6, -14 * flap - 4, -20, -6 * flap); ctx.quadraticCurveTo(-8, 2, 0, 3);
            ctx.fill();
            // corpo
            ctx.fillStyle = main;
            ctx.beginPath(); ctx.ellipse(0, 0, 13, 8, -0.15, 0, Math.PI * 2); ctx.fill();
            // cabeça + bico
            ctx.beginPath(); ctx.arc(-10, -4, 6, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f5a623';
            ctx.beginPath(); ctx.moveTo(-15, -4); ctx.lineTo(-23, -2); ctx.lineTo(-15, 0); ctx.closePath(); ctx.fill();
            // asa da frente
            ctx.fillStyle = shadeColor(main, 18);
            ctx.beginPath();
            ctx.moveTo(0, -2); ctx.quadraticCurveTo(2, 14 * flap - 4, 18, 6 * flap); ctx.quadraticCurveTo(6, 3, 0, 3);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.beginPath(); ctx.arc(-11, -5, 2.2, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#000';
            ctx.beginPath(); ctx.arc(-11.6, -5, 1.1, 0, Math.PI * 2); ctx.fill();
        } else if (o.type === 'ghost') {
            ctx.shadowBlur = 18; ctx.shadowColor = 'rgba(200,220,255,0.55)';
            ctx.fillStyle = 'rgba(240,246,255,0.82)';
            ctx.beginPath();
            ctx.arc(0, -4, 14, Math.PI, 0);
            ctx.lineTo(14, 8);
            // barra ondulada que ondula de verdade
            for (let i = 0; i < 4; i++) {
                const x1 = 14 - i * 7, x2 = 14 - (i + 0.5) * 7;
                ctx.quadraticCurveTo(x2, 8 + Math.sin(o.frame + i) * 5 + 5, x1 - 7, 8);
            }
            ctx.closePath(); ctx.fill();
            ctx.shadowBlur = 0;
            ctx.fillStyle = 'rgba(40,40,70,0.85)';
            ctx.beginPath(); ctx.ellipse(-5, -5, 2.6, 3.4, 0, 0, Math.PI * 2); ctx.ellipse(5, -5, 2.6, 3.4, 0, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(0, 2, 3, 2.2, 0, 0, Math.PI * 2); ctx.fill();
        } else if (o.type === 'ufo') {
            // feixe de luz
            ctx.fillStyle = `rgba(120,255,160,${0.10 + 0.05 * Math.sin(o.frame)})`;
            ctx.beginPath();
            ctx.moveTo(-8, 6); ctx.lineTo(8, 6);
            ctx.lineTo(22, groundY - (o.y + o.h / 2)); ctx.lineTo(-22, groundY - (o.y + o.h / 2));
            ctx.closePath(); ctx.fill();
            // cúpula
            const dg = ctx.createLinearGradient(0, -14, 0, 0);
            dg.addColorStop(0, 'rgba(190,255,220,0.95)');
            dg.addColorStop(1, 'rgba(80,200,140,0.7)');
            ctx.fillStyle = dg;
            ctx.beginPath(); ctx.arc(0, -1, 9, Math.PI, 0); ctx.fill();
            // disco
            const bg2 = ctx.createLinearGradient(0, -4, 0, 8);
            bg2.addColorStop(0, '#b06be0'); bg2.addColorStop(1, '#5b2c7a');
            ctx.fillStyle = bg2;
            ctx.beginPath(); ctx.ellipse(0, 0, 21, 7, 0, 0, Math.PI * 2); ctx.fill();
            // luzinhas piscando
            for (let i = -2; i <= 2; i++) {
                const on = (Math.floor(o.frame * 2) + i + 5) % 5 === 0;
                ctx.fillStyle = on ? '#fff45c' : '#7a4a9c';
                ctx.beginPath(); ctx.arc(i * 7, 2.5, 1.8, 0, Math.PI * 2); ctx.fill();
            }
        } else if (o.type === 'meteor') {
            ctx.save();
            ctx.rotate(o.frame * 0.5);
            const g = ctx.createRadialGradient(-4, -5, 2, 0, 0, o.w / 2 + 4);
            g.addColorStop(0, '#8d6e63'); g.addColorStop(1, '#3e2723');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(-16, 6); ctx.lineTo(-12, -10); ctx.lineTo(2, -16);
            ctx.lineTo(14, -6); ctx.lineTo(12, 9); ctx.lineTo(-2, 15);
            ctx.closePath(); ctx.fill();
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            ctx.beginPath(); ctx.arc(3, -3, 3.5, 0, Math.PI * 2); ctx.arc(-6, 4, 2.5, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
            // borda incandescente
            ctx.strokeStyle = `rgba(255,140,0,${0.5 + 0.3 * Math.sin(o.frame * 3)})`;
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(0, 0, o.w / 2 + 2, 0, Math.PI * 2); ctx.stroke();
        } else if (o.type === 'drone') {
            // braços e rotores (borrão girando)
            ctx.strokeStyle = '#2b3550'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(-17, -4); ctx.lineTo(17, -4); ctx.stroke();
            const giro = Math.abs(Math.sin(o.frame * 4));
            ctx.fillStyle = 'rgba(120,230,255,0.45)';
            ctx.beginPath(); ctx.ellipse(-15, -8, 4 + 7 * giro, 1.8, 0, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(15, -8, 4 + 7 * (1 - giro), 1.8, 0, 0, Math.PI * 2); ctx.fill();
            // corpo
            const g = ctx.createLinearGradient(0, -7, 0, 10);
            g.addColorStop(0, '#3a4a6e'); g.addColorStop(1, '#141a2b');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.roundRect ? ctx.roundRect(-11, -6, 22, 15, 5) : ctx.rect(-11, -6, 22, 15);
            ctx.fill();
            ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 1.2; ctx.stroke();
            // olho-câmera pulsando
            const p = 0.55 + 0.45 * Math.sin(o.frame * 2.2);
            ctx.fillStyle = `rgba(255,60,110,${p})`;
            ctx.shadowColor = '#ff3c6e'; ctx.shadowBlur = 8 * p;
            ctx.beginPath(); ctx.arc(-3, 2, 3.4, 0, Math.PI * 2); ctx.fill();
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#22d3ee';
            ctx.fillRect(4, 0, 4, 1.5); ctx.fillRect(4, 3.5, 4, 1.5);
        } else if (o.type === 'firewall') {
            // barreira de energia: blocos que tremeluzem entre dois postes
            const hw = o.w / 2, hh = o.h / 2;
            ctx.shadowColor = '#ff3cc8'; ctx.shadowBlur = 12;
            for (let i = 0; i < 6; i++) {
                const a = 0.45 + 0.4 * Math.sin(o.frame * 2.4 + i * 1.7 + o.seed);
                ctx.fillStyle = i % 2 ? `rgba(255,60,200,${a})` : `rgba(255,150,60,${a})`;
                ctx.fillRect(-hw + 4, -hh + 2 + i * 7.6, o.w - 8, 5.6);
            }
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#1b2036';
            ctx.fillRect(-hw, -hh, 4, o.h); ctx.fillRect(hw - 4, -hh, 4, o.h);
            ctx.fillStyle = '#ff7ad9';
            ctx.fillRect(-hw, -hh, 4, 3); ctx.fillRect(hw - 4, -hh, 4, 3);
        } else if (o.type === 'virus') {
            // bola de espinhos que gira, com "glitch" de vez em quando
            const gl = Math.sin(o.frame * 1.3 + o.seed) > 0.92 ? 3 : 0;
            ctx.save();
            ctx.translate(gl, 0);
            ctx.rotate(o.frame * 0.25);
            ctx.strokeStyle = '#7dff5c'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
            for (let i = 0; i < 8; i++) {
                const a = i * Math.PI / 4;
                ctx.beginPath();
                ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
                ctx.lineTo(Math.cos(a) * 14.5, Math.sin(a) * 14.5);
                ctx.stroke();
            }
            ctx.restore();
            const g = ctx.createRadialGradient(-3 + gl, -4, 2, gl, 0, 11);
            g.addColorStop(0, '#b6ff8a'); g.addColorStop(1, '#1f7a2e');
            ctx.fillStyle = g;
            ctx.shadowColor = '#7dff5c'; ctx.shadowBlur = 10;
            ctx.beginPath(); ctx.arc(gl, 0, 10, 0, Math.PI * 2); ctx.fill();
            ctx.shadowBlur = 0;
            // olhos bravos
            ctx.fillStyle = '#0b1a0d';
            ctx.beginPath(); ctx.arc(-4 + gl, -1, 2.1, 0, Math.PI * 2); ctx.arc(4 + gl, -1, 2.1, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#0b1a0d'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(-7 + gl, -5); ctx.lineTo(-2 + gl, -3); ctx.moveTo(7 + gl, -5); ctx.lineTo(2 + gl, -3); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-3 + gl, 5); ctx.lineTo(3 + gl, 5); ctx.stroke();
        }

        ctx.restore();
    }
}

