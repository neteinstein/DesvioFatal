// Renders docs/brag/video.html frame by frame and muxes it with the soundtrack.
//
//   node docs/brag/render.mjs --cues               work/cues.json: the taps, typing and steps music.py plays
//   node docs/brag/render.mjs --stills 1,3.2,8.1   PNG stills of those times into work/stills/
//   node docs/brag/render.mjs                      the full video: work/frames-brag/ → work/brag-raw.mp4
//   --pt                                           Portuguese copy (…-pt)
//
// PLAYWRIGHT points at any installed copy of the playwright package (default: the global one).
import { execFileSync, execSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT ?? `${execSync('npm root -g').toString().trim()}/playwright`);

const DIR = new URL('./', import.meta.url).pathname;
const FPS = 30, DURATION = 25;
const LANG = process.argv.includes('--pt') ? 'pt' : 'en';
const NAME = LANG === 'pt' ? 'brag-pt' : 'brag';

const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('console', (m) => m.type() === 'error' && console.error('page:', m.text()));
page.on('pageerror', (e) => console.error('page:', e.message));
await page.goto(`file://${DIR}video.html${LANG === 'pt' ? '?lang=pt' : ''}`);
await page.evaluate(() => window.ready);
const stage = await page.$('#stage');

async function frame(t, path) {
  await page.evaluate((t) => window.render(t), t);
  await stage.screenshot({ path });
}

const stillsArg = process.argv.indexOf('--stills');
if (process.argv.includes('--cues')) {
  writeFileSync(`${DIR}work/cues.json`, JSON.stringify(await page.evaluate(() => window.CUES)));
  console.log('wrote work/cues.json');
} else if (stillsArg > 0) {
  mkdirSync(`${DIR}work/stills`, { recursive: true });
  for (const t of process.argv[stillsArg + 1].split(',').map(Number)) await frame(t, `${DIR}work/stills/${NAME}-t${t.toFixed(2)}.png`);
} else {
  const frames = `${DIR}work/frames-${NAME}/`;
  rmSync(frames, { recursive: true, force: true });
  mkdirSync(frames, { recursive: true });
  for (let i = 0; i < FPS * DURATION; i++) {
    await frame(i / FPS, `${frames}${String(i).padStart(4, '0')}.png`);
    if (i % 60 === 0) console.log(`frame ${i}`);
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${frames}%04d.png`, '-i', `${DIR}work/music.wav`,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS),
    '-c:a', 'aac', '-b:a', '192k', '-t', String(DURATION), '-movflags', '+faststart', `${DIR}work/${NAME}-raw.mp4`], { stdio: 'inherit' });
  console.log(`wrote work/${NAME}-raw.mp4`);
}
await browser.close();
