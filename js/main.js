// Desvio Fatal — interface, ecrãs e ciclo de jogo.
import { generateBoard } from './maze.js';
import { Game, LEASH } from './game.js';
import { World } from './world.js';
import { CHARACTERS, PALETTE, COLOR_NAMES, ICONS, MINOTAUR_ICON } from './characters.js';
import * as sfx from './audio.js';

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
  const def = { count: 4, compass: true, sound: true, players: [] };
  try { return { ...def, ...JSON.parse(localStorage.getItem('desviofatal') || '{}') }; } catch { return def; }
}
function saveConfig() {
  try { localStorage.setItem('desviofatal', JSON.stringify(config)); } catch { /* sem armazenamento */ }
}
sfx.setMuted(!config.sound);
window.addEventListener('pointerdown', () => sfx.unlock(), { once: true });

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
        <li>Cada ronda começa com o <b>Minotauro</b>: lança o <b>dado negro</b> e move-se na escuridão. Vês o resultado, mas não vês por onde anda.</li>
        <li>O Minotauro vai sempre na direção do herói mais próximo, mas nunca se afasta mais de ${LEASH} casas do centro.</li>
        <li>Na tua vez lanças o dado e avanças até esse número de casas, <b>uma de cada vez</b>, em primeira pessoa. Não podes atravessar paredes. Rodar para olhar em volta e para trás é grátis. Podes terminar a vez mais cedo.</li>
        <li>Quem <b>tocar no Minotauro</b> — entrando na casa dele ou sendo apanhado — perde. Se todos forem apanhados, ganha o Minotauro.</li>
        <li>Cada herói deixa no chão o seu <b>fio de Ariadne</b> colorido. O feixe dourado no céu marca o centro.</li>
        <li><b>Controlos:</b> setas no ecrã, ou no teclado: ← → rodar, ↑ avançar, ↓ olhar para trás, Espaço para lançar o dado / terminar a vez.</li>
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
  if (cur && !usedChars.has(cur.charId) && !usedColors.has(cur.color)) return cur;
  const ch = CHARACTERS.find((c) => !usedChars.has(c.id));
  const color = !usedColors.has(ch.color) ? ch.color : PALETTE.find((c) => !usedColors.has(c));
  return { name: cur?.name || `Jogador ${p + 1}`, charId: ch.id, color };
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
      <div class="field"><label>NOME DO JOGADOR</label><input type="text" id="pname" maxlength="16" value="${esc(pl.name)}" autocomplete="off"/></div>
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
        return `<li style="--c:${p.color}; animation-delay:${k * 0.35}s"><span class="n">${k + 1}</span><span class="ico">${ICONS[c.id]}</span><span><b>${esc(p.name)}</b><br><small>${c.name} · ${c.piece}</small></span></li>`;
      }).join('')}</ol>
      <p class="muted">Cada ronda começa com o dado negro do Minotauro.</p>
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
  for (const p of game.players) world.addPlayerPiece(p.id, p.charId, p.color);
  world.setMinotaur(game.minotaur.cell, game.minotaur.facing);
  lastMinoRoll = null;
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
  const die = el.querySelector('.die');
  const [bx, by] = DIE_ORIENT[value];
  const spinX = 360 * (2 + Math.floor(Math.random() * 2));
  const spinY = 360 * (2 + Math.floor(Math.random() * 2));
  die.style.transition = 'none';
  die.style.transform = `rotateX(${Math.random() * 90}deg) rotateY(${Math.random() * 90}deg)`;
  void die.offsetWidth;
  die.style.transition = '';
  die.style.transform = `rotateX(${bx + spinX}deg) rotateY(${by + spinY}deg)`;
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

async function startRound() {
  game.startRound();
  phase = 'minotaur';
  hud.hidden = true;
  show(`
    <div class="panel">
      <div class="progress">RONDA ${game.round}</div>
      <div class="big-ico" style="width:90px;height:90px;margin:8px auto">${MINOTAUR_ICON}</div>
      <h2>O Minotauro desperta</h2>
      <p class="muted">O dado negro rola na escuridão…</p>
      <div id="die">${dieHTML(true)}</div>
      <div class="die-result" id="res">&nbsp;</div>
      <p id="msg" style="min-height:2.8em"></p>
      <button class="btn" id="cont" disabled>Continuar</button>
    </div>`);
  await sleep(500);
  const roll = game.rollDie();
  lastMinoRoll = roll;
  await animateDie($('#die'), roll);
  $('#res').textContent = `${roll} ${roll === 1 ? 'casa' : 'casas'}`;
  const res = game.minotaurTurn(roll);
  world.setMinotaur(game.minotaur.cell, game.minotaur.facing);
  const msg = $('#msg');
  if (res.caught.length) {
    sfx.roar();
    flash('red');
    for (const id of res.caught) world.removePiece(id);
    const names = res.caught.map((id) => `<b style="color:${game.players[id].color}">${esc(game.players[id].name)}</b>`).join(' e ');
    msg.innerHTML = `💀 O Minotauro saiu das sombras e apanhou ${names}!`;
  } else {
    msg.textContent = MINO_LINES[Math.floor(Math.random() * MINO_LINES.length)];
  }
  $('#cont').disabled = false;
  $('#cont').focus();
  $('#cont').onclick = () => {
    if (!game.alivePlayers().length) return minotaurWins();
    nextPlayer();
  };
}

function nextPlayer() {
  const p = game.nextTurn();
  if (!p) return startRound();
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
      <p>Passa o dispositivo a <b>${esc(p.name)}</b>.<br>O dado negro do Minotauro tirou <b>${lastMinoRoll}</b>.</p>
      <button class="btn" id="ready">Estou pronto</button>
    </div>`, '');
  $('#ready').focus();
  $('#ready').onclick = () => beginTurn(p);
}

function beginTurn(p) {
  phase = 'preroll';
  p.steps = 0;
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
  setAction('🎲 Lançar dado', rollForPlayer);
  updateControls();
  toast('Lança o dado. Podes rodar para olhar em volta.', 2200);
}

function renderRoster(cur) {
  $('#roster').innerHTML = game.order.map((id) => {
    const p = game.players[id];
    return `<div class="${p.alive ? '' : 'dead'} ${p === cur ? 'now' : ''}" style="--c:${p.color}"><span class="ico">${ICONS[p.charId]}</span>${esc(p.name)}</div>`;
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
  holder.innerHTML = dieHTML(false);
  holder.hidden = false;
  const v = game.rollDie();
  await animateDie(holder, v);
  p.steps = v;
  rolledTotal = v;
  renderSteps(p, v);
  toast(`Tiraste ${v}! Avança até ${v} ${v === 1 ? 'casa' : 'casas'}.`, 1600);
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
  await world.turnCamera(-k * Math.PI / 2);
  busy = false;
  updateControls();
}

async function forward() {
  if (busy) return;
  const p = game.current;
  if (phase === 'preroll') return toast('Primeiro lança o dado.');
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
  updateControls();
  if (p.steps === 0) toast('Sem passos. Olha em volta e termina a vez.', 1800);
}

function endTurn() {
  if (busy || phase !== 'move') return;
  phase = 'pass';
  nextPlayer();
}

async function playerCaught(p) {
  phase = 'over-turn';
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
  phase = 'over';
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
    </div>`, 'dim');
  const resume = () => { phase = prev; hideScreen(); };
  $('#resume').onclick = resume;
  $('#rules').onclick = () => { rulesScreen(() => { phase = prev; hideScreen(); }); };
  $('#sound').onclick = (e) => {
    config.sound = !config.sound; sfx.setMuted(!config.sound);
window.addEventListener('pointerdown', () => sfx.unlock(), { once: true }); saveConfig();
    e.target.textContent = `Som: ${config.sound ? 'ligado' : 'desligado'}`;
  };
  $('#quit').onclick = () => { game = null; titleScreen(); };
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

window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement) return;
  if (!screen.hidden) {
    if (e.key === 'Enter' || e.key === ' ') {
      const b = screen.querySelector('#ready:not([disabled]), #cont:not([disabled])');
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
    if (phase === 'preroll') rollForPlayer();
    else if (phase === 'move') endTurn();
  } else if (k === 'escape') menuOverlay();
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
