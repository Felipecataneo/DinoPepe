/* Base dos jogadores simulados: serve o jogo, abre no Chromium e troca o relógio
   e o sorteio por versões fixas, para o mesmo teste dar sempre o mesmo resultado. */
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = process.env.RAIZ || path.join(__dirname, '..');
const TIPOS = { js: 'text/javascript', css: 'text/css', html: 'text/html', json: 'application/json', png: 'image/png', wasm: 'application/wasm' };

// troca(caminho, dados) deixa o teste mudar um arquivo no meio, como faz uma publicação
exports.servir = async (troca = (a, d) => d) => {
    const srv = http.createServer((q, r) => {
        let a = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0])); if (a.endsWith(path.sep)) a += 'index.html';
        fs.readFile(a, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TIPOS[a.split('.').pop()] || 'application/octet-stream' }); r.end(troca(path.relative(RAIZ, a), d)); });
    });
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    srv.url = `http://127.0.0.1:${srv.address().port}/`; return srv;
};

// abre a fase e devolve { p, erros, fechar }. corpo: joga com uma câmera de mentira (os pontos vêm do teste)
exports.abrir = async (fase, { corpo = false, tela = { width: 390, height: 844 }, escala = 1 } = {}) => {
    const srv = await exports.servir();
    const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
    const c = await b.newContext({ viewport: tela, deviceScaleFactor: escala, serviceWorkers: 'block', hasTouch: true }), p = await c.newPage(), erros = [];
    p.on('pageerror', e => erros.push(e.message));
    p.on('console', m => { if (m.type() === 'error' && !/favicon|INFO:/.test(m.text())) erros.push(m.text()); });
    await p.goto(srv.url);
    await p.waitForFunction(() => typeof startMundo === 'function' && typeof goMenu === 'function');
    if (corpo) await p.evaluate(() => { window.corpoAbrir = async () => { corpoFechar(); Object.assign(cp, { ligado: true, pronto: true, visto: performance.now(), base: null, amostras: [] }); }; });
    await p.evaluate(f => { soundEnabled = false; startMundo(f); }, fase);
    if (await p.evaluate(() => getComputedStyle(corpoTela).display !== 'none')) await p.click(corpo ? '#corpoSim' : '#corpoNao');
    await p.waitForFunction(() => (gameMode === 'real' && !sel.carregando) || gameMode === 'mundo', null, { timeout: 90000 });
    await p.evaluate(() => {
        window.requestAnimationFrame = () => 0;                       // daqui em diante só o teste anda o jogo
        window.V = 1e6; performance.now = () => V;
        window.semente = n => { let s = (n * 7919 + 1) >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
        window.recomecar = n => { window.SORTE = (n * 104729 + 1) >>> 0; mu.ck = 0; mu.venceu = false; if (gameMode === 'real') mundo.reiniciar(); else mundoReiniciar(); };
        Math.random = () => { SORTE = (Math.imul(SORTE, 1664525) + 1013904223) >>> 0; return SORTE / 4294967296; };
        window.SORTE = 1;
    });
    return { p, erros, fechar: async () => { await b.close(); srv.close(); } };
};

/* Cada fase entrega: jogar(reacao, semente, opcoes), que roda DENTRO da página e devolve
   { ok, mortes, s, extra }, e os casos [nome, reação, opções, partidas, limite].
   PARTE=1/3 roda só um terço dos casos (é assim que o rodar.js divide o trabalho). */
exports.fase = async (fase, opcoes, jogar, casos) => {
    const [i, n] = (process.env.PARTE || '1/1').split('/').map(Number), meus = casos.filter((_, q) => q % n === i - 1); if (!meus.length) return;
    const j = await exports.abrir(fase, opcoes);
    await j.p.evaluate(`window.jogar = ${jogar}`);
    for (const [nome, re, o, N, limite] of meus) exports.caso(`${fase}, ${nome}`, await j.p.evaluate(([re, o, N]) => Array.from({ length: N }, (_, i) => jogar(re, i + 1, o)), [re, o, N]), limite);
    await exports.fim(j);
};

// mostra uma linha por caso e acusa o que saiu do esperado
exports.caso = (nome, r, limite) => {
    const vit = r.filter(x => x.ok).length, mortes = r.map(x => x.mortes), pior = Math.max(...mortes), bom = vit >= (limite.vitorias ?? r.length) && pior <= limite.mortes;
    console.log(`${bom ? 'ok   ' : 'FALHA'} ${nome}: vence ${vit}/${r.length}, mortes ${mortes.join(',')}, ${Math.round(r[0].s)} s${r[0].extra ? ', ' + r[0].extra : ''}`);
    if (!bom) process.exitCode = 1;
};
exports.fim = async j => { if (j.erros.length) { console.log('FALHA erros na página:', [...new Set(j.erros)].slice(0, 5)); process.exitCode = 1; } await j.fechar(); };
