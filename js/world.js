// Mundo 3D: labirinto, peças, Minotauro e a câmara em primeira pessoa (FPV).
import * as THREE from 'three';
import { DIRS, mulberry32 } from './maze.js';
import { wallTexture, floorTexture, mosaicTexture, glowTexture } from './textures.js';
import { makePiece, makeMinotaur } from './pieces.js';

export const CELL = 2;
const WALL_H = 2.7;
const WALL_T = 0.32;
const EYE = 0.95;

// ângulo da câmara para cada direção (N, E, S, W)
const YAW = [0, -Math.PI / 2, Math.PI, Math.PI / 2];

const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0c1c);
    this.scene.fog = new THREE.Fog(0x0a0c1c, 3, 17);

    this.camera = new THREE.PerspectiveCamera(70, 1, 0.05, 400);
    this.scene.add(this.camera);

    this.scene.add(new THREE.HemisphereLight(0x8090c0, 0x30241a, 0.9));
    const moon = new THREE.DirectionalLight(0xaab8ff, 0.6);
    moon.position.set(-20, 40, 10);
    this.scene.add(moon);
    // tocha transportada pelo jogador
    this.torch = new THREE.PointLight(0xffa860, 2.6, 14, 1);
    this.torch.position.set(0.25, 0.4, 0.1);
    this.camera.add(this.torch);

    this.addStars();
    this.tweens = [];
    // 1 = normal; 0 = sem animações (ao apanhar um jogo online a meio)
    this.speed = 1;
    this.pieces = new Map();
    this.flames = [];
    this.clock = new THREE.Clock();
    this.yaw = 0;
    this.camPos = new THREE.Vector3();
    this.running = true;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.renderer.setAnimationLoop(() => this.frame());
  }

  addStars() {
    const rand = mulberry32(99);
    const pos = [];
    for (let k = 0; k < 1500; k++) {
      const th = rand() * Math.PI * 2, ph = Math.acos(rand() * 0.9 + 0.1);
      const r = 300;
      pos.push(Math.sin(ph) * Math.cos(th) * r, Math.cos(ph) * r, Math.sin(ph) * Math.sin(th) * r);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.2, sizeAttenuation: false, fog: false }));
    this.scene.add(stars);
    this.stars = stars;
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 88 : 60;
    this.camera.updateProjectionMatrix();
  }

  cellPos(board, id) {
    const [i, j] = board.ij(id);
    return new THREE.Vector3((i - board.R) * CELL, 0, (j - board.R) * CELL);
  }

  buildBoard(board) {
    this.endDevour();
    this.board = board;
    if (this.boardGroup) this.scene.remove(this.boardGroup);
    const group = new THREE.Group();
    this.boardGroup = group;
    this.scene.add(group);
    const R = board.R, W = board.W, H = board.H;

    // chão
    const ft = floorTexture();
    ft.repeat.set(W, H);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(W * CELL, H * CELL),
      new THREE.MeshStandardMaterial({ map: ft, roughness: 0.95 }),
    );
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);

    this.buildWalls(board);

    // centro: mosaico dourado, altar e feixe de luz sagrada
    const center = this.cellPos(board, board.center);
    const mosaic = new THREE.Mesh(new THREE.PlaneGeometry(CELL * 3, CELL * 3), new THREE.MeshStandardMaterial({ map: mosaicTexture(), roughness: 0.6, metalness: 0.2 }));
    mosaic.rotation.x = -Math.PI / 2;
    mosaic.position.set(center.x, 0.01, center.z);
    group.add(mosaic);
    const marble = new THREE.MeshStandardMaterial({ color: 0xeee6d6, roughness: 0.4 });
    const altar = new THREE.Group();
    for (const [rt, rb, h, y] of [[0.45, 0.5, 0.15, 0.075], [0.25, 0.3, 0.5, 0.4], [0.4, 0.3, 0.1, 0.7]]) {
      const part = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 24), marble);
      part.position.y = y;
      altar.add(part);
    }
    const gold = new THREE.MeshStandardMaterial({ color: 0xffd34d, emissive: 0xb8860b, emissiveIntensity: 0.8, metalness: 0.9, roughness: 0.2 });
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 1), gold);
    orb.position.y = 0.95;
    altar.add(orb);
    this.orb = orb;
    altar.position.copy(center);
    group.add(altar);
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.6, 60, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }),
    );
    beam.position.set(center.x, 30, center.z);
    group.add(beam);
    const halo = new THREE.PointLight(0xffd36b, 6, 8, 1.5);
    halo.position.set(center.x, 1.5, center.z);
    group.add(halo);

    // rastos ("fio de Ariadne") de cada jogador
    this.trails = new Map();
  }

  // Paredes e tochas (num grupo próprio, para poderem ser refeitas pelo poder de Poseidon)
  buildWalls(board) {
    if (this.wallGroup) this.boardGroup.remove(this.wallGroup);
    const wg = new THREE.Group();
    this.wallGroup = wg;
    this.boardGroup.add(wg);
    const R = board.R, W = board.W, H = board.H;
    // paredes (InstancedMesh)
    const edges = [];
    const ins = (i, j) => board.isInside(i, j);
    for (let j = 0; j <= H; j++)
      for (let i = 0; i < W; i++) {
        const a = ins(i, j - 1), b = ins(i, j);
        if (!a && !b) continue;
        if (a && b && board.canMove(board.id(i, j), 0)) continue;
        edges.push({ x: (i - R) * CELL, z: (j - R - 0.5) * CELL, h: true });
      }
    for (let i = 0; i <= W; i++)
      for (let j = 0; j < H; j++) {
        const a = ins(i - 1, j), b = ins(i, j);
        if (!a && !b) continue;
        if (a && b && board.canMove(board.id(i, j), 3)) continue;
        edges.push({ x: (i - R - 0.5) * CELL, z: (j - R) * CELL, h: false });
      }
    const wt = wallTexture();
    const wallMat = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.9 });
    const wallGeo = new THREE.BoxGeometry(CELL + WALL_T, WALL_H, WALL_T);
    const walls = new THREE.InstancedMesh(wallGeo, wallMat, edges.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1);
    const rotY = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
    edges.forEach((e, k) => {
      m.compose(new THREE.Vector3(e.x, WALL_H / 2, e.z), e.h ? q : rotY, s);
      walls.setMatrixAt(k, m);
    });
    wg.add(walls);

    // tochas nas paredes
    this.flames = [];
    const rand = mulberry32(board.R * 31 + board.n);
    const flameTex = glowTexture();
    const bracketMat = new THREE.MeshStandardMaterial({ color: 0x3a2a1a, metalness: 0.6, roughness: 0.5 });
    for (let id = 0; id < board.inside.length; id++) {
      if (!board.inside[id] || rand() > 0.09) continue;
      const walled = [0, 1, 2, 3].filter((d) => !board.canMove(id, d));
      if (!walled.length) continue;
      const d = walled[Math.floor(rand() * walled.length)];
      const c = this.cellPos(board, id);
      const off = CELL / 2 - WALL_T / 2 - 0.08;
      const p = new THREE.Vector3(c.x + DIRS[d].di * off, 1.75, c.z + DIRS[d].dj * off);
      const bracket = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.03, 0.35, 8), bracketMat);
      bracket.position.copy(p);
      wg.add(bracket);
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      spr.position.set(p.x, p.y + 0.3, p.z);
      spr.scale.set(0.5, 0.7, 0.5);
      wg.add(spr);
      this.flames.push({ spr, phase: rand() * 10 });
    }

  }

  clearTrails() {
    for (const t of this.trails.values()) { t.mesh.count = 0; t.mesh.instanceMatrix.needsUpdate = true; }
  }

  // Tremor de terra: abana a câmara
  async shake(ms = 1200) {
    await this.tween(ms, (t) => {
      const k = (1 - t) * 0.12;
      this.bob = (Math.random() - 0.5) * k;
      this.applyCamera();
      this.camera.rotation.z = (Math.random() - 0.5) * k * 0.5;
    });
    this.bob = 0;
    this.camera.rotation.z = 0;
    this.applyCamera();
  }

  addPlayerPiece(pid, charId, color) {
    const piece = makePiece(charId, color);
    this.boardGroup.add(piece);
    this.pieces.set(pid, piece);
    const trailMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75 });
    const trail = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.02, 0.06), trailMat, 800);
    trail.count = 0;
    trail.frustumCulled = false;
    this.boardGroup.add(trail);
    this.trails.set(pid, { mesh: trail, offset: ((this.trails.size % 7) - 3) * 0.07 });
  }

  addTrailSegment(pid, fromId, toId) {
    const t = this.trails.get(pid);
    if (!t || t.mesh.count >= 800) return;
    const a = this.cellPos(this.board, fromId), b = this.cellPos(this.board, toId);
    const horiz = Math.abs(a.x - b.x) > 0.1;
    const mid = a.clone().add(b).multiplyScalar(0.5);
    if (horiz) mid.z += t.offset; else mid.x += t.offset;
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(mid.x, 0.02 + (t.offset + 0.3) * 0.02, mid.z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), horiz ? 0 : Math.PI / 2),
      new THREE.Vector3(CELL + 0.06, 1, 1),
    );
    t.mesh.setMatrixAt(t.mesh.count++, m);
    t.mesh.instanceMatrix.needsUpdate = true;
  }

  // Etiqueta com o nome por cima da peça (só aparece quando está perto)
  setPieceName(pid, name, color) {
    const piece = this.pieces.get(pid);
    if (!piece) return;
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 64;
    const g = cv.getContext('2d');
    g.font = '700 34px Cinzel, serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 7; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(name, 128, 34);
    g.fillStyle = color; g.fillText(name, 128, 34);
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
    spr.scale.set(1.1, 0.275, 1);
    spr.position.y = 0.95;
    spr.visible = false;
    piece.add(spr);
    piece.userData.label = spr;
  }

  removePiece(pid) {
    const p = this.pieces.get(pid);
    if (p) { this.boardGroup.remove(p); this.pieces.delete(pid); }
  }

  // Coloca as peças nas casas (espalhadas quando partilham a mesma casa)
  layoutPieces(players, hiddenPid) {
    const byCell = new Map();
    for (const p of players) {
      if (!p.alive) continue;
      if (!byCell.has(p.cell)) byCell.set(p.cell, []);
      byCell.get(p.cell).push(p);
    }
    for (const [cell, ps] of byCell) {
      const c = this.cellPos(this.board, cell);
      ps.forEach((p, k) => {
        const piece = this.pieces.get(p.id);
        if (!piece) return;
        piece.visible = p.id !== hiddenPid;
        const n = ps.length;
        const a = (k / n) * Math.PI * 2;
        const r = n > 1 ? 0.45 : 0;
        piece.position.set(c.x + Math.cos(a) * r, 0, c.z + Math.sin(a) * r);
        piece.rotation.y = YAW[p.facing] + Math.PI;
      });
    }
  }

  setMinotaur(cell, facing = 2) {
    if (!this.minotaur) {
      this.minotaur = makeMinotaur();
      this.boardGroup.add(this.minotaur);
    }
    const c = this.cellPos(this.board, cell);
    this.minotaur.position.set(c.x, 0, c.z);
    this.minotaur.rotation.y = YAW[facing] + Math.PI;
  }

  // Mostra o Minotauro a andar pelo caminho (câmara em 3.ª pessoa, uma casa atrás dele)
  async walkMinotaur(startCell, startFacing, path) {
    if (!this.minotaur || !path.length) return;
    const b = this.board, m = this.minotaur;
    const P = [startCell, ...path].map((id) => this.cellPos(b, id));
    const dirOf = (from, to) => [0, 1, 2, 3].find((d) => b.neighbor(from, d) === to);
    const cells = [startCell, ...path];
    const h0 = DIRS[startFacing];
    const camStart = new THREE.Vector3(P[0].x - h0.di * 0.9, 0, P[0].z - h0.dj * 0.9);
    const cam = (v, y = 2.7) => this.camera.position.set(v.x, y, v.z);
    m.position.set(P[0].x, 0, P[0].z);
    for (let k = 0; k < path.length; k++) {
      const d = dirOf(cells[k], cells[k + 1]);
      m.rotation.y = YAW[d] + Math.PI;
      const camFrom = k === 0 ? camStart : P[k - 1], camTo = P[k];
      await this.tween(520, (t) => {
        const e = ease(t);
        m.position.x = P[k].x + (P[k + 1].x - P[k].x) * e;
        m.position.z = P[k].z + (P[k + 1].z - P[k].z) * e;
        cam(new THREE.Vector3().lerpVectors(camFrom, camTo, e));
        this.camera.lookAt(m.position.x, 0.7, m.position.z);
      });
    }
  }

  // O Minotauro devora o herói: surge à frente da câmara, ruge, abre a boca e engole-o.
  // No fim fica tudo escuro; quem chama volta a pôr o Minotauro na casa dele (setMinotaur) e chama endDevour().
  // start: a que distância (à frente) ele aparece; perto, se houver parede à frente.
  async devour(onBite, start = 1.9) {
    if (!this.speed) return;
    if (!this.minotaur) this.setMinotaur(this.board.center);
    const m = this.minotaur, head = m.userData.head, jaw = head.userData.jaw;
    const cam = this.camera, fog = this.scene.fog;
    this.devouring = { far: fog.far, near: fog.near, color: fog.color.clone(), bg: this.scene.background.clone() };
    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const base = this.camPos.clone();
    const at = (d) => base.clone().addScaledVector(fwd, d);
    m.visible = true;
    m.rotation.set(0, this.yaw, 0);
    head.rotation.set(0, 0, 0);
    jaw.rotation.x = 0;
    const p0 = at(start), lunge = start * 0.55;
    m.position.set(p0.x, 0, p0.z);
    const eye0 = cam.position.clone();
    const look = (v, y) => cam.lookAt(v.x, y, v.z);
    const shake = (a) => cam.position.add(new THREE.Vector3((Math.random() - 0.5) * a, (Math.random() - 0.5) * a, (Math.random() - 0.5) * a));
    // 1. o Minotauro aparece e a câmara olha para cima, para a cabeça dele (ruge)
    await this.tween(800, (t) => {
      const e = ease(t);
      cam.position.copy(eye0).addScaledVector(fwd, -0.2 * e);
      look(m.position, 0.9 + 0.75 * e);
      jaw.rotation.x = 0.45 * Math.sin(t * Math.PI);
      head.rotation.x = -0.3 * Math.sin(t * Math.PI);
      shake(0.04 * e);
    });
    // 2. lança-se: avança, agacha-se até à altura dos olhos e escancara a boca
    const eye1 = cam.position.clone();
    await this.tween(650, (t) => {
      const e = ease(t);
      const p = at(start - lunge * e);
      m.position.set(p.x, -0.6 * e, p.z);
      head.rotation.x = 0.35 * e;
      jaw.rotation.x = 1.05 * e;
      cam.position.copy(eye1);
      look(m.position, 1.65 - 0.55 * e);
      shake(0.03 + 0.05 * e);
    });
    // 3. a câmara é puxada para dentro da boca e a escuridão fecha-se
    const mouth = new THREE.Vector3();
    jaw.getWorldPosition(mouth);
    const eye2 = cam.position.clone();
    const red = new THREE.Color(0x2a0000);
    await this.tween(600, (t) => {
      const e = ease(t);
      cam.position.lerpVectors(eye2, mouth, e * 0.92);
      cam.lookAt(mouth.x + fwd.x * 2, mouth.y - 0.15, mouth.z + fwd.z * 2);
      fog.near = this.devouring.near * (1 - e);
      fog.far = this.devouring.far + (0.5 - this.devouring.far) * e;
      fog.color.lerpColors(this.devouring.color, red, e);
      this.scene.background.copy(fog.color);
    });
    // 4. a boca fecha-se de repente
    if (onBite) onBite();
    await this.tween(160, (t) => { jaw.rotation.x = 1.05 * (1 - t); fog.far = 0.5 - 0.45 * t; });
    await this.tween(350, () => {});
  }

  endDevour() {
    const d = this.devouring;
    if (!d) return;
    const fog = this.scene.fog;
    fog.far = d.far; fog.near = d.near; fog.color.copy(d.color);
    this.scene.background.copy(d.bg);
    if (this.minotaur) {
      const head = this.minotaur.userData.head;
      head.rotation.set(0, 0, 0);
      head.userData.jaw.rotation.x = 0;
    }
    this.devouring = null;
  }

  // Salto: a câmara sobe acima das paredes, espreita para a frente e volta a descer
  async peek(seconds = 2.6) {
    const cam = this.camera, fog = this.scene.fog;
    const p0 = cam.position.clone(), far0 = fog.far, near0 = fog.near;
    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const top = new THREE.Vector3(p0.x + fwd.x * -1.2, WALL_H + 5.5, p0.z + fwd.z * -1.2);
    const set = (v, pitch) => { cam.position.copy(v); cam.rotation.set(pitch, this.yaw, 0, 'YXZ'); };
    const lerpTo = (t, a, pa, b, pb) => set(new THREE.Vector3().lerpVectors(a, b, ease(t)), pa + (pb - pa) * ease(t));
    await this.tween(450, (t) => { lerpTo(t, p0, -0.04, top, -0.75); fog.far = far0 + (40 - far0) * ease(t); fog.near = near0 + (12 - near0) * ease(t); });
    set(top, -0.75);
    await new Promise((r) => setTimeout(r, seconds * 1000 * this.speed));
    await this.tween(450, (t) => { lerpTo(t, top, -0.75, p0, -0.04); fog.far = 40 + (far0 - 40) * ease(t); fog.near = 12 + (near0 - 12) * ease(t); });
    fog.far = far0; fog.near = near0;
    this.applyCamera();
  }

  // Câmara FPV
  placeCamera(cell, facing) {
    this.endDevour();
    this.camPos.copy(this.cellPos(this.board, cell));
    this.yaw = YAW[facing];
    this.applyCamera();
  }

  applyCamera() {
    // a câmara fica um pouco atrás do centro da casa, para se ver melhor em frente
    const back = 0.6;
    this.camera.position.set(
      this.camPos.x + Math.sin(this.yaw) * back,
      EYE + (this.bob || 0),
      this.camPos.z + Math.cos(this.yaw) * back,
    );
    this.camera.rotation.set(-0.04, this.yaw, 0, 'YXZ');
  }

  tween(duration, fn) {
    if (!this.speed) { fn(1); return Promise.resolve(); }
    return new Promise((resolve) => this.tweens.push({ t0: performance.now(), duration: duration * this.speed, fn, resolve }));
  }

  async turnCamera(delta) {
    const from = this.yaw, to = this.yaw + delta;
    await this.tween(260, (t) => { this.yaw = from + (to - from) * ease(t); this.applyCamera(); });
  }

  async moveCamera(toCell) {
    const from = this.camPos.clone(), to = this.cellPos(this.board, toCell);
    await this.tween(380, (t) => {
      this.camPos.lerpVectors(from, to, ease(t));
      this.bob = Math.sin(t * Math.PI) * 0.06;
      this.applyCamera();
    });
    this.bob = 0;
    this.applyCamera();
  }

  frame() {
    const now = performance.now();
    const dt = this.clock.getDelta();
    const time = this.clock.elapsedTime;
    this.tweens = this.tweens.filter((tw) => {
      const t = Math.min(1, (now - tw.t0) / tw.duration);
      tw.fn(t);
      if (t >= 1) { tw.resolve(); return false; }
      return true;
    });
    if (this.onFrame) this.onFrame(dt, time);
    for (const f of this.flames) {
      const k = 1 + Math.sin(time * 9 + f.phase) * 0.12 + Math.sin(time * 23 + f.phase * 2) * 0.06;
      f.spr.scale.set(0.45 * k, 0.7 * k, 1);
    }
    this.torch.intensity = 2.6 + Math.sin(time * 7) * 0.2 + Math.sin(time * 17) * 0.12;
    if (this.orb) { this.orb.rotation.y += dt * 0.8; this.orb.position.y = 0.95 + Math.sin(time * 2) * 0.04; }
    if (this.minotaur && !this.devouring) {
      this.minotaur.userData.head.rotation.y = Math.sin(time * 0.9) * 0.35;
      this.minotaur.position.y = Math.abs(Math.sin(time * 1.6)) * 0.03;
    }
    for (const p of this.pieces.values()) {
      const l = p.userData.label;
      if (l) l.visible = p.visible && !this.demo && Math.hypot(p.position.x - this.camPos.x, p.position.z - this.camPos.z) < CELL * 2.6;
    }
    for (const p of this.pieces.values()) if (p.userData.top) p.userData.top.rotation.y = Math.sin(time * 0.8 + p.id) * 0.15;
    if (this.running) this.renderer.render(this.scene, this.camera);
  }
}
