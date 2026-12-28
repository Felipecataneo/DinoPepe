# 🧭 Plano de evolução

O que pode vir depois do mapa da ilha, na ordem recomendada. Cada item é um PR separado, testado no celular antes do próximo. Nada aqui está prometido: se o Pepe não ligar para uma ideia, ela sai.

## 1. Câmera onde ela melhora o jogo

A câmera já reconhece quatro movimentos: inclinar, agachar, pular e levantar os braços. Reconhecer leva cerca de 0,1 s, então ela serve para fases que perdoam esse atraso.

| Fase | Vale a pena? | Por quê |
| --- | --- | --- |
| 🏛️ Centro | **Feito, falta testar no celular** | Agachar de verdade para se esconder do raptor. É a melhor combinação do jogo, e a cozinha é lenta |
| 🌿 Selva | **Sim** | Inclinar troca de trilha, pular e agachar são os mesmos comandos |
| 🚙 Parque | Sim, depois da Selva | Inclinar dirige o jipe. Aproveita quase tudo da Selva |
| 🏂 Pico | Já tem | |
| 🌋 Vulcão e 🦖 Vale | **Não** | São pulos de precisão. O atraso viraria morte injusta |
| 🕹️ Clássicos | **Não** | Ficam como eram; é a graça deles |

Risco: são 2 minutos pulando e agachando. Pode cansar, e só dá para saber jogando. Por isso começa por uma fase só.

Antes de levar a câmera para a Selva, ver no Centro: ele cansa? A trilha troca sozinha quando ele se agacha? O aviso de pular chega a tempo?

## 2. Chefões

Vulcão (Magmassauro) e Vale (T-Rex) já têm. Regra para os novos: **cada um é um bicho diferente, com um jeito próprio de vencer**. Mais uma luta com o T-Rex seria repetição.

| Fase | Chefão | Como se vence |
| --- | --- | --- |
| 🌿 Selva | **Espinossauro**, no rio. **Feito, falta testar no celular** | Fazer com que ele erre o bote e bata nas árvores, três vezes |
| 🏂 Pico | **Criolofossauro**, dinossauro de crista que viveu na Antártida | Ele desce a montanha junto. Desviar e derrubar gelo em cima dele |
| 🚙 Parque | O próprio T-Rex da fase | Levar a perseguição até a cerca elétrica religada |
| 🏛️ Centro | **Nenhum, por enquanto** | O cerco e o T-Rex na parede já são o clímax. Um chefão depois disso só alongaria a fase |

Ver no celular, na Selva: ele entende sozinho que o verde é para ficar e o vermelho é para sair?

## 3. Não perder o progresso

Estrelas, moedas e recordes ficam só no aparelho. As perdas dentro do mesmo aparelho (sair no meio, trocar de app, versão nova) foram corrigidas. O que falta é levar o progresso para outro lugar. Limpar os dados do navegador apaga tudo, e o iPhone pode apagar sozinho os dados de um site que fica dias sem uso.

* **Código de progresso:** um texto curto para copiar no celular e colar no computador. Sem conta e sem servidor.
* **Link de desafio:** "fiz 4.200 no Parque, me vença". Quem abre joga a mesma fase tentando bater a marca. É o jeito simples de tio e sobrinho competirem de longe.

## 4. Motivo para voltar

* **Álbum dos dinossauros:** cada fase esconde fósseis. Juntar um conjunto libera o bicho em 3D para girar, com nome, tamanho e época reais.
* **Fase secreta:** ao juntar as 21 estrelas (ele já juntou), surge no mar do mapa um ponto novo, com o **Mosassauro** debaixo d'água. Um motivo para buscar as estrelas que faltam.
* **Modo Difícil:** feito na Selva, falta o Pepe testar. Ele já tem as 21 estrelas, então isto passou à frente do resto. Se ele gostar, levar às outras seis fases; o Vulcão e o Vale são os que mais mudam, porque usam o motor 2D.

## 5. Arrumar a casa

* **Pico Gelado com o dedo:** feito, falta testar no celular. O Dino agora segue o dedo.
* **Céu Perdido:** feito, falta testar no celular: fluidez no cânion e tamanho do arrasto.
* **Testes dentro do repositório:** feito, em `testes/`. Faltam a Corrida, a Nave e o Modo Fogo.
* **Música por fase.** Hoje é a mesma faixa com filtros diferentes.

## O que não recomendo

* **Ranking online:** exige servidor, cadastro e cuidado com dados de criança, para um jogo de família.
* **Dois jogadores pela internet:** semanas de trabalho para um resultado frágil.
* **Mais fases antes dos itens 1 a 3:** já são sete e três modos. Hoje rende mais aprofundar do que somar.
