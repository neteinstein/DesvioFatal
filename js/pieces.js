// Peças 3D (em formato de peão de tabuleiro) e o Minotauro, feitos com primitivas.
import * as THREE from 'three';

const GOLD = 0xd4af37;

function std(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.15, ...opts });
}

function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = false;
  return m;
}

// Pedestal comum a todas as peças
function pedestal(color) {
  const g = new THREE.Group();
  const body = std(color);
  const gold = std(GOLD, { metalness: 0.7, roughness: 0.3 });
  g.add(mesh(new THREE.CylinderGeometry(0.30, 0.36, 0.10, 28), body, 0, 0.05, 0));
  const ring = mesh(new THREE.TorusGeometry(0.31, 0.025, 8, 32), gold, 0, 0.10, 0);
  ring.rotation.x = Math.PI / 2;
  g.add(ring);
  g.add(mesh(new THREE.CylinderGeometry(0.10, 0.20, 0.32, 20), body, 0, 0.26, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.05, 20), gold, 0, 0.44, 0));
  return g;
}

const builders = {
  // Elmo hoplita com crista
  teseu(color) {
    const g = new THREE.Group();
    const bronze = std(0xb08d57, { metalness: 0.8, roughness: 0.3 });
    const helm = mesh(new THREE.SphereGeometry(0.22, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), bronze, 0, 0.62, 0);
    g.add(helm);
    // proteções das faces
    const cheekGeo = new THREE.BoxGeometry(0.08, 0.2, 0.16);
    g.add(mesh(cheekGeo, bronze, 0.15, 0.55, 0.07));
    g.add(mesh(cheekGeo, bronze, -0.15, 0.55, 0.07));
    g.add(mesh(new THREE.BoxGeometry(0.05, 0.16, 0.06), bronze, 0, 0.58, 0.2));
    // crista (crina de cavalo) na cor do jogador
    const crest = mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 24, Math.PI), std(color, { roughness: 0.9 }), 0, 0.78, 0);
    crest.rotation.y = Math.PI / 2;
    crest.scale.set(1, 0.9, 1.6);
    g.add(crest);
    return g;
  },
  // Novelo de fio
  ariadne(color) {
    const g = new THREE.Group();
    const yarn = std(color, { roughness: 0.95 });
    g.add(mesh(new THREE.SphereGeometry(0.2, 20, 16), yarn, 0, 0.66, 0));
    const strand = std(new THREE.Color(color).offsetHSL(0, 0, 0.15).getHex(), { roughness: 0.9 });
    for (let k = 0; k < 6; k++) {
      const t = mesh(new THREE.TorusGeometry(0.2, 0.018, 6, 30), strand, 0, 0.66, 0);
      t.rotation.set(k * 0.55, k * 1.1, k * 0.3);
      g.add(t);
    }
    // fio solto
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.18, 0.6, 0.05), new THREE.Vector3(0.3, 0.5, 0.1),
      new THREE.Vector3(0.28, 0.45, 0.25), new THREE.Vector3(0.36, 0.47, 0.35),
    ]);
    g.add(mesh(new THREE.TubeGeometry(curve, 20, 0.012, 6), strand));
    return g;
  },
  // Clava de oliveira
  hercules(color) {
    const g = new THREE.Group();
    const wood = std(0x7a5230, { roughness: 0.9 });
    const club = mesh(new THREE.CylinderGeometry(0.11, 0.04, 0.6, 12), wood, 0, 0.72, 0);
    club.rotation.z = 0.25;
    g.add(club);
    const knob = std(0x5e3d22, { roughness: 0.9 });
    for (let k = 0; k < 7; k++) {
      const a = k * 2.4, y = 0.78 + (k % 3) * 0.08;
      const c = mesh(new THREE.ConeGeometry(0.03, 0.08, 6), knob,
        Math.cos(a) * 0.09 - (y - 0.72) * 0.25, y, Math.sin(a) * 0.09);
      c.lookAt(c.position.clone().multiplyScalar(3));
      c.rotateX(Math.PI / 2);
      g.add(c);
    }
    // pele de leão (faixa) na cor do jogador
    const band = mesh(new THREE.TorusGeometry(0.07, 0.025, 8, 16), std(color), 0.03, 0.55, 0);
    band.rotation.x = Math.PI / 2;
    g.add(band);
    return g;
  },
  // Coruja de Atena
  atena(color) {
    const g = new THREE.Group();
    const body = std(color, { roughness: 0.8 });
    const b = mesh(new THREE.SphereGeometry(0.17, 20, 16), body, 0, 0.62, 0);
    b.scale.set(1, 1.25, 0.9);
    g.add(b);
    g.add(mesh(new THREE.SphereGeometry(0.14, 20, 16), body, 0, 0.86, 0));
    const white = std(0xffffff), black = std(0x111111), beak = std(0xf1c40f);
    for (const s of [-1, 1]) {
      g.add(mesh(new THREE.SphereGeometry(0.055, 12, 10), white, s * 0.06, 0.88, 0.1));
      g.add(mesh(new THREE.SphereGeometry(0.03, 10, 8), black, s * 0.06, 0.88, 0.145));
      const ear = mesh(new THREE.ConeGeometry(0.04, 0.1, 8), body, s * 0.09, 0.99, 0);
      ear.rotation.z = -s * 0.4;
      g.add(ear);
      const wing = mesh(new THREE.SphereGeometry(0.1, 12, 10), std(new THREE.Color(color).offsetHSL(0, 0, -0.1).getHex()), s * 0.14, 0.62, -0.01);
      wing.scale.set(0.45, 1.2, 0.9);
      g.add(wing);
    }
    const bk = mesh(new THREE.ConeGeometry(0.025, 0.07, 8), beak, 0, 0.84, 0.14);
    bk.rotation.x = Math.PI / 1.6;
    g.add(bk);
    return g;
  },
  // Escudo redondo (hoplon) espelhado
  perseu(color) {
    const g = new THREE.Group();
    const shield = mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.05, 32), std(color, { metalness: 0.6, roughness: 0.25 }), 0, 0.74, 0);
    shield.rotation.x = Math.PI / 2;
    g.add(shield);
    const rim = mesh(new THREE.TorusGeometry(0.27, 0.025, 8, 40), std(GOLD, { metalness: 0.8, roughness: 0.25 }), 0, 0.74, 0.0);
    g.add(rim);
    const mirror = mesh(new THREE.CircleGeometry(0.17, 32), std(0xe0e8f0, { metalness: 1, roughness: 0.05 }), 0, 0.74, 0.027);
    g.add(mirror);
    g.add(mesh(new THREE.SphereGeometry(0.05, 12, 10), std(GOLD, { metalness: 0.8, roughness: 0.25 }), 0, 0.74, 0.04));
    return g;
  },
  // Asas de cera e penas
  icaro(color) {
    const g = new THREE.Group();
    const feather = std(0xf7f1e3, { roughness: 0.8 });
    const wax = std(color, { roughness: 0.6 });
    for (const s of [-1, 1]) {
      const wing = new THREE.Group();
      wing.add(mesh(new THREE.BoxGeometry(0.34, 0.05, 0.05), wax, s * 0.17, 0, 0));
      for (let k = 0; k < 5; k++) {
        const len = 0.42 - k * 0.06;
        const f = mesh(new THREE.BoxGeometry(0.06, len, 0.02), k % 2 ? feather : wax, s * (0.06 + k * 0.065), -len / 2, 0);
        wing.add(f);
      }
      wing.position.set(0, 0.92, 0);
      wing.rotation.z = s * 0.35;
      wing.rotation.y = s * -0.3;
      g.add(wing);
    }
    g.add(mesh(new THREE.SphereGeometry(0.07, 12, 10), std(GOLD, { metalness: 0.7, roughness: 0.3 }), 0, 0.6, 0));
    return g;
  },
  // Arco de Ítaca com flecha
  odisseu(color) {
    const g = new THREE.Group();
    const bow = mesh(new THREE.TorusGeometry(0.3, 0.03, 8, 32, Math.PI * 0.85), std(color, { roughness: 0.5 }), -0.12, 0.76, 0);
    bow.rotation.z = -Math.PI * 0.425;
    g.add(bow);
    const ends = [];
    for (const a of [-Math.PI * 0.425, Math.PI * 0.425]) {
      ends.push(new THREE.Vector3(-0.12 + Math.cos(a) * 0.3, 0.76 + Math.sin(a) * 0.3, 0));
    }
    const string = new THREE.CylinderGeometry(0.006, 0.006, ends[0].distanceTo(ends[1]), 6);
    g.add(mesh(string, std(0xeeeeee), ends[0].x, 0.76, 0));
    const arrow = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6), std(0x8b5a2b), 0.0, 0.76, 0);
    arrow.rotation.z = Math.PI / 2;
    g.add(arrow);
    const tip = mesh(new THREE.ConeGeometry(0.035, 0.09, 8), std(0xb0b0b0, { metalness: 0.8, roughness: 0.3 }), 0.28, 0.76, 0);
    tip.rotation.z = -Math.PI / 2;
    g.add(tip);
    return g;
  },
};

export function makePiece(charId, color) {
  const root = new THREE.Group();
  root.add(pedestal(color));
  const top = builders[charId](color);
  root.add(top);
  root.userData.top = top;
  return root;
}

// Minotauro: corpo escuro, cabeça de touro, chifres, olhos vermelhos e labrys
export function makeMinotaur() {
  const root = new THREE.Group();
  const fur = std(0x1d1714, { roughness: 0.95 });
  const skin = std(0x2b211c, { roughness: 0.8 });
  const horn = std(0xe8dcc0, { roughness: 0.4 });
  const bronze = std(0x8c6a3f, { metalness: 0.8, roughness: 0.35 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xff2200, emissive: 0xff2200, emissiveIntensity: 3 });

  // pernas
  for (const s of [-1, 1]) {
    root.add(mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.8, 10), fur, s * 0.17, 0.4, 0));
    root.add(mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.1, 10), std(0x0a0a0a), s * 0.17, 0.05, 0.03));
  }
  // saiote de couro
  root.add(mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.3, 14), std(0x5a3b22, { roughness: 0.9 }), 0, 0.85, 0));
  // tronco musculado
  const torso = mesh(new THREE.SphereGeometry(0.38, 18, 14), skin, 0, 1.3, 0);
  torso.scale.set(1.15, 1.1, 0.75);
  root.add(torso);
  // braços
  for (const s of [-1, 1]) {
    const arm = mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.7, 10), skin, s * 0.5, 1.2, 0.05);
    arm.rotation.z = s * 0.25;
    root.add(arm);
    root.add(mesh(new THREE.SphereGeometry(0.11, 10, 8), skin, s * 0.6, 0.85, 0.1));
  }
  // cabeça de touro
  const head = new THREE.Group();
  head.position.set(0, 1.78, 0.08);
  const skull = mesh(new THREE.BoxGeometry(0.36, 0.34, 0.4), fur);
  head.add(skull);
  head.add(mesh(new THREE.BoxGeometry(0.3, 0.22, 0.2), skin, 0, -0.08, 0.26));
  head.add(mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 16), bronze, 0, -0.17, 0.33));
  // boca: dentes de cima e maxilar que abre (para devorar os heróis)
  const tooth = std(0xf2ead6, { roughness: 0.5 });
  const gum = new THREE.MeshStandardMaterial({ color: 0x5a0a0a, emissive: 0x300000, roughness: 0.7 });
  for (let k = 0; k < 5; k++) {
    const t = mesh(new THREE.ConeGeometry(0.022, 0.06, 6), tooth, -0.1 + k * 0.05, -0.21, 0.3);
    t.rotation.x = Math.PI;
    head.add(t);
  }
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.19, 0.16);
  jaw.add(mesh(new THREE.BoxGeometry(0.27, 0.06, 0.24), skin, 0, -0.03, 0.11));
  jaw.add(mesh(new THREE.BoxGeometry(0.22, 0.02, 0.2), gum, 0, 0.005, 0.1));
  for (let k = 0; k < 5; k++) jaw.add(mesh(new THREE.ConeGeometry(0.02, 0.055, 6), tooth, -0.1 + k * 0.05, 0.03, 0.17));
  head.add(jaw);
  head.userData.jaw = jaw;
  // garganta: escuridão vermelha que se vê com a boca aberta
  head.add(mesh(new THREE.BoxGeometry(0.22, 0.04, 0.12), gum, 0, -0.2, 0.14));
  for (const s of [-1, 1]) {
    head.add(mesh(new THREE.SphereGeometry(0.04, 10, 8), eyeMat, s * 0.11, 0.05, 0.2));
    const h = mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 16, Math.PI * 0.6), horn, s * 0.2, 0.15, 0);
    h.rotation.set(0, s > 0 ? 0 : Math.PI, 0.2);
    head.add(h);
    const ear = mesh(new THREE.ConeGeometry(0.05, 0.14, 8), fur, s * 0.22, 0.05, -0.05);
    ear.rotation.z = s * -1.3;
    head.add(ear);
  }
  root.add(head);
  root.userData.head = head;
  // labrys (machado de lâmina dupla)
  const axe = new THREE.Group();
  axe.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 8), std(0x4a3020), 0, 0, 0));
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, -0.08); bladeShape.quadraticCurveTo(0.3, -0.35, 0.38, -0.2);
  bladeShape.quadraticCurveTo(0.28, 0, 0.38, 0.2); bladeShape.quadraticCurveTo(0.3, 0.35, 0, 0.08);
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.02, bevelEnabled: false });
  for (const s of [-1, 1]) {
    const bl = mesh(bladeGeo, bronze, 0, 0.6, 0);
    bl.scale.x = s;
    axe.add(bl);
  }
  axe.position.set(0.62, 1.15, 0.2);
  axe.rotation.z = -0.15;
  root.add(axe);
  const glow = new THREE.PointLight(0xff3300, 1.5, 4, 2);
  glow.position.set(0, 1.8, 0.6);
  root.add(glow);
  return root;
}
