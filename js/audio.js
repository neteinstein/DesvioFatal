// Efeitos sonoros sintetizados com Web Audio (sem ficheiros).
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(m) { muted = m; }

// iOS/Safari só ativam o som depois de um toque do utilizador
export function unlock() { ac(); }
export function isMuted() { return muted; }

function noiseBuffer(c, seconds) {
  const b = c.createBuffer(1, Math.floor(c.sampleRate * seconds), c.sampleRate);
  const d = b.getChannelData(0);
  for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
  return b;
}

function env(c, node, t0, a, peak, dur) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  node.connect(g);
  g.connect(c.destination);
  return g;
}

export function step() {
  const c = ac(); if (!c || muted) return;
  const t = c.currentTime;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, 0.2);
  const f = c.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = 400;
  src.connect(f);
  env(c, f, t, 0.005, 0.5, 0.18);
  src.start(t);
}

export function bump() {
  const c = ac(); if (!c || muted) return;
  const t = c.currentTime;
  const o = c.createOscillator();
  o.type = 'sine'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.15);
  env(c, o, t, 0.005, 0.5, 0.2);
  o.start(t); o.stop(t + 0.25);
}

export function dice() {
  const c = ac(); if (!c || muted) return;
  for (let k = 0; k < 7; k++) {
    const t = c.currentTime + k * 0.07 + Math.random() * 0.03;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c, 0.05);
    const f = c.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 2500 + Math.random() * 2000;
    src.connect(f);
    env(c, f, t, 0.002, 0.35 * (1 - k / 9), 0.05);
    src.start(t);
  }
}

export function roar() {
  const c = ac(); if (!c || muted) return;
  const t = c.currentTime;
  const o = c.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(70, t);
  o.frequency.linearRampToValueAtTime(95, t + 0.4);
  o.frequency.exponentialRampToValueAtTime(40, t + 1.6);
  const lfo = c.createOscillator();
  lfo.frequency.value = 22;
  const lg = c.createGain(); lg.gain.value = 18;
  lfo.connect(lg); lg.connect(o.frequency);
  const f = c.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = 700;
  o.connect(f);
  env(c, f, t, 0.15, 0.6, 1.7);
  const n = c.createBufferSource();
  n.buffer = noiseBuffer(c, 1.7);
  const nf = c.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 300;
  n.connect(nf);
  env(c, nf, t, 0.2, 0.25, 1.6);
  o.start(t); lfo.start(t); n.start(t);
  o.stop(t + 1.8); lfo.stop(t + 1.8);
}

export function fanfare() {
  const c = ac(); if (!c || muted) return;
  const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
  notes.forEach((fr, k) => {
    const t = c.currentTime + k * 0.16;
    const o = c.createOscillator();
    o.type = 'triangle'; o.frequency.value = fr;
    env(c, o, t, 0.02, 0.3, k === notes.length - 1 ? 0.9 : 0.25);
    o.start(t); o.stop(t + 1);
  });
}

export function doom() {
  const c = ac(); if (!c || muted) return;
  [220, 207.65, 196, 146.83].forEach((fr, k) => {
    const t = c.currentTime + k * 0.3;
    const o = c.createOscillator();
    o.type = 'square'; o.frequency.value = fr / 2;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 600;
    o.connect(f);
    env(c, f, t, 0.02, 0.18, k === 3 ? 1.2 : 0.35);
    o.start(t); o.stop(t + 1.3);
  });
}

export function quake() {
  const c = ac(); if (!c || muted) return;
  const t = c.currentTime;
  const n = c.createBufferSource();
  n.buffer = noiseBuffer(c, 2);
  const f = c.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = 160;
  n.connect(f);
  env(c, f, t, 0.1, 1.2, 1.9);
  const o = c.createOscillator();
  o.type = 'sine'; o.frequency.setValueAtTime(45, t); o.frequency.linearRampToValueAtTime(30, t + 1.8);
  env(c, o, t, 0.1, 0.6, 1.8);
  n.start(t); o.start(t); o.stop(t + 2);
}
