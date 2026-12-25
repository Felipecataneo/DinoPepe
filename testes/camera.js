/* O detector de verdade no worker, com a câmera de mentira do Chromium (não há pessoa na
   imagem): a biblioteca carrega, o jogo espera, e quando a câmera cai o dedo assume. */
const { chromium } = require('playwright'), { servir } = require('./comum');
const conferir = (nome, ok, ver) => { console.log(`${ok ? 'ok   ' : 'FALHA'} câmera, ${nome}${ok ? '' : ': ' + JSON.stringify(ver)}`); if (!ok) process.exitCode = 1; };
(async () => {
    const srv = await servir(), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', permissions: ['camera'] }), p = await c.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message));
    await p.goto(srv.url); await p.evaluate(() => { soundEnabled = false; startMundo('centro'); }); await p.click('#corpoSim');
    await p.waitForFunction(() => gameMode === 'real' && !sel.carregando && cp.pronto, null, { timeout: 90000 }); await p.waitForTimeout(800);
    let v = await p.evaluate(() => ({ usa: cp.usa, espera: cp.espera, dica: corpoDica.textContent })); conferir('detector carrega e o jogo espera a pessoa', v.usa && v.espera, v);
    v = await p.evaluate(() => { corpoCaiu('A câmera foi desligada'); const d = mu.dist; for (let i = 0; i < 30; i++) tick(); return { usa: cp.usa, anda: mu.dist > d, botao: duckBtn.style.display }; }); conferir('queda devolve o controle ao dedo', !v.usa && v.anda && v.botao !== 'none', v);
    await p.evaluate(() => { goMenu(); startMundo('centro'); }); await p.click('#corpoNao'); await p.waitForFunction(() => gameMode === 'real' && !sel.carregando, null, { timeout: 90000 });
    v = await p.evaluate(() => { const d = mu.dist; for (let i = 0; i < 60; i++) tick(); mu.ck = 1; mundo.reiniciar(); for (let i = 0; i < 30; i++) tick(); selvaAbaixar(false); for (let i = 0; i < 60; i++) tick(); const b = ct.baixo; pressJump(); return { anda: mu.dist > d, escondido: b, levantou: !ct.baixo }; }); conferir('sem câmera, esconder e levantar com o dedo', v.anda && v.escondido && v.levantou, v);
    conferir('nenhum erro na página', !erros.length, erros);
    await b.close(); srv.close();
})();
