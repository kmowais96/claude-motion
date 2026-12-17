import * as THREE from 'three';
import {rig} from '../../oak-film/lib.js';
import {motes} from '../../oak-film/sets/common.js';
import {glow} from './glow.js';

// "Quality comes from consistency ... expertise is repeatability." A potter's
// workshop in the late afternoon: the wheel turning, a bowl rising from the clay
// on it, and along the shelves bowl after bowl after bowl, every one the same.
// Nobody at the wheel: the work speaks.

const PROFILE = [[0, 0], [0.06, 0], [0.075, 0.012], [0.1, 0.05], [0.12, 0.09], [0.125, 0.1], [0.118, 0.1], [0.11, 0.088], [0.09, 0.05], [0.062, 0.018], [0, 0.016]];

/** The bowl's profile at stage k: a squat lump of clay (0) pulled up into the bowl (1). */
function bowlGeo(k) {
  const lump = [[0, 0], [0.1, 0], [0.11, 0.03], [0.09, 0.06], [0.05, 0.075], [0, 0.078]];
  const pts = PROFILE.map(([x, y], i) => {
    const j = Math.min(lump.length - 1, Math.round((i / (PROFILE.length - 1)) * (lump.length - 1)));
    return new THREE.Vector2(lump[j][0] + (x - lump[j][0]) * k, lump[j][1] + (y - lump[j][1]) * k);
  });
  return new THREE.LatheGeometry(pts, 40);
}

function plaster() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const x = cv.getContext('2d');
  x.fillStyle = '#b89a78';
  x.fillRect(0, 0, 256, 256);
  let s = 11;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 2600; i++) {
    x.fillStyle = r() > 0.5 ? 'rgba(255,240,210,0.06)' : 'rgba(70,45,25,0.08)';
    x.fillRect(r() * 256, r() * 256, 1 + r() * 5, 1 + r() * 4);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 2);
  return t;
}

export default function potter() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#2a1c12');
  const wallM = new THREE.MeshStandardMaterial({map: plaster(), roughness: 1});
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: '#6a5038', roughness: 1}));
  scene.add(floor);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(10, 4), wallM);
  back.position.set(0, 2, -1.6);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), wallM);
  side.rotation.y = Math.PI / 2;
  side.position.set(-2.6, 2, 0.5);
  scene.add(back, side);
  // a window high on the side wall: a shaft of late sun across the room
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), new THREE.MeshBasicMaterial({color: '#ffe8c0'}));
  win.rotation.y = Math.PI / 2;
  win.position.set(-2.59, 2.3, -0.2);
  scene.add(win);

  const wood = new THREE.MeshStandardMaterial({color: '#6a4a30', roughness: 0.9});
  const clayWet = new THREE.MeshStandardMaterial({color: '#9a5a3a', roughness: 0.35, metalness: 0.05});
  const glazes = ['#4f8a86', '#447e80', '#5a9290'].map((c) => new THREE.MeshStandardMaterial({color: c, roughness: 0.25, metalness: 0.1}));
  // the wheel: a stand, a heavy head, and on it the clay
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.55, 24), wood);
  stand.position.set(0, 0.275, 0);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 40), new THREE.MeshStandardMaterial({color: '#8a7a6a', roughness: 0.6, metalness: 0.3}));
  head.position.set(0, 0.57, 0);
  const tick = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.006, 0.1), new THREE.MeshStandardMaterial({color: '#5a4a3a'}));
  tick.position.set(0.15, 0.022, 0);
  head.add(tick); // so the turning reads
  scene.add(stand, head);
  const bowl = new THREE.Mesh(bowlGeo(0), clayWet);
  bowl.position.set(0, 0.59, 0);
  scene.add(bowl);
  const stages = Array.from({length: 25}, (_, i) => bowlGeo(i / 24));
  // a tub of water and a sponge, a bench
  const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.1, 20), new THREE.MeshStandardMaterial({color: '#7a5a3a', roughness: 0.8}));
  tub.position.set(0.38, 0.6, 0.05);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.3), wood);
  bench.position.set(0.4, 0.52, 0.05);
  scene.add(tub, bench);

  // the shelves along the back wall: rows of identical finished bowls
  const bowls = [];
  for (let row = 0; row < 3; row++) {
    const y = 0.75 + row * 0.5;
    const sh = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.04, 0.32), wood);
    sh.position.set(0.3, y, -1.4);
    scene.add(sh);
    for (let i = 0; i < 15; i++) {
      const b = new THREE.Mesh(stages[24], glazes[(row + i) % 3]);
      b.position.set(-1.65 + i * 0.28, y + 0.02, -1.4);
      b.scale.setScalar(0.95);
      scene.add(b);
      bowls.push(b);
    }
  }
  // leather-hard bowls drying on a board, also identical, upside down
  for (let i = 0; i < 7; i++) {
    const b = new THREE.Mesh(stages[24], new THREE.MeshStandardMaterial({color: '#b08a6a', roughness: 0.9}));
    b.rotation.x = Math.PI;
    b.position.set(0.9 + i * 0.27, 0.66 + 0.1, 0.55);
    scene.add(b);
  }
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.03, 0.3), wood);
  board.position.set(1.72, 0.64, 0.55);
  const legs = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.62, 0.25), new THREE.MeshStandardMaterial({color: '#4a3424', roughness: 1}));
  legs.position.set(1.72, 0.31, 0.55);
  scene.add(board, legs);

  scene.add(new THREE.HemisphereLight('#f0dcc0', '#3a2a1a', 0.7));
  const sun = new THREE.DirectionalLight('#ffd9a0', 2.2);
  sun.position.set(-4, 3.2, -0.4);
  sun.target.position.set(0.3, 0.5, -0.4);
  scene.add(sun, sun.target);
  const fill = new THREE.PointLight('#ffcf98', 1.4, 6, 1.5);
  fill.position.set(0.8, 1.8, 1.4);
  scene.add(fill);
  const shelfLight = new THREE.PointLight('#ffd8a8', 1.6, 5, 1.5);
  shelfLight.position.set(0.3, 2.0, -0.5);
  scene.add(shelfLight);
  const halo = glow('#ffe0b0', 0.7, 0.18);
  halo.position.copy(win.position).add(new THREE.Vector3(0.05, 0, 0));
  scene.add(halo);
  const dust = motes(140, [-2.4, 0.3, -1.4, 3.4, 2.4, 2.6], {size: 0.01, color: '#ffeccc', opacity: 0.4});
  scene.add(dust);

  const shots = {
    // the workshop: the wheel turning in the sun, the shelves of bowls behind
    room: (u, d, cam) => {
      rig(cam, u, d, {pos: [[1.6, 1.5, 2.4], [1.2, 1.35, 2.0]], look: [[-0.1, 0.8, -0.6], [-0.2, 0.8, -0.7]], fov: [44, 40], drift: 0.02});
      return {exp: 1.0};
    },
    // close and low on the wheel: the clay rising into a bowl as it turns
    wheel: (u, d, cam) => {
      rig(cam, u, d, {pos: [[0.45, 0.78, 0.5], [0.38, 0.74, 0.42]], look: [[0, 0.62, 0], [0, 0.62, 0]], fov: [34, 30], drift: 0.004});
      return {exp: 1.0};
    },
    // along the shelf: bowl after bowl, every one the same
    shelf: (u, d, cam) => {
      rig(cam, u, d, {pos: [[2.3, 1.45, -0.35], [2.0, 1.4, -0.4]], look: [[-1.2, 1.15, -1.4], [-1.4, 1.17, -1.4]], fov: [36, 34], drift: 0.01});
      return {exp: 1.0};
    },
    // the drying board, a row of identical forms
    board: (u, d, cam) => {
      rig(cam, u, d, {pos: [[0.6, 1.0, 1.35], [0.75, 0.95, 1.25]], look: [[2.0, 0.72, 0.55], [2.1, 0.72, 0.55]], fov: [36, 33], drift: 0.006});
      return {exp: 1.0};
    },
  };
  let stage = -1;
  return {
    scene,
    shots,
    update(t) {
      dust.userData.update(t);
      head.rotation.y = -t * 6;
      bowl.rotation.y = -t * 6;
      // a bowl is pulled up over 9 s, holds for 3, and the next lump is set down
      const k = Math.min(1, (t % 12) / 9);
      const s = Math.round(k * 24);
      if (s !== stage) {
        bowl.geometry = stages[s];
        stage = s;
      }
    },
  };
}
