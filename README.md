# 🦖 DinoPepe: Ultimate Edition

**DinoPepe** é um jogo web criado com muito carinho para meu sobrinho **Pedro** ❤️
Agora em sua versão **Ultimate**, o Dino viaja por mundos diferentes, coleciona moedas, compra chapéus e enfrenta novos inimigos!

👉 **Jogue agora:**
🔗 [https://dinopepe-livid.vercel.app/](https://dinopepe-livid.vercel.app/)

---

## ✨ Novidades da Versão Ultimate

Esta nova versão traz grandes melhorias:
* 🌎 **Sistema de Fases:** O cenário muda conforme você avança (Fazenda → Deserto → Floresta → Espaço → **Ciberespaço**).
* 🎵 **Música e Som:** Trilha sonora divertida e opção de ligar/desligar áudio.
* 🛒 **Loja do Dino:** Colete moedas e compre chapéus (Rei, Astronauta, Ninja, etc.).
* 💾 **Tudo Salvo:** Suas moedas, chapéus, recordes e **até a foto do rosto** ficam salvos para a próxima vez que jogar!
* ⚡ **Novos Power-ups:** Escudo, Ímã, Câmera Lenta e o poderoso **Dash** (que destrói inimigos!).

---

## 🎨 O que ficou mais realista

O jogo passou por uma repaginada grande para parecer um mundo de verdade:

**Cenário com profundidade**
* **Paralaxe em 4 camadas:** montanhas distantes, colinas, árvores/cactos próximos e o chão — cada camada anda numa velocidade diferente, criando sensação real de distância.
* **Névoa atmosférica:** o que está longe some no horizonte, como acontece de verdade.
* **Sol e lua** com halo de luz, crateras e brilho; céu em degradê que muda com a fase.
* **Chão com textura que rola:** tufos de grama, pedrinhas e rachaduras que acompanham a velocidade em vez de um padrão parado.
* **Luz ambiente por fase** e vinheta nas bordas, unificando as cores da cena.
* **Partículas de ambiente:** pólen na fazenda, areia no deserto, vaga-lumes na floresta e poeira estelar no espaço.

**O Dino ganhou vida**
* **Ciclo de corrida com cinemática inversa:** joelhos que dobram de verdade, pés que acompanham o chão.
* **Squash & stretch:** o corpo estica ao subir e amassa ao aterrissar.
* **Cauda que balança**, cabeça que oscila no ritmo da corrida, piscadas e sobrancelha.
* **Sombra dinâmica** que encolhe e clareia conforme ele sobe — dá para "ler" a altura do pulo.
* **Animação de morte:** ele tomba e cai da tela antes da tela de Game Over.

**O pulo ficou gostoso de usar**
* **Pulo variável:** segurar pula mais alto, soltar cedo pula baixinho.
* **Gravidade assimétrica:** sobe leve e cai pesado, como nos runners clássicos.
* **Coyote time e jump buffer:** o pulo sai mesmo se você apertar um pouquinho antes ou depois da hora.
* **Impacto:** poeira ao aterrissar, tremida de câmera, congelamento de quadro e clarão nas batidas.

**Inimigos e itens redesenhados**
* Pássaros com **asas que batem**, fantasmas que **ondulam**, OVNIs com **feixe de luz e luzinhas piscando**, meteoros com **rastro de fogo**, cactos com espinhos e sombreado.
* Moedas com **brilho metálico** e giro em 3D; power-ups com aura e anel pulsante.
* Todo mundo projeta **sombra no chão**.

**Interface repaginada (versão 13 anos 😎)**
* Visual escuro com vidro fosco e neon, tipografia do sistema em vez de Courier — cara de jogo, não de tarefa de escola.
* **HUD compacto:** pontuação grande, chip de combo que pulsa (e muda de cor no x10), moedas, recorde e **barra de XP**.
* **Tela inicial** com logo em degradê, teclas mostradas como chips e atalho direto pra **Loja** (antes só dava pra entrar depois de começar a partida).
* **Loja** com abas segmentadas, cards em grade, selo *Equipado*, preço em destaque quando falta moeda, saldo e progresso de level no topo.
* **Modal e avisos próprios** no lugar do `confirm()`/`alert()` do navegador, que no celular aparecem com o endereço do site e travam o jogo.
* **Fim de jogo** com pontuação gigante, selo animado de **Novo recorde!** e grade de estatísticas.

**Correções importantes**
* ⏱️ **Velocidade constante em qualquer tela:** antes o jogo somava movimento por quadro, então em celular de 120Hz ele rodava com o dobro da velocidade. Agora usa passo de tempo fixo.
* 🔊 **Som que não morre mais:** antes cada efeito criava um `AudioContext` novo; os navegadores limitam a poucos contextos e o áudio parava depois de um tempo de jogo. Agora é um contexto só, compartilhado.
* 📱 **Tela cheia de verdade:** o jogo ocupa toda a tela do celular, sem faixa vazia embaixo.
* 🖼️ **Nitidez em telas retina** (renderização com `devicePixelRatio`).
* 📲 **PWA funcionando:** o `manifest.json` existia, mas ninguém registrava o Service Worker — agora o jogo realmente funciona offline, com estratégia *network-first* para o HTML (cache-first prendia o jogador numa versão antiga e nenhum deploy novo chegava).
* 🛒 **"Ir para Loja" consertado:** a loja dividia o `z-index` com a tela de Game Over e abria escondida atrás dela — o botão parecia morto.
* 📸 **Foto pelo botão roxo** em vez do campo de arquivo solto na tela; a imagem é reduzida para 128px antes de salvar, ocupando bem menos espaço.
* ⏸️ **Pausa automática** quando o celular toca ou você troca de app.

---

## 🚀 Modo Nave

Um segundo modo, separado da corrida clássica, escolhido na tela inicial.

**A decolagem.** O Dino chega correndo até a plataforma, pula pra dentro do foguete,
a escotilha fecha e vem a contagem **3 · 2 · 1**. Os motores acendem, a fumaça toma
a base, a tela treme e a nave sobe — o chão despenca, o céu vira preto e as estrelas
viram riscos de velocidade. Um clarão e o jogo começa. (Dá pra pular tocando na tela;
no replay entra só a chegada rápida em warp.)

**O voo.** Segure para acelerar pra cima, solte para cair. Nada de pulo: é voo livre.
* ⚡ **O teto e o piso são barreiras de energia e matam.** Nada de encostar na borda
  e atravessar o jogo parado — o escudo aguenta uma raspada, depois acabou.
* 🪨 **Obstáculos:** asteroides girando, satélites, naves alienígenas, cometas velozes
  e cinturões de rocha com uma única passagem.
* 💎 **Prêmios:** moedas em ondas e arcos, estrelas e gemas — que valem bem mais.
* ⚡ Os power-ups voltam: escudo, ímã, câmera lenta e o **Turbo**, que atravessa asteroide.
* 🌌 **4 setores** com nebulosas de cores diferentes, do Órbita Baixa ao Núcleo Profundo.
* 🦖 O Dino aparece na bolha do cockpit — **com a sua foto e o chapéu que estiver usando**.
* 🎯 O corredor seguro muda de altura a cada obstáculo (mas sempre para uma faixa
  vizinha, nunca de um extremo ao outro), então não existe lugar bom pra ficar parado.

As moedas são as mesmas da corrida, então dá pra farmar no espaço e gastar na loja.
O recorde do Modo Nave é guardado separado do recorde da corrida.

---

## 🆕 Progressão e rejogo

* 👥 **Três perfis** (Pepe, tio, quem quiser): moedas, recorde, skins e foto separados.
  A tela inicial vira um pódio com o recorde de cada um. O progresso antigo migra
  sozinho para o perfil 1.
* 🎯 **Desafio do dia:** sorteado pela data (o mesmo o dia inteiro), paga ~250 moedas
  e 150 XP. Muda todo dia, dá motivo pra voltar.
* ⭐ **O level agora faz alguma coisa:** cada nível aumenta a duração dos power-ups
  e, do 3 em diante, a partida começa com escudo. O XP vem de jogar, não só de troféus
  — antes o teto era 1.300 XP e ninguém passava do level 2.
* 💰 **Economia refeita:** com os valores antigos eram ~1.000 partidas para comprar a
  loja inteira (medido com bots). Agora cada partida paga um bônus por pontos e combo,
  e o acervo completo sai em ~25-45 partidas.
* ⬇️ **Agachar:** seta ↓ / botão na tela. Um terço dos voadores agora vem rasante e
  **só passa agachando** — antes eles voavam alto e eram inofensivos pra quem ficava no chão.
* 🚀 **A corrida agora decola:** aos 3.000 pontos o Dino não entra numa "fase espaço",
  ele corre até o foguete e a partida vira Modo Nave, levando os pontos junto.
* 🎵 **A trilha muda de ambiente** por fase (aberta na fazenda, abafada na floresta,
  fina e mais grave no espaço), filtrando o mesmo arquivo em vez de baixar outros.

---

## 🌋 Mundo do Vulcão

A primeira fase com começo, meio e chefão (~2 minutos), num percurso fixo que dá para aprender.

1. **Chão que Racha:** buracos de lava e pontes que desabam meio segundo depois de pisadas.
2. **Maré de Lava:** a lava sobe e cobre o chão; só escapa quem vai pelas plataformas.
3. **Magmassauro:** cabeça baixa = pule, cabeça erguida = agache. Depois de cada sequência
   passa um **cristal de gelo** 💎: pegue-o para revidar. São 4 acertos.

* ❤️ **3 corações** em vez de morte instantânea; cair na lava arremessa o Dino para cima.
* 🚩 **Checkpoint** no início de cada trecho, que também devolve um coração.
* ⭐ **3 estrelas:** vencer o chefão, não usar checkpoint, pegar 80% das moedas.
  Podem ser ganhas em partidas diferentes e ficam salvas por perfil.

Conferido com bots: com tempo perfeito a fase é vencível sem dano em 4 tamanhos de tela; com
atraso de reação sorteado (até 0,33s) o bot sempre termina, com 0 a 7 mortes. Falta o teste
que importa, que é ver uma criança jogando.

## 🦖 Vale dos Dinossauros

Um T-Rex corre atrás do Dino o tempo todo. Não há corações: **cada tropeço o deixa mais perto**, e correr limpo abre vantagem de novo.

1. **Mata Fechada**: troncos, filhotes em bando, triceratopes e galhos baixos
2. **Rio dos Gigantes**: atravessar pulando nas costas dos pescoçudos
3. **Fuga do T-Rex**: pule a mordida baixa, agache da alta e puxe o cipó para derrubar pedras nele. Depois de três pedradas, corra para a ponte

Tem checkpoint entre os trechos e 3 estrelas, como o Vulcão.

Conferido com bots: com tempo perfeito é vencível sem dano em 4 tamanhos de tela. Com atraso de
reação sorteado até ~0,27s ele termina (0 a 1 morte); até ~0,37s, não venceu a fuga no tempo do teste.

## ⚡ Poderes das skins

Valem na corrida, nos mundos e na Selva Real (`js/poderes.js`). Na nave e no Modo Fogo a skin é só visual.

| Skin | Poder |
| --- | --- |
| Golden Dino | Ímã: moedas próximas vêm até o Dino |
| Shadow Beast | Pulo triplo (na Selva, pulo duplo) |
| Neon Cyber | Planar: segurar o pulo (na Selva, cai mais devagar) |
| Lava Monster | Meteoro: agachar no ar quebra obstáculos no chão |
| Ice King | Casca: aguenta uma batida e volta em 20 s |
| Filhote de T-Rex | Secreta: pulo triplo e planar, ao juntar 6 das 21 estrelas |

## 🌿 Selva Real (3D)

A fase realista, em 3D de verdade, com câmera atrás do Dino e três trilhas.

1. **Trilha na Mata**: manhã de neblina, com pescoçudos entre as árvores
2. **Tempestade**: por volta dos 15 s começa a chover, a câmera vira e o T-Rex vem atrás. Ele desiste e volta no meio do trecho
3. **O Rio**: a trilha segue a margem e o **Espinossauro** nada ao lado, só com a vela de fora. Ele ataca três vezes

Para vencê-lo, o Dino vira isca. Uma trilha acende em **verde**: por ali vem uma árvore enorme. Fique nela até a luz ficar **vermelha** e saia na hora: quem bate na árvore é ele. São três batidas. Se errar, outra árvore vem; depois de dois erros, ela já vem na trilha em que o Dino está. Da segunda vez em diante ele também varre o chão: pule.

Arraste para os lados para trocar de trilha, toque para pular e arraste para baixo para deslizar (no teclado, ← → ↑ ↓). A skin e o chapéu da loja aparecem no Dino.

* `js/selva.js` tem as regras, `js/selva3d.js` a cena, `js/rio.js` e `js/rio3d.js` o Espinossauro e o rio, e `js/bichos3d.js` os dinossauros, esculpidos em código. Nenhum modelo ou imagem é baixado.
* Usa a Three.js (`js/lib/three.js`, ~150 KB comprimida), executada só ao abrir a fase. Fora ela, só o Pico Gelado e o Centro usam outra biblioteca, e apenas com a câmera ligada.
* Em aparelho lento a resolução cai sozinha e, por último, a sombra desliga.

Conferido com jogadores simulados: com reação de até 0,6 s vence sempre sem morrer, e quem ignora a trilha verde também passa. Falta ver gente jogando e medir a fluidez num celular de verdade.

### 👑 Modo Difícil

Existe nas sete fases e abre em cada uma depois de vencê-la no Normal. O botão fica na ficha da fase, no mapa. O jogo continua abrindo no Normal.

* **1 coração, sem checkpoint** e mais rápido. No Vale, que não tem corações, o T-Rex já começa colado: o primeiro tropeço é o último.
* **O percurso é sorteado a cada partida.** Decorar não adianta.
* **Poder de skin não vale**: a Casca, por exemplo, devolveria um coração a cada 20 s.
* Coroa, recorde e melhor porcentagem ficam em chaves próprias (`_dificil`). As estrelas e o recorde normais não mudam.

| Fase | Velocidade | O que muda além disso | Onde ajustar |
|---|---|---|---|
| Selva | 1,35× | o T-Rex mira onde o Dino está; o Espinossauro mira mais tarde e varre mais vezes | `DIF_PASSO`, `DIF_CACADAS` |
| Parque | 1,35× | o Rex escolhe a pista e às vezes varre as três: só pulando | `PARQUE_DIF` |
| Neve | 1,3× | paredes de pedras e pinheiros com uma passagem só | `NEVE_DIF` |
| Centro | 1,35× | os raptores miram e saltam de mais longe; as salas perdoam menos barulho | `CENTRO_DIF` |
| Céu | 1,2× | agulhas de pedra com passagem estreita; o Quetzalcoatlus ataca mais rápido depois de travar a mira | `CEU_DIF` |
| Vulcão | 1,2× | peças mais juntas; o Magmassauro avisa menos e embaralha os ataques | `VULC_DIF` |
| Vale | 1,2× | peças mais juntas; o T-Rex avisa menos e embaralha os ataques | `VALE_DIF` |

Conferido com jogadores simulados: quem é preciso vence sempre, então nenhum sorteio testado é impossível. Com reação irregular e uma vida só, nas fases 3D eles vencem de 9 a 12 em 12 com 0,3 s de reação, 1 a 3 com 0,4 s e nenhuma com 0,5 s. No Vulcão e no Vale o que varia é o erro no momento do pulo: 11 a 12 em 12 com até 12 quadros, 8 com 16 e 2 a 4 com 22. São bots: provam que dá para vencer, não que é divertido.

Para levar a outra fase: `dificil` e `progresso()` no mundo dela (contrato em `js/mundos.js`), `mundoVel()` no lugar de `trechos[i].vel` e checkpoint só fora do Difícil.

## 🚙 Parque Perdido (3D)

Fuga de jipe, com o Dino ao volante e o T-Rex num retrovisor de verdade.

1. **O Passeio**: pôr do sol, portão do parque e gigantes na planície
2. **A Cerca Caiu**: por volta dos 13 s falta luz, o T-Rex sai do cercado e corre atrás. Cada coração perdido o deixa mais perto
3. **Ponte Quebrada**: ataques que pegam duas trilhas e o salto sobre o abismo

Os controles são os da Selva: trocar de trilha, pular troncos e abaixar a cabeça sob árvores caídas.

* `js/parque.js` tem as regras e `js/parque3d.js` a cena. O motor (jogador, âmbar, bichos, texturas) é o da Selva.
* O retrovisor desenha a cena outra vez, quadro sim, quadro não. Em aparelho lento, a cada quatro.
* Conferido com bots: vence sempre, com reação de até ~0,6 s.

## 🗺️ Mapa da ilha

O menu é uma ilha com as sete fases, todas abertas, e as estrelas de cada uma. Tocar num pino mostra a ficha da fase; tocar de novo, ou em **Jogar**, começa. O mapa abre na última fase jogada.

Os modos originais (Correr, Nave e Fogo) ficam em **🕹️ Clássicos**, logo abaixo. Quando o desafio do dia é de um deles, a seção avisa.

A ilha é um relevo pintado por código uma única vez (`js/mapa.js`), em fatias curtas para não travar o menu, com uma versão em pé e outra deitada.

## 🏛️ Centro de Visitantes (3D)

Continuação do Parque Perdido, dentro do prédio abandonado.

1. **O Saguão**: corrida entre os fósseis, por baixo do esqueleto. A luz acaba e alguém ronda no balcão
2. **A Cozinha**: não se corre, se esconde (uns 36 s, com checkpoint na porta)
3. **A Fuga**: a matilha atrás, o cerco no saguão e o T-Rex entrando pela parede

Na cozinha:

* **Trocar de trilha** salta a bancada. No corredor do raptor não há onde se esconder.
* **Arrastar para baixo** esconde o Dino até o próximo toque. O botão ⬇ e a tecla ↓ escondem enquanto estiverem apertados.
* O 👁️ enche quando um raptor vê o Dino de pé. Cheio, ele ataca. Panela no chão faz barulho e enche mais.
* A cada derrota ali os raptors demoram mais para notar o Dino, para ninguém ficar preso.

**Com o corpo, pela câmera** (opcional, escolhido ao abrir a fase):

* Um passo ou uma inclinação para o lado troca de trilha; voltar ao meio volta à trilha do meio.
* Agachar de verdade esconde o Dino, enquanto a pessoa ficar abaixada. Sair por baixo da imagem nessa hora ainda conta como agachado, por até 6 s.
* Pular pula as vigas, fora da cozinha. As corridas ficam 14% mais lentas, o pulo dura mais (na mesma altura) e os avisos aparecem grandes, toda vez.
* Conferido com um jogador simulado (pontos do corpo com atraso e tremor): vence quem reage aos avisos em 0,1 a 0,6 s. Mais lento que isso, ou com 0,6 s e a câmera a 15 quadros por segundo, é preciso ver o tronco chegando, sem esperar o "PULE!". Falta testar com gente e num celular.

`js/centro.js` tem as regras e `js/centro3d.js` a cena; o motor é o da Selva. Conferido com bots: vence sempre, com reação de até ~0,6 s. Um bot que nunca se esconde também passa, depois de 3 ou 4 derrotas.

## 🏂 Pico Gelado (3D, com o corpo)

Descida de snowboard que pode ser jogada **com o corpo**, pela câmera, ou com o dedo e o teclado.

1. **O Pico**: manhã de sol, para pegar o jeito
2. **Nevasca**: floresta fechada, galhos baixos e um vulto na neve
3. **A Avalanche**: o rugido do T-Rex solta a montanha. No fim, o salto sobre o abismo

| Movimento | Com o corpo | Com o dedo | Teclado |
|---|---|---|---|
| Virar | incline (reto = meio da pista) | arraste: o Dino segue o dedo | ← → |
| Pular | pule | toque, ou puxe para cima | ↑ ou espaço |
| Agachar | agache | arraste para baixo | ↓ |
| Manobra no ar | levante os braços | toque no ar | ↑ no ar |
| Jogar de novo | braços ao alto por 1 s | botão | Enter |

* **Privacidade:** a imagem da câmera não é gravada nem sai do aparelho. O detector roda num processo separado com a rede bloqueada para qualquer endereço fora do site. É usada a versão 0.10.21 da MediaPipe de propósito: as mais novas (a 1.5.0, por exemplo) enviam estatísticas de uso ao Google.
* **Como jogar com o corpo:** celular apoiado em pé, na altura do peito, jogador a 1 m ou mais, com luz e espaço livre. Basta aparecer da cintura para cima. Se ele sai da imagem, o jogo congela e espera.
* `js/neve.js` tem as regras, `js/neve3d.js` a cena, `js/corpo.js` a câmera e a leitura dos movimentos, e `js/corpo.worker.js` o detector.
* `js/lib/pose/` tem ~15 MB (~8 MB comprimidos), baixados só por quem escolhe a câmera.
* **Usar a câmera em outra fase:** `js/corpo.js` cuida da escolha, da calibração, da contagem e de quem sai da imagem. O contrato está no comentário "a partida com o corpo".

## 🛩️ Céu Perdido (3D, de avião)

O Dino foge da ilha num monomotor de cabine aberta, com os pterossauros atrás.

1. **A Decolagem**: a T-Rex acha a pista. Depois, o cânion: rochedos, arcos de pedra e pontes de cipó
2. **O Ninhal**: tempestade, e o bando mergulha de cima. A mira amarela avisa, a vermelha é o bote
3. **O Rei dos Céus**: mar aberto e o Quetzalcoatlus. Saia da mira e, quando ela ficar **verde**, toque: o avião faz um looping e ele bate no rochedo. São três batidas

| Movimento | Com o dedo | Teclado | Mouse |
|---|---|---|---|
| Voar | arraste: o avião segue o dedo | setas ou WASD | arraste |
| Girar (espanta e desvia) ou looping | toque, até com o outro polegar | espaço | clique |

* `js/ceu.js` tem as regras e o percurso, `js/ceu3d.js` a cena, `js/aviao3d.js` o avião e `js/ptero3d.js` os pterossauros.
* **Tudo é gerado por código**, sem modelo nem imagem baixada: motor radial de 7 cilindros, rebites, cabos, painel com ponteiros que marcam rotação, velocidade e altitude. Ailerons, leme e profundor se movem com o comando.
* É a fase 3D mais pesada: até ~340 mil triângulos por quadro no cânion, contra ~200 a 300 mil das outras.

### Refazer o `js/lib/three.js`

Three.js 0.188.0, recortada com `esbuild --bundle --minify --format=iife --global-name=THREE --legal-comments=eof --target=es2020` a partir de um arquivo que reexporta só as classes usadas. Classe nova da Three.js exige gerar o arquivo de novo.

### Criar outro mundo

O motor comum (percurso, checkpoint, moedas, estrelas) está em `js/mundos.js`, com o contrato no topo do arquivo. Um mundo novo é um arquivo que se registra em `MUNDOS`, mais um tema em `js/temas.js` e uma linha em `MAPA_FASES` (`js/mapa.js`), com o lugar dele na ilha. Inclua o arquivo no `index.html` **e** na lista `CODE` do `sw.js`, senão ele não funciona offline.

## 🎨 Visual pintado

* **Câmera aproximada** na corrida e no Vulcão (no Vale ela abre, para caber o T-Rex): em pé, o Dino fica ~34% maior num celular
  de 390px, e a tela mostra sempre ~290px de mundo.
* **Montanhas, nuvens, chão e árvores com textura**, pintados pixel a pixel uma única vez
  (`js/texturas.js`) e depois só carimbados. Nenhuma imagem é baixada.
* **Dino refeito:** escamas, placas na barriga, garras, dentes, mandíbula que abre no pulo e luz
  de contorno na cor do céu. A foto, os chapéus e as skins continuam valendo.

## 🗂️ Organização do código

Sem build: o `index.html` carrega `css/style.css` e os scripts de `js/` em ordem. São scripts
comuns que dividem o escopo global, então a **ordem importa**. Script novo precisa entrar no
`index.html` **e** na lista `CODE` do `sw.js`, senão falta quando o jogo está offline.

## 💾 O que fica salvo

Tudo fica no `localStorage` do aparelho, separado por perfil. Nada passa de um aparelho, navegador ou endereço para outro.

* **Ao vencer:** estrelas, recorde, moedas, XP e skins.
* **Ao pausar, sair ou trocar de app:** as moedas já ganhas na partida (`salvarParcial`).
* **Em cada checkpoint:** o trecho e as moedas da fase (`ck_<fase>`). O mapa passa a mostrar **Continuar** e **↺ Do começo**. Continuar conta como usar checkpoint, e o Difícil não tem.
* **Versão nova** só recarrega a página quando o jogador volta ao menu.

## 🧪 Testes

Jogadores simulados jogam cada fase inteira, com vários tempos de reação, e acusam erro se morrerem mais do que o limite. Precisa de Node e do Playwright com o Chromium (`npm i --no-save playwright && npx playwright install chromium`).

```
node testes/rodar.js               # todas as fases, ~10 min
node testes/rodar.js selva neve    # só algumas
```

| Teste | Como joga |
| --- | --- |
| `selva`, `parque` | troca de trilha, pula e abaixa com a reação pedida |
| `centro` | pontos de corpo falsos, como se viessem da câmera: lenta, tremendo, pessoa que sai da imagem |
| `neve` | toques e arrastos que passam por `controles.js` |
| `ceu` | arrasta o avião, gira e faz os loopings por toques em `controles.js`, com um dedo e com dois. Um caso confere que os 80% de âmbar são possíveis |
| `vulcao`, `vale` | experimenta cada pulo adiantando o jogo alguns quadros. Prova que a fase é **possível**, não que está fácil: ele compensa um pulo pior melhor do que gente |
| `salvar` | derruba a página como um celular faria e confere moedas, checkpoints, estrelas e a chegada de uma versão nova |
| `camera` | o detector de verdade, com a câmera de mentira do navegador |

Cada fase roda também no Difícil: com um jogador preciso, que tem de vencer sempre sem morrer, e com um "humano" de uma tentativa só, que serve para medir a dificuldade e não reprova.

O relógio e o sorteio são fixos, então o resultado não muda sozinho. `RAIZ=/outra/pasta` testa outra cópia do jogo, para comparar antes e depois. Nada disso vai para o site (`.vercelignore`). Corrida, Nave e Modo Fogo ainda não têm teste.

---

## 🔥 Modo Fogo

O terceiro modo, na tela inicial, feito para o dedo. O Dino fica de guarda no ninho e
cospe fogo em quem desce do céu.

* 👆 **Toque num ponto e ele cospe para lá.** Segurar e arrastar vira rajada.
* 💨 **Fôlego:** a rajada esvazia a barra; zerou, o Dino engasga e fica um instante sem
  atirar. Só recupera quem para de cuspir — é para mirar, não para segurar o dedo.
* 🥚 **Três ovos são as vidas.** Quem pousa quebra um; sem ovos, acabou.
* 🦖 **Rugido:** cada abate enche o botão; cheio, um toque (ou **balançar o celular**,
  ou Espaço) solta um anel que varre a tela.
* 🫧 **Power-ups vêm em bolhas** e é preciso acertá-las: 🔱 tiro triplo, ❄️ congelar,
  🛡️ cúpula sobre o ninho, 🥚 ovo de volta.
* 🌎 **As ondas passeiam pelos 5 mundos**, um a cada duas ondas, cada um com seus bichos:
  pássaro que ziguezagueia, abutre, fantasma que ondula, meteoro que mira um ovo, OVNI que
  patrulha soltando bombas, drone que anda de lado e mergulha, vírus que se divide em dois.
* 👾 **Chefão a cada 5 ondas:** uma nave-mãe que solta escolta. Derrotado, leva todo mundo
  junto e devolve um ovo.
* Recorde próprio, um desafio do dia ("chegue à onda N") e dois troféus novos.

A curva de dificuldade foi calibrada com bots (6 partidas cada, celular em pé e deitado):
um jogador fraco simulado cai por volta da onda 10 (~3,5 min), um médio na 13, e mira
perfeita chega à 13–19. São bots, não gente: vale ajustar depois de ver alguém jogando.
O pagamento em moedas é dividido por 12 (a pontuação aqui é bem maior que na corrida).

---

## 🔧 Correções e interface (última rodada)

**Bugs corrigidos**
* 💰 **O bônus de fim de partida agora é sempre salvo.** Antes só era gravado quando havia
  recorde; fechar o jogo ou trocar de perfil depois de uma partida comum perdia as moedas.
* 🚀 **Modo Nave zera as estatísticas a cada partida.** Combo máximo, moedas e kills
  vazavam de uma partida para a outra, pagando bônus de combo repetido e acumulando
  progresso do desafio do dia.
* 📱 **Tempo de reação mínimo na corrida.** O obstáculo nasce na borda da tela, então com
  o celular em pé sobravam 0,27s para reagir no fim da corrida (1,24s no desktop). A
  velocidade agora tem um teto por largura de tela que garante ~0,55s; a dificuldade
  continua subindo pelo intervalo entre obstáculos.
* ⭐ **Perks de level com teto** (power-ups até +3s, escudo inicial até 5s). Sem teto, em
  level alto o jogador ficava com power-up permanente.
* 📲 **Offline já na primeira visita** (o HTML entra no cache na instalação do Service Worker).
* Um valor corrompido no armazenamento não impede mais o jogo de abrir; a cutscene de
  lançamento respeita a pausa.

**Jogabilidade**
* ⬇️ **Rasante agora vem em coluna.** Um voador rasante sozinho dava para pular por cima,
  então agachar era opcional. Agora ele vem empilhado até acima do alcance do pulo duplo:
  só passa agachando. A coluna conta como um inimigo só (pontos, combo e Dash).
* 🛰️ **O Ciberespaço tem inimigos próprios:** drone, firewall e vírus (antes repetia os
  do espaço).
* 🏆 **Troféus de moedas contam o total ganho**, não o saldo — gastar na loja não atrasa mais.

**Interface**
* ⏸️ **Tela de pausa de verdade:** Continuar, Reiniciar e Menu (antes era só um texto).
* 🏠 **Menu enxuto:** jogar fica no topo; as instruções foram para "Como jogar".
* 📷 **A foto mudou para o menu.** O botão ficava escondido atrás da tela inicial e só
  aparecia durante a partida.
* ⌨️ **Teclado:** `Enter` começa e joga de novo, `P`/`Esc` pausa, `Esc` fecha loja e avisos.
* 📐 **Celular deitado:** as telas não cortam mais o topo, tudo rola e cabe; o app instalado
  não fica mais travado em pé.
* Fim de jogo mostra **quanto faltou para o recorde**; nome do perfil editado em janela
  própria; respeito às áreas do notch.

---

## 🎮 Sobre o jogo

O DinoPepe é um "endless runner" moderno e personalizado:

* 📸 O rosto do Dino pode ser personalizado com **uma foto da criança** (agora salva na memória do celular/PC).
* 📱 Funciona perfeitamente em **celular, tablet e computador**.
* 🦘 Pulo por movimento: **balance o celular para cima** para pular!
* ⬆️ **Segure** o toque/espaço para pular mais alto.
* 👻 **Inimigos Temáticos:** Cactos, Fantasmas, Meteoros e OVNIs.
* 🏆 Compita para ver quem chega na fase do Espaço!

---

## 🕹️ Como jogar

### 📱 No celular
* **Balance o celular** para pular (usando o giroscópio).
* Ou **toque na tela**.

### 💻 No computador
* Pressione **ESPAÇO** ou **Setinha para Cima**.
* Ou **clique com o mouse**.
* **Segurar** pula mais alto, **tocar rapidinho** dá um pulinho curto.

### 🎯 Objetivos
1. **Sobreviva:** Pule obstáculos e inimigos.
2. **Colete Moedas:** Use-as na Loja (botão 🛒).
3. **Pegue Power-ups:**
    * 🛡️ **Escudo:** Protege de uma batida (e quebra com efeito).
    * 🧲 **Ímã:** Atrai todas as moedas.
    * ⚡ **Dash (Raio):** Corre super rápido e **destrói** obstáculos no caminho!

---

## 📸 Personalização e Loja

1. **Foto:** Na tela inicial, toque no quadrado 📷 **Seu rosto** para colocar o rosto do Pedro (ou o seu!) no Dino. A foto fica salva por perfil — e o ✕ no canto remove.
2. **Loja:** Clique no carrinho 🛒. Compre chapéus divertidos com as moedas que você ganhou jogando.

---

## 📲 Instalar como aplicativo (PWA)

### Android / Chrome
1. Abra o link do jogo.
2. Toque nos três pontinhos e em **“Adicionar à tela inicial”** ou **"Instalar App"**.
3. Pronto! O DinoPepe vira um aplicativo no seu celular 🎉.

### iPhone (Safari)
1. Abra o link no Safari.
2. Toque em Compartilhar (quadrado com seta) → **Adicionar à Tela de Início**.
3. O jogo abre em tela cheia e o áudio funciona perfeitamente.

---

## 🛠️ Tecnologias usadas

* HTML5 & CSS3 (Design responsivo e animações).
* JavaScript Moderno (Canvas API para renderização).
* **Web Audio API:** Para música e efeitos sonoros compatíveis com iOS.
* **LocalStorage:** Para salvar o progresso, moedas e a foto (Base64).
* **DeviceMotion API:** Para pular balançando o celular.
* **Service Worker:** Cache offline (PWA de verdade).
* **Game loop com timestep fixo:** mesma velocidade em telas de 60Hz, 90Hz ou 120Hz.

---

## ❤️ Dedicatória

Feito com carinho para o **Pedro**,
para brincar, rir e agora viajar até o espaço com o DinoPepe 🦖🚀

---

## 🛰️ FASE 5: CIBERESPAÇO

A última fase antes da decolagem é uma rede de nós que se ligam sozinhos no
fundo do céu, com torres de antena, racks de servidor e pilares de dados no
chão. O fundo foi portado do componente **ConstellationField** do
[ThreeUI](https://github.com/MengTo/threeui) (MIT, © 2026 Meng To) e adaptado
para virar cenário de jogo: os nós andam com a paralaxe e a rede entorta por
onde o Dino passa. Detalhes e o aviso de licença em
[THIRD-PARTY-LICENSES.md](./THIRD-PARTY-LICENSES.md).

---

## 📄 Licença

Projeto pessoal e educativo.
Sinta-se livre para estudar, adaptar e se inspirar.

Componentes de terceiros incluídos estão listados em
[THIRD-PARTY-LICENSES.md](./THIRD-PARTY-LICENSES.md).
