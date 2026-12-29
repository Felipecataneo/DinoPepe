/* O progresso sobrevive a um celular? Cada caso mexe no jogo, derruba a página como o
   celular faz (troca de app, memória cheia, versão nova) e confere o que ficou guardado. */
const { servir } = require('./comum'), { chromium, devices } = require('playwright');
const caso = (nome, bom, extra = '') => { console.log(`${bom ? 'ok   ' : 'FALHA'} salvar, ${nome}${extra !== '' ? ': ' + extra : ''}`); if (!bom) process.exitCode = 1; };
const pronto = p => p.waitForFunction(() => typeof startMundo === 'function' && typeof goMenu === 'function' && document.readyState === 'complete');
const jogando = p => p.waitForFunction(() => gameStarted && !gamePaused && (gameMode === 'mundo' || (gameMode === 'real' && !sel.carregando)), null, { timeout: 120000 });

(async () => {
    let versao = 1;
    const srv = await servir((a, d) => a === 'sw.js' ? String(d).replace(/VERSION = "[^"]+"/, `VERSION = "t${versao}"`) : d);
    const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
    const novo = async sw => { const { defaultBrowserType, ...cel } = devices['iPhone 13'], c = await b.newContext({ ...cel, serviceWorkers: sw ? 'allow' : 'block' }), p = await c.newPage(); p.erros = []; p.on('pageerror', e => p.erros.push(e.message)); await p.goto(srv.url); await pronto(p); await p.evaluate(() => { soundEnabled = false; }); return p; };
    const derruba = async p => { await p.goto('about:blank'); await p.goto(srv.url); await pronto(p); };

    const fimDaFase = async () => {
        const p = await novo();
        await p.evaluate(() => startMundo('vulcao')); await jogando(p);
        await p.evaluate(() => mundoVencer(100)); await derruba(p);
        const r = await p.evaluate(() => ({ e: mundoEstrelas(MUNDOS.vulcao), rec: Number(localStorage.getItem(K('recorde_vulcao'))), perfil: document.querySelector('.perfil.on').textContent }));
        caso('estrelas e recorde da fase vencida', (r.e & 1) === 1 && r.rec > 0, JSON.stringify(r));
        caso('o cartão do jogador mostra as estrelas', /⭐\s*[1-9]/.test(r.perfil), r.perfil);
        await p.context().close();
    };
    const moedas = async () => {
        for (const [nome, sair] of [['voltar ao menu', () => goMenu()], ['trocar de app', () => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }]]) {
            const p = await novo(); await p.evaluate(() => startMundo('vulcao')); await jogando(p);
            // impede o "pagehide" de ajudar: o celular mata a página sem avisar
            await p.evaluate(() => { window.addEventListener('pagehide', e => e.stopImmediatePropagation(), true); ganharMoedas(37); });
            await p.evaluate(`(${sair})()`); await derruba(p);
            const m = await p.evaluate(() => totalCoins); caso(`moedas ao ${nome}`, m >= 37, m); await p.context().close();
        }
    };
    const checkpoint = async fase => {
        const p = await novo();
        await p.evaluate(f => { mapaEscolher(f); mapaJogar(); }, fase);
        if (['centro', 'neve'].includes(fase)) await p.click('#corpoNao');
        await jogando(p);
        await p.evaluate(() => { mu.pegas.add(0); mu.pegas.add(1); mu.dist = mu.inicio[1] + 1; tick(); });
        await derruba(p);
        await p.evaluate(f => { mapaEscolher(f); mapaJogar(); }, fase);
        if (['centro', 'neve'].includes(fase)) await p.click('#corpoNao');
        await jogando(p);
        const r = await p.evaluate(() => ({ trecho: mu.trecho, usou: mu.usouCk, pegas: mu.pegas.size }));
        caso(`checkpoint, ${fase}`, r.trecho === 1 && r.usou && r.pegas >= 2 && !p.erros.length, JSON.stringify(r) + p.erros.join()); await p.context().close();
    };
    // continuar não pode virar atalho
    const regras = async () => {
        const p = await novo(), guarda = () => p.evaluate(() => localStorage.setItem(K('ck_selva'), JSON.stringify({ ck: 2, pegas: [0, 1] })));
        await guarda(); await p.evaluate(() => { localStorage.setItem(K('selva_estrelas'), 1); mapaAtualizar(); mapaEscolher('selva'); });
        caso('o mapa oferece continuar', await p.evaluate(() => document.getElementById('mapaJogar').textContent === 'Continuar' && !document.getElementById('mfComeco').hidden));
        if (process.env.FOTO) { await p.waitForTimeout(2500); await p.locator('#mapaFicha').scrollIntoViewIfNeeded(); await p.screenshot({ path: process.env.FOTO }); }
        await p.evaluate(() => mapaJogar(true)); await jogando(p);
        caso('do começo é do começo', await p.evaluate(() => mu.ck === 0 && mu.trecho === 0 && !mu.usouCk && mu.pegas.size === 0));
        await p.evaluate(() => { goMenu(); mp.dificil = true; mapaEscolher('selva'); mapaJogar(); }); await jogando(p);
        caso('o Difícil ignora o checkpoint guardado', await p.evaluate(() => mu.dificil && mu.ck === 0 && mu.vidas === 1 && ckLer('selva').ck === 2));
        await p.evaluate(() => { goMenu(); mp.dificil = false; mapaEscolher('selva'); mapaJogar(); }); await jogando(p);
        await p.evaluate(() => mundoVencer(0));
        caso('vencer continuando não dá a estrela sem checkpoint', await p.evaluate(() => mundoEstrelas(MUNDOS.selva) === 1 && ckLer('selva') === null));
        await p.evaluate(() => { localStorage.setItem(K('ck_vale'), '{estragado'); mapaEscolher('vale'); });
        caso('dado estragado não trava o mapa', await p.evaluate(() => document.getElementById('mapaJogar').textContent === 'Jogar') && !p.erros.length, p.erros.join());
        await p.context().close();
    };
    // Difícil pelo botão do mapa: uma batida acaba, trecho novo não vira checkpoint, e a coroa não mexe nas estrelas
    const dificil = async fase => {
        const p = await novo(), abre = async () => { await p.evaluate(f => { mapaEscolher(f); document.getElementById('mfDificil').click(); mapaJogar(); }, fase); if (['centro', 'neve'].includes(fase) && await p.evaluate(() => getComputedStyle(corpoTela).display !== 'none')) await p.click('#corpoNao'); await jogando(p); };
        await p.evaluate(f => { mapaEscolher(f); document.getElementById('mfDificil').click(); }, fase);
        const fechado = await p.evaluate(() => !mp.dificil);
        await p.evaluate(f => { localStorage.setItem(K(MUNDOS[f].estrelasKey), 1); mapaAtualizar(); }, fase); await abre();
        const a = await p.evaluate(() => { mu.dist = mu.inicio[1] + 1; tick(); tick(); const ck = mu.ck, trecho = mu.trecho; mu.inv = 0; const fere = gameMode === 'mundo' ? () => mundoDano(false) : mundo.id === 'ceu' ? ceuFerir : selvaFerir; fere(); for (let i = 0; i < 90 && !gameOver; i++) tick(); deathTimer = Math.min(deathTimer, 3); return { dif: mu.dificil, ck, trecho, fim: gameOver }; });
        const final = () => p.waitForFunction(() => !document.getElementById('goStars').hidden, null, { timeout: 120000 });
        await final(); const pct = await p.evaluate(f => dificilLer(MUNDOS[f], 'pct'), fase); await derruba(p); await abre();
        await p.evaluate(() => mundoVencer(0)); await derruba(p);          // a coroa vale na hora, sem esperar a tela final
        const b = await p.evaluate(f => { mapaEscolher(f); return { e: mundoEstrelas(MUNDOS[f]), coroa: dificilLer(MUNDOS[f], 'coroa'), normal: Number(localStorage.getItem(K(MUNDOS[f].recordeKey))) || 0, abreNormal: !mp.dificil }; }, fase);
        caso(`difícil, ${fase}`, fechado && a.dif && a.ck === 0 && a.trecho === 1 && a.fim && pct > 0 && pct < 100 && b.e === 1 && b.coroa === 1 && b.normal === 0 && b.abreNormal && !p.erros.length, JSON.stringify({ fechado, ...a, pct, ...b }) + p.erros.join()); await p.context().close();
    };
    const publicacao = async () => {
        const p = await novo(true);
        await p.waitForFunction(() => navigator.serviceWorker.controller); await p.reload(); await pronto(p);
        await p.evaluate(() => startMundo('vulcao')); await jogando(p);
        await p.evaluate(() => { window.MARCA = 1; }); versao++;
        await p.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update())).catch(() => {});
        await p.waitForTimeout(6000); await pronto(p);
        caso('versão nova não derruba a partida', await p.evaluate(() => window.MARCA === 1 && gameStarted));
        await p.evaluate(() => goMenu()).catch(() => {}); await p.waitForTimeout(1500); await pronto(p);
        caso('versão nova entra ao voltar ao menu', await p.evaluate(() => window.MARCA !== 1)); await p.context().close();
    };
    const fases = ['vulcao', 'vale', 'selva', 'parque', 'centro', 'neve', 'ceu'], casos = [fimDaFase, moedas, publicacao, regras, ...fases.map(f => () => checkpoint(f)), ...fases.map(f => () => dificil(f))];
    const [i, n] = (process.env.PARTE || '1/1').split('/').map(Number);
    for (const [q, f] of casos.entries()) if (q % n === i - 1) await f().catch(e => caso('caso ' + (q + 1), false, e.message.split('\n')[0]));
    await b.close(); srv.close();
})();
