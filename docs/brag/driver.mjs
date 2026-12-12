// Interactive driver used to capture the game's real screens for the launch video. It serves the repo, keeps the
// game open in headless Chromium and takes commands over HTTP on 127.0.0.1:7789, e.g.
//   curl -s localhost:7789 -d '[{"click":"#go"},{"run":500},{"shot":"title"}]'
// The body is one step or a list of steps, run in order. Steps: click selector, tap [x,y], key name, eval "js", run ms (advance the page clock), shot name,
// freeze (pause the CSS animations and transitions now running, rewound to their start), rec [name, frames] (one
// frame every 1/30 s of page time; paused CSS animations step with it; an optional third number starts the frame
// count there, so one take can be recorded in pieces), css "rules" (add a stylesheet), goto query, quit.
//
//   node docs/brag/driver.mjs [412x892x2]        PORT picks the driver's port (default 7789)
// The page clock is paused, so the 3D view, tweens and timers move only when told to and every capture is
// reproducible. Math.random is seeded, so boards, dice and questions come out the same on every run.
import { execSync } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT ?? `${execSync('npm root -g').toString().trim()}/playwright`);

const ROOT = new URL('../../', import.meta.url).pathname;
const OUT = new URL('./work/shots/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const [w, h, scale] = (process.argv[2] ?? '412x892x2').split('x').map(Number);

// A tiny static server for the game itself (index.html, css, js, icons).
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
const site = createServer((req, res) => {
  const path = join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  const file = existsSync(path) && statSync(path).isDirectory() ? join(path, 'index.html') : path;
  if (!file.startsWith(ROOT) || !existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
}).listen(0, '127.0.0.1');
await new Promise((r) => site.once('listening', r));
const APP = `http://127.0.0.1:${site.address().port}/`;

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, locale: 'pt-PT', hasTouch: false });
await context.addInitScript(() => {
  let s = 20261212;
  Math.random = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  localStorage.clear();
});
const page = await context.newPage();
page.on('pageerror', (e) => console.error('pageerror:', e.message));
page.on('console', (m) => m.type() === 'error' && console.error('console:', m.text()));
await page.clock.install({ time: new Date('2026-12-12T21:00:00') });
async function open(query = '') {
  await page.goto(APP + '?debug' + query, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
  await page.clock.runFor(500);
}
await open();

createServer(async (req, res) => {
  let body = '';
  for await (const c of req) body += c;
  const out = [];
  try {
    const steps = [JSON.parse(body || '{}')].flat().flatMap((s) => Object.entries(s));
    for (const [cmd, arg] of steps) {
      if (cmd === 'click') await page.click(arg, { timeout: 3000 });
      else if (cmd === 'tap') await page.mouse.click(arg[0], arg[1]);
      else if (cmd === 'key') await page.keyboard.press(arg);
      else if (cmd === 'eval') out.push(await page.evaluate(arg));
      else if (cmd === 'run') await page.clock.runFor(arg);
      else if (cmd === 'shot') { await page.screenshot({ path: `${OUT}${arg}.png` }); out.push(`${OUT}${arg}.png`); }
      else if (cmd === 'freeze') await page.evaluate(() => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = 0; }));
      else if (cmd === 'rec') {
        const [name, frames, from = 0] = arg;
        for (let i = from; i < from + frames; i++) {
          await page.clock.runFor(1000 / 30);
          await page.evaluate(() => document.getAnimations().forEach((a) => {
            if (a.playState === 'running') { a.pause(); a.currentTime = 0; }
            a.currentTime += 1000 / 30;
          }));
          await page.screenshot({ path: `${OUT}${name}-${String(i).padStart(3, '0')}.png` });
        }
        out.push(`${frames} frames`);
      }
      else if (cmd === 'css') await page.addStyleTag({ content: arg });
      else if (cmd === 'goto') await open(arg);
      else if (cmd === 'quit') { res.end('bye'); await browser.close(); process.exit(0); }
    }
    res.end(JSON.stringify(out));
  } catch (e) { res.end(`ERR ${e.message}`); }
}).listen(+(process.env.PORT ?? 7789), '127.0.0.1', () => console.log(`driver ready on ${process.env.PORT ?? 7789} (${w}x${h}x${scale}, ${APP})`));
