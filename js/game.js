// Regras do jogo (sem gráficos): jogadores, turnos e o Minotauro.
import { DIRS } from './maze.js';

// O Minotauro nunca se afasta mais do que LEASH casas (pelo labirinto) do centro
export const LEASH = 6;

export class Game {
  constructor(board, playerConfigs, rand = Math.random) {
    this.board = board;
    this.rand = rand;
    this.players = playerConfigs.map((cfg, k) => ({
      id: k,
      name: cfg.name,
      charId: cfg.charId,
      color: cfg.color,
      cell: board.starts[k],
      facing: this.bestInitialFacing(board.starts[k]),
      alive: true,
      steps: 0,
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
    this.winner = null;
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
      let options = [], bestD = targetDist[cur];
      for (let d = 0; d < 4; d++) {
        if (!b.canMove(cur, d)) continue;
        const nb = b.neighbor(cur, d);
        if (nb < 0 || this.distCenter[nb] > LEASH) continue;
        if (targetDist[nb] < bestD) { bestD = targetDist[nb]; options = [d]; }
        else if (targetDist[nb] === bestD && bestD < targetDist[cur]) options.push(d);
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
}
