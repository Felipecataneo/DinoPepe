// Parque Perdido com o dedo: desviar, pular, abaixar e sair da mordida
const jogar = (reacao, n) => {
    recomecar(n); const rn = semente(n), g = () => rn() + rn() + rn() - 1.5, hist = [], jit = new Map(), at = Math.round(reacao * 60); let mortes = 0, ult = -99;
    for (let q = 0; q < 60 * 60 * 8; q++) {
        V += 1000 / 60; const v = Math.max(gameSpeed, 0.05), r = sel.rex, ruim = [0, 0, 0]; let quer = null, pula = false, baixa = false;
        if (!gameOver && !pq.voo) {
            const f = sel.obs.filter(k => k.d - mu.dist > -0.5 && k.d - mu.dist < v * 95).sort((a, b) => a.d - b.d)[0];
            if (f) for (const k of sel.obs) if (Math.abs(k.d - f.d) < 0.1) {
                const z = (k.d - mu.dist) / v; if (!jit.has(k)) jit.set(k, g() * 5); const c = jit.get(k);
                if (k.t === 'p') ruim[k.l + 1] += 5; if (k.t === 'g' && z < 16 + c && !k.fez) { k.fez = 1; baixa = true; } if (k.t === 't' && z < 17 + c && z > 0 && !k.fez) { k.fez = 1; pula = true; }
            }
            if (['mira', 'bote'].includes(r.est)) r.alvo.forEach(l => { ruim[l + 1] += 9; });
            quer = sel.faixa; for (const l of [sel.faixa, 0, 1, -1]) if (ruim[l + 1] < ruim[quer + 1]) quer = l;
        }
        hist.push(quer); const h = hist[Math.max(0, hist.length - 1 - at)];
        if (h !== null && h !== sel.faixa && q - ult > 7) { ult = q; selvaLado(Math.sign(h - sel.faixa) * (sel.camAlvo ? 1 : -1)); }
        if (pula) selvaPular(); if (baixa) selvaAbaixar(false);
        tick(); if (q % 900 === 0) render();
        if (mu.venceu) return { ok: 1, mortes, s: q / 60 };
        if (gameOver && deathTimer <= 0) { if (++mortes > 12) break; mundo.reiniciar(); hist.length = 0; }
    }
    return { ok: 0, mortes, s: 0, extra: `parou no trecho ${mu.trecho}` };
};
require('./comum').fase('parque', {}, jogar, [0.15, 0.3, 0.45, 0.6].map((re, i) => [`reação ${re} s`, re, {}, 4, { mortes: [0, 0, 1, 4][i] }]));
