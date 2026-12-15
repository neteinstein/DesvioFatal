// Regras do jogo (sem gráficos): jogadores, turnos e o Minotauro.
import { DIRS, regenerateWalls } from './maze.js';
import { gradeForAge } from './questions.js';

// O Minotauro nunca se afasta mais do que LEASH casas (pelo labirinto) do centro
// (metade da distância mínima de partida, tal como antes: 12 em 36 → 6 em 18)
export const LEASH = 6;

// Poderes comprados com pontos ganhos nas perguntas
export const POWERS = [
  { id: 'jump', cost: 2, name: 'Salto de Ícaro', desc: 'Ganhas 3 saltos por cima das paredes para espreitar. Ficam guardados até os gastares.' },
  { id: 'map', cost: 4, name: 'Visão de Dédalo', desc: 'Vês o mapa do labirinto, com o Minotauro, durante 5 segundos.' },
  { id: 'breach', cost: 4, name: 'Fúria de Héracles', desc: 'Rebentas a parede à tua frente (só se houver caminho do outro lado).' },
  { id: 'freeze', cost: 3, name: 'Sopro de Bóreas', desc: 'Congelas o herói que estiver à tua frente, à vista: perde a próxima jogada.' },
  { id: 'move', cost: 4, name: 'Engano de Hermes', desc: 'O Minotauro é levado para outro sítio — sem saberes para onde.' },
  { id: 'walls', cost: 5, name: 'Ira de Poseidon', desc: 'Um terramoto muda as paredes do labirinto para todos os jogadores.' },
];

export const JUMPS_PER_POWER = 3;

export class Game {
  constructor(board, playerConfigs, rand = Math.random) {
    this.board = board;
    this.rand = rand;
    this.players = playerConfigs.map((cfg, k) => ({
      id: k,
      name: cfg.name,
      charId: cfg.charId,
      color: cfg.color,
      // Online: o dispositivo que controla este herói (null num jogo local)
      owner: cfg.owner ?? null,
      age: cfg.age ?? 12,
      grade: gradeForAge(cfg.age ?? 12),
      points: 0,
      jumps: 0,
      asked: false,
      news: [],
      cell: board.starts[k],
      facing: this.bestInitialFacing(board.starts[k]),
      alive: true,
      steps: 0,
      twoDice: false,
      frozen: false,
      correct: 0,
      streak: 0,
    }));
    // ordem aleatória (Fisher–Yates)
    this.order = this.players.map((p) => p.id);
    for (let i = this.order.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [this.order[i], this.order[j]] = [this.order[j], this.order[i]];
    }
    this.minotaur = { cell: board.center, facing: 2 };
    this.distCenter = board.bfs(board.center);
    this.round = 0;
    this.turnPos = -1;
    // Conta as vezes (incluindo as de quem está congelado): as ações online levam este número
    this.turnNo = 0;
    this.winner = null;
    this.usedQuestions = new Set();
  }

  bestInitialFacing(cell) {
    const b = this.board;
    const [i, j] = b.ij(cell);
    const [ci, cj] = b.ij(b.center);
    let best = 0, bestDot = -Infinity;
    for (let d = 0; d < 4; d++) {
      if (!b.canMove(cell, d)) continue;
      const dot = DIRS[d].di * (ci - i) + DIRS[d].dj * (cj - j);
      if (dot > bestDot) { bestDot = dot; best = d; }
    }
    return best;
  }

  rollDie() { return 1 + Math.floor(this.rand() * 6); }

  alivePlayers() { return this.players.filter((p) => p.alive); }

  get current() { return this.players[this.order[this.turnPos]]; }

  // Próximo jogador vivo nesta ronda; devolve null quando a ronda acaba
  nextTurn() {
    while (++this.turnPos < this.order.length) {
      const p = this.players[this.order[this.turnPos]];
      if (p.alive) return p;
    }
    return null;
  }

  startRound() {
    this.round++;
    this.turnPos = -1;
  }

  // O Minotauro avança até `roll` casas em direção ao jogador mais próximo,
  // sem nunca se afastar mais de LEASH casas do centro.
  minotaurTurn(roll) {
    const b = this.board;
    const alive = this.alivePlayers();
    const result = { path: [], caught: [], target: null };
    if (!alive.length) return result;
    let target = null, targetDist = null, best = Infinity;
    for (const p of alive) {
      const dist = b.bfs(p.cell);
      const d = dist[this.minotaur.cell];
      if (d >= 0 && (d < best || (d === best && this.rand() < 0.5))) { best = d; target = p; targetDist = dist; }
    }
    if (!target) return result;
    result.target = target.id;
    for (let s = 0; s < roll; s++) {
      const cur = this.minotaur.cell;
      const dc = this.distCenter;
      let options = [];
      if (dc[cur] > LEASH) {
        // fora da sua zona (por exemplo depois de as paredes mudarem): volta para o centro
        for (let d = 0; d < 4; d++) {
          if (b.canMove(cur, d) && dc[b.neighbor(cur, d)] < dc[cur]) options.push(d);
        }
      } else {
        let bestD = targetDist[cur];
        for (let d = 0; d < 4; d++) {
          if (!b.canMove(cur, d)) continue;
          const nb = b.neighbor(cur, d);
          if (nb < 0 || dc[nb] > LEASH) continue;
          if (targetDist[nb] < bestD) { bestD = targetDist[nb]; options = [d]; }
          else if (targetDist[nb] === bestD && bestD < targetDist[cur]) options.push(d);
        }
      }
      if (!options.length) break;
      const d = options[Math.floor(this.rand() * options.length)];
      this.minotaur.cell = b.neighbor(cur, d);
      this.minotaur.facing = d;
      result.path.push(this.minotaur.cell);
      const victims = alive.filter((p) => p.alive && p.cell === this.minotaur.cell);
      if (victims.length) {
        for (const v of victims) v.alive = false;
        result.caught = victims.map((v) => v.id);
        break;
      }
    }
    return result;
  }

  // Herói vivo mais próximo, à vista, na direção para onde o jogador olha
  visibleTarget(p) {
    const b = this.board;
    let cell = p.cell;
    for (let n = 0; ; n++) {
      const t = this.players.find((o) => o !== p && o.alive && o.cell === cell);
      if (t) return t;
      if (!b.canMove(cell, p.facing)) return null;
      cell = b.neighbor(cell, p.facing);
      if (cell < 0) return null;
    }
  }

  // Há parede à frente e uma casa do outro lado?
  canBreach(p) { return !this.canMoveForward(p) && this.board.neighbor(p.cell, p.facing) >= 0; }

  canMoveForward(p) { return this.board.canMove(p.cell, p.facing); }

  // Move o jogador uma casa para a frente. Devolve o que aconteceu.
  moveForward(p) {
    if (p.steps <= 0 || !this.canMoveForward(p)) return { moved: false };
    const from = p.cell;
    p.cell = this.board.neighbor(p.cell, p.facing);
    p.steps--;
    const res = { moved: true, from, to: p.cell, caught: false, won: false };
    if (p.cell === this.minotaur.cell) { p.alive = false; res.caught = true; p.steps = 0; }
    else if (p.cell === this.board.center) { this.winner = p.id; res.won = true; p.steps = 0; }
    return res;
  }

  distanceToCenter(p) { return this.distCenter[p.cell]; }

  // Usa um poder: desconta os pontos logo que é ativado
  usePower(p, powerId) {
    const power = POWERS.find((x) => x.id === powerId);
    if (!power || p.points < power.cost) return null;
    if (powerId === 'breach' && !this.canBreach(p)) return null;
    const target = powerId === 'freeze' ? this.visibleTarget(p) : null;
    if (powerId === 'freeze' && !target) return null;
    p.points -= power.cost;
    if (powerId === 'jump') { p.jumps += JUMPS_PER_POWER; return power; }
    if (powerId === 'breach') this.board.carve(p.cell, p.facing);
    if (powerId === 'move') this.relocateMinotaur();
    if (powerId === 'walls') this.reshuffleWalls();
    if (target) { target.frozen = true; target.news.push({ by: p.id, power: 'freeze' }); this.lastTarget = target; }
    else for (const o of this.players) if (o !== p && o.alive) o.news.push({ by: p.id, power: powerId });
    return power;
  }

  // Gasta um salto guardado (para espreitar por cima das paredes)
  useJump(p) {
    if (p.jumps <= 0) return false;
    p.jumps--;
    return true;
  }

  // Leva o Minotauro para outra casa da sua zona, longe dos jogadores
  relocateMinotaur() {
    const occupied = new Set(this.alivePlayers().map((p) => p.cell));
    const options = [];
    for (let id = 0; id < this.distCenter.length; id++) {
      const d = this.distCenter[id];
      if (d < 0 || d > LEASH || id === this.minotaur.cell || occupied.has(id)) continue;
      options.push(id);
    }
    if (!options.length) return;
    this.minotaur.cell = options[Math.floor(this.rand() * options.length)];
    this.minotaur.facing = Math.floor(this.rand() * 4);
  }

  reshuffleWalls() {
    regenerateWalls(this.board, this.rand);
    this.distCenter = this.board.bfs(this.board.center);
  }
}
