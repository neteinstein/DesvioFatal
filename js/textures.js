// Texturas procedimentais (desenhadas em canvas), sem ficheiros de imagem.
import * as THREE from 'three';
import { mulberry32 } from './maze.js';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function noise(ctx, w, h, rand, amount = 18, alpha = 0.18) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let k = 0; k < d.length; k += 4) {
    const n = (rand() - 0.5) * amount * 2;
    d[k] += n; d[k + 1] += n; d[k + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  ctx.globalAlpha = alpha;
  for (let k = 0; k < 60; k++) {
    ctx.fillStyle = rand() < 0.5 ? '#000' : '#fff';
    ctx.beginPath();
    ctx.arc(rand() * w, rand() * h, rand() * 6 + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Meandro grego ("greca") numa faixa
function meander(ctx, y, h, w, fg, bg) {
  ctx.fillStyle = bg;
  ctx.fillRect(0, y, w, h);
  ctx.strokeStyle = fg;
  ctx.lineWidth = h * 0.12;
  ctx.lineCap = 'square';
  const u = h * 0.8, m = (h - u) / 2;
  for (let x = 0; x < w; x += u * 1.25) {
    const p = (a, b) => [x + a * u, y + m + b * u];
    const pts = [p(0, 1), p(0, 0), p(1, 0), p(1, 0.75), p(0.25, 0.75), p(0.25, 0.25), p(0.75, 0.25), p(0.75, 0.5), p(0.5, 0.5)];
    ctx.beginPath();
    ctx.moveTo(...pts[0]);
    for (const q of pts.slice(1)) ctx.lineTo(...q);
    ctx.moveTo(...p(0, 1)); ctx.lineTo(...p(1.25, 1));
    ctx.stroke();
  }
}

export function wallTexture() {
  const rand = mulberry32(7);
  const W = 512, H = 512;
  const [c, ctx] = canvas(W, H);
  ctx.fillStyle = '#b59a72';
  ctx.fillRect(0, 0, W, H);
  // blocos de pedra
  const rows = 6, bandH = 70;
  const rh = (H - bandH - 20) / rows;
  for (let r = 0; r < rows; r++) {
    const y = bandH + 20 + r * rh;
    const off = (r % 2) * 64;
    for (let x = -off; x < W; x += 128) {
      const t = 0.85 + rand() * 0.2;
      ctx.fillStyle = `rgb(${181 * t | 0},${154 * t | 0},${114 * t | 0})`;
      ctx.fillRect(x + 3, y + 3, 122, rh - 6);
    }
  }
  noise(ctx, W, H, rand, 14, 0.12);
  // faixa com meandro grego (terracota e negro)
  meander(ctx, 8, bandH - 8, W, '#1a120c', '#a4532c');
  ctx.fillStyle = '#e0cfa8';
  ctx.fillRect(0, 0, W, 8);
  ctx.fillRect(0, bandH, W, 10);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function floorTexture() {
  const rand = mulberry32(11);
  const W = 256, H = 256;
  const [c, ctx] = canvas(W, H);
  ctx.fillStyle = '#3c342b';
  ctx.fillRect(0, 0, W, H);
  const n = 2;
  for (let a = 0; a < n; a++)
    for (let b = 0; b < n; b++) {
      const t = 0.8 + rand() * 0.3;
      ctx.fillStyle = `rgb(${120 * t | 0},${108 * t | 0},${92 * t | 0})`;
      ctx.fillRect(a * W / n + 3, b * H / n + 3, W / n - 6, H / n - 6);
    }
  noise(ctx, W, H, rand, 16, 0.15);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.2;
  for (let k = 0; k < 6; k++) {
    let x = rand() * W, y = rand() * H;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) { x += (rand() - 0.5) * 30; y += (rand() - 0.5) * 30; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

export function mosaicTexture() {
  const rand = mulberry32(3);
  const W = 512;
  const [c, ctx] = canvas(W, W);
  ctx.fillStyle = '#1b1b2f';
  ctx.fillRect(0, 0, W, W);
  const tile = 16;
  for (let y = 0; y < W; y += tile)
    for (let x = 0; x < W; x += tile) {
      const dx = x - W / 2 + tile / 2, dy = y - W / 2 + tile / 2;
      const r = Math.hypot(dx, dy);
      let col;
      if (r < 70) col = ['#d4af37', '#e8c55a', '#b8912a'][(rand() * 3) | 0];
      else if (r < 90) col = '#7a1f1f';
      else if (Math.abs(r - 160) < 14) col = ['#d4af37', '#c49b2c'][(rand() * 2) | 0];
      else if (r > 230) col = '#7a1f1f';
      else col = ['#e9dfc8', '#ddd2b9', '#efe6d2'][(rand() * 3) | 0];
      ctx.fillStyle = col;
      ctx.fillRect(x + 1, y + 1, tile - 2, tile - 2);
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function glowTexture(inner = 'rgba(255,220,140,1)', outer = 'rgba(255,90,0,0)') {
  const [c, ctx] = canvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, inner);
  g.addColorStop(0.35, 'rgba(255,150,40,0.8)');
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
