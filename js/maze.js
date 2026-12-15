// Geração do tabuleiro: uma figura com tantos vértices quantos os jogadores,
// preenchida por um labirinto em grelha. Cada jogador parte de um vértice
// e o objetivo é o centro.

export const DIRS = [
  { name: 'N', bit: 1, di: 0, dj: -1, opp: 4 },
  { name: 'E', bit: 2, di: 1, dj: 0, opp: 8 },
  { name: 'S', bit: 4, di: 0, dj: 1, opp: 1 },
  { name: 'W', bit: 8, di: -1, dj: 0, opp: 2 },
];

export const MIN_START_DISTANCE = 18;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Vértices da figura em coordenadas de grelha (centro = 0,0)
function shapeVertices(n, rho) {
  if (n === 2) return [[0, -rho], [0, rho]];
  const v = [];
  for (let k = 0; k < n; k++) {
    const a = -Math.PI / 2 + (2 * Math.PI * k) / n;
    v.push([Math.cos(a) * rho, Math.sin(a) * rho]);
  }
  return v;
}

function insideShape(n, verts, rho, x, y) {
  if (n === 2) {
    // Lente (vesica): interseção de dois círculos cujas pontas são os 2 vértices
    const c = 0.55 * rho;
    const r = Math.hypot(c, rho);
    return Math.hypot(x - c, y) <= r && Math.hypot(x + c, y) <= r;
  }
  for (let k = 0; k < n; k++) {
    const [x1, y1] = verts[k];
    const [x2, y2] = verts[(k + 1) % n];
    // polígono com vértices em sentido horário no ecrã (y para baixo) -> verifica o lado
    const cross = (x2 - x1) * (y - y1) - (y2 - y1) * (x - x1);
    if (cross < 0) return false;
  }
  return true;
}

export class Board {
  constructor(R, n) {
    this.R = R;
    this.n = n;
    this.W = 2 * R + 1;
    this.H = 2 * R + 1;
    this.inside = new Uint8Array(this.W * this.H);
    this.open = new Uint8Array(this.W * this.H); // bits de passagens abertas
    this.center = this.id(R, R);
    this.starts = [];
    this.vertices = [];
  }
  id(i, j) { return j * this.W + i; }
  ij(id) { return [id % this.W, Math.floor(id / this.W)]; }
  inBounds(i, j) { return i >= 0 && j >= 0 && i < this.W && j < this.H; }
  isInside(i, j) { return this.inBounds(i, j) && this.inside[this.id(i, j)] === 1; }
  neighbor(id, d) {
    const [i, j] = this.ij(id);
    const ni = i + DIRS[d].di, nj = j + DIRS[d].dj;
    return this.isInside(ni, nj) ? this.id(ni, nj) : -1;
  }
  canMove(id, d) { return (this.open[id] & DIRS[d].bit) !== 0; }
  carve(id, d) {
    const nb = this.neighbor(id, d);
    if (nb < 0) return;
    this.open[id] |= DIRS[d].bit;
    this.open[nb] |= DIRS[d].opp;
  }
  // Distâncias BFS (em casas) a partir de uma casa
  bfs(from, maxDist = Infinity, allowed = null) {
    const dist = new Int32Array(this.W * this.H).fill(-1);
    dist[from] = 0;
    const q = [from];
    for (let h = 0; h < q.length; h++) {
      const c = q[h];
      if (dist[c] >= maxDist) continue;
      for (let d = 0; d < 4; d++) {
        if (!this.canMove(c, d)) continue;
        const nb = this.neighbor(c, d);
        if (nb < 0 || dist[nb] >= 0) continue;
        if (allowed && !allowed(nb)) continue;
        dist[nb] = dist[c] + 1;
        q.push(nb);
      }
    }
    return dist;
  }
  toJSON() {
    return { R: this.R, n: this.n, inside: Array.from(this.inside), open: Array.from(this.open), starts: this.starts };
  }
}

// Labirinto perfeito por "recursive backtracker" (corredores longos)
function carvePerfect(b, rand) {
  const visited = new Uint8Array(b.W * b.H);
  const stack = [b.center];
  visited[b.center] = 1;
  while (stack.length) {
    const c = stack[stack.length - 1];
    const options = [];
    for (let d = 0; d < 4; d++) {
      const nb = b.neighbor(c, d);
      if (nb >= 0 && !visited[nb]) options.push(d);
    }
    if (!options.length) { stack.pop(); continue; }
    const d = options[Math.floor(rand() * options.length)];
    b.carve(c, d);
    const nb = b.neighbor(c, d);
    visited[nb] = 1;
    stack.push(nb);
  }
}

// Câmara central 3x3, o covil do Minotauro
function openChamber(b) {
  const [ci, cj] = b.ij(b.center);
  for (let dj = -1; dj <= 1; dj++)
    for (let di = -1; di <= 1; di++) {
      const id = b.id(ci + di, cj + dj);
      if (!b.inside[id]) continue;
      if (di < 1) b.carve(id, 1);
      if (dj < 1) b.carve(id, 2);
    }
}

// Poder "Ira de Poseidon": refaz todas as paredes do labirinto, mantendo a forma
// do tabuleiro e a posição das peças. Todas as casas continuam ligadas ao centro.
export function regenerateWalls(b, rand = Math.random) {
  b.open.fill(0);
  carvePerfect(b, rand);
  for (let k = 0; k < b.inside.length; k++) {
    if (!b.inside[k]) continue;
    for (const d of [1, 2]) {
      const nb = b.neighbor(k, d);
      if (nb >= 0 && !b.canMove(k, d) && rand() < 0.07) b.carve(k, d);
    }
  }
  openChamber(b);
}

function tryGenerate(n, R, rand) {
  const b = new Board(R, n);
  const rho = R + 0.45;
  const verts = shapeVertices(n, rho);
  b.vertices = verts;
  for (let j = 0; j < b.H; j++)
    for (let i = 0; i < b.W; i++)
      if (insideShape(n, verts, rho, i - R, j - R)) b.inside[b.id(i, j)] = 1;

  // Mantém só a componente ligada ao centro (4-vizinhança)
  const seen = new Uint8Array(b.W * b.H);
  const q = [b.center];
  seen[b.center] = 1;
  for (let h = 0; h < q.length; h++) {
    const [i, j] = b.ij(q[h]);
    for (const d of DIRS) {
      const ni = i + d.di, nj = j + d.dj;
      if (!b.isInside(ni, nj)) continue;
      const nid = b.id(ni, nj);
      if (!seen[nid]) { seen[nid] = 1; q.push(nid); }
    }
  }
  for (let k = 0; k < b.inside.length; k++) if (!seen[k]) b.inside[k] = 0;

  // Casa de partida: a casa interior mais próxima de cada vértice
  for (const [vx, vy] of verts) {
    let best = -1, bd = Infinity;
    for (let k = 0; k < b.inside.length; k++) {
      if (!b.inside[k]) continue;
      const [i, j] = b.ij(k);
      const dd = Math.hypot(i - R - vx, j - R - vy);
      if (dd < bd) { bd = dd; best = k; }
    }
    b.starts.push(best);
  }

  carvePerfect(b, rand);
  openChamber(b);
  return b;
}

function startDistances(b) {
  const dist = b.bfs(b.center);
  return b.starts.map((s) => dist[s]);
}

// Abre atalhos (ciclos) para que seja possível fugir ao Minotauro, mantendo
// todos os jogadores a >= 36 casas do centro e aproximando as distâncias
// de partida entre si (justiça).
function addLoops(b, rand) {
  const cand = [];
  for (let k = 0; k < b.inside.length; k++) {
    if (!b.inside[k]) continue;
    for (const d of [1, 2]) {
      const nb = b.neighbor(k, d);
      if (nb >= 0 && !b.canMove(k, d)) cand.push([k, d]);
    }
  }
  for (let i = cand.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [cand[i], cand[j]] = [cand[j], cand[i]];
  }
  let cells = 0;
  for (const v of b.inside) cells += v;
  const budget = Math.round(cells * 0.07);
  let ds = startDistances(b);
  let spread = Math.max(...ds) - Math.min(...ds);
  let loops = 0;
  for (const [k, d] of cand) {
    if (loops >= budget && spread <= 4) break;
    const nb = b.neighbor(k, d);
    const before = [b.open[k], b.open[nb]];
    b.carve(k, d);
    const nds = startDistances(b);
    const nmin = Math.min(...nds), nmax = Math.max(...nds);
    const nspread = nmax - nmin;
    const improves = nmax < Math.max(...ds);
    const ok = nmin >= MIN_START_DISTANCE && nspread <= Math.max(spread, 4) && (loops < budget || improves);
    if (ok) { ds = nds; spread = nspread; loops++; }
    else { b.open[k] = before[0]; b.open[nb] = before[1]; }
  }
  return ds;
}

// Gera um tabuleiro em que todos os jogadores começam a >= MIN_START_DISTANCE (18) casas do centro.
export function generateBoard(n, seed = Date.now()) {
  const rand = mulberry32(seed);
  let R = n <= 3 ? 7 : 6;
  for (let grow = 0; grow < 10; grow++, R++) {
    let best = null, bestSpread = Infinity;
    for (let attempt = 0; attempt < 12; attempt++) {
      const b = tryGenerate(n, R, rand);
      if (new Set(b.starts).size !== b.starts.length) continue;
      if (Math.min(...startDistances(b)) < MIN_START_DISTANCE) continue;
      const ds = addLoops(b, rand);
      const spread = Math.max(...ds) - Math.min(...ds);
      b.startDistances = ds;
      if (spread < bestSpread) { best = b; bestSpread = spread; }
      if (spread <= 4) break;
    }
    if (best && bestSpread <= 10) return best;
  }
  throw new Error('Não foi possível gerar o labirinto');
}
