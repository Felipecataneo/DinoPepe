// Selva Real com o dedo: três trilhas, T-Rex e Espinossauro
const jogar = (reacao, n, o = {}) => {
    mu.dificil = !!o.dificil; recomecar(n); const rn = semente(n), g = () => rn() + rn() + rn() - 1.5, hist = [], jit = new Map(), at = Math.round(reacao * 60); let mortes = 0, vA = mu.vidas, ult = -99, dano = {}, iscas = 0, estA = ''; const pct = []; let plano = 0, cam = 0, atraso = at;
    for (let q = 0; q < 60 * 60 * 8; q++) {
        V += 1000 / 60; const v = Math.max(gameSpeed, 0.05), e = sel.esp, r = sel.rex, ruim = [0, 0, 0]; let quer = null, pula = false, baixa = false;
        if (!gameOver) {
            const f = sel.camAlvo ? null : sel.obs.filter(k => k.d - mu.dist > -0.5 && k.d - mu.dist < v * 95).sort((a, b) => a.d - b.d)[0];
            if (f) for (const k of sel.obs) if (Math.abs(k.d - f.d) < 0.1) {
                const z = (k.d - mu.dist) / v; if (!jit.has(k)) jit.set(k, g() * (o.humano ? 10 : 5)); const c = jit.get(k);
                if (k.t === 'p') ruim[k.l + 1] += 5; if (k.t === 'g' && z < 16 + c && !k.fez) { k.fez = 1; baixa = true; } if (k.t === 't' && z < 17 + c && z > 0 && !k.fez) { k.fez = 1; pula = true; }
            }
            // entre duas trilhas boas, a que também serve para a fila seguinte
            const f2 = f && sel.obs.filter(k => k.d > f.d + 1 && k.d - mu.dist < v * 130).sort((a, b) => a.d - b.d)[0];
            if (f2) for (const k of sel.obs) if (k.t === 'p' && Math.abs(k.d - f2.d) < 0.1) ruim[k.l + 1] += 1;
            if (['mira', 'bote'].includes(r.est) && r.alvo !== 'baixo') r.alvo.forEach(l => { ruim[l + 1] += 9; });
            // a varrida é antecipada pelo ritmo, como os pulos
            if (r.est === 'bote' && r.alvo === 'baixo' && r.t === 5) pula = true; if (e.est === 'varre' && e.t === 5) pula = true;
            if (e.est === 'isca' && !e.mira && !o.ignora) quer = e.arv.l;
            if (e.est === 'isca' && e.mira) { ruim[e.alvo[0] + 1] += 9; if (!o.ignora || rioFalta(e) < 60) ruim[e.arv.l + 1] += 8; }
            if (quer === null) { quer = plano; for (const l of [plano, 0, 1, -1]) if (ruim[l + 1] < ruim[quer + 1]) quer = l; }
        }
        if (e.est === 'isca' && estA !== 'isca') iscas++; estA = e.est;
        // decide uma trilha e fica nela: comparar com a trilha de agora, que ainda não obedeceu, faria ele oscilar
        if (sel.camAlvo !== cam || gameOver) { cam = sel.camAlvo; plano = sel.faixa; hist.length = 0; if (quer !== null) quer = plano; }
        if (quer !== null && quer !== plano) { plano = quer; if (o.humano) atraso = Math.round(at * (0.75 + rn() * 0.9)); }
        hist.push(quer); const h = hist[Math.max(0, hist.length - 1 - atraso)];
        if (h !== null && h !== undefined && h !== sel.faixa && q - ult > 7) { ult = q; selvaLado(Math.sign(h - sel.faixa) * (sel.camAlvo ? 1 : -1)); }
        if (pula) selvaPular(); if (baixa) selvaAbaixar(false);
        tick(); if (q % 900 === 0) render();
        if (mu.vidas < vA) { const k = 'T' + (mu.trecho + 1) + (rioAtaca() ? ' ' + e.est : sel.camAlvo ? ' rex' : ''); dano[k] = (dano[k] || 0) + 1; } vA = mu.vidas;
        if (mu.venceu) return { ok: 1, mortes, s: q / 60, extra: `iscas ${iscas}, moedas ${mu.moedas.length}, dano ${JSON.stringify(dano)}${pct.length && o.dificil ? ', caiu em ' + pct.join('% ') + '%' : ''}` };
        if (gameOver && deathTimer <= 0) { mortes++; pct.push(mundo.progresso()); if (mortes > (o.max ?? 12)) break; mundo.reiniciar(); hist.length = 0; vA = mu.vidas; }
    }
    return { ok: 0, mortes, s: 0, extra: `parou em ${sel.esp.est}, trecho ${mu.trecho}, ${JSON.stringify(dano)}, caiu em ${pct.join('% ')}%` };
};
const casos = [0.15, 0.3, 0.45, 0.6].map((re, i) => [`reação ${re} s`, re, {}, 4, { mortes: [0, 0, 1, 4][i] }]);
// quem não entende a isca e só foge do vermelho também tem que conseguir passar
casos.push(['ignora a trilha verde', 0.3, { ignora: 1 }, 4, { mortes: 3 }]);
// Difícil: uma vida e rota sorteada. Quem é preciso sempre passa: nenhum sorteio é impossível
casos.push(['difícil, reação 0.1 s', 0.1, { dificil: 1 }, 8, { mortes: 0 }], ['difícil, reação 0.25 s', 0.25, { dificil: 1 }, 8, { mortes: 0 }]);
// "humano": reação e tempo do pulo irregulares, uma tentativa por partida. Aqui o que importa é quantas vence
for (const re of [0.2, 0.3, 0.4, 0.5]) casos.push([`difícil, humano ${re} s`, re, { dificil: 1, humano: 1, max: 0 }, 12, { vitorias: 0, mortes: 1 }]);
require('./comum').fase('selva', {}, jogar, casos);
