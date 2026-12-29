/* =========================================================================
   BOOT
   ========================================================================= */
renderPerfis();
renderMundos();
conferirSecreta();
selosNovo();
renderDesafio();
resize();
window.addEventListener("resize", resize);
window.addEventListener("orientationchange", () => setTimeout(resize, 200));
requestAnimationFrame(loop);
preaquecer([1, 2, 7, 6, 3, 4, 5]);

// Service worker: faz o jogo funcionar offline.
// Quando uma versão nova assume o controle, recarrega a página uma vez — sem
// isso o jogador ficava preso na versão em cache e nunca recebia correções.
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        const hadController = !!navigator.serviceWorker.controller;
        let reloaded = false;

        navigator.serviceWorker.addEventListener('controllerchange', () => {
            if (!hadController || reloaded) return;
            reloaded = true;
            // no meio de uma partida, espera ela voltar ao menu
            if (gameStarted || sel.carregando) recarregar = true; else location.reload();
        });

        navigator.serviceWorker.register('sw.js')
            .then(reg => reg.update())
            .catch(() => {});
    });
}
