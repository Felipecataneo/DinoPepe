/* =========================================================================
   ÁUDIO — um único AudioContext compartilhado.
   (A versão antiga criava um AudioContext novo a cada bip; os navegadores
    limitam a ~6 contextos simultâneos e o som simplesmente parava.)
   ========================================================================= */
let soundEnabled = true;
const bgMusic = document.getElementById('bgMusic');
bgMusic.volume = 0.35;
let audioUnlocked = false;

let audioCtx = null, masterGain = null, noiseBuffer = null;

function getAudio() {
    if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try {
            audioCtx = new AC();
            masterGain = audioCtx.createGain();
            masterGain.gain.value = 0.9;
            masterGain.connect(audioCtx.destination);
        } catch (e) { return null; }
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
}

function getNoise(ac) {
    if (noiseBuffer) return noiseBuffer;
    const len = Math.floor(ac.sampleRate * 0.5);
    noiseBuffer = ac.createBuffer(1, len, ac.sampleRate);
    const d = noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return noiseBuffer;
}

function tone(o) {
    if (!soundEnabled) return;
    const ac = getAudio(); if (!ac) return;
    try {
        const t0 = ac.currentTime + (o.delay || 0);
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = o.type || 'sine';
        osc.frequency.setValueAtTime(o.freq, t0);
        if (o.freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.freqEnd), t0 + o.dur);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(o.vol || 0.15, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
        osc.connect(g); g.connect(masterGain);
        osc.start(t0); osc.stop(t0 + o.dur + 0.02);
    } catch (e) {}
}

function noise(o) {
    if (!soundEnabled) return;
    const ac = getAudio(); if (!ac) return;
    try {
        const t0 = ac.currentTime + (o.delay || 0);
        const src = ac.createBufferSource();
        src.buffer = getNoise(ac);
        const filt = ac.createBiquadFilter();
        filt.type = o.highpass ? 'highpass' : 'lowpass';
        filt.frequency.setValueAtTime(o.filter || 800, t0);
        if (o.filterEnd) filt.frequency.exponentialRampToValueAtTime(o.filterEnd, t0 + o.dur);
        const g = ac.createGain();
        g.gain.setValueAtTime(o.vol || 0.1, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
        src.connect(filt); filt.connect(g); g.connect(masterGain);
        src.start(t0); src.stop(t0 + o.dur + 0.02);
    } catch (e) {}
}

function jumpSound()   { tone({ freq: 420, freqEnd: 900, dur: 0.13, type: 'square', vol: 0.13 }); noise({ dur: 0.07, vol: 0.05, filter: 1500 }); }
function dblJumpSound(){ tone({ freq: 700, freqEnd: 1250, dur: 0.12, type: 'triangle', vol: 0.13 }); }
function landSound(f)  { noise({ dur: 0.10, vol: 0.05 + 0.10 * f, filter: 380 }); tone({ freq: 110, freqEnd: 60, dur: 0.09, type: 'sine', vol: 0.06 * f }); }
function hitSound()    { tone({ freq: 260, freqEnd: 45, dur: 0.45, type: 'sawtooth', vol: 0.24 }); noise({ dur: 0.35, vol: 0.18, filter: 1600, filterEnd: 200 }); }
function coinSound()   { tone({ freq: 988, dur: 0.07, type: 'sine', vol: 0.11 }); tone({ freq: 1319, dur: 0.11, type: 'sine', vol: 0.10, delay: 0.055 }); }
function powerupSound(){ [660, 880, 1320].forEach((f, i) => tone({ freq: f, dur: 0.13, type: 'triangle', vol: 0.13, delay: i * 0.065 })); }
function dashSound()   { tone({ freq: 900, freqEnd: 160, dur: 0.32, type: 'square', vol: 0.16 }); noise({ dur: 0.4, vol: 0.12, filter: 2400, filterEnd: 400 }); }
function phaseSound()  { [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, dur: 0.26, type: 'triangle', vol: 0.15, delay: i * 0.1 })); }
function killSound()   { tone({ freq: 180, freqEnd: 900, dur: 0.16, type: 'square', vol: 0.16 }); noise({ dur: 0.2, vol: 0.14, filter: 3000, filterEnd: 500 }); }

/* A trilha é uma só; em vez de baixar mais arquivos, ela passa por um filtro
   que muda com o cenário: aberta na fazenda, abafada na floresta, fina e mais
   grave no espaço. Se o navegador não deixar rotear o <audio>, toca normal. */
let musicSrc = null, musicFilter = null, musicHP = null, musicRouted = false;
let currentMood = '';

const MOODS = {
    fazenda: { lp: 18000, hp: 20,  rate: 1.00 },
    deserto: { lp: 7000,  hp: 60,  rate: 0.98 },
    floresta:{ lp: 2600,  hp: 40,  rate: 0.94 },
    espaco:  { lp: 4200,  hp: 320, rate: 0.90 },
    cyber:   { lp: 3200,  hp: 240, rate: 0.92 },
    vulcao:  { lp: 5200,  hp: 30,  rate: 1.05 },
    vale:    { lp: 9000,  hp: 30,  rate: 1.03 },
    selva:   { lp: 1100,  hp: 30,  rate: 0.88 },
    tensao:  { lp: 420,   hp: 30,  rate: 0.80 }
};

function routeMusic() {
    if (musicRouted) return true;
    const ac = getAudio();
    if (!ac) return false;
    try {
        musicSrc = ac.createMediaElementSource(bgMusic);
        musicFilter = ac.createBiquadFilter();
        musicFilter.type = 'lowpass';
        musicFilter.frequency.value = 18000;
        musicHP = ac.createBiquadFilter();
        musicHP.type = 'highpass';
        musicHP.frequency.value = 20;
        musicSrc.connect(musicHP);
        musicHP.connect(musicFilter);
        musicFilter.connect(masterGain);
        musicRouted = true;
        return true;
    } catch (e) {
        musicRouted = false;
        return false;
    }
}

function setMusicMood(nome) {
    if (nome === currentMood) return;
    currentMood = nome;
    const m = MOODS[nome];
    if (!m) return;
    bgMusic.playbackRate = m.rate;
    if (!routeMusic()) return;
    const ac = getAudio();
    const t = ac.currentTime;
    musicFilter.frequency.cancelScheduledValues(t);
    musicFilter.frequency.setTargetAtTime(m.lp, t, 0.6);
    musicHP.frequency.cancelScheduledValues(t);
    musicHP.frequency.setTargetAtTime(m.hp, t, 0.6);
}

function unlockAudio() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    getAudio();
    bgMusic.play().then(() => { bgMusic.pause(); bgMusic.currentTime = 0; }).catch(() => {});
}

document.addEventListener('touchstart', unlockAudio, { once: true });
document.addEventListener('click', unlockAudio, { once: true });
document.addEventListener('keydown', unlockAudio, { once: true });

function toggleSound() {
    soundEnabled = !soundEnabled;
    const btn = document.getElementById('soundBtn');
    if (soundEnabled) {
        btn.textContent = "🔊";
        if (gameStarted && !gamePaused && !gameOver) bgMusic.play().catch(() => {});
    } else {
        btn.textContent = "🔇";
        bgMusic.pause();
    }
}
document.getElementById('soundBtn').onclick = toggleSound;

