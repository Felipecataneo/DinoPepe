/* Roda os testes em paralelo:  node testes/rodar.js [fase...]
   Sem argumento, roda todas. Sai com erro se algum caso passar do limite. */
const { spawn } = require('child_process'), os = require('os'), path = require('path');
const PARTES = { selva: 4, parque: 5, centro: 9, neve: 5, ceu: 6, vulcao: 4, vale: 4, camera: 1, salvar: 6 };
const fases = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PARTES), fila = fases.flatMap(f => Array.from({ length: PARTES[f] }, (_, i) => [f, `${i + 1}/${PARTES[f]}`]));
const t0 = Date.now(); let vivos = 0, ruim = 0;
const proximo = () => {
    while (vivos < Math.max(1, Math.min(4, os.cpus().length)) && fila.length) {
        const [f, parte] = fila.shift(), p = spawn(process.execPath, [path.join(__dirname, f + '.js')], { env: { ...process.env, PARTE: parte }, stdio: 'inherit' });
        vivos++; p.on('exit', c => { vivos--; if (c) { ruim++; console.log(`     ${f} ${parte} terminou com erro`); } proximo(); });
    }
    if (!vivos) { console.log(`${ruim ? 'FALHOU' : 'tudo certo'} em ${Math.round((Date.now() - t0) / 1000)} s`); process.exitCode = ruim ? 1 : 0; }
};
proximo();
