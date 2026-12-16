// Dois separadores jogam um jogo online pelo transporte "loopback" (BroadcastChannel),
// sem PlayFab: o anfitrião cria a sala, o outro entra com o código, e jogam até ao fim.
// Verifica que os dois dispositivos veem sempre o mesmo jogo.
//   python3 -m http.server 8123 &   node tests/online-smoke.mjs
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = process.env.BASE || 'http://localhost:8123/';
const URL = BASE + (process.env.NET === 'real' ? '?debug&speed=0.1' : '?net=loopback&debug&speed=0.1');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 900, height: 800 } });
const errors = [];
const open = async (name) => {
  // Com PlayFab real cada separador precisa da sua própria conta (localStorage separado)
  const page = await (process.env.NET === 'real' ? await browser.newContext({ viewport: { width: 900, height: 800 } }) : ctx).newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
  await page.goto(URL);
  return page;
};
const host = await open('host');
const guest = await open('guest');

await host.click('#online');
await host.click('#create');
await host.waitForSelector('#roomCode');
const code = (await host.textContent('#roomCode')).trim();
await host.fill('#pname', 'Ana');
console.log('room', code);

await guest.click('#online');
await guest.fill('#joinCode', code);
await guest.click('#join');
await guest.waitForSelector('#roomCode');
await guest.fill('#pname', 'Rui');
// O convidado não pode ficar com a mesma personagem do anfitrião
await host.waitForFunction(() => document.querySelectorAll('#roster li').length === 2);
await sleep(800);
await host.click('#startRoom');

// Cada dispositivo carrega no que lhe aparece: pronto, responder, terminar a vez…
const play = async (page) => page.evaluate(() => {
  const vis = (s) => { const b = document.querySelector(s); return b && !b.disabled && b.offsetParent !== null ? b : null; };
  const click = (s) => { const b = vis(s); if (b) { b.click(); return true; } return false; };
  if (click('#start') || click('#seeMap') || click('#ready') || click('#cont')) return;
  const opts = [...document.querySelectorAll('.opt')].filter((b) => !b.disabled);
  if (opts.length) { opts[Math.floor(Math.random() * opts.length)].click(); return; }
  // Na vez: rodar para um lado com caminho e avançar, ou terminar
  const df = window.__df;
  if (!df.game || document.querySelector('#screen:not([hidden])')) return;
  const p = df.game.current;
  if (!p || df.phase !== 'move' || document.body.classList.contains('spectating')) return;
  // Vai pelo caminho mais curto até ao centro
  const b = df.game.board, dist = b.bfs(b.center);
  let d = -1;
  for (let k = 0; k < 4; k++) if (b.canMove(p.cell, k) && dist[b.neighbor(p.cell, k)] < dist[p.cell]) d = k;
  if (p.steps <= 0 || d < 0) { click('#btnAction'); return; }
  const turn = (d - p.facing + 4) % 4;
  document.querySelector(turn === 0 ? '#btnFwd' : turn === 1 ? '#btnRight' : turn === 3 ? '#btnLeft' : '#btnBack').click();
});
const snap = (page) => page.evaluate(() => {
  const g = window.__df.game;
  return g && { turn: g.turnNo, round: g.round, hash: window.__df.hash(), winner: g.winner, alive: g.players.filter((p) => p.alive).length, phase: window.__df.phase };
});

let checked = 0, mismatches = 0, last = null;
const t0 = Date.now();
let reloaded = false, left = false, leftAt = 0;
let pages = [host, guest];
while (Date.now() - t0 < 240000) {
  await Promise.all(pages.map(play));
  const turnNow = (await snap(host))?.turn || 0;
  // A meio do jogo o convidado recarrega a página: volta à sala e apanha as jogadas
  if (!reloaded && turnNow >= 4) {
    reloaded = true;
    console.log('convidado recarrega na vez', turnNow);
    await guest.reload();
    const tr = Date.now();
    await guest.waitForFunction(() => window.__df && window.__df.game && !document.body.classList.contains('replaying'), null, { timeout: process.env.NET === 'real' ? 90000 : 30000 });
    console.log('(voltou em', Math.round((Date.now() - tr) / 1000), 's)');
    console.log('convidado de volta na vez', (await snap(guest)).turn);
  }
  // Mais tarde, o convidado sai: o anfitrião joga por ele até ao fim
  if (reloaded && !left && turnNow >= 6 && process.env.LEAVE !== '0') {
    left = true;
    const [a, b] = [await snap(host), await snap(guest)];
    if (a.turn === b.turn && a.phase === b.phase && a.hash !== b.hash) { mismatches++; console.log('DIFERENTE antes de sair', a, b); }
    console.log('convidado sai na vez', turnNow);
    leftAt = turnNow;
    await guest.close();
    pages = [host];
  }
  if (left) {
    const a = await snap(host);
    // O anfitrião joga pelo herói de quem saiu: as vezes continuam a passar
    if (a && (a.phase === 'over' || a.turn >= leftAt + 4)) break;
    await sleep(120);
    continue;
  }
  await sleep(120);
  const [a, b] = await Promise.all([snap(host), snap(guest)]);
  if (a && b && a.turn === b.turn && a.phase === 'pass' && b.phase === 'pass') {
    checked++;
    if (a.hash !== b.hash) { mismatches++; console.log('DIFERENTE', a, b); }
  }
  if (a && (a.phase === 'over') && b && b.phase === 'over') { last = [a, b]; break; }
  if (a && JSON.stringify(a) !== JSON.stringify(last)) { last = a; }
}
const a = await snap(host), b = left ? a : await snap(guest);
console.log('host ', a);
console.log('guest', left ? '(saiu)' : b);
console.log(`vezes comparadas: ${checked}, diferentes: ${mismatches}`);
const desync = await host.evaluate(() => window.DFOnline.session.hashStats);
console.log('hashes no anfitrião:', desync);
await host.screenshot({ path: process.env.SHOT || '/tmp/df-online-end.png' });
if (errors.length) console.log('ERROS:\n' + errors.join('\n'));
await browser.close();
const ok = a && b && (left ? a.phase === 'over' || a.turn >= leftAt + 4 : a.phase === 'over' && b.phase === 'over' && a.hash === b.hash) && !mismatches && !errors.length && !desync.mismatched;
console.log(ok ? 'OK' : 'FALHOU');
process.exit(ok ? 0 : 1);
