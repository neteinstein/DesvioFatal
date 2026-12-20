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

// Dois passos em pedra (calcanhar e ponta), um por cada metade do movimento
export function step() {
  const c = ac(); if (!c || muted) return;
  [0, 0.19].forEach((dt, k) => {
    const t = c.currentTime + dt;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c, 0.15);
    const f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = k ? 650 : 380;
    src.connect(f);
    env(c, f, t, 0.004, k ? 0.3 : 0.55, 0.13);
    src.start(t);
    const o = c.createOscillator();
    o.type = 'sine'; o.frequency.setValueAtTime(k ? 140 : 95, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.08);
    env(c, o, t, 0.003, 0.25, 0.1);
    o.start(t); o.stop(t + 0.12);
  });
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

// Dentada do Minotauro: estalo seco e um baque grave
export function chomp() {
  const c = ac(); if (!c || muted) return;
  [0, 0.11].forEach((dt, k) => {
    const t = c.currentTime + dt;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c, 0.2);
    const f = c.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = k ? 900 : 1600; f.Q.value = 0.8;
    src.connect(f);
    env(c, f, t, 0.002, k ? 0.5 : 0.8, 0.16);
    src.start(t);
    const o = c.createOscillator();
    o.type = 'sine'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(35, t + 0.25);
    env(c, o, t, 0.003, 0.6, 0.3);
    o.start(t); o.stop(t + 0.32);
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

// ---------- Mais efeitos ----------
export function chime() {
  const c = ac(); if (!c || muted) return;
  [880, 1174.66, 1760].forEach((fr, k) => {
    const t = c.currentTime + k * 0.09;
    const o = c.createOscillator();
    o.type = 'sine'; o.frequency.value = fr;
    env(c, o, t, 0.005, 0.25, 0.8);
    o.start(t); o.stop(t + 0.9);
  });
}

export function buzz() {
  const c = ac(); if (!c || muted) return;
  const t = c.currentTime;
  const o = c.createOscillator();
  o.type = 'square'; o.frequency.setValueAtTime(160, t); o.frequency.linearRampToValueAtTime(110, t + 0.45);
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
  o.connect(f);
  env(c, f, t, 0.01, 0.18, 0.5);
  o.start(t); o.stop(t + 0.55);
}

export function magic() {
  const c = ac(); if (!c || muted) return;
  for (let k = 0; k < 14; k++) {
    const t = c.currentTime + k * 0.045;
    const o = c.createOscillator();
    o.type = 'sine'; o.frequency.value = 900 + k * 120 + Math.random() * 80;
    env(c, o, t, 0.005, 0.12, 0.35);
    o.start(t); o.stop(t + 0.4);
  }
}

export function gong() {
  const c = ac(); if (!c || muted) return;
  const t = c.currentTime;
  [98, 147.5, 196.7, 262].forEach((fr, k) => {
    const o = c.createOscillator();
    o.type = 'sine'; o.frequency.value = fr;
    env(c, o, t, 0.01, 0.3 / (k + 1), 3.5);
    o.start(t); o.stop(t + 3.6);
  });
}

export function whoosh() {
  const c = ac(); if (!c || muted) return;
  const t = c.currentTime;
  const n = c.createBufferSource();
  n.buffer = noiseBuffer(c, 0.3);
  const f = c.createBiquadFilter();
  f.type = 'bandpass'; f.Q.value = 1.5;
  f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(1400, t + 0.25);
  n.connect(f);
  env(c, f, t, 0.05, 0.07, 0.28);
  n.start(t);
}

// Respiração / bufo do Minotauro; intensity de 0 a 1 (mais alto quanto mais perto)
export function snort(intensity = 1) {
  const c = ac(); if (!c || muted) return;
  const t = c.currentTime;
  for (let k = 0; k < 2; k++) {
    const t0 = t + k * 0.55;
    const n = c.createBufferSource();
    n.buffer = noiseBuffer(c, 0.5);
    const f = c.createBiquadFilter();
    f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(k ? 500 : 280, t0);
    f.frequency.linearRampToValueAtTime(k ? 250 : 450, t0 + 0.45);
    n.connect(f);
    env(c, f, t0, 0.08, 0.9 * intensity, 0.5);
    n.start(t0);
  }
  const o = c.createOscillator();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(55, t + 0.9); o.frequency.linearRampToValueAtTime(48, t + 1.8);
  const lf = c.createBiquadFilter(); lf.type = 'lowpass'; lf.frequency.value = 300;
  o.connect(lf);
  env(c, lf, t + 0.9, 0.2, 0.35 * intensity, 1.0);
  o.start(t + 0.9); o.stop(t + 2);
}

// Batimento cardíaco (quando o Minotauro está muito perto)
let heartTimer = 0;
export function heartbeat(on, fast = false) {
  clearInterval(heartTimer);
  heartTimer = 0;
  if (!on) return;
  const beat = () => {
    const c = ac(); if (!c || muted) return;
    [0, 0.18].forEach((dt, k) => {
      const t = c.currentTime + dt;
      const o = c.createOscillator();
      o.type = 'sine'; o.frequency.setValueAtTime(k ? 55 : 65, t); o.frequency.exponentialRampToValueAtTime(35, t + 0.15);
      env(c, o, t, 0.005, k ? 0.45 : 0.6, 0.18);
      o.start(t); o.stop(t + 0.2);
    });
  };
  beat();
  heartTimer = setInterval(beat, fast ? 520 : 800);
}

// ---------- Música de fundo (gerada em tempo real) ----------
// Bordão grave + lira em modo frígio sobre Ré + tambor de moldura.
let music = null;
// Secções: a música muda de modo, tom, andamento e ritmo a cada 4 compassos
const SECTIONS = [
  { name: 'frígio', scale: [0, 1, 3, 5, 7, 8, 10], root: 62, bpm: 72, drums: [2, 0, 0, 1, 0, 0, 1, 0], density: 1 },
  { name: 'dórico', scale: [0, 2, 3, 5, 7, 9, 10], root: 59, bpm: 84, drums: [2, 0, 1, 0, 2, 0, 1, 1], density: 1.2 },
  { name: 'dominante frígio', scale: [0, 1, 4, 5, 7, 8, 10], root: 57, bpm: 96, drums: [2, 0, 1, 1, 2, 0, 1, 0], density: 1.3 },
  { name: 'menor harmónico', scale: [0, 2, 3, 5, 7, 8, 11], root: 64, bpm: 66, drums: [2, 0, 0, 0, 1, 0, 0, 0], density: 0.8 },
  { name: 'sombras', scale: [0, 1, 3, 6, 7, 8, 10], root: 55, bpm: 58, drums: [0, 0, 0, 0, 0, 0, 0, 0], density: 0.6 },
  { name: 'marcha', scale: [0, 2, 3, 5, 7, 8, 10], root: 60, bpm: 108, drums: [2, 0, 1, 0, 2, 1, 1, 0], density: 1.1 },
];
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);

export function setMusic(on) {
  if (on) startMusic(); else stopMusic();
}
export function musicOn() { return !!music; }

function startMusic() {
  const c = ac(); if (!c || music) return;
  const master = c.createGain();
  master.gain.value = 0.0001;
  master.gain.exponentialRampToValueAtTime(0.32, c.currentTime + 2);
  master.connect(c.destination);
  // eco (para soar como num salão de pedra)
  const delay = c.createDelay(1);
  delay.delayTime.value = 0.38;
  const fb = c.createGain(); fb.gain.value = 0.32;
  const wet = c.createGain(); wet.gain.value = 0.35;
  delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(master);
  const bus = c.createGain(); bus.connect(master); bus.connect(delay);

  // bordão
  const droneF = c.createBiquadFilter(); droneF.type = 'lowpass'; droneF.frequency.value = 380;
  const droneG = c.createGain(); droneG.gain.value = 0.11;
  droneF.connect(droneG); droneG.connect(master);
  const droneOffs = [-24, -17, -12];
  const drones = droneOffs.map((off, k) => {
    const m = SECTIONS[0].root + off;
    const o = c.createOscillator();
    o.type = k === 2 ? 'triangle' : 'sawtooth';
    o.frequency.value = midi(m);
    o.detune.value = (k - 1) * 4;
    o.connect(droneF); o.start();
    return o;
  });
  const lfo = c.createOscillator(); lfo.frequency.value = 0.07;
  const lfoG = c.createGain(); lfoG.gain.value = 160;
  lfo.connect(lfoG); lfoG.connect(droneF.frequency); lfo.start();

  let sec = SECTIONS[0], secIdx = 0, beat = 60 / sec.bpm;
  let next = c.currentTime + 0.3, step = 0, deg = 7;
  const changeSection = (at) => {
    let k;
    do { k = Math.floor(Math.random() * SECTIONS.length); } while (k === secIdx);
    secIdx = k; sec = SECTIONS[k]; beat = 60 / sec.bpm;
    drones.forEach((o, i) => o.frequency.setTargetAtTime(midi(sec.root + droneOffs[i]), Math.max(at - 0.5, c.currentTime), 1.2));
    deg = Math.max(0, Math.min(14, deg));
  };
  const pluck = (t, m, vel) => {
    const f = midi(m);
    for (const [type, mult, g] of [['triangle', 1, 0.5], ['sine', 2, 0.18], ['sine', 3, 0.06]]) {
      const o = c.createOscillator();
      o.type = type; o.frequency.value = f * mult;
      const gn = c.createGain();
      gn.gain.setValueAtTime(0.0001, t);
      gn.gain.exponentialRampToValueAtTime(g * vel, t + 0.008);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
      o.connect(gn); gn.connect(bus);
      o.start(t); o.stop(t + 1.9);
    }
  };
  const drum = (t, accent) => {
    const o = c.createOscillator();
    o.type = 'sine'; o.frequency.setValueAtTime(accent ? 95 : 120, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.25);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(accent ? 0.5 : 0.22, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + 0.4);
  };
  const schedule = () => {
    while (next < c.currentTime + 0.6) {
      const inBar = step % 8;
      if (inBar === 0 && step > 0 && (step / 8) % 4 === 0) changeSection(next);
      if (sec.drums[inBar]) drum(next, sec.drums[inBar] === 2);
      // melodia: passeio aleatório na escala, com pausas e notas longas
      if (Math.random() < (inBar % 2 === 0 ? 0.7 : 0.35) * sec.density) {
        deg += [-2, -1, -1, 1, 1, 2, 0][Math.floor(Math.random() * 7)];
        deg = Math.max(0, Math.min(14, deg));
        const oct = Math.floor(deg / 7), m = sec.root + oct * 12 + sec.scale[deg % 7];
        pluck(next, m, inBar === 0 ? 0.9 : 0.6);
        if (inBar === 0 && Math.random() < 0.4) pluck(next, m - 12, 0.4);
      }
      next += beat / 2;
      step++;
    }
  };
  schedule();
  const timer = setInterval(schedule, 150);
  music = { master, drones, lfo, timer };
}

function stopMusic() {
  if (!music || !ctx) return;
  const { master, drones, lfo, timer } = music;
  music = null;
  clearInterval(timer);
  const t = ctx.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setValueAtTime(master.gain.value, t);
  master.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
  setTimeout(() => { drones.forEach((o) => o.stop()); lfo.stop(); master.disconnect(); }, 800);
}
