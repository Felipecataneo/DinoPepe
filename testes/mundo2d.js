/* Jogador das fases 2D (Vulcão e Vale). Para decidir, adianta o próprio jogo alguns
   quadros com cada pulo possível e desfaz: assim não precisa conhecer os perigos.
   "reacao" é o maior atraso, sorteado a cada comando: 0 joga no tempo perfeito.
   humano: vê o perigo antes, mira o meio da janela que dá certo e erra o momento por ±humano/60 s
   (o erro comum é um terço disso). É a medida da dificuldade, não da justiça. */
const jogar = (reacao, n, o = {}) => {
    mu.dificil = !!o.dificil; recomecar(n); const rn = semente(n), at = Math.round(reacao * 60); let mortes = 0, plano = null, danos = 0; const pct = [];
    const mudas = ['createParticles', 'createDust', 'createFloatingText', 'updateScenery', 'updateAmbient', 'toast', 'showPhaseText', 'ganharMoedas', 'addCombo', 'finishScoreboard'];
    // planos: quadro -> comando ([p]ula, [s]olta, [a]gacha, [l]evanta)
    const pulo = (i, seg) => ({ [i]: 'p', [i + seg]: 's' }), planos = [{ 0: 'a', 26: 'l' }, ...(o.humano ? [{ 0: 'a', 44: 'l' }] : []), pulo(0, 2), pulo(0, 9), pulo(0, 26)];
    [[14, 6], [18, 14], [24, 14], [30, 14], [36, 20]].forEach(([i, s]) => planos.push({ ...pulo(0, 13), ...pulo(i, s) }));
    const faz = c => { if (c === 'p') pressJump(); else if (c === 's') releaseJump(); else if (c === 'a') setDuck(true); else if (c === 'l') setDuck(false); };
    const prever = (pl, quadros, atraso = 0, pousa = 0) => {
        const G = [animFrame, shakeMag, flash, hitStop, score, combo, comboTimer, gameSpeed, baseGameSpeed, worldX, deathTimer, jumpBuffer, coyote, jumpHeld, SORTE], mu0 = { ...mu }, d0 = { ...dino }, f0 = {};
        const c = structuredClone({ segs: mu.segs, ents: mu.ents, tiros: mu.tiros, chefe: mu.chefe, trex: mu.trex, sob: mu.sob }); Object.assign(mu, c, { moedas: [], inv: 0 });
        let feriu = 0, pegou = false; mudas.forEach(m => { f0[m] = window[m]; window[m] = () => {}; }); const md = mundoDano, mv = mundoVencer; window.mundoDano = () => { feriu = 1; }; window.mundoVencer = () => { mu.venceu = true; };
        const hp = (mu.chefe || mu.trex || {}).hp; let q = 0, chao = 0; const fim = pl && atraso + Math.max(...Object.keys(pl).map(Number));
        for (; q < quadros && !feriu && !(pousa && chao > pousa); q++) { if (pl && pl[q - atraso]) faz(pl[q - atraso]); tick(); if (q > fim && !dino.jumping) chao++; if (mu.tiros.some(t => t.tipo === 'lanca') || (mu.trex && mu.trex.est === 'pedra') || (mu.chefe || mu.trex || {}).hp < hp) pegou = true; }
        mudas.forEach(m => { window[m] = f0[m]; }); window.mundoDano = md; window.mundoVencer = mv; Object.assign(mu, mu0); Object.assign(dino, d0);
        [animFrame, shakeMag, flash, hitStop, score, combo, comboTimer, gameSpeed, baseGameSpeed, worldX, deathTimer, jumpBuffer, coyote, jumpHeld, SORTE] = G;
        return { ate: feriu ? q : 999, pegou };
    };
    // o comando e o momento com mais folga para os dois lados
    const folgado = (querPremio, pousa) => {
        let m = null;
        for (const pl of planos) for (let off = 0, seg = 0; off <= 30; off += 3) {
            const r = prever(pl, off + 110, off, pousa), bom = r.ate === 999 && (!querPremio || r.pegou);
            seg = bom ? seg + 1 : 0; if (bom && (!m || seg > m.seg)) m = { pl, seg, off: off - (seg - 1) * 1.5 };
        }
        return m;
    };
    for (let q = 0; q < 60 * 60 * 8; q++) {
        V += 1000 / 60;
        if (!gameOver && !hitStop) {
            if (plano) { const k = q - plano.q; if (plano.pl[k]) faz(plano.pl[k]); if (k > plano.fim) plano = null; }
            else if (o.humano) {
                const premio = mu.tiros.some(t => t.tipo === 'gelo' && t.x < dino.x + 220) || (mu.trex && mu.trex.est === 'cipo' && mu.trex.x - mu.dist < gameSpeed * 44);
                if (premio || prever(null, 40).ate < 999) {
                    const m = premio && folgado(true, 8) || (prever(null, 40).ate < 999 ? folgado(false, 14) || folgado(false, 3) : null);
                    if (m) plano = { pl: m.pl, q: q + 1 + Math.max(0, Math.round(m.off + (rn() + rn() + rn() - 1.5) / 1.5 * o.humano)), fim: Math.max(...Object.keys(m.pl).map(Number)) };
                }
            } else {
                const premio = mu.tiros.some(t => t.tipo === 'gelo' && t.x < dino.x + 150) || (mu.trex && mu.trex.est === 'cipo' && mu.trex.x - mu.dist < gameSpeed * 34), nada = prever(null, 26);
                if (nada.ate < 999 || premio) {
                    const tenta = planos.map(pl => ({ pl, ...prever(pl, 62) })), bons = tenta.filter(t => t.ate === 999), alvo = bons.find(t => t.pegou);
                    const esc = premio && nada.ate === 999 ? alvo : alvo || bons[0] || (nada.ate < 5 ? tenta.sort((a, b) => b.ate - a.ate)[0] : null);
                    if (esc) plano = { pl: esc.pl, q: q + 1 + Math.floor(rn() * (at + 1)), fim: Math.max(...Object.keys(esc.pl).map(Number)) };
                }
            }
        }
        const inv = mu.inv; tick(); if (mu.inv > inv) danos++; if (q % 300 === 0) render();
        if (mu.venceu) return { ok: 1, mortes, s: q / 60, extra: `batidas ${danos}` };
        if (gameOver && deathTimer <= 0) { pct.push(mundo.progresso()); if (++mortes > (o.max ?? 14)) break; mundoReiniciar(); setDuck(false); releaseJump(); plano = null; }
    }
    return { ok: 0, mortes, s: 0, extra: `parou no trecho ${mu.trecho}, batidas ${danos}, caiu em ${pct.join('% ')}%` };
};
exports.testar = (fase, limites) => {
    const casos = [0, 0.1, 0.2].map((re, i) => [re ? `atraso de até ${re} s` : 'tempo perfeito', re, {}, 4, { mortes: limites[i] }]);
    // Difícil: uma batida acaba a partida e as peças são sorteadas. Quem é preciso passa sempre
    casos.push(['difícil, tempo perfeito', 0, { dificil: 1 }, 8, { mortes: 0 }]);
    casos.push(['difícil, humano ±4 quadros', 0, { dificil: 1, humano: 4 }, 8, { mortes: 0 }]);
    for (const h of [12, 16, 22]) casos.push([`difícil, humano ±${h} quadros`, 0, { dificil: 1, humano: h, max: 0 }, 12, { vitorias: 0, mortes: 1 }]);
    require('./comum').fase(fase, {}, jogar, casos);
};
