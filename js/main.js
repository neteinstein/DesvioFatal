// Desvio Fatal — interface, ecrãs e ciclo de jogo.
import { generateBoard } from './maze.js';
import { Game, LEASH, POWERS } from './game.js';
import { pickQuestion, gradeForAge, SUBJECTS } from './questions.js';
import { World } from './world.js';
import { CHARACTERS, PALETTE, COLOR_NAMES, ICONS, MINOTAUR_ICON } from './characters.js';
import * as sfx from './audio.js';
import { VERSION } from './version.js';

const $ = (s) => document.querySelector(s);
const screen = $('#screen');
const hud = $('#hud');
const world = new World($('#view'));
const charById = (id) => CHARACTERS.find((c) => c.id === id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const SHAPES = { 2: 'Lente (dígono)', 3: 'Triângulo', 4: 'Quadrado', 5: 'Pentágono', 6: 'Hexágono', 7: 'Heptágono' };

let config = loadConfig();
let game = null;
let phase = 'menu'; // menu | minotaur | pass | preroll | move | over
let busy = false;
let lastMinoRoll = null;

// ---------- Persistência leve (nomes e escolhas) ----------
function loadConfig() {
  const def = { count: 4, compass: true, sound: true, music: true, players: [] };
  try {
    const c = { ...def, ...JSON.parse(localStorage.getItem('desviofatal') || '{}') };
    // A idade não se guarda entre sessões: cada jogador volta a começar nos 12 anos
    c.players = (c.players || []).map((p) => ({ ...p, age: 12 }));
    return c;
  } catch { return def; }
}
function saveConfig() {
  try { localStorage.setItem('desviofatal', JSON.stringify(config)); } catch { /* sem armazenamento */ }
}
// Com a música desligada, os efeitos de som também ficam calados
const applyMute = () => sfx.setMuted(!config.sound || !config.music);
applyMute();
window.addEventListener('pointerdown', () => { sfx.unlock(); if (config.music) sfx.setMusic(true); renderMusicBtn(); }, { once: true });

// Botão de música no canto superior direito (visível em todos os ecrãs)
function renderMusicBtn() {
  const b = $('#btnMusic');
  b.classList.toggle('off', !config.music);
  b.setAttribute('aria-label', config.music ? 'Desligar a música e os sons' : 'Ligar a música e os sons');
  b.title = config.music ? 'Música e sons: ligados' : 'Música e sons: desligados';
}
$('#btnMusic').addEventListener('click', (e) => {
  e.stopPropagation();
  config.music = !config.music;
  saveConfig();
  sfx.unlock();
  sfx.setMusic(config.music);
  applyMute();
  renderMusicBtn();
});
renderMusicBtn();

// ---------- Ecrãs ----------
function show(html, cls = '') {
  screen.className = 'screen ' + cls;
  screen.innerHTML = html;
  screen.hidden = false;
  screen.scrollTop = 0;
}
function hideScreen() { screen.hidden = true; screen.innerHTML = ''; }

function shapeSVG(n, color = '#d4af37') {
  let pts;
  if (n === 2) {
    return `<svg class="shape-preview" viewBox="-60 -60 120 120"><path d="M0 -50 Q 38 0 0 50 Q -38 0 0 -50Z" fill="rgba(212,175,55,.12)" stroke="${color}" stroke-width="3"/>
      <circle cx="0" cy="-50" r="5" fill="${color}"/><circle cx="0" cy="50" r="5" fill="${color}"/><circle r="5" fill="#fff"/></svg>`;
  }
  pts = [];
  for (let k = 0; k < n; k++) {
    const a = -Math.PI / 2 + (2 * Math.PI * k) / n;
    pts.push([Math.cos(a) * 50, Math.sin(a) * 50]);
  }
  return `<svg class="shape-preview" viewBox="-60 -60 120 120">
    <polygon points="${pts.map((p) => p.join(',')).join(' ')}" fill="rgba(212,175,55,.12)" stroke="${color}" stroke-width="3"/>
    ${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${color}"/>`).join('')}
    <circle r="5" fill="#fff"/></svg>`;
}

function titleScreen() {
  phase = 'menu';
  hud.hidden = true;
  demoBackground();
  show(`
    <div class="panel">
      <div class="meander"></div>
      <h1>Desvio Fatal</h1>
      <div class="subtitle">O Labirinto do Minotauro</div>
      <div class="meander"></div>
      <h3 style="margin-top:18px">Quantos heróis entram no labirinto?</h3>
      <div class="count-picker">${[2, 3, 4, 5, 6, 7].map((n) => `<button data-n="${n}" class="${n === config.count ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div id="shape">${shapeSVG(config.count)}</div>
      <p class="muted" id="shapeName">Tabuleiro: ${SHAPES[config.count]} — ${config.count} vértices, um por herói</p>
      <label class="toggle"><input type="checkbox" id="optCompass" ${config.compass ? 'checked' : ''}/> Bússola de Ariadne (aponta para o centro)</label>
      <div class="row" style="margin-top:12px">
        <button class="btn" id="go">Escolher heróis</button>
        <button class="btn ghost" id="rules">Regras</button>
      </div>
      <p class="credits">Feito por Guilherme e <a href="https://pedrovicente.pt" target="_blank" rel="noopener">Pedro Vicente</a> · v${VERSION}</p>
    </div>`, 'title');
  screen.querySelectorAll('.count-picker button').forEach((b) => b.onclick = () => {
    config.count = +b.dataset.n;
    screen.querySelectorAll('.count-picker button').forEach((x) => x.classList.toggle('on', x === b));
    $('#shape').innerHTML = shapeSVG(config.count);
    $('#shapeName').textContent = `Tabuleiro: ${SHAPES[config.count]} — ${config.count} vértices, um por herói`;
  });
  $('#optCompass').onchange = (e) => { config.compass = e.target.checked; saveConfig(); };
  $('#go').onclick = () => {
    config.players = config.players.slice(0, config.count);
    saveConfig();
    playerSetup(0);
  };
  $('#rules').onclick = () => rulesScreen(titleScreen);
}

function rulesScreen(back) {
  show(`
    <div class="panel rules">
      <h2 style="text-align:center">Regras</h2>
      <div class="meander"></div>
      <ul>
        <li><b>Objetivo:</b> ser o primeiro herói a chegar ao centro do labirinto, onde brilha o altar dourado.</li>
        <li>O tabuleiro é uma figura com tantos vértices quantos os jogadores (2 a 7). Cada herói começa num vértice, sempre a pelo menos <b>36 casas</b> do centro.</li>
        <li>A ordem de jogo é sorteada no início.</li>
        <li>Cada ronda começa com o <b>Minotauro</b>: lança <b>dois dados negros</b> e move-se na escuridão. Vês o resultado e o Minotauro a andar.</li>
        <li>O Minotauro vai sempre na direção do herói mais próximo, mas nunca se afasta mais de ${LEASH} casas do centro.</li>
        <li>Na tua vez lanças o dado e avanças até esse número de casas, <b>uma de cada vez</b>, em primeira pessoa. Não podes atravessar paredes. Rodar para olhar em volta e para trás é grátis. Podes terminar a vez mais cedo; depois do último passo tens no máximo <b>5 segundos</b> até a vez passar.</li>
        <li>Quem <b>tocar no Minotauro</b> — entrando na casa dele ou sendo apanhado — perde. Se todos forem apanhados, ganha o Minotauro.</li>
        <li>No início de cada vez, o herói pode responder a uma <b>pergunta</b> (até 3 seguidas, enquanto acertar; ficam mais difíceis quanto mais acertar) de História ou Ciências (e Filosofia a partir do 10.º ano), do seu ano de escolaridade (1.º ao 12.º, calculado pela idade), ou passar. Se acertar, ganha <b>1 ponto</b>. Quem tem <b>${NO_QUESTIONS_AGE} anos ou menos</b> responde a perguntas de matemática simples. <b>Quem acerta joga esse turno com 2 dados.</b></li>
        <li><b>Poderes</b> (os pontos são gastos ao usar): ⭐2 <i>Salto de Ícaro</i> — 3 saltos guardados para espreitar por cima das paredes; ⭐2 <i>Visão de Dédalo</i> — ver o mapa (e o Minotauro) durante 5 segundos; ⭐3 <i>Sopro de Bóreas</i> — congelar o herói que estiver à vista à tua frente (perde a próxima jogada); ⭐4 <i>Fúria de Héracles</i> — rebentar a parede à frente (se houver caminho do outro lado); ⭐4 <i>Engano de Hermes</i> — o Minotauro muda de sítio, sem se saber para onde; ⭐5 <i>Ira de Poseidon</i> — as paredes do labirinto mudam para todos.</li>
        <li>Cada herói deixa no chão o seu <b>fio de Ariadne</b> colorido. O feixe dourado no céu marca o centro.</li>
        <li><b>Controlos:</b> setas no ecrã, ou no teclado: ← → rodar, ↑ avançar, ↓ olhar para trás, Espaço para terminar a vez, P para os poderes.</li>
      </ul>
      <div style="text-align:center"><button class="btn" id="back">Voltar</button></div>
    </div>`, back === null ? 'dim' : '');
  $('#back').onclick = () => (back ? back() : hideScreen());
}

function defaultFor(p) {
  const others = config.players.filter((_, k) => k !== p);
  const usedChars = new Set(others.map((x) => x.charId));
  const usedColors = new Set(others.map((x) => x.color));
  const cur = config.players[p];
  if (cur && !usedChars.has(cur.charId) && !usedColors.has(cur.color)) return { age: 12, ...cur };
  const ch = CHARACTERS.find((c) => !usedChars.has(c.id));
  const color = !usedColors.has(ch.color) ? ch.color : PALETTE.find((c) => !usedColors.has(c));
  return { name: cur?.name || `Jogador ${p + 1}`, age: cur?.age ?? 12, charId: ch.id, color };
}

// Até aos 6 anos as perguntas são de matemática simples
const NO_QUESTIONS_AGE = 6;
const playsQuiz = () => true;
const isYoung = (p) => p.age <= NO_QUESTIONS_AGE; // perguntas de matemática simples

function gradeLabel(age) {
  if (age <= NO_QUESTIONS_AGE) return 'Perguntas de matemática simples';
  const g = gradeForAge(age);
  return `Perguntas do ${g}.º ano${age >= 18 ? ' (adulto)' : ''}: História, Ciências${g >= 10 ? ' e Filosofia' : ''}`;
}

function playerSetup(p) {
  const pl = (config.players[p] = defaultFor(p));
  const others = config.players.filter((_, k) => k !== p && k < config.count);
  const takenChar = new Map(others.map((x) => [x.charId, x.name]));
  const takenColor = new Set(others.map((x) => x.color));
  const last = p === config.count - 1;
  show(`
    <div class="panel" style="--c:${pl.color}">
      <div class="progress">HERÓI ${p + 1} DE ${config.count}</div>
      <h2>Escolhe o teu herói</h2>
      <div class="field-row">
        <div class="field"><label>NOME DO JOGADOR</label><input type="text" id="pname" maxlength="16" value="${esc(pl.name)}" autocomplete="off"/></div>
        <div class="field age"><label>IDADE</label>
          <div class="stepper"><button id="ageMinus" aria-label="Menos um ano">−</button><input type="number" id="page" min="5" max="99" inputmode="numeric" value="${pl.age}"/><button id="agePlus" aria-label="Mais um ano">+</button></div>
        </div>
      </div>
      <p class="grade-hint" id="gradeHint">${gradeLabel(pl.age)}</p>
      <div class="field"><label>PERSONAGEM E PEÇA</label>
        <div class="chars">${CHARACTERS.map((c) => `
          <button class="char ${c.id === pl.charId ? 'on' : ''} ${takenChar.has(c.id) ? 'taken' : ''}" data-id="${c.id}" style="--c:${c.id === pl.charId ? pl.color : c.color}">
            <span class="ico">${ICONS[c.id]}</span>
            <span><b>${c.name}</b><small>${c.piece}</small></span>
            ${takenChar.has(c.id) ? `<span class="who">${esc(takenChar.get(c.id))}</span>` : ''}
          </button>`).join('')}
        </div>
        <div class="lore" id="lore">${charById(pl.charId).title} — ${charById(pl.charId).lore}</div>
      </div>
      <div class="field"><label>COR DA PEÇA — <span id="cname">${COLOR_NAMES[pl.color] || ''}</span></label>
        <div class="swatches">${PALETTE.map((c) => `<button class="swatch ${c === pl.color ? 'on' : ''} ${takenColor.has(c) ? 'taken' : ''}" data-c="${c}" style="--c:${c}" aria-label="${COLOR_NAMES[c]}"></button>`).join('')}</div>
      </div>
      <div class="row" style="margin-top:14px">
        <button class="btn ghost" id="prev">${p === 0 ? 'Voltar' : 'Anterior'}</button>
        <button class="btn" id="next">${last ? 'Sortear a ordem' : 'Seguinte'}</button>
      </div>
    </div>`);
  const refresh = () => {
    screen.querySelectorAll('.char').forEach((b) => {
      const on = b.dataset.id === pl.charId;
      b.classList.toggle('on', on);
      b.style.setProperty('--c', on ? pl.color : charById(b.dataset.id).color);
    });
    screen.querySelectorAll('.swatch').forEach((b) => b.classList.toggle('on', b.dataset.c === pl.color));
    const c = charById(pl.charId);
    $('#lore').textContent = `${c.title} — ${c.lore}`;
    $('#cname').textContent = COLOR_NAMES[pl.color] || '';
  };
  screen.querySelectorAll('.char').forEach((b) => b.onclick = () => {
    pl.charId = b.dataset.id;
    const c = charById(pl.charId);
    if (!takenColor.has(c.color)) pl.color = c.color;
    refresh();
  });
  screen.querySelectorAll('.swatch').forEach((b) => b.onclick = () => { pl.color = b.dataset.c; refresh(); });
  $('#pname').oninput = (e) => { pl.name = e.target.value; };
  const setAge = (v) => {
    pl.age = Math.max(5, Math.min(99, Math.round(+v) || 12));
    $('#page').value = pl.age;
    $('#gradeHint').textContent = gradeLabel(pl.age);
  };
  $('#page').onchange = (e) => setAge(e.target.value);
  $('#ageMinus').onclick = () => setAge(pl.age - 1);
  $('#agePlus').onclick = () => setAge(pl.age + 1);
  $('#prev').onclick = () => { saveConfig(); p === 0 ? titleScreen() : playerSetup(p - 1); };
  $('#next').onclick = () => {
    pl.name = pl.name.trim() || `Jogador ${p + 1}`;
    saveConfig();
    last ? orderScreen() : playerSetup(p + 1);
  };
}

function orderScreen() {
  const players = config.players.slice(0, config.count);
  const board = generateBoard(config.count, (Math.random() * 2 ** 31) | 0);
  game = new Game(board, players);
  show(`
    <div class="panel">
      <div class="progress">SORTEIO</div>
      <h2>Ordem de jogo</h2>
      <p class="muted">${SHAPES[config.count]} de ${config.count} vértices · ${board.startDistances.map((d) => d).join(', ')} casas até ao centro</p>
      <ol class="order">${game.order.map((id, k) => {
        const p = game.players[id], c = charById(p.charId);
        return `<li style="--c:${p.color}; animation-delay:${k * 0.35}s"><span class="n">${k + 1}</span><span class="ico">${ICONS[c.id]}</span><span><b>${esc(p.name)}</b><br><small>${c.name} · ${c.piece} · ${isYoung(p) ? 'Matemática' : p.grade + '.º ano'}</small></span></li>`;
      }).join('')}</ol>
      <p class="muted">Cada ronda começa com os dois dados negros do Minotauro.</p>
      <div class="row"><button class="btn ghost" id="reroll">Sortear de novo</button><button class="btn" id="start">Entrar no Labirinto</button></div>
    </div>`);
  $('#reroll').onclick = orderScreen;
  $('#start').onclick = startGame;
}

// ---------- Jogo ----------
function startGame() {
  world.onFrame = null;
  world.demo = false;
  world.pieces.clear();
  world.minotaur = null;
  world.buildBoard(game.board);
  for (const p of game.players) { world.addPlayerPiece(p.id, p.charId, p.color); world.setPieceName(p.id, p.name, p.color); }
  world.setMinotaur(game.minotaur.cell, game.minotaur.facing);
  lastMinoRoll = null;
  introScreen();
}

// Antes de começar: objetivo, como se perde e o mapa completo durante 3 segundos
function introScreen() {
  phase = 'intro';
  show(`
    <div class="panel intro">
      <div class="progress">ANTES DE ENTRARES</div>
      <h2>Como se joga</h2>
      <div class="meander"></div>
      <div class="goal win"><span class="gi">🏛️</span><div><b>Objetivo</b><p>Ser o primeiro herói a chegar ao <b>centro do labirinto</b>, onde brilha o altar dourado. Procura o feixe de luz no céu.</p></div></div>
      <div class="goal lose"><span class="gi">${MINOTAUR_ICON}</span><div><b>Como se perde</b><p>Se <b>tocares no Minotauro</b> — entrares na casa dele ou ele te apanhar — estás fora do jogo. Ele começa no centro, persegue o herói mais próximo e nunca se afasta mais de ${LEASH} casas do centro. Se todos forem apanhados, ganha o Minotauro.</p></div></div>
      <div class="goal tip"><span class="gi">⭐</span><div><b>Ajudas</b><p>Em cada vez podes responder a uma pergunta de História, Ciências ou Filosofia: se acertares ganhas 1 ponto. Com pontos usas poderes — ver o mapa, enganar o Minotauro ou mudar as paredes.</p></div></div>
      <p class="muted">A seguir vais ver o mapa completo durante <b>3 segundos</b>. Depois disso, só o verás com poderes. Memoriza o caminho!</p>
      <button class="btn" id="seeMap">Ver o mapa</button>
    </div>`);
  $('#seeMap').onclick = overviewMap;
}

async function overviewMap() {
  phase = 'map';
  const size = Math.floor(Math.min(window.innerWidth * 0.94, window.innerHeight * 0.62, 640));
  show(`
    <div class="panel overview">
      <div class="progress">MEMORIZA O LABIRINTO</div>
      <div class="count" id="count">3</div>
      <div id="mapHolder"></div>
      <div class="legend">${game.order.map((id) => {
        const p = game.players[id];
        return `<span style="--c:${p.color}"><i></i>${esc(p.name)}</span>`;
      }).join('')}<span style="--c:#ffd34d"><i class="ring"></i>Centro</span><span style="--c:#000"><i class="mino"></i>Minotauro</span></div>
    </div>`, 'dim');
  $('#mapHolder').appendChild(mapCanvas(size, null));
  sfx.magic();
  for (let k = 3; k > 0; k--) {
    $('#count').textContent = k;
    await sleep(1000);
  }
  startRound();
}

function dieHTML(black = false) {
  const PIPS = { 1: [5], 2: [3, 7], 3: [3, 5, 7], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
  const faces = [1, 2, 3, 4, 5, 6].map((v) => `<div class="face f${v}">${PIPS[v].map((pos) =>
    `<i class="pip" style="grid-row:${Math.ceil(pos / 3)};grid-column:${((pos - 1) % 3) + 1}"></i>`).join('')}</div>`).join('');
  return `<div class="die-wrap"><div class="die ${black ? 'black' : ''}">${faces}</div></div>`;
}

const DIE_ORIENT = { 1: [0, 0], 2: [-90, 0], 3: [0, -90], 4: [0, 90], 5: [90, 0], 6: [0, 180] };
async function animateDie(el, value) {
  const values = [].concat(value);
  el.querySelectorAll('.die').forEach((die, k) => {
    const [bx, by] = DIE_ORIENT[values[k]];
    const spinX = 360 * (2 + Math.floor(Math.random() * 2));
    const spinY = 360 * (2 + Math.floor(Math.random() * 2));
    die.style.transition = 'none';
    die.style.transform = `rotateX(${Math.random() * 90}deg) rotateY(${Math.random() * 90}deg)`;
    void die.offsetWidth;
    die.style.transition = '';
    die.style.transform = `rotateX(${bx + spinX}deg) rotateY(${by + spinY}deg)`;
  });
  sfx.dice();
  await sleep(1350);
}

const MINO_LINES = [
  'Ouvem-se cascos a ecoar entre as pedras…',
  'Um bafo quente atravessa os corredores.',
  'Algures, um rugido abafado faz tremer o chão.',
  'O cheiro a touro mistura-se com o fumo das tochas.',
  'As sombras mexem-se. Ele está a caçar.',
];

let minoPanel = '';
async function startRound() {
  game.startRound();
  phase = 'minotaur';
  hud.hidden = true;
  const panelHtml = (inner) => `
    <div class="panel">
      <div class="progress">RONDA ${game.round}</div>
      <div class="big-ico" style="width:90px;height:90px;margin:8px auto">${MINOTAUR_ICON}</div>
      <h2>O Minotauro desperta</h2>
      ${inner}
    </div>`;
  show(panelHtml('<p class="muted">Os dois dados negros rolam na escuridão…</p>'));
  sfx.heartbeat(false);
  sfx.gong();
  await sleep(1300);
  if (phase !== 'minotaur' || !game) return;
  // Os dados rolam à vista de todos, tal como num jogador
  hideScreen();
  const holder = $('#hudDie');
  const dice = [game.rollDie(), game.rollDie()];
  const roll = dice[0] + dice[1];
  lastMinoRoll = roll;
  holder.className = 'hud-die';
  holder.innerHTML = `<div class="dice-pair">${dieHTML(true)}${dieHTML(true)}</div><div class="die-result" id="res">&nbsp;</div>`;
  holder.hidden = false;
  await animateDie(holder, dice);
  $('#res').textContent = `Minotauro: ${dice[0]} + ${dice[1]} = ${roll} ${roll === 1 ? 'casa' : 'casas'}`;
  await sleep(1100);
  holder.hidden = true;
  minoPanel = panelHtml('<p id="msg" style="min-height:2.8em"></p>');
  const startCell = game.minotaur.cell, startFacing = game.minotaur.facing;
  world.layoutPieces(game.players, -1);
  const res = game.minotaurTurn(roll);
  if (res.caught.length) {
    await minotaurChase(startCell, startFacing, res.path);
    if (screen.hidden) show(minoPanel);
    world.setMinotaur(game.minotaur.cell, game.minotaur.facing);
    sfx.roar();
    flash('red');
    for (const id of res.caught) world.removePiece(id);
    const names = res.caught.map((id) => `<b style="color:${game.players[id].color}">${esc(game.players[id].name)}</b>`).join(' e ');
    $('#msg').innerHTML = `💀 O Minotauro saiu das sombras e apanhou ${names}!`;
  } else {
    await minotaurWalk(startCell, startFacing, res.path);
    if (screen.hidden) show(minoPanel);
    world.setMinotaur(game.minotaur.cell, game.minotaur.facing);
    $('#msg').textContent = MINO_LINES[Math.floor(Math.random() * MINO_LINES.length)];
  }
  // Sem botões: dá tempo para ler e segue sozinho
  await sleep(res.caught.length ? 3200 : 2200);
  if (phase !== 'minotaur' || !game) return;
  if (!game.alivePlayers().length) return minotaurWins();
  nextPlayer();
}

// Mostra o Minotauro a andar (em 3.ª pessoa) enquanto o ecrã dos dados fica escondido
async function minotaurWalk(startCell, startFacing, path) {
  if (!path.length) return;
  const html = minoPanel, cls = '';
  hideScreen();
  world.setMinotaur(startCell, startFacing);
  await world.walkMinotaur(startCell, startFacing, path);
  await sleep(500);
  screen.className = cls;
  screen.innerHTML = html;
  screen.hidden = false;
}

// Quando o Minotauro apanha alguém: vê-se o percurso do ponto de vista dele
async function minotaurChase(startCell, startFacing, path) {
  const html = minoPanel, cls = '';
  hideScreen();
  if (world.minotaur) world.minotaur.visible = false;
  world.placeCamera(startCell, startFacing);
  sfx.roar();
  await sleep(700);
  let facing = startFacing, cell = startCell;
  for (const next of path) {
    const d = [0, 1, 2, 3].find((k) => game.board.neighbor(cell, k) === next);
    let k = (d - facing + 4) % 4;
    if (k === 3) k = -1;
    if (k) { await world.turnCamera(-k * Math.PI / 2); facing = d; }
    sfx.step();
    await world.moveCamera(next);
    cell = next;
  }
  sfx.roar();
  flash('red');
  await sleep(900);
  if (world.minotaur) world.minotaur.visible = true;
  screen.className = cls;
  screen.innerHTML = html;
  screen.hidden = false;
}

function nextPlayer() {
  const p = game.nextTurn();
  if (!p) return startRound();
  if (p.frozen) return frozenTurn(p);
  phase = 'pass';
  hud.hidden = true;
  const c = charById(p.charId);
  const alive = game.order.filter((id) => game.players[id].alive);
  show(`
    <div class="panel pass" style="--c:${p.color}">
      <div class="progress">RONDA ${game.round} · ${alive.indexOf(p.id) + 1}.º A JOGAR</div>
      <div class="big-ico">${ICONS[c.id]}</div>
      <h2>Vez de ${esc(p.name)}</h2>
      <p class="muted">${c.name}, ${c.title.toLowerCase()}</p>
      <p>Passa o dispositivo a <b>${esc(p.name)}</b>.<br>Os dados negros do Minotauro somaram <b>${lastMinoRoll}</b>.</p>
      ${newsHTML(p)}
      <button class="btn" id="ready">Estou pronto</button>
    </div>`, '');
  $('#ready').focus();
  $('#ready').onclick = () => beginTurn(p);
}

// Herói congelado: perde esta jogada (segue sozinho)
async function frozenTurn(p) {
  p.frozen = false;
  phase = 'frozen';
  hud.hidden = true;
  const c = charById(p.charId);
  show(`
    <div class="panel pass" style="--c:${p.color}">
      <div class="progress">RONDA ${game.round}</div>
      <div class="big-ico">${ICONS[c.id]}</div>
      <h2>❄️ ${esc(p.name)} está congelado</h2>
      ${newsHTML(p)}
      <p>Perde esta jogada.</p>
    </div>`, '');
  sfx.magic();
  await sleep(2600);
  if (phase !== 'frozen' || !game) return;
  nextPlayer();
}

function newsHTML(p) {
  const lines = p.news.map((n) => {
    const who = game.players[n.by];
    const by = `<b style="color:${who.color}">${esc(who.name)}</b>`;
    if (n.power === 'walls') return `🌊 ${by} invocou a Ira de Poseidon: <b>as paredes do labirinto mudaram!</b>`;
    if (n.power === 'freeze') return `❄️ ${by} congelou-te com o Sopro de Bóreas!`;
    if (n.power === 'breach') return `🔨 ${by} rebentou uma parede do labirinto.`;
    if (n.power === 'move') return `🪽 ${by} usou o Engano de Hermes: o Minotauro foi levado para outro sítio.`;
    return `🦉 ${by} espreitou o mapa do labirinto.`;
  });
  p.news = [];
  return lines.length ? `<div class="news">${lines.map((l) => `<p>${l}</p>`).join('')}</div>` : '';
}

function beginTurn(p) {
  phase = 'preroll';
  p.steps = 0;
  p.asked = false;
  p.streak = 0;
  p.twoDice = false;
  document.documentElement.style.setProperty('--pc', p.color);
  world.layoutPieces(game.players, p.id);
  world.setMinotaur(game.minotaur.cell, game.minotaur.facing);
  world.placeCamera(p.cell, p.facing);
  hideScreen();
  hud.hidden = false;
  const c = charById(p.charId);
  $('#chip').innerHTML = `<span class="ico">${ICONS[c.id]}</span><span><b>${esc(p.name)}</b><small>${c.name}</small></span>`;
  $('#round').textContent = `RONDA ${game.round}`;
  $('#compass').hidden = !config.compass;
  renderRoster(p);
  renderSteps(p, 0);
  setAction('', null);
  updateControls();
  renderPoints(p);
  $('#btnPowers').hidden = false;
  questionScreen(p);
}

// Depois da pergunta (ou sem ela): o jogador lança o dado
function startMoving(p) {
  renderPoints(p);
  nearWarned = false;
  setTimeout(() => checkMinotaurNearby(p), 900);
  rollForPlayer();
}

// ---------- Perguntas de História ----------
function questionScreen(p) {
  p.asked = true;
  // dificuldade sobe um ano por cada 2 respostas certas (máx. +3)
  const q = isYoung(p)
    ? pickQuestion(1 + Math.min(2, Math.floor(p.correct / 2)), game.usedQuestions, Math.random, 'matematica')
    : pickQuestion(Math.min(12, p.grade + Math.min(3, Math.floor(p.correct / 2))), game.usedQuestions);
  const resumeTurn = () => {
    hideScreen();
    if (phase === 'question') phase = 'preroll';
    startMoving(p);
  };
  phase = 'question';
  show(`
    <div class="panel quiz" style="--c:${p.color}">
      <div class="progress">PERGUNTA DE ${SUBJECTS[q.subject].toUpperCase()} · ${q.subject === 'matematica' ? 'NÍVEL ' + q.grade : q.grade + '.º ANO'}</div>
      <p class="muted">Acerta e ganha 1 ponto. ⭐ Tens ${p.points} ${p.points === 1 ? 'ponto' : 'pontos'}.</p>
      <h2 class="q">${esc(q.q)}</h2>
      <div class="opts">${q.options.map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join('')}</div>
      <p id="verdict" class="verdict"></p>
      <div class="row"><button class="btn ghost" id="pass">Passar</button></div>
    </div>`, 'dim');
  screen.querySelectorAll('.opt').forEach((b) => b.onclick = () => {
    const chosen = q.options[+b.dataset.k];
    const right = chosen === q.answer;
    screen.querySelectorAll('.opt').forEach((x) => {
      x.disabled = true;
      if (q.options[+x.dataset.k] === q.answer) x.classList.add('right');
    });
    if (!right) b.classList.add('wrong');
    if (right) { p.points++; p.correct++; p.streak++; p.twoDice = true; sfx.chime(); }
    else { p.streak = 3; sfx.buzz(); }
    renderPoints(p);
    $('#verdict').innerHTML = right
      ? `Certo! +1 ponto (⭐ ${p.points}) e jogas com <b>2 dados</b> 🎲🎲`
      : `Errado. A resposta certa era <b>${esc(q.answer)}</b>.`;
    const row = screen.querySelector('.row');
    const more = right && p.streak < 3;
    row.innerHTML = (more ? `<button class="btn" id="again">Outra pergunta (${p.streak + 1}/3)</button>` : '') + `<button class="btn${more ? ' ghost' : ''}" id="cont">${more ? 'Parar e jogar' : 'Continuar'}</button>`;
    $(more ? '#again' : '#cont').focus();
    $('#cont').onclick = resumeTurn;
    if (more) $('#again').onclick = () => questionScreen(p);
  });
  $('#pass').onclick = resumeTurn;
}

// ---------- O Minotauro está perto? ----------
let nearWarned = false;
function checkMinotaurNearby(p, quiet = false) {
  if (!p.alive || game.winner !== null) return;
  const d = game.board.bfs(p.cell, 6)[game.minotaur.cell];
  if (d >= 0 && d <= 5) {
    sfx.snort(Math.min(1, (6 - d) / 4));
    sfx.heartbeat(d <= 3, d <= 2);
    if (!nearWarned && !quiet) {
      nearWarned = true;
      toast(d <= 2 ? 'Sentes o bafo quente do Minotauro… está MESMO perto!' : 'Ouves o Minotauro a respirar algures perto…', 2400);
    }
  } else {
    sfx.heartbeat(false);
  }
}

// ---------- Pontos e poderes ----------
function renderPoints(p) {
  $('#pts').textContent = `⭐ ${p.points}`;
  const can = POWERS.some((x) => p.points >= x.cost && !(x.id === 'breach' && !game.canBreach(p)));
  $('#btnPowers').classList.toggle('ready', can);
  $('#btnJump').hidden = !(p.jumps > 0) || hud.hidden;
  $('#jumps').textContent = `×${p.jumps}`;
  renderRoster(p);
}

function powersScreen() {
  const p = game?.current;
  if (!p || busy || !['preroll', 'move'].includes(phase)) return;
  const prev = phase;
  phase = 'paused';
  show(`
    <div class="panel" style="--c:${p.color}">
      <div class="progress">PODERES DOS DEUSES</div>
      <h2>⭐ ${p.points} ${p.points === 1 ? 'ponto' : 'pontos'}</h2>
      <p class="muted">Ganha pontos a acertar nas perguntas. Os pontos são gastos quando usas o poder.</p>
      <div class="powers">${POWERS.map((w) => `
        <button class="power" data-id="${w.id}" ${p.points < w.cost || (w.id === 'breach' && !game.canBreach(p)) || (w.id === 'freeze' && !game.visibleTarget(p)) ? 'disabled' : ''}>
          <span class="cost">⭐ ${w.cost}</span>
          <span><b>${w.name}</b><small>${w.desc}</small></span>
        </button>`).join('')}</div>
      <button class="btn ghost" id="close">Fechar</button>
    </div>`, 'dim');
  $('#close').onclick = () => { phase = prev; hideScreen(); };
  screen.querySelectorAll('.power').forEach((b) => b.onclick = async () => {
    const power = game.usePower(p, b.dataset.id);
    if (!power) return;
    phase = prev;
    hideScreen();
    renderPoints(p);
    busy = true;
    sfx.magic();
    if (power.id === 'jump') toast(`🦅 Ganhaste ${p.jumps} ${p.jumps === 1 ? 'salto' : 'saltos'}! Usa o botão Saltar para espreitar por cima das paredes.`, 3000);
    if (power.id === 'map') await showMap(p);
    if (power.id === 'freeze') {
      sfx.quake();
      flash('gold');
      toast(`❄️ Congelaste ${game.lastTarget.name}! Perde a próxima jogada.`, 2600);
    }
    if (power.id === 'breach') {
      sfx.quake();
      world.buildWalls(game.board);
      await world.shake(700);
      toast('A parede desfez-se em pedaços! O caminho está livre.', 2200);
    }
    if (power.id === 'move') {
      world.setMinotaur(game.minotaur.cell, game.minotaur.facing);
      sfx.roar();
      toast('Hermes enganou o Minotauro: foi levado para outro sítio do labirinto…', 2600);
    }
    if (power.id === 'walls') {
      sfx.quake();
      world.buildWalls(game.board);
      world.clearTrails();
      await world.shake(1400);
      toast('A terra tremeu! As paredes do labirinto mudaram para todos.', 2800);
    }
    if (power.id === 'move') setTimeout(() => checkMinotaurNearby(p, true), 1200);
    busy = false;
    updateControls();
  });
}

// Desenha o mapa do labirinto. Com um jogador, fica virado para onde ele olha
// e o Minotauro; sem jogador, é a vista geral com o norte para cima.
function mapCanvas(size, p) {
  const b = game.board;
  const cv = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = cv.height = size * dpr;
  cv.style.width = cv.style.height = size + 'px';
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  const cs = size / (b.W + 1);
  ctx.fillStyle = 'rgba(30,22,12,.94)';
  ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2); ctx.fill();
  ctx.translate(size / 2, size / 2);
  if (p) ctx.rotate(-p.facing * Math.PI / 2);
  const X = (i) => (i - b.R - 0.5) * cs, Y = (j) => (j - b.R - 0.5) * cs;
  ctx.fillStyle = '#d9c7a0';
  for (let id = 0; id < b.inside.length; id++) {
    if (!b.inside[id]) continue;
    const [i, j] = b.ij(id);
    ctx.fillRect(X(i), Y(j), cs + 0.5, cs + 0.5);
  }
  ctx.strokeStyle = '#2a1a0c';
  ctx.lineWidth = Math.max(1.5, cs * 0.18);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let id = 0; id < b.inside.length; id++) {
    if (!b.inside[id]) continue;
    const [i, j] = b.ij(id);
    if (!b.canMove(id, 0)) { ctx.moveTo(X(i), Y(j)); ctx.lineTo(X(i + 1), Y(j)); }
    if (!b.canMove(id, 3)) { ctx.moveTo(X(i), Y(j)); ctx.lineTo(X(i), Y(j + 1)); }
    if (b.neighbor(id, 1) < 0) { ctx.moveTo(X(i + 1), Y(j)); ctx.lineTo(X(i + 1), Y(j + 1)); }
    if (b.neighbor(id, 2) < 0) { ctx.moveTo(X(i), Y(j + 1)); ctx.lineTo(X(i + 1), Y(j + 1)); }
  }
  ctx.stroke();
  const dot = (id, color, r) => {
    const [i, j] = b.ij(id);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(X(i) + cs / 2, Y(j) + cs / 2, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  };
  dot(b.center, '#ffd34d', cs * 0.45);
  if (!p) {
    // vista geral: o Minotauro (a negro) e todos os heróis
    const [mi, mj] = b.ij(game.minotaur.cell);
    ctx.fillStyle = '#000'; ctx.strokeStyle = '#ff3b1f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(X(mi) + cs / 2, Y(mj) + cs / 2, cs * 0.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // anel dourado do centro, visível mesmo com o Minotauro lá dentro
    const [ci, cj] = b.ij(b.center);
    ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = Math.max(2, cs * 0.2);
    ctx.beginPath(); ctx.arc(X(ci) + cs / 2, Y(cj) + cs / 2, cs * 1.25, 0, Math.PI * 2); ctx.stroke();
    for (const o of game.players) if (o.alive) dot(o.cell, o.color, cs * 0.5);
    return cv;
  }
  for (const o of game.players) if (o.alive && o !== p) dot(o.cell, o.color, cs * 0.32);
  const [mi, mj] = b.ij(game.minotaur.cell);
  ctx.fillStyle = '#000'; ctx.strokeStyle = '#ff3b1f'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(X(mi) + cs / 2, Y(mj) + cs / 2, cs * 0.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // o jogador: seta a apontar para onde olha
  const [pi, pj] = b.ij(p.cell);
  ctx.save();
  ctx.translate(X(pi) + cs / 2, Y(pj) + cs / 2);
  ctx.rotate(p.facing * Math.PI / 2);
  ctx.fillStyle = p.color; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -cs * 0.7); ctx.lineTo(cs * 0.5, cs * 0.45); ctx.lineTo(-cs * 0.5, cs * 0.45); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
  return cv;
}

// Poder "Visão de Dédalo": mostra o mapa (virado para onde estás a olhar) e o Minotauro durante 5 segundos
async function showMap(p) {
  const size = Math.floor(Math.min(window.innerWidth, window.innerHeight) * 0.92);
  const cv = mapCanvas(size, p);
  cv.className = 'map-overlay';
  document.body.appendChild(cv);
  requestAnimationFrame(() => cv.classList.add('show'));
  await sleep(5000);
  cv.classList.remove('show');
  await sleep(300);
  cv.remove();
}

// Salto de Ícaro: espreitar por cima das paredes (gasta um dos saltos guardados)
async function jump() {
  const p = game?.current;
  if (!p || busy || !['preroll', 'move'].includes(phase) || !screen.hidden) return;
  if (!game.useJump(p)) return;
  busy = true;
  renderPoints(p);
  sfx.whoosh();
  await world.peek();
  busy = false;
  updateControls();
}

function renderRoster(cur) {
  $('#roster').innerHTML = game.order.map((id) => {
    const p = game.players[id];
    return `<div class="${p.alive ? '' : 'dead'} ${p === cur ? 'now' : ''}" style="--c:${p.color}"><span class="ico">${ICONS[p.charId]}</span>${esc(p.name)} <span class="pt">⭐${p.points}</span></div>`;
  }).join('') + `<div class="mino"><span class="ico">${MINOTAUR_ICON}</span>Minotauro · 🎲 ${lastMinoRoll ?? '–'}</div>`;
}

function renderSteps(p, total) {
  $('#steps').innerHTML = Array.from({ length: total }, (_, k) => `<i class="${k < total - p.steps ? 'used' : ''}"></i>`).join('');
}

function setAction(label, fn) {
  const b = $('#btnAction');
  b.textContent = label;
  b.classList.toggle('hidden', !label);
  b.onclick = fn;
}

let rolledTotal = 0;
async function rollForPlayer() {
  if (phase !== 'preroll' || busy) return;
  busy = true;
  const p = game.current;
  setAction('', null);
  const holder = $('#hudDie');
  const dice = p.twoDice ? [game.rollDie(), game.rollDie()] : [game.rollDie()];
  holder.className = 'hud-die dice-pair';
  holder.innerHTML = dice.map(() => dieHTML(false)).join('');
  holder.hidden = false;
  const v = dice.reduce((a, b) => a + b, 0);
  await animateDie(holder, dice);
  p.steps = v;
  rolledTotal = v;
  renderSteps(p, v);
  toast(`Tiraste ${dice.join(' + ')}${dice.length > 1 ? ' = ' + v : ''}! Avança até ${v} ${v === 1 ? 'casa' : 'casas'}.`, 1600);
  await sleep(700);
  holder.hidden = true;
  phase = 'move';
  busy = false;
  setAction('Terminar vez', endTurn);
  updateControls();
}

function updateControls() {
  const p = game?.current;
  const canFwd = p && phase === 'move' && p.steps > 0 && game.canMoveForward(p);
  $('#btnFwd').disabled = !canFwd;
}

async function turn(k) {
  if (busy || !['preroll', 'move'].includes(phase)) return;
  busy = true;
  const p = game.current;
  p.facing = (p.facing + k + 4) % 4;
  sfx.whoosh();
  await world.turnCamera(-k * Math.PI / 2);
  busy = false;
  updateControls();
}

async function forward() {
  if (busy) return;
  const p = game.current;
  if (phase === 'preroll') return toast('O dado está a rolar…');
  if (phase !== 'move') return;
  if (p.steps <= 0) return toast('Já não tens passos. Termina a vez.');
  if (!game.canMoveForward(p)) { sfx.bump(); return toast('Uma parede bloqueia o caminho.'); }
  busy = true;
  const res = game.moveForward(p);
  sfx.step();
  world.addTrailSegment(p.id, res.from, res.to);
  renderSteps(p, rolledTotal);
  await world.moveCamera(res.to);
  busy = false;
  if (res.caught) return playerCaught(p);
  if (res.won) return victory(p);
  checkMinotaurNearby(p);
  updateControls();
  if (p.steps === 0) {
    toast('Sem passos. Tens 5 segundos para olhar em volta.', 2400);
    startEndTimer();
  }
}

// Depois do último passo há no máximo 5 segundos até a vez passar
const END_SECONDS = 5;
let endTimer = 0;
function stopEndTimer() {
  clearInterval(endTimer);
  endTimer = 0;
}
function startEndTimer() {
  stopEndTimer();
  let left = END_SECONDS;
  const label = () => setAction(`Terminar vez (${left})`, endTurn);
  label();
  endTimer = setInterval(() => {
    if (phase !== 'move') return stopEndTimer();
    if (busy || !screen.hidden) return; // pausa enquanto há ecrãs ou animações
    left--;
    if (left <= 0) { stopEndTimer(); endTurn(); } else label();
  }, 1000);
}

function endTurn() {
  if (busy || phase !== 'move') return;
  stopEndTimer();
  sfx.heartbeat(false);
  phase = 'pass';
  nextPlayer();
}

async function playerCaught(p) {
  stopEndTimer();
  phase = 'over-turn';
  sfx.heartbeat(false);
  updateControls();
  setAction('', null);
  sfx.roar();
  flash('red');
  world.removePiece(p.id);
  await sleep(1200);
  hud.hidden = true;
  show(`
    <div class="panel defeat">
      <div class="big-ico">${MINOTAUR_ICON}</div>
      <h2 style="color:#ff6b4a">${esc(p.name)} tocou no Minotauro!</h2>
      <p>${charById(p.charId).name} desapareceu nas trevas do labirinto.</p>
      <button class="btn" id="cont">Continuar</button>
    </div>`, 'dim');
  $('#cont').onclick = () => (game.alivePlayers().length ? nextPlayer() : minotaurWins());
}

function minotaurWins() {
  phase = 'over';
  hud.hidden = true;
  sfx.doom();
  show(`
    <div class="panel defeat">
      <div class="big-ico">${MINOTAUR_ICON}</div>
      <h1 style="color:#ff6b4a">O Minotauro venceu</h1>
      <p>Nenhum herói chegou ao centro do labirinto. Ao fim de ${game.round} ${game.round === 1 ? 'ronda' : 'rondas'}, o covil voltou ao silêncio.</p>
      <div class="row"><button class="btn" id="again">Jogar outra vez</button><button class="btn ghost" id="menu">Menu inicial</button></div>
    </div>`);
  $('#again').onclick = orderScreen;
  $('#menu').onclick = titleScreen;
}

async function victory(p) {
  stopEndTimer();
  phase = 'over';
  sfx.heartbeat(false);
  sfx.fanfare();
  flash('gold');
  await sleep(900);
  hud.hidden = true;
  const c = charById(p.charId);
  show(`
    <div class="panel victory" style="--c:${p.color}">
      <div class="meander"></div>
      <div class="big-ico" style="color:${p.color}">${ICONS[c.id]}</div>
      <h1>Vitória!</h1>
      <h2 style="color:${p.color};filter:brightness(1.3)">${esc(p.name)}</h2>
      <p>${c.name} chegou ao centro do Labirinto na ronda ${game.round}.<br>Os deuses do Olimpo aplaudem.</p>
      <div class="meander"></div>
      <div class="row"><button class="btn" id="again">Jogar outra vez</button><button class="btn ghost" id="menu">Menu inicial</button></div>
    </div>`);
  $('#again').onclick = orderScreen;
  $('#menu').onclick = titleScreen;
}

function menuOverlay() {
  if (busy) return;
  const prev = phase;
  phase = 'paused';
  show(`
    <div class="panel">
      <h2>Pausa</h2>
      <div class="row" style="flex-direction:column;align-items:center">
        <button class="btn" id="resume">Continuar</button>
        <button class="btn ghost" id="rules">Regras</button>
        <button class="btn ghost" id="sound">Som: ${config.sound ? 'ligado' : 'desligado'}</button>
        <button class="btn ghost" id="quit">Abandonar jogo</button>
      </div>
      <p class="credits">Desvio Fatal · versão ${VERSION}</p>
    </div>`, 'dim');
  const resume = () => { phase = prev; hideScreen(); };
  $('#resume').onclick = resume;
  $('#rules').onclick = () => { rulesScreen(() => { phase = prev; hideScreen(); }); };
  $('#sound').onclick = (e) => {
    config.sound = !config.sound; applyMute(); saveConfig();
    e.target.textContent = `Som: ${config.sound ? 'ligado' : 'desligado'}`;
  };
  $('#quit').onclick = () => { sfx.heartbeat(false); game = null; titleScreen(); };
}

// ---------- Efeitos ----------
let toastTimer = 0;
function toast(text, ms = 1500) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

function flash(kind) {
  const f = $('#flash');
  f.className = 'flash ' + kind;
  requestAnimationFrame(() => requestAnimationFrame(() => { f.className = 'flash'; }));
}

// Bússola: aponta para o centro, relativa à direção para onde se olha
function updateCompass() {
  const p = game?.current;
  if (p && !hud.hidden && config.compass) {
    const b = game.board;
    const [ci, cj] = b.ij(b.center);
    const pos = world.camPos;
    const dx = (ci - b.R) * 2 - pos.x, dz = (cj - b.R) * 2 - pos.z;
    const y = world.yaw;
    const fwd = -Math.sin(y) * dx - Math.cos(y) * dz;
    const right = Math.cos(y) * dx - Math.sin(y) * dz;
    const ang = Math.atan2(right, fwd);
    $('#compass .needle').style.transform = `rotate(${ang}rad)`;
  }
  requestAnimationFrame(updateCompass);
}
requestAnimationFrame(updateCompass);

// Fundo do menu: um labirinto de demonstração a rodar lentamente
function demoBackground() {
  if (world.demo) return;
  const b = generateBoard(5, 12345);
  world.buildBoard(b);
  world.pieces.clear();
  world.minotaur = null;
  world.placeCamera(b.starts[0], 0);
  world.demo = true;
  world.onFrame = (dt) => { world.yaw += dt * 0.12; world.applyCamera(); };
}

// ---------- Entradas ----------
const bindBtn = (id, fn) => {
  const el = $(id);
  el.addEventListener('click', (e) => { e.preventDefault(); fn(); });
};
bindBtn('#btnLeft', () => turn(-1));
bindBtn('#btnRight', () => turn(1));
bindBtn('#btnBack', () => turn(2));
bindBtn('#btnFwd', forward);
bindBtn('#btnMenu', menuOverlay);
bindBtn('#btnPowers', powersScreen);
bindBtn('#btnJump', jump);

window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement) return;
  if (!screen.hidden) {
    if (e.key === 'Enter' || e.key === ' ') {
      const b = screen.querySelector('#again:not([disabled]), #ready:not([disabled]), #cont:not([disabled])');
      if (b) { e.preventDefault(); b.click(); }
    }
    return;
  }
  if (hud.hidden) return;
  const k = e.key.toLowerCase();
  if (k === 'arrowleft' || k === 'a') { e.preventDefault(); turn(-1); }
  else if (k === 'arrowright' || k === 'd') { e.preventDefault(); turn(1); }
  else if (k === 'arrowup' || k === 'w') { e.preventDefault(); forward(); }
  else if (k === 'arrowdown' || k === 's') { e.preventDefault(); turn(2); }
  else if (k === ' ' || k === 'enter') {
    e.preventDefault();
    if (phase === 'move') endTurn();
  } else if (k === 'p') powersScreen();
  else if (k === 'j') jump();
  else if (k === 'escape') menuOverlay();
});

// Gesto de deslizar no ecrã: esquerda/direita roda, para cima avança
let touch0 = null;
$('#view').addEventListener('touchstart', (e) => { touch0 = e.touches[0]; }, { passive: true });
$('#view').addEventListener('touchend', (e) => {
  if (!touch0 || hud.hidden || !screen.hidden) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - touch0.clientX, dy = t.clientY - touch0.clientY;
  touch0 = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 40) return;
  if (Math.abs(dx) > Math.abs(dy)) turn(dx < 0 ? 1 : -1);
  else if (dy < 0) forward();
  else turn(2);
}, { passive: true });

titleScreen();
if (new URLSearchParams(location.search).has('debug')) window.__df = { world, get game() { return game; } };
