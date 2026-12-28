/* =========================================================================
   LOJA
   ========================================================================= */
/* ---------- modal e toast próprios (o confirm/alert do navegador é feio
   e no celular vem com o endereço do site em cima) ---------- */
const modalEl = document.getElementById('modal');
const modalInput = document.getElementById('modalInput');
let modalResolve = null, modalComCampo = false;

function ask(opts) {
    return new Promise(resolve => {
        document.getElementById('modalIcon').textContent = opts.icon || '❓';
        document.getElementById('modalTitle').textContent = opts.title || '';
        document.getElementById('modalText').textContent = opts.text || '';
        const yes = document.getElementById('modalYes');
        const no = document.getElementById('modalNo');
        yes.textContent = opts.yes || 'Confirmar';
        no.textContent = opts.no || 'Cancelar';
        modalComCampo = opts.input !== undefined;
        modalInput.style.display = modalComCampo ? 'block' : 'none';
        modalInput.value = opts.input || '';
        modalResolve = resolve;
        modalEl.style.display = 'flex';
        if (modalComCampo) setTimeout(() => { modalInput.focus(); modalInput.select(); }, 50);
    });
}
function closeModal(v) {
    modalEl.style.display = 'none';
    modalInput.blur();
    const r = modalComCampo ? (v ? modalInput.value : null) : v;
    if (modalResolve) { modalResolve(r); modalResolve = null; }
}
document.getElementById('modalYes').onclick = () => closeModal(true);
document.getElementById('modalNo').onclick = () => closeModal(false);
modalEl.onclick = e => { if (e.target === modalEl) closeModal(false); };

let toastTimer = null;
function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('on'), 2200);
}

function xpInto() { return playerXP % 1000; }

function renderShop() {
    const container = document.getElementById('shopItems');
    document.getElementById('shopCoinsDisplay').textContent = totalCoins.toLocaleString('pt-BR');
    document.getElementById('shopLevelDisplay').textContent = playerLevel;
    document.getElementById('shopXpFill').style.width = (xpInto() / 10) + '%';
    document.getElementById('shopXpText').textContent = xpInto() + ' / 1000 XP';
    document.getElementById('shopPerks').textContent = '⚡ ' + levelPerks();
    container.innerHTML = '';

    const activeTab = document.querySelector('.shop-tab-active');
    const tabName = activeTab ? activeTab.id : 'tabHats';

    if (tabName === 'tabHats') {
        shopItems.forEach(item => {
            const owned = ownedHats.includes(item.id);
            const equipped = currentHat === item.id;
            const afford = totalCoins >= item.price;

            const div = document.createElement('div');
            div.className = 'shop-item' + (owned ? ' owned' : '') + (equipped ? ' selected' : '') + (!owned && !afford ? ' locked' : '');
            div.innerHTML =
                `<div class="si-icon${!owned && !afford ? ' si-locked' : ''}">${item.icon}</div>` +
                `<div class="si-name">${item.name}</div>` +
                (equipped ? `<span class="si-tag eq">Equipado</span>`
                 : owned  ? `<span class="si-tag own">Usar</span>`
                          : `<span class="si-price${afford ? '' : ' cant'}">${item.price} 🪙</span>`);

            div.onclick = async () => {
                if (owned) {
                    if (equipped) return;
                    currentHat = item.id; saveGameData(); renderShop();
                    toast(`${item.icon} ${item.name} equipado`);
                    return;
                }
                if (!afford) { toast(`Faltam ${item.price - totalCoins} 🪙 para o ${item.name}`); return; }
                const ok = await ask({
                    icon: item.icon,
                    title: `Comprar ${item.name}?`,
                    text: `Custa ${item.price} moedas. Você tem ${totalCoins}.`,
                    yes: 'Comprar'
                });
                if (!ok) return;
                totalCoins -= item.price;
                ownedHats.push(item.id);
                currentHat = item.id;
                saveGameData(); renderShop();
                toast(`${item.icon} ${item.name} desbloqueado!`);
            };
            container.appendChild(div);
        });

    } else if (tabName === 'tabSkins') {
        skinShop.forEach(skin => {
            const owned = ownedSkins.includes(skin.id);
            const equipped = currentSkin === skin.id;
            const afford = !skin.estrelas && totalCoins >= skin.price;
            const pod = skin.poderes.map(p => PODERES[p]), oculta = skin.estrelas && !owned;

            const div = document.createElement('div');
            div.className = 'shop-item' + (owned ? ' owned' : '') + (equipped ? ' selected' : '') + (!owned && !afford ? ' locked' : '');
            div.innerHTML =
                `<div class="si-swatch" style="background:linear-gradient(160deg,${skin.colors.body},${shadeColor(skin.colors.body, -35)});border-color:${skin.colors.crest}${oculta ? ';filter:brightness(0)' : ''}">${oculta ? '' : pod.map(p => p.icone).join('')}</div>` +
                `<div class="si-name">${oculta ? '???' : skin.name}</div>` +
                `<div class="si-desc">${oculta ? 'Skin secreta: ganhe estrelas nos mundos' : pod.length ? pod.map(p => `<b>${p.nome}</b> ${pod.length > 1 ? '' : p.como}`).join(' + ') : 'Sem poder'}</div>` +
                (equipped ? `<span class="si-tag eq">Equipado</span>`
                 : owned  ? `<span class="si-tag own">Usar</span>`
                 : oculta ? `<span class="si-price">${estrelasTotais()}/${skin.estrelas} ⭐</span>`
                          : `<span class="si-price${afford ? '' : ' cant'}">${skin.price} 🪙</span>`);

            div.onclick = async () => {
                if (owned) {
                    if (equipped) return;
                    currentSkin = skin.id; saveGameData(); renderShop();
                    toast(`${skin.name} equipado`);
                    return;
                }
                if (oculta) { toast(`Faltam ${skin.estrelas - estrelasTotais()} ⭐ para revelar`); return; }
                if (!afford) { toast(`Faltam ${skin.price - totalCoins} 🪙 para o ${skin.name}`); return; }
                const ok = await ask({
                    icon: '🎨',
                    title: `Comprar ${skin.name}?`,
                    text: `${pod[0].icone} ${pod[0].nome}: ${pod[0].como}. Custa ${skin.price} moedas. Você tem ${totalCoins}.`,
                    yes: 'Comprar'
                });
                if (!ok) return;
                totalCoins -= skin.price;
                ownedSkins.push(skin.id);
                currentSkin = skin.id;
                saveGameData(); renderShop();
                toast(`${skin.name} desbloqueado!`);
            };
            container.appendChild(div);
        });

    } else {
        achievementsList.forEach(ach => {
            const got = achievements.includes(ach.id);
            const div = document.createElement('div');
            div.className = 'shop-item' + (got ? ' owned' : ' locked');
            div.innerHTML =
                `<div class="si-icon${got ? '' : ' si-locked'}">${ach.icon}</div>` +
                `<div class="si-name">${ach.name}</div>` +
                `<div class="si-desc">${ach.desc}</div>` +
                (got ? `<span class="si-tag own">✓ Feito</span>`
                     : `<span class="si-price">+${ach.xp} XP</span>`);
            container.appendChild(div);
        });
    }
}

const perfilEstrelas = slot => Object.values(MUNDOS).reduce((t, m) => { const e = Number(localStorage.getItem(`dinopepe_${slot}_${m.estrelasKey}`)) || 0; return t + (e & 1) + (e >> 1 & 1) + (e >> 2 & 1); }, 0);
function renderPerfis() {
    const box = document.getElementById('perfis');
    if (!box) return;
    box.innerHTML = '';
    PROFILE_SLOTS.forEach((slot, i) => {
        const salvo = profileName(slot);
        const nome = salvo || `Jogador ${i + 1}`;
        const div = document.createElement('button');
        div.className = 'perfil' + (slot === profile ? ' on' : '');
        div.innerHTML = `<div class="pn">${esc(nome)}${slot === profile ? ' ✎' : ''}</div><div class="pb">⭐ <b>${perfilEstrelas(slot)}/${Object.keys(MUNDOS).length * 3}</b><br>🏆 <b>${profileBest(slot).toLocaleString('pt-BR')}</b></div>`;
        div.onclick = async () => {
            if (slot === profile) {
                const novo = await pedirNome(salvo);
                if (novo) { setProfileName(slot, novo); renderPerfis(); }
                return;
            }
            localStorage.setItem('dinopepe_profile_ativo', slot);
            location.reload();
        };
        box.appendChild(div);
    });
}

function pedirNome(atual) {
    return ask({ icon: '✏️', title: 'Nome do jogador', text: 'Até 12 letras.', input: atual, yes: 'Salvar' })
        .then(nome => nome && nome.trim() ? nome.trim().slice(0, 12) : null);
}

// chama atenção para os poderes até a loja ser aberta uma vez
function selosNovo() {
    const v = localStorage.getItem(K('viu_poderes')) === '1';
    ['shopBtn', 'openShopFromStart', 'openShopFromOver'].forEach(id => document.getElementById(id).classList.toggle('novo', !v));
}

function openShop() {
    document.querySelectorAll('#shopScreen .tab').forEach(b => b.classList.remove('shop-tab-active'));
    document.getElementById('tabSkins').classList.add('shop-tab-active');
    localStorage.setItem(K('viu_poderes'), '1'); selosNovo();
    renderShop();
    shopScreen.style.display = 'flex';
}

['tabHats', 'tabSkins', 'tabAchievements'].forEach(id => {
    document.getElementById(id).onclick = function () {
        document.querySelectorAll('#shopScreen .tab').forEach(b => b.classList.remove('shop-tab-active'));
        this.classList.add('shop-tab-active');
        renderShop();
    };
});

const shopScreen = document.getElementById('shopScreen');

document.getElementById('shopBtn').onclick = () => {
    setPaused(true);
    openShop();
};
document.getElementById('openShopFromStart').onclick = openShop;
document.getElementById('openShopFromOver').onclick = openShop;
document.getElementById('closeShopBtn').onclick = () => { shopScreen.style.display = 'none'; };

