import * as THREE from 'three';
import {rig} from '../../oak-film/lib.js';
import {motes} from '../../oak-film/sets/common.js';
import {glow} from './glow.js';

// "Discipline begins with getting up in the morning and making your bed ... how you
// leave your shoes ... whether they are polished." A plain room at sunrise: a bed
// made tight, shoes paired and squared on a low rack by the door, one pair being
// polished to a shine, and on a small table by the window the keto breakfast:
// two boiled eggs, a few nuts, a glass of water. Nobody in it; the order speaks.

function plaster(base, seed) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const x = cv.getContext('2d');
  x.fillStyle = base;
  x.fillRect(0, 0, 256, 256);
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 2500; i++) {
    x.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(80,60,40,0.06)';
    x.fillRect(r() * 256, r() * 256, 1 + r() * 4, 1 + r() * 4);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function floorTex() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 512;
  const x = cv.getContext('2d');
  let s = 4;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  // square terrazzo tiles
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    x.fillStyle = ['#cbbba2', '#c4b398', '#d0c0a8'][(i + j) % 3];
    x.fillRect(i * 128, j * 128, 128, 128);
    for (let k = 0; k < 160; k++) {
      x.fillStyle = ['#8a7a64', '#e8dcc8', '#a8987e'][k % 3];
      x.fillRect(i * 128 + r() * 128, j * 128 + r() * 128, 1 + r() * 3, 1 + r() * 3);
    }
  }
  x.strokeStyle = 'rgba(90,70,50,0.5)';
  for (let k = 0; k <= 512; k += 128) {
    x.beginPath();
    x.moveTo(k, 0);
    x.lineTo(k, 512);
    x.moveTo(0, k);
    x.lineTo(512, k);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  return t;
}

/** One shoe: a sole, a rounded upper; `shine` makes it glossy leather. */
function shoe(color, gloss) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({color, roughness: gloss ? 0.18 : 0.6, metalness: gloss ? 0.15 : 0});
  const sole = new THREE.Mesh(new THREE.SphereGeometry(0.06, 18, 8), new THREE.MeshStandardMaterial({color: '#1a120c', roughness: 0.8}));
  sole.scale.set(0.82, 0.16, 2.45);
  sole.position.y = 0.008;
  const upper = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), m);
  upper.scale.set(0.74, 0.95, 2.3);
  upper.position.set(0, 0.01, 0.0);
  const heel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.042, 0.02, 14), new THREE.MeshStandardMaterial({color: '#1a120c', roughness: 0.8}));
  heel.position.set(0, 0.006, -0.1);
  const open = new THREE.Mesh(new THREE.CircleGeometry(0.03, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#0e0806'}));
  open.scale.set(1, 1, 1.6);
  open.position.set(0, 0.066, -0.055);
  g.add(sole, upper, heel, open);
  return g;
}

export default function room() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#2a2018');
  const W = 5.2, D = 4.6, Hh = 3;
  const wallT = plaster('#e2d2b8', 3);
  wallT.repeat.set(3, 2);
  const wallM = new THREE.MeshStandardMaterial({map: wallT, roughness: 1});
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map: floorTex(), roughness: 0.55}));
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), wallM);
  ceil.position.y = Hh;
  scene.add(floor, ceil);
  const wall = (w, rotY, x, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, Hh), wallM);
    m.rotation.y = rotY;
    m.position.set(x, Hh / 2, z);
    scene.add(m);
    return m;
  };
  wall(W, 0, 0, -D / 2); // back wall (the bed's head)
  wall(D, -Math.PI / 2, W / 2, 0); // right wall
  wall(W, Math.PI, 0, D / 2); // front
  // left wall with a window: built from four pieces around the opening
  const wx = -W / 2, wz0 = -0.9, wz1 = 0.5, wy0 = 1.0, wy1 = 2.3;
  const lw = (z0, z1, y0, y1) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(z1 - z0, y1 - y0), wallM);
    m.rotation.y = Math.PI / 2;
    m.position.set(wx, (y0 + y1) / 2, (z0 + z1) / 2);
    scene.add(m);
  };
  lw(-D / 2, wz0, 0, Hh);
  lw(wz1, D / 2, 0, Hh);
  lw(wz0, wz1, 0, wy0);
  lw(wz0, wz1, wy1, Hh);
  // the morning outside: a bright pale sky card and a soft glow
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.MeshBasicMaterial({color: '#fff1d8'}));
  sky.rotation.y = Math.PI / 2;
  sky.position.set(wx - 1.2, 1.6, -0.2);
  scene.add(sky);
  const frameM = new THREE.MeshStandardMaterial({color: '#6a4a30', roughness: 0.7});
  for (const [y, h] of [[wy0, 0.06], [wy1, 0.06], [(wy0 + wy1) / 2, 0.035]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, h, wz1 - wz0), frameM);
    b.position.set(wx, y, (wz0 + wz1) / 2);
    scene.add(b);
  }
  const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, wy1 - wy0, 0.035), frameM);
  mullion.position.set(wx, (wy0 + wy1) / 2, (wz0 + wz1) / 2);
  scene.add(mullion);
  // sunlight through the window, low and warm
  const sun = new THREE.DirectionalLight('#ffd9a0', 2.6);
  sun.position.set(wx - 3, 2.6, -0.6);
  sun.target.position.set(0.6, 0, 0.2);
  sun.castShadow = false;
  scene.add(sun, sun.target, new THREE.HemisphereLight('#f0e6d8', '#6a5440', 0.85));
  const fill = new THREE.PointLight('#ffe4c0', 1.2, 8, 1.5);
  fill.position.set(0.5, 2.4, 0.8);
  scene.add(fill);
  // a pool of sunlight on the floor through the window
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#ffcf88', transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending}));
  pool.position.set(-1.2, 0.003, -0.15);
  scene.add(pool);

  // the bed, made tight: frame, mattress, a smooth blanket with a folded-back sheet
  const bed = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({color: '#7a5434', roughness: 0.6});
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.3, 2.1), wood);
  frame.position.y = 0.2;
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.0, 0.08), wood);
  head.position.set(0, 0.5, -1.06);
  const mat = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.18, 2.02), new THREE.MeshStandardMaterial({color: '#f4efe6', roughness: 0.95}));
  mat.position.y = 0.44;
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 1.5), new THREE.MeshStandardMaterial({color: '#5a6a7e', roughness: 0.95}));
  blanket.position.set(0, 0.55, 0.27);
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.055, 0.22), new THREE.MeshStandardMaterial({color: '#f6f2ea', roughness: 0.95}));
  sheet.position.set(0, 0.552, -0.5);
  const pillowM = new THREE.MeshStandardMaterial({color: '#f8f4ec', roughness: 1});
  for (const x of [-0.36, 0.36]) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 10), pillowM);
    p.scale.set(1, 0.22, 0.55);
    p.position.set(x, 0.6, -0.78);
    bed.add(p);
  }
  bed.add(frame, head, mat, blanket, sheet);
  bed.position.set(0.9, 0, -1.2);
  scene.add(bed);
  // a prayer mat rolled neatly at the foot of the bed
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.62, 14).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({color: '#8a2a24', roughness: 0.9}));
  rug.position.set(0.9, 0.07, 0.15);
  scene.add(rug);

  // the low shoe rack by the door (front-right), pairs squared to its edge
  const rack = new THREE.Group();
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.03, 0.34), wood);
  shelf.position.y = 0.22;
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.03, 0.34), wood);
  base.position.y = 0.02;
  rack.add(shelf, base);
  for (const sx of [-0.635, 0.635]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.34), wood);
    leg.position.set(sx, 0.12, 0);
    rack.add(leg);
  }
  const pairs = [['#3a2418', true, 0.23], ['#5a3a24', false, 0.23], ['#1c1c1e', true, 0.035], ['#6a5a48', false, 0.035]];
  const xs = [-0.38, 0.22, -0.38, 0.22];
  pairs.forEach(([c, gl, y], i) => {
    for (const dx of [-0.065, 0.065]) {
      const s = shoe(c, gl);
      s.position.set(xs[i] + dx, y + 0.0, 0.02);
      rack.add(s);
    }
  });
  rack.position.set(1.7, 0, 1.95);
  rack.rotation.y = Math.PI;
  scene.add(rack);
  // the pair being polished, on a cloth on the floor: a highlight sweeps along it
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.45).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: '#d8cfc0', roughness: 1}));
  cloth.position.set(-0.6, 0.004, 1.4);
  cloth.rotation.y = 0.2;
  scene.add(cloth);
  const shiny = [];
  for (const dx of [-0.08, 0.08]) {
    const s = shoe('#160e0a', true);
    s.position.set(-0.6 + dx, 0.006, 1.4);
    s.rotation.y = 0.2 + Math.PI;
    scene.add(s);
    shiny.push(s);
  }
  const tin = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.025, 20), new THREE.MeshStandardMaterial({color: '#b88a3a', metalness: 0.8, roughness: 0.3}));
  tin.position.set(-0.32, 0.017, 1.5);
  scene.add(tin);
  const glint = glow('#fff6e0', 0.14, 0.0);
  scene.add(glint);

  // the small table by the window: two boiled eggs, nuts, a glass of water
  const tbl = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.035, 28), wood);
  top.position.y = 0.72;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.7, 10), wood);
  stem.position.y = 0.36;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.03, 20), wood);
  foot.position.y = 0.015;
  tbl.add(top, stem, foot);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.015, 28), new THREE.MeshStandardMaterial({color: '#f4f0e8', roughness: 0.4}));
  plate.position.set(-0.06, 0.745, 0.05);
  tbl.add(plate);
  const eggM = new THREE.MeshStandardMaterial({color: '#f6efe2', roughness: 0.45});
  for (const [x, z, r] of [[-0.1, 0.02, 0.3], [-0.02, 0.08, -0.5]]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 12), eggM);
    e.scale.set(1, 0.8, 1.3);
    e.rotation.y = r;
    e.position.set(x, 0.775, z);
    tbl.add(e);
  }
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({color: '#7a5a3a', roughness: 0.6, side: THREE.DoubleSide}));
  bowl.position.set(0.14, 0.8, -0.05);
  tbl.add(bowl);
  const nutM = new THREE.MeshStandardMaterial({color: '#a8743e', roughness: 0.7});
  for (let i = 0; i < 9; i++) {
    const n = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), nutM);
    n.scale.set(1.4, 0.8, 1);
    n.position.set(0.14 + Math.cos(i * 2.4) * 0.03 * (i % 3) * 0.5, 0.79 + (i % 3) * 0.006, -0.05 + Math.sin(i * 2.4) * 0.03 * (i % 3) * 0.5);
    n.rotation.y = i;
    tbl.add(n);
  }
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.11, 20, 1, true), new THREE.MeshStandardMaterial({color: '#dfeef4', transparent: true, opacity: 0.35, roughness: 0.05, side: THREE.DoubleSide}));
  glass.position.set(0.12, 0.792, -0.19);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.027, 0.08, 20), new THREE.MeshStandardMaterial({color: '#bcd8e2', transparent: true, opacity: 0.45, roughness: 0.1}));
  water.position.set(0.12, 0.778, -0.19);
  tbl.add(glass, water);
  tbl.position.set(-1.9, 0, 0.9);
  scene.add(tbl);
  // a straight-backed chair pushed in square to the table
  const chair = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.42), wood);
  seat.position.y = 0.46;
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.03), wood);
  back.position.set(0, 0.72, 0.2);
  chair.add(seat, back);
  for (const [x, z] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.46, 0.035), wood);
    l.position.set(x, 0.23, z);
    chair.add(l);
  }
  chair.position.set(-1.9, 0, 1.38);
  scene.add(chair);
  const dust = motes(140, [-2.5, 0.3, -1.6, 2.2, 2.2, 2.6], {size: 0.012, color: '#fff0d0', opacity: 0.45});
  scene.add(dust);

  const shots = {
    // from the door: the whole room in the first light, the bed made, nothing out of place
    wide: (u, d, cam) => {
      rig(cam, u, d, {pos: [[1.9, 1.65, 2.1], [1.6, 1.55, 1.9]], look: [[-0.2, 0.7, -0.9], [-0.4, 0.7, -1.0]], fov: [50, 46], drift: 0.03});
      return {exp: 1.0};
    },
    // low along the made bed: the tight blanket, the turned-down sheet
    bed: (u, d, cam) => {
      rig(cam, u, d, {pos: [[2.0, 0.75, 0.3], [1.75, 0.7, -0.1]], look: [[0.5, 0.5, -1.6], [0.4, 0.5, -1.7]], fov: [40, 36], drift: 0.02});
      return {exp: 1.0};
    },
    // the shoe rack: pairs squared to the edge
    shoes: (u, d, cam) => {
      rig(cam, u, d, {pos: [[1.3, 0.55, 1.1], [1.55, 0.5, 1.2]], look: [[1.7, 0.15, 1.95], [1.75, 0.14, 1.95]], fov: [38, 34], drift: 0.01});
      return {exp: 1.05};
    },
    // close on the polished pair: the shine runs along the leather
    shine: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-0.2, 0.32, 1.05], [-0.28, 0.26, 1.1]], look: [[-0.6, 0.04, 1.42], [-0.6, 0.04, 1.42]], fov: [32, 28], drift: 0.005});
      return {exp: 1.0};
    },
    // the table in the window light: two eggs, a few nuts, a glass of water
    table: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-1.35, 1.15, 1.55], [-1.45, 1.05, 1.4]], look: [[-1.9, 0.76, 0.88], [-1.9, 0.76, 0.88]], fov: [34, 30], drift: 0.01});
      return {exp: 1.0};
    },
  };
  return {
    scene,
    shots,
    update(t, cam, shot, u) {
      dust.userData.update(t);
      // the glint slides heel to toe along the right shoe, over and over
      const k = (t * 0.35) % 1;
      const s = shiny[1];
      glint.position.set(s.position.x - Math.sin(0.2) * (k - 0.5) * 0.22, 0.068, s.position.z - Math.cos(0.2) * (k - 0.5) * 0.22);
      glint.material.opacity = shot === 'shine' ? 0.8 * Math.sin(k * Math.PI) : 0;
    },
  };
}
