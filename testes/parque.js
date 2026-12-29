// Parque Perdido com o dedo: desviar, pular, abaixar e sair da mordida
const jogar = (reacao, n, o = {}) => {
    mu.dificil = !!o.dificil; recomecar(n); const rn = semente(n), g = () => rn() + rn() + rn() - 1.5, hist = [], jit = new Map(), at = Math.round(reacao * 60); let mortes = 0, ult = -99, vA = mu.vidas, plano = 0, atraso = at, salto = -1; const dano = {}, pct = [];
    for (let q = 0; q < 60 * 60 * 8; q++) {
        V += 1000 / 60; const v = Math.max(gameSpeed, 0.05), r = sel.rex, ruim = [0, 0, 0]; let quer = null, pula = false, baixa = false;
        if (!gameOver && !pq.voo) {
            const f = sel.obs.filter(k => k.d - mu.dist > -0.5 && k.d - mu.dist < v * 95).sort((a, b) => a.d - b.d)[0];
            if (f) for (const k of sel.obs) if (Math.abs(k.d - f.d) < 0.1) {
                const z = (k.d - mu.dist) / v; if (!jit.has(k)) jit.set(k, g() * (o.humano ? 10 : 5)); const c = jit.get(k);
                if (k.t === 'p') ruim[k.l + 1] += 5; if (k.t === 'g' && z < (mu.dificil ? 20 : 16) + c && !k.fez) { k.fez = 1; baixa = true; } if (k.t === 't' && z < (mu.dificil ? 20 : 17) + c && z > 0 && !k.fez) { k.fez = 1; pula = true; }
            }
            // entre duas trilhas boas, a que também serve para a fila seguinte
            const f2 = f && sel.obs.filter(k => k.d > f.d + 1 && k.d - mu.dist < v * 130).sort((a, b) => a.d - b.d)[0];
            if (f2) for (const k of sel.obs) if (k.t === 'p' && Math.abs(k.d - f2.d) < 0.1) ruim[k.l + 1] += 1;
            const varre = r.alvo.length > 2;
            if (['mira', 'bote'].includes(r.est) && !varre) r.alvo.forEach(l => { ruim[l + 1] += 9; });
            // varrida: pula quando lê o aviso
            if (varre && r.est === 'mira' && r.t === 1) salto = Math.round((o.humano ? Math.max(12, at) : 20) + g() * (o.humano ? 10 : 5));
            if (varre && (r.est === 'mira' ? r.t : r.est === 'bote' ? r.t + 23 : -1) === salto) pula = true;
            quer = plano; for (const l of [plano, 0, 1, -1]) if (ruim[l + 1] < ruim[quer + 1]) quer = l;
        } else plano = sel.faixa;
        // decide uma trilha e fica nela: comparar com a trilha de agora, que ainda não obedeceu, faria ele oscilar
        if (quer !== null && quer !== plano) { plano = quer; if (o.humano) atraso = Math.round(at * (0.75 + rn() * 0.9)); }
        hist.push(quer); const h = hist[Math.max(0, hist.length - 1 - atraso)];
        if (h !== null && h !== sel.faixa && q - ult > 7) { ult = q; selvaLado(Math.sign(h - sel.faixa) * (sel.camAlvo ? 1 : -1)); }
        if (pula) selvaPular(); if (baixa) selvaAbaixar(false);
        tick(); if (q % 900 === 0) render();
        if (mu.vidas < vA) { const k = 'T' + (mu.trecho + 1) + (r.est === 'bote' ? (r.alvo.length > 2 ? ' varre' : ' morde ' + r.alvo.length) : ''); dano[k] = (dano[k] || 0) + 1; } vA = mu.vidas;
        if (mu.venceu) return { ok: 1, mortes, s: q / 60 };
        if (gameOver && deathTimer <= 0) { mortes++; pct.push(mundo.progresso()); if (mortes > (o.max ?? 12)) break; mundo.reiniciar(); hist.length = 0; plano = 0; vA = mu.vidas; }
    }
    return { ok: 0, mortes, s: 0, extra: `parou no trecho ${mu.trecho}, ${JSON.stringify(dano)}, caiu em ${pct.join('% ')}%` };
};
const casos = [0.15, 0.3, 0.45, 0.6].map((re, i) => [`reação ${re} s`, re, {}, 4, { mortes: [0, 0, 1, 4][i] }]);
casos.push(['difícil, reação 0.1 s', 0.1, { dificil: 1 }, 8, { mortes: 0 }], ['difícil, reação 0.25 s', 0.25, { dificil: 1 }, 8, { mortes: 0 }]);
for (const re of [0.2, 0.3, 0.4, 0.5]) casos.push([`difícil, humano ${re} s`, re, { dificil: 1, humano: 1, max: 0 }, 12, { vitorias: 0, mortes: 1 }]);
require('./comum').fase('parque', {}, jogar, casos);
