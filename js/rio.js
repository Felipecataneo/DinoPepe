/* =========================================================================
   O RIO 🐊 — terceiro trecho da Selva Real: o Espinossauro
   Ele nada ao lado da trilha, só com a vela para fora. Três vezes sai da água e
   vem atrás; a câmera vira e o Dino vira isca:
     1. uma trilha acende em VERDE: por ali vem vindo uma árvore enorme;
     2. o Dino fica nela até o bicho mirar (a trilha fica vermelha);
     3. sai na hora, e quem bate na árvore é ele. Na terceira, cai.
   Se o Dino não estava no verde, ele morde o vazio e outra árvore vem.

   No Difícil ele mira mais tarde, varre mais vezes e as árvores vêm em trilhas sorteadas.

   Usa o motor da Selva: "sel" é o jogador e sel.esp é o Espinossauro.
   Estados: nada → surge → corre ⇄ (garra → varre) | isca → bate → volta → nada ; caido ; pegou
   ========================================================================= */
const ESP_GOLPES = 3, ESP_NADA = -2.95;
const RIO_ARVORES = [1, -1, 0, -1, 1, 0];
const espNovo = () => ({ est: 'fora', t: 0, x: 5.2, y: ESP_NADA, z: -14, yaw: 0, boca: 0, baixo: 0, fase: 0, grito: 0, alvo: [], golpes: 0, erros: 0, garras: 0, n: 0, arv: null, certo: false, mira: false, tomba: 0 });
const rioAtaca = () => ['surge', 'corre', 'garra', 'varre', 'isca', 'bate', 'caido'].includes(sel.esp.est);
function rioComecar() { Object.assign(sel.esp, espNovo(), { est: 'nada' }); }
function rioEmboscada() {
    const e = sel.esp; rexMuda(e, 'surge'); e.erros = 0; e.garras = mu.dificil ? e.golpes + 1 : e.golpes ? 1 : 0;
    sel.camAlvo = 1; sel.faixa = 0; rioEspirra(e.x, e.z, 1.4);
}
// quadros até a árvore chegar ao Dino (negativo = já passou)
const rioFalta = e => e.arv ? (e.arv.d - mu.dist) / Math.max(gameSpeed, 0.05) : 1e9;

function rioTick() {
    const e = sel.esp; if (e.est === 'fora') return;
    e.t++; e.fase += gameSpeed * 0.5; if (e.grito > 0) e.grito--;
    let x = e.x, y = 0, z = e.z, boca = 0.12, baixo = 0, vx = 0.05, vz = 0.06;
    const perde = gameOver && !mu.venceu, a = e.arv;

    // a árvore machuca como qualquer pedra
    if (a) {
        const za = a.d - mu.dist; if (a.cai) a.cai++;
        if (!a.cai && !a.bateu && Math.abs(za) < 0.7 && pertoF(a.l)) { a.bateu = true; selvaFerir(); }
        if (za < -34) e.arv = null;
    }
    if (perde) { z = -5.9; x = sel.x; baixo = 1.1; boca = deathTimer > 34 ? 1 : 0; e.mira = false; }
    else if (e.est === 'nada') {
        // aparece por trás e vai cortando a água um pouco à frente
        y = ESP_NADA; x = 5.3 + Math.sin(e.t * 0.02) * 0.4; z = 15 + Math.sin(e.t * 0.013) * 2; vz = 0.012;
        if (e.t === 70 && !e.golpes) { selvaAviso('TEM ALGO NA ÁGUA…', 90); noise({ dur: 1.4, vol: 0.12, filter: 300, filterEnd: 120 }); }
        if (e.t % 7 === 0) rioEspirra(e.x + (hash(e.t) - 0.5), e.z + 2, 0.35);
    } else if (e.est === 'surge') {
        // mergulha à frente e irrompe atrás do Dino
        if (e.t < 26) { y = -7; vz = 0; } else {
            if (e.t === 26) { e.x = 6; e.z = -9.5; e.y = -5; }
            y = e.t < 40 ? -5 : 0; x = e.t < 52 ? 5 : 0; z = -9.6; boca = e.t > 74 && e.t < 140 ? 1 : 0.2;
            if (e.t === 42) { rioEspirra(e.x, e.z + 1, 2.6); boomSound(); shakeMag = 12; noise({ dur: 1.1, vol: 0.3, filter: 1500, filterEnd: 300 }); }
            if (e.t > 42 && e.t < 70 && e.t % 4 === 0) rioEspirra(e.x + 1, e.z + 2, 1.3);
            if (e.t === 78) { rugido(true); e.grito = 70; shakeMag = 13; selvaAviso(e.golpes ? 'ELE VOLTOU!' : 'ESPINOSSAURO!', 80); }
            if (e.t > 158) rexMuda(e, 'corre');
        }
    } else if (e.est === 'corre') {
        z = -9.6; x = sel.x * 0.4;
        if (e.t > 26) { if (e.garras > 0) { e.garras--; e.alvo = 'baixo'; rexMuda(e, 'garra'); rugido(false); selvaAviso('⬆ PULE A VARRIDA!', 55); } else if (!e.arv || e.arv.d < mu.dist - 6) rioIsca(); }
    } else if (e.est === 'garra') {
        z = -8.6; x = 1.7; baixo = 1.2; boca = clamp(e.t / 30, 0, 1);
        if (e.t > (mu.dificil ? 38 : 56)) { rexMuda(e, 'varre'); noise({ dur: 0.3, vol: 0.2, filter: 500, filterEnd: 1800 }); }
    } else if (e.est === 'varre') {
        z = -5.9; vz = 0.24; vx = 0.2; baixo = 1.25; boca = e.t < 11 ? 1 : 0; x = Math.cos(clamp(e.t / 30, 0, 1) * Math.PI) * 1.7;
        if (e.t >= 14 && e.t <= 19 && sel.y < 0.45) selvaFerir();
        if (e.t > 30) { rexMuda(e, 'corre'); if (mu.inv <= 0) { score += 15; addCombo(); } }
    } else if (e.est === 'isca') {
        const f = rioFalta(e), bote = f < 7;
        if (!e.mira && f <= (mu.dificil ? 44 : 62)) {
            // mira onde o Dino está agora: se é a trilha da árvore, a armadilha pegou
            e.mira = true; e.alvo = [sel.faixa]; e.certo = sel.faixa === a.l; rugido(false);
            selvaAviso(e.certo ? '🔴 AGORA SAIA!' : 'SAIA DO VERMELHO!', 55);
        }
        x = e.mira ? e.alvo[0] * faixa3 : sel.x * 0.7; vx = 0.1; z = bote ? -5.7 : e.mira ? -8.2 : -9; if (bote) vz = 0.24;
        boca = bote ? (f > -4 ? 1 : 0) : e.mira ? 0.8 : 0.3; baixo = bote ? 0.75 : 0.25;
        if (f <= 1 && f >= -7 && e.alvo.some(pertoF)) selvaFerir();
        if (gameOver) return;
        if (e.certo && f <= -5) rioBateu(e);
        else if (f < -22) { e.erros++; e.mira = false; rexMuda(e, 'corre'); if (mu.inv <= 0) { score += 15; addCombo(); } if (!e.certo) selvaDica('isca2', '🌳 ESPERE ELE NO VERDE', 80); }
    } else if (e.est === 'bate') {
        // atordoado, fica para trás e volta para a água
        e.z -= gameSpeed * 0.35; z = e.z; baixo = 0.9; boca = 0.5 + Math.sin(e.t * 0.5) * 0.4;
        if (e.t === 48) { rugido(true); e.grito = 40; }
        if (e.t > 84) { rexMuda(e, 'volta'); sel.camAlvo = 0; selvaAviso('CORRE!', 60); }
    } else if (e.est === 'volta') {
        x = 7; y = -7; z = -11; if (e.t === 26) rioEspirra(e.x, e.z + 1, 2);
        if (e.t > 70) { rexMuda(e, 'nada'); Object.assign(e, { x: 5.4, y: -6, z: -4 }); }
    } else if (e.est === 'caido') {
        // o Dino para e olha para trás
        gameSpeed *= 0.975; e.z -= gameSpeed; z = e.z; baixo = 0.8; boca = Math.max(0, 1 - e.t / 90); e.tomba += (1 - e.tomba) * 0.05; y = -e.tomba * 0.5;
        if (e.t === 34) { boomSound(); shakeMag = 16; rioEspirra(e.x + 2, e.z + 2, 2.4); }
        if (e.t === 120 && !mu.venceu) mundoVencer(mu.vidas * 100);
    }
    if (e.y > -1 && !['caido', 'nada'].includes(e.est) && Math.floor(e.fase / Math.PI) !== Math.floor((e.fase - gameSpeed * 0.5) / Math.PI)) { noise({ dur: 0.16, vol: 0.17, filter: 140 }); shakeMag = Math.max(shakeMag, 2.6); }
    e.x += (x - e.x) * vx; e.z += (z - e.z) * vz; e.y += (y - e.y) * (e.est === 'nada' ? 0.03 : 0.09);
    e.boca += (boca - e.boca) * 0.2; e.baixo += (baixo - e.baixo) * 0.15;
}
function rioIsca() {
    const e = sel.esp; let l = mu.dificil ? Math.floor(Math.random() * 3) - 1 : RIO_ARVORES[e.n % RIO_ARVORES.length]; e.n++;
    // quem já errou duas vezes ganha a árvore na trilha em que está: basta esperar e sair
    if (e.erros > 1 && !mu.dificil) l = sel.faixa;
    e.arv = { d: mu.dist + gameSpeed * (e.n === 1 ? 175 : mu.dificil ? 120 : 150), l, cai: 0 }; e.mira = false; e.certo = false; rexMuda(e, 'isca');
    selvaAviso('🌳 FIQUE NO VERDE!', 80); tone({ freq: 660, freqEnd: 990, dur: 0.22, type: 'triangle', vol: 0.12 });
}
function rioBateu(e) {
    e.golpes++; e.mira = false; e.arv.cai = 1; score += 150; addCombo();
    boomSound(); killSound(); shakeMag = 22; flash = 0.3; hitStop = 5;
    selvaAviso(e.golpes < ESP_GOLPES ? '💥 BATEU! ' + e.golpes + '/' + ESP_GOLPES : '💥 ELE CAIU!', 80);
    rexMuda(e, e.golpes < ESP_GOLPES ? 'bate' : 'caido'); if (e.golpes >= ESP_GOLPES) { rugido(true); e.grito = 60; }
}
function rioCaiu() {
    const e = sel.esp; sel.camAlvo = 1; rugido(true); e.mira = false;
    if (e.arv && !e.arv.cai) e.arv.cai = 20;       // tomba de lado: parada ali, taparia a cena
    if (!rioAtaca()) { e.x = sel.x; e.y = -1; e.z = -13; }
    rexMuda(e, 'pegou');
}
