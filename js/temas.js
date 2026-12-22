/* =========================================================================
   TEMAS DAS FASES — cada fase tem luz, névoa, chão, cenário e partículas
   ========================================================================= */
const THEMES = {
    1: {
        label: "FASE 1: FAZENDA 🚜",
        skyTop: '#4a9fd8', skyBottom: '#cfeefb', horizon: '#e8f6ff',
        ground: '#78c14e', soil: '#7a5b36',
        far: '#8fb4a0', mid: '#5f9455', near: '#3c6b39',
        fog: 0.55, sunColor: '#fff3c4', sunX: 0.2, sunY: 0.22, sunR: 30,
        light: 'rgba(255,236,180,0.10)', stars: 0, clouds: 1, moon: false,
        props: ['tree', 'bush', 'fence'], ambient: 'pollen'
    },
    2: {
        label: "FASE 2: DESERTO 🌵",
        skyTop: '#e8763a', skyBottom: '#ffcf8f', horizon: '#ffe6b8',
        ground: '#d9a860', soil: '#8a5a2b',
        far: '#c79a6d', mid: '#b07f52', near: '#8a5f38',
        fog: 0.45, sunColor: '#fff0b0', sunX: 0.75, sunY: 0.3, sunR: 42,
        light: 'rgba(255,160,60,0.16)', stars: 0, clouds: 0.7, moon: false,
        props: ['cactus', 'rock', 'skull'], ambient: 'sand'
    },
    3: {
        label: "FASE 3: FLORESTA 👻",
        skyTop: '#2b1b3d', skyBottom: '#7d4a7e', horizon: '#a8628f',
        ground: '#2f5136', soil: '#20301f',
        far: '#4a3a63', mid: '#2f3f47', near: '#1c2b26',
        fog: 0.6, sunColor: '#f6e7ff', sunX: 0.8, sunY: 0.18, sunR: 26,
        light: 'rgba(120,80,180,0.18)', stars: 0.7, clouds: 0.45, moon: true,
        props: ['pine', 'deadtree', 'mushroom'], ambient: 'firefly'
    },
    4: {
        label: "FASE 4: ESPAÇO 🚀",
        skyTop: '#05060f', skyBottom: '#171a34', horizon: '#2b2f55',
        ground: '#4b4459', soil: '#2a2637',
        far: '#2a2c4a', mid: '#3a3352', near: '#4a4160',
        fog: 0.35, sunColor: '#dfe8ff', sunX: 0.82, sunY: 0.2, sunR: 32,
        light: 'rgba(90,120,255,0.14)', stars: 1, clouds: 0, moon: true,
        props: ['crystal', 'moonrock', 'flag'], ambient: 'space'
    },
    5: {
        label: "FASE 5: CIBERESPAÇO 🛰️",
        skyTop: '#04081c', skyBottom: '#0a1738', horizon: '#123a63',
        ground: '#0f1c36', soil: '#080f22',
        far: '#14284e', mid: '#1a3a68', near: '#26558f',
        fog: 0.42, sunColor: '#7ef0ff', sunX: 0.5, sunY: 0.15, sunR: 22,
        light: 'rgba(60,200,255,0.16)', stars: 0.55, clouds: 0, moon: false,
        props: ['antenna', 'server', 'datapylon'], ambient: 'data',
        net: true       // liga o campo de constelação no fundo (ver drawNet)
    },
    // só no mundo do Vulcão (js/vulcao.js); a corrida clássica vai de 1 a 5
    6: {
        label: "VULCÃO 🌋",
        skyTop: '#1d1018', skyBottom: '#7c2a1c', horizon: '#ff8a3c',
        ground: '#4a3c40', soil: '#2b2024',
        far: '#4d2b2e', mid: '#33201f', near: '#3d2c2c',
        fog: 0.5, sunColor: '#ffb066', sunX: 0.72, sunY: 0.3, sunR: 0.1,
        light: 'rgba(255,90,20,0.14)', stars: 0, clouds: 0.95, moon: false,
        props: ['burnt', 'vent', 'burnt'], ambient: 'ember'
    },
    // só no Vale dos Dinossauros (js/vale.js)
    7: {
        label: "VALE DOS DINOSSAUROS 🦖",
        skyTop: '#2f8fa8', skyBottom: '#f6dc9a', horizon: '#fff0c2',
        ground: '#6aa83c', soil: '#5a3f28',
        far: '#6f9a8c', mid: '#3f7a46', near: '#2f6b34',
        fog: 0.62, sunColor: '#fff2bd', sunX: 0.7, sunY: 0.3, sunR: 28,
        light: 'rgba(255,225,130,0.14)', stars: 0, clouds: 0.8, moon: false,
        props: ['samambaia', 'palmeira', 'samambaia', 'bush'], ambient: 'pollen'
    }
};

let currentPhase = 1;
let cenaDe = 1, cenaMix = 1;

// tema "vivo": vai interpolando suavemente até o tema alvo
const currentTheme = {
    skyTop: THEMES[1].skyTop, skyBottom: THEMES[1].skyBottom, horizon: THEMES[1].horizon,
    ground: THEMES[1].ground, soil: THEMES[1].soil,
    far: THEMES[1].far, mid: THEMES[1].mid, near: THEMES[1].near,
    fog: THEMES[1].fog, sunColor: THEMES[1].sunColor,
    sunX: THEMES[1].sunX, sunY: THEMES[1].sunY, sunR: THEMES[1].sunR,
    stars: 0, clouds: THEMES[1].clouds, moon: false, light: THEMES[1].light,
    netAlpha: 0
};

function showPhaseText(text) {
    const el = document.getElementById('phaseText');
    el.innerText = text;
    el.classList.add('show');
    phaseSound();
    setTimeout(() => el.classList.remove('show'), 2600);
}

function phaseForScore(s) {
    if (s < 500) return 1;
    if (s < 1500) return 2;
    if (s < 2200) return 3;
    if (s < 2600) return 4;
    return 5;   // aos 3000 a corrida vira Modo Nave
}

// "forcada": o Modo Fogo escolhe a fase pela onda, não pela pontuação
function updateTheme(forcada) {
    const p = forcada || phaseForScore(score);
    if (p !== currentPhase) {
        cenaDe = currentPhase; cenaMix = 0;      // o relevo pintado cruza de uma fase para a outra
        currentPhase = p;
        if (!forcada) showPhaseText(THEMES[p].label);
        refreshScenery();
    }
    setMusicMood(currentPhase === 1 ? 'fazenda' : currentPhase === 2 ? 'deserto'
               : currentPhase === 3 ? 'floresta' : currentPhase === 4 ? 'espaco' : currentPhase === 5 ? 'cyber' : currentPhase === 7 ? 'vale' : 'vulcao');
    const t = THEMES[currentPhase];
    const k = 0.02;
    cenaMix = Math.min(1, cenaMix + 0.012);
    ['skyTop', 'skyBottom', 'horizon', 'ground', 'soil', 'far', 'mid', 'near', 'sunColor'].forEach(key => {
        currentTheme[key] = lerpColor(currentTheme[key], t[key], k);
    });
    ['fog', 'sunX', 'sunY', 'sunR', 'stars', 'clouds'].forEach(key => {
        currentTheme[key] += (t[key] - currentTheme[key]) * k;
    });
    currentTheme.moon = t.moon;
    currentTheme.light = t.light;
    // a rede da fase 5 entra e sai no mesmo ritmo do resto do tema
    currentTheme.netAlpha += ((t.net ? 1 : 0) - currentTheme.netAlpha) * k;
    document.body.style.background = currentTheme.skyTop;
}

