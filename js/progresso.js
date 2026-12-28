/* =========================================================================
   PROGRESSO SALVO
   ========================================================================= */
/* =========================================================================
   PERFIS — cada pessoa da casa tem moedas, recorde e visual próprios.
   Todas as chaves passam por K(), que prefixa o perfil ativo. Os dados
   antigos (chaves sem perfil) migram uma vez para o perfil 1.
   ========================================================================= */
const PROFILE_SLOTS = ['p1', 'p2', 'p3'];
const LEGACY_KEYS = ['coins', 'hat', 'owned_hats', 'recorde', 'skin', 'owned_skins',
                     'max_combo', 'achievements', 'xp', 'recorde_nave'];

let profile = localStorage.getItem('dinopepe_profile_ativo') || 'p1';
if (!PROFILE_SLOTS.includes(profile)) profile = 'p1';

function K(key) { return `dinopepe_${profile}_${key}`; }
function profileName(slot) { return localStorage.getItem(`dinopepe_${slot}_nome`) || ''; }
function setProfileName(slot, nome) { localStorage.setItem(`dinopepe_${slot}_nome`, nome); }
function profileBest(slot) {
    return Math.max(
        Number(localStorage.getItem(`dinopepe_${slot}_recorde`)) || 0,
        Number(localStorage.getItem(`dinopepe_${slot}_recorde_nave`)) || 0,
        Number(localStorage.getItem(`dinopepe_${slot}_recorde_fogo`)) || 0
    );
}

// migração única: progresso antigo vira o perfil 1
(function migrar() {
    if (localStorage.getItem('dinopepe_migrado_v1')) return;
    LEGACY_KEYS.forEach(k => {
        const antigo = localStorage.getItem('dinopepe_' + k);
        if (antigo !== null && localStorage.getItem('dinopepe_p1_' + k) === null) {
            localStorage.setItem('dinopepe_p1_' + k, antigo);
        }
    });
    const face = localStorage.getItem('dino_custom_face');
    if (face && !localStorage.getItem('dinopepe_p1_face')) {
        try { localStorage.setItem('dinopepe_p1_face', face); } catch (e) {}
    }
    if (!profileName('p1')) setProfileName('p1', 'Pepe');
    localStorage.setItem('dinopepe_migrado_v1', '1');
})();

// um valor corrompido no localStorage não pode impedir o jogo de abrir
function lerLista(key, padrao) {
    try {
        const v = JSON.parse(localStorage.getItem(key));
        return Array.isArray(v) ? v : padrao;
    } catch (e) { return padrao; }
}
function esc(t) { return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

let savedTotalCoins = Number(localStorage.getItem(K("coins"))) || 0;
let currentHat = localStorage.getItem(K("hat")) || 'none';
let ownedHats = lerLista(K("owned_hats"), ['none']);
let totalCoins = savedTotalCoins;
/* Total de moedas já ganhas na vida do perfil. As conquistas de moedas olhavam
   o saldo, então gastar na loja atrasava (ou impedia) o troféu. Quem já jogava
   começa com o saldo atual: é o mínimo que comprovadamente ganhou. */
let lifetimeCoins = Math.max(Number(localStorage.getItem(K("coins_total"))) || 0, savedTotalCoins);

let porSalvar = false;          // moedas ganhas que ainda não foram para o aparelho
function ganharMoedas(n) {
    totalCoins += n; porSalvar = true;
    lifetimeCoins += n;
    if (lifetimeCoins >= 100) unlockAchievement('collector');
    if (lifetimeCoins >= 1000) unlockAchievement('millionaire');
}
let bestScore = Number(localStorage.getItem(K("recorde"))) || 0;

let currentSkin = localStorage.getItem(K("skin")) || 'default';
let ownedSkins = lerLista(K("owned_skins"), ['default']);

/* Economia: com os valores antigos (1 moeda por moeda, sem bônus) eram ~1000
   partidas para comprar a loja inteira. Agora cada item vale mais e a partida
   paga um bônus por pontos e por combo. */
const COIN_RUN = 4, COIN_SHIP = 2, STAR_SHIP = 6, GEM_SHIP = 15;

// Level deixa de ser enfeite: aumenta a duração dos power-ups e, do 3 em
// diante, começa a partida com escudo.
// Os dois têm teto: sem ele, lá pelo level 14 o power-up durava mais que o
// intervalo entre um e outro e o jogador ficava permanentemente turbinado.
const PERK_DUR_MAX = 480, PERK_SHIELD_MAX = 300;
function powerupDur() { return Math.min(PERK_DUR_MAX, 300 + (playerLevel - 1) * 30); }
function startShieldFrames() { return playerLevel >= 3 ? Math.min(PERK_SHIELD_MAX, 150 + (playerLevel - 3) * 20) : 0; }
function levelPerks() {
    const p = [`power-ups +${((powerupDur() - 300) / 60).toFixed(1)}s`];
    if (playerLevel >= 3) p.push(`escudo inicial ${(startShieldFrames() / 60).toFixed(1)}s`);
    return p.join(' · ');
}

let runCoins = 0, runMaxCombo = 0;
let combo = 0;
let maxCombo = Number(localStorage.getItem(K("max_combo"))) || 0;
let comboTimer = 0;
let achievements = lerLista(K("achievements"), []);
let playerXP = Number(localStorage.getItem(K("xp"))) || 0;
let playerLevel = Math.floor(playerXP / 1000) + 1;

const shopItems = [
    { id: 'none', icon: '❌', name: 'Nada', price: 0 },
    { id: 'party', icon: '🎉', name: 'Festa', price: 50 },
    { id: 'crown', icon: '👑', name: 'Rei', price: 100 },
    { id: 'cowboy', icon: '🤠', name: 'Sheriff', price: 150 },
    { id: 'astro', icon: '🧑‍🚀', name: 'Astro', price: 300 },
    { id: 'ninja', icon: '🥷', name: 'Ninja', price: 500 },
    { id: 'fire', icon: '🔥', name: 'Fire Beast', price: 800 },
    { id: 'cyber', icon: '🤖', name: 'Cyborg', price: 1200 },
    { id: 'demon', icon: '😈', name: 'Dark Lord', price: 2000 }
];

const hatEmoji = {
    party: '🎉', crown: '👑', cowboy: '🤠', astro: '🧑‍🚀',
    ninja: '🥷', fire: '🔥', cyber: '🤖', demon: '😈'
};

const skinShop = [
    { id: 'default', name: 'Clássico', price: 0, poderes: [], colors: { body: '#4a9d4e', crest: '#ff6b6b' } },
    { id: 'gold', name: 'Golden Dino', price: 500, poderes: ['ima'], colors: { body: '#FFD700', crest: '#FFA500' } },
    { id: 'shadow', name: 'Shadow Beast', price: 1000, poderes: ['triplo'], colors: { body: '#2c3e50', crest: '#e74c3c' } },
    { id: 'neon', name: 'Neon Cyber', price: 1500, poderes: ['planar'], colors: { body: '#00ffff', crest: '#ff00ff' } },
    { id: 'lava', name: 'Lava Monster', price: 2500, poderes: ['meteoro'], colors: { body: '#ff4500', crest: '#8b0000' } },
    { id: 'ice', name: 'Ice King', price: 3500, poderes: ['casca'], colors: { body: '#00bfff', crest: '#ffffff' } },
    // secreta: não se compra, sai com 6 estrelas nos mundos (poderes.js)
    { id: 'rex', name: 'Filhote de T-Rex', price: 0, estrelas: 6, poderes: ['triplo', 'planar'], colors: { body: '#8a5230', crest: '#f0a21c' } }
];

const achievementsList = [
    { id: 'first_blood', name: 'Primeira Morte', desc: 'Destrua um inimigo com Dash', icon: '💀', xp: 50 },
    { id: 'collector', name: 'Colecionador', desc: 'Ganhe 100 moedas no total', icon: '💰', xp: 100 },
    { id: 'survivor', name: 'Sobrevivente', desc: 'Alcance 1000 pontos', icon: '🏆', xp: 200 },
    { id: 'combo_king', name: 'Rei do Combo', desc: 'Faça um combo x10', icon: '⚡', xp: 150 },
    { id: 'speed_demon', name: 'Demônio da Velocidade', desc: 'Alcance fase 4', icon: '🚀', xp: 300 },
    { id: 'dragao', name: 'Dragão', desc: 'Derrote um chefão no Modo Fogo', icon: '🐲', xp: 300 },
    { id: 'guardiao', name: 'Guardião do Ninho', desc: 'Chegue à onda 10 no Modo Fogo', icon: '🥚', xp: 400 },
    { id: 'vulcao', name: 'Domador do Vulcão', desc: 'Derrote o Magmassauro', icon: '🌋', xp: 400 },
    { id: 'vale', name: 'Mais Rápido que o T-Rex', desc: 'Escape do Vale dos Dinossauros', icon: '🦖', xp: 500 },
    { id: 'parque', name: 'Fuga do Parque', desc: 'Escape de jipe do Parque Perdido', icon: '🚙', xp: 700 },
    { id: 'centro', name: 'Mais Esperto que o Raptor', desc: 'Saia vivo do Centro de Visitantes', icon: '🏛️', xp: 800 },
    { id: 'neve', name: 'Mais Rápido que a Avalanche', desc: 'Desça o Pico Gelado até o fim', icon: '🏂', xp: 800 },
    { id: 'ceu', name: 'Ás dos Céus', desc: 'Fuja da ilha de avião, com um Quetzalcoatlus atrás', icon: '🛩️', xp: 900 },
    { id: 'selva', name: 'Sobrevivente da Selva', desc: 'Vença o Espinossauro na Selva Real', icon: '🌿', xp: 600 },
    { id: 'millionaire', name: 'Milionário', desc: 'Ganhe 1000 moedas no total', icon: '🤑', xp: 500 }
];

function unlockAchievement(id) {
    if (achievements.includes(id)) return;
    const ach = achievementsList.find(a => a.id === id);
    if (!ach) return;

    achievements.push(id);
    playerXP += ach.xp;
    playerLevel = Math.floor(playerXP / 1000) + 1;
    localStorage.setItem(K("achievements"), JSON.stringify(achievements));
    localStorage.setItem(K("xp"), playerXP);

    toast(`${ach.icon} ${ach.name}  ·  +${ach.xp} XP`);
    powerupSound();
}

function updateCombo() {
    if (comboTimer > 0) {
        comboTimer--;
        if (comboTimer === 0) combo = 0;
    }
}

function addCombo() {
    combo++;
    comboTimer = 120;
    if (combo > runMaxCombo) runMaxCombo = combo;
    if (combo > maxCombo) {
        maxCombo = combo;
        localStorage.setItem(K("max_combo"), maxCombo);
    }
    if (combo === 10) unlockAchievement('combo_king');
}

/* O celular fecha a página sem avisar: ao pausar, sair ou trocar de app, guarda o que falta.
   Só grava se ganhou algo, para uma aba velha esquecida não passar por cima do progresso novo. */
function salvarParcial() { if (porSalvar) saveGameData(); ckGuardar(); }
function saveGameData() {
    porSalvar = false;
    localStorage.setItem(K("coins"), totalCoins);
    localStorage.setItem(K("coins_total"), lifetimeCoins);
    localStorage.setItem(K("hat"), currentHat);
    localStorage.setItem(K("owned_hats"), JSON.stringify(ownedHats));
    localStorage.setItem(K("recorde"), bestScore);
    localStorage.setItem(K("skin"), currentSkin);
    localStorage.setItem(K("owned_skins"), JSON.stringify(ownedSkins));
}

