// Céu Perdido com o dedo: os toques passam por controles.js como num celular
const jogar = (reacao, semente, op) => {
  const onde = {}, toque = (tipo, x, y, id = 1) => { const e = new Event(tipo, { bubbles: true, cancelable: true }); Object.defineProperty(e, 'changedTouches', { value: [{ clientX: x, clientY: y, identifier: id }] }); canvas.dispatchEvent(e); };
  const rn = window.semente(semente), g = () => rn() + rn() + rn() - 1.5;
  mu.dificil = !!op.dificil; recomecar(semente); let R = Math.round(reacao * 60), mortes = 0, vA = mu.vidas, linha = 0, pct = [], on = false, fx = 195, fy = 600, q = 0, ok = 0, hist = [], agenda = [], usou = {}, voltas = 0;
  const cabe = (o, x, y) => { const dx = Math.abs(x - o.l), dy = Math.abs(y - o.y); return o.t === 'a' ? dx - 3.4 : o.t === 'r' ? (1 - Math.hypot(dx / 4, dy / 5.4)) * 4 - 0.8 : o.t === 'p' ? dy - 1.6 : Math.max(dx - 3, dy - 1.8); };
  const girar = () => { if (op.dois) { if (!on) { toque('touchstart', fx, fy); on = true; } toque('touchstart', 330, 700, 2); toque('touchend', 330, 700, 2); } else { if (on) toque('touchend', fx, fy); toque('touchstart', 195, 600); toque('touchend', 195, 600); on = false; } };
  for (; q < 60 * 60 * 8; q++) {
    V += 1000 / 60; const v = Math.max(gameSpeed, 0.1), Q = ar.q;
    // o que ele vê agora só vale depois do tempo de reação
    const frente = sel.obs.filter(o => o.d - mu.dist > -2 && (o.d - mu.dist) / v < 95 && !o.fora).map(o => ({ t: o.t, d: o.d, l: o.t === 'm' ? (o.ml ?? sel.x) : o.l, y: o.t === 'm' ? (o.my ?? ar.y) : o.y, solta: o.t === 'm' && !o.travou, o }));
    hist.push({ frente, mira: Q.mira && Q.preso ? [...Q.mira] : null, est: Q.est, qt: Q.t, gruda: ar.gruda && ar.gruda.est === 'preso' });
    const h = hist[Math.max(0, hist.length - 1 - R)]; if (hist.length > 90) hist.shift();
    let alvo = null;
    // humano: a cada fila nova, outra reação
    if (op.humano && frente.length) { const d0 = Math.min(...frente.map(o => o.d)); if (d0 !== linha) { linha = d0; R = Math.round(reacao * 60 * (0.75 + rn() * 0.9)); } }
    if (h.mira) { let b = -1e9; for (let x = -6; x <= 6; x += 1) for (let y = 3; y <= 12; y += 1.5) { const c = Math.min(5, Math.hypot(x - h.mira[0], y - h.mira[1])) * 10 - Math.hypot(x - sel.x, y - ar.y); if (c > b) { b = c; alvo = [x, y]; } } }
    else if (h.frente.length) {
      const d0 = Math.min(...h.frente.map(o => o.d)), fila = h.frente.filter(o => !o.solta), a1 = fila.filter(o => o.d < d0 + 2), a2 = op.dificil && (d0 - mu.dist) / v < 45 ? [] : fila.filter(o => o.d >= d0 + 2); let b = -1e9;
      const gota = sel.ambar.find(m => m.d - mu.dist > (op.ambar ? 2 : 8) && m.d - mu.dist < 50 && !mu.pegas.has(m.i));
      for (let x = -6.3; x <= 6.3; x += 0.6) for (let y = 2.4; y <= 12.8; y += 0.8) { let c = -Math.hypot(x - sel.x, y - ar.y) * 0.35; for (const o of a1) c += Math.min(0.8, cabe(o, x, y)) * 40; for (const o of a2) c += Math.min(0.6, cabe(o, x, y)) * 7; if (gota) c -= Math.hypot(x - gota.l, y - gota.h) * (op.ambar || 0.3); if (c > b) { b = c; alvo = [x, y]; } }
    }
    if (!alvo && op.ambar && !ar.loop) { const m = sel.ambar.find(m => m.d - mu.dist > 3 && m.d - mu.dist < 60 && !mu.pegas.has(m.i)); if (m) alvo = [m.l, m.h]; }
    if (alvo) {
      if (!on) { fx = 195; fy = 600; toque('touchstart', fx, fy); on = true; }
      if (!ar.dedo) toque('touchmove', fx, fy);          // o looping solta o comando; o tremor do dedo pega de novo
      const D = ar.dedo; if (D) { const s = ceuEscala(), mx = 195 + D.ox - D.lado * (alvo[0] - D.x) / s, my = 600 + D.oy - (alvo[1] - D.y) / s, passo = 15; if (Math.hypot(mx - fx, my - fy) > 5) { fx += Math.max(-passo, Math.min(passo, mx + g() * 6 - fx)); fy += Math.max(-passo, Math.min(passo, my + g() * 6 - fy)); toque('touchmove', fx, fy); } }
    }
    // toques: looping, sacudir a carona e, às vezes, girar contra quem vem de frente
    if (h.est === 'furia' && h.qt >= 34 && !usou.f) { usou.f = 1; agenda.push(q + 2 + Math.round(Math.abs(g()) * 5)); } if (Q.est !== 'furia') usou.f = 0;
    if (h.gruda && !usou.g) { usou.g = 1; agenda.push(q + 3); } if (!ar.gruda) usou.g = 0;
    const b = h.frente.find(o => (o.t === 'b' || o.t === 'm') && !usou[o.d + o.l] && Math.abs(o.l - sel.x) < 3 && Math.abs(o.y - ar.y) < 2 && (o.d - mu.dist) / v < 16); if (b) { usou[b.d + b.l] = 1; agenda.push(q + Math.round(Math.abs(g()) * 3)); }
    if (agenda.length && q >= agenda[0]) { agenda.shift(); girar(); if (ar.loop === 1) voltas++; }
    tick(); if (q % 900 === 0) render();
    if (mu.vidas < vA) { const o = sel.obs.filter(o => o.bateu).sort((a, b) => b.d - a.d)[0], k = ceuLutando() ? 'Q' + Q.est : o && Math.abs(o.d - mu.dist) < 4 ? o.t : ar.gruda ? 'gruda' : '?'; onde[k] = (onde[k] || 0) + 1; if (op.ver) (window.QUEDAS ||= []).push([semente, q, k, Math.round(mu.dist), o && +o.l.toFixed(1), +sel.x.toFixed(1), alvo && +alvo[0].toFixed(1), Q.est, !!ar.gruda, sel.obs.filter(w => Math.abs(w.d - mu.dist) < 60).map(w => w.t + (w.d - mu.dist | 0) + ':' + w.l.toFixed(1)).join(' ')].join(' | ')); } vA = mu.vidas;
    if (mu.venceu) { ok = 1; break; }
    if (gameOver && deathTimer <= 0) { mortes++; pct.push(mundo.progresso()); if (mortes > (op.max ?? 12)) break; mundo.reiniciar(); hist = []; vA = mu.vidas; agenda = []; usou = {}; if (on) { toque('touchend', fx, fy); on = false; } }
  }
  if (on) toque('touchend', fx, fy);
  if (op.ambar && mu.pegas.size < mu.moedas.length * 0.8) ok = 0;          // a 3ª estrela tem de ser possível
  return { ok, mortes, s: q / 60, extra: `loopings ${voltas}, âmbar ${mu.pegas.size}/${mu.moedas.length}, dano ${JSON.stringify(onde)}${pct.length ? ', caiu em ' + pct.join('% ') + '%' : ''}` };
};
const casos = [[0.15, {}], [0.3, {}], [0.35, { dois: 1 }], [0.45, {}], [0.6, {}], [0.2, { ambar: 3 }]].map(([re, o]) => [`reação ${re} s${o.dois ? ', dois dedos' : ''}${o.ambar ? ', atrás do âmbar' : ''}`, re, o, 6, { mortes: re < 0.6 ? 0 : 3 }]);          // 0,6 s é a beira: em 64 partidas, 1 morte a cada 4, até 3 na mesma
for (const re of [0.1, 0.25]) casos.push([`difícil, reação ${re} s`, re, { dificil: 1 }, 8, { mortes: 0 }]);
for (const re of [0.2, 0.3, 0.4, 0.5]) casos.push([`difícil, humano ${re} s`, re, { dificil: 1, humano: 1, max: 0 }, 12, { vitorias: 0, mortes: 1 }]);
require('./comum').fase('ceu', {}, jogar, casos);
