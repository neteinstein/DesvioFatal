# Desvio Fatal — O Labirinto do Minotauro

Jogo de tabuleiro virtual, em 3D e na primeira pessoa, passado na Grécia Antiga.
De 2 a 7 heróis entram no labirinto de Creta e correm para o centro — mas o Minotauro está à espera.

**Jogar:** https://desviofatal.pedrovicente.pt/

Também está no [GameBox](https://gamebox.pedrovicente.pt/), que guarda uma cópia para jogar sem internet (a partir do `offline.json` que o deploy publica).

Funciona no browser do telemóvel, tablet ou computador. Joga-se num só dispositivo, passando-o de jogador para jogador.

## Regras

- O tabuleiro é uma figura com tantos vértices quantos os jogadores (2 = lente, 3 = triângulo, … 7 = heptágono), preenchida por um labirinto.
- Cada herói começa num vértice, sempre a **pelo menos 36 casas** do centro (pelo caminho do labirinto). As distâncias de partida são equilibradas entre os jogadores.
- Antes do jogo, cada jogador escolhe o nome, a personagem e a cor da peça. A ordem de jogo é sorteada.
- **Cada ronda começa com o Minotauro**: lança o dado negro e move-se às escuras. Vê-se o resultado do dado, mas não o tabuleiro dele.
- O Minotauro vai sempre na direção do herói mais próximo, mas nunca se afasta mais de 6 casas do centro.
- Na sua vez, cada herói lança o dado e avança até esse número de casas, uma de cada vez, em primeira pessoa. Não se atravessam paredes. Rodar para olhar em volta e para trás é livre. Pode terminar-se a vez mais cedo.
- Quem **tocar no Minotauro** (entrar na casa dele, ou ser apanhado) perde. Se todos forem apanhados, ganha o Minotauro.
- **Ganha o primeiro herói a chegar ao centro** (o altar dourado).

### Perguntas e poderes

- Na escolha do herói, cada jogador indica a sua **idade**. As perguntas são do ano de escolaridade correspondente (6 anos → 1.º ano … 17 anos ou mais → 12.º ano), com base no programa português: **História** (Estudo do Meio, HGP, História, História A), **Ciências** (Estudo do Meio, Ciências Naturais, Físico-Química, Biologia e Geologia) e, do 10.º ano em diante, **Filosofia**. A disciplina de cada pergunta é sorteada.
- No início de cada vez, o herói pode **responder a uma pergunta ou passar**. Se acertar, ganha **1 ponto**.
- Os pontos compram poderes, e são descontados logo que o poder é usado:

| Pontos | Poder | Efeito |
|---|---|---|
| ⭐ 3 | Visão de Dédalo | Vê o mapa do labirinto durante 1 segundo (sem o Minotauro) |
| ⭐ 4 | Engano de Hermes | O Minotauro é levado para outro sítio da sua zona, sem se saber para onde |
| ⭐ 5 | Ira de Poseidon | Um terramoto muda as paredes do labirinto para todos os jogadores |

Os outros jogadores são avisados no ecrã de passagem de vez quando alguém usa um poder.

Antes da primeira ronda, o jogo explica o objetivo e como se perde, e mostra o **mapa completo durante 3 segundos** para os jogadores memorizarem o caminho. Depois disso, o tabuleiro nunca é visto de cima (a não ser com o poder Visão de Dédalo). Para ajudar na orientação, cada herói deixa no chão o seu fio colorido (o fio de Ariadne), um feixe de luz dourada marca o centro e há uma bússola opcional.

## Personagens

| Personagem | Peça | Cor |
|---|---|---|
| Teseu, príncipe de Atenas | Elmo hoplita | Carmesim |
| Ariadne, princesa de Creta | Novelo de fio | Púrpura de Tiro |
| Hércules, herói dos Doze Trabalhos | Clava de oliveira | Ocre |
| Atena, deusa da sabedoria | Coruja | Azul Egeu |
| Perseu, matador da Górgona | Escudo espelhado | Verde Oliva |
| Ícaro, filho de Dédalo | Asas de cera | Turquesa |
| Odisseu, rei de Ítaca | Arco de Ítaca | Ouro |

Cada jogador pode trocar a cor da peça por outra da paleta (cada cor só pode ser usada uma vez).

## Som

- **Música de fundo** gerada em tempo real (bordão grave, lira em modo frígio e tambor), com botão ♪ no canto superior direito para ligar/desligar.
- Efeitos: passos na pedra, embate numa parede, dados, gongo no início de cada ronda, rugido do Minotauro, **respiração e batimento cardíaco quando o Minotauro está perto** (até 5 casas pelo labirinto), sons de acerto/erro nas perguntas, magia dos poderes, terramoto, vitória e derrota. Os efeitos podem ser desligados no menu ☰.

## Controlos

| Ação | Ecrã | Teclado |
|---|---|---|
| Rodar | ⟲ ⟳ (ou deslizar para os lados) | ← → ou A D |
| Avançar uma casa | ▲ (ou deslizar para cima) | ↑ ou W |
| Olhar para trás | ↻ 180° | ↓ ou S |
| Lançar dado / terminar a vez | botão dourado | Espaço ou Enter |
| Poderes | ⚡ Poderes | P |

## Estrutura

- `index.html`, `css/style.css` — ecrãs e interface
- `js/maze.js` — geração do tabuleiro poligonal e do labirinto (garante ≥ 36 casas até ao centro)
- `js/game.js` — regras, turnos e inteligência do Minotauro
- `js/world.js`, `js/pieces.js`, `js/textures.js` — cena 3D (Three.js), peças e texturas procedimentais
- `js/characters.js` — personagens, cores e ícones
- `js/questions.js` — perguntas de História, Ciências e Filosofia do 1.º ao 12.º ano
- `js/audio.js` — efeitos sonoros sintetizados

Não há passo de compilação: é um site estático. Para jogar localmente, serve a pasta com qualquer servidor HTTP (por exemplo `python3 -m http.server`) e abre `http://localhost:8000`.

## Publicação

Cada push para `main` publica o site no GitHub Pages através do workflow `.github/workflows/pages.yml` (`actions/deploy-pages`). Requer, uma única vez, Settings → Pages → Source → **GitHub Actions**. O workflow também pode ser corrido à mão em Actions → "Publicar no GitHub Pages" → Run workflow.
