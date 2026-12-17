import * as THREE from 'three';
import {rig} from '../../oak-film/lib.js';
import {motes} from '../../oak-film/sets/common.js';
import {glow} from './glow.js';
import {oilLamp} from './study.js';

// "What is your share? What did you contribute?" ... "What you measure exists."
// A merchant's counter at evening: a brass balance whose pans slowly settle, a
// stack of coins, an open ledger where a tally grows stroke by stroke, a glass of
// tea still steaming, a small bottle of attar. Nobody at it.

function wood() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const x = cv.getContext('2d');
  x.fillStyle = '#5a3820';
  x.fillRect(0, 0, 256, 256);
  let s = 9;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) {
    x.strokeStyle = `rgba(${30 + r() * 40},${15 + r() * 20},5,${0.15 + r() * 0.2})`;
    x.lineWidth = 1 + r() * 2;
    const y = r() * 256;
    x.beginPath();
    x.moveTo(0, y);
    x.bezierCurveTo(80, y + (r() - 0.5) * 14, 170, y + (r() - 0.5) * 14, 256, y + (r() - 0.5) * 8);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export default function shop() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#120c08');
  scene.fog = new THREE.Fog('#120c08', 4, 11);
  const brass = new THREE.MeshStandardMaterial({color: '#b88a3a', metalness: 0.8, roughness: 0.3});
  // the counter
  const wt = wood();
  wt.repeat.set(2, 1);
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 1.0), new THREE.MeshStandardMaterial({map: wt, roughness: 0.55}));
  top.position.y = 0.9;
  scene.add(top);
  const front = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.88, 0.04), new THREE.MeshStandardMaterial({map: wt, roughness: 0.8, color: '#9a8070'}));
  front.position.set(0, 0.44, 0.48);
  scene.add(front);
  // back wall: shelves of jars and bolts of cloth in the dark
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), new THREE.MeshStandardMaterial({color: '#4a3424', roughness: 1}));
  wall.position.set(0, 2, -1.2);
  scene.add(wall);
  const shelfM = new THREE.MeshStandardMaterial({map: wt, roughness: 0.8});
  let s = 23;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (const y of [1.35, 1.85, 2.35]) {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 0.3), shelfM);
    sh.position.set(0, y, -1.05);
    scene.add(sh);
    for (let x = -1.5; x < 1.5; x += 0.18 + r() * 0.12) {
      const jar = r() > 0.4;
      const h = jar ? 0.18 + r() * 0.1 : 0.12;
      const m = jar
        ? new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, h, 12), new THREE.MeshStandardMaterial({color: ['#7a4a2a', '#3a5a5a', '#8a6a3a', '#5a3a4a'][Math.floor(r() * 4)], roughness: 0.4, metalness: 0.1}))
        : new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.26, 12).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({color: ['#8a2a22', '#2a4a6a', '#a07a2a'][Math.floor(r() * 3)], roughness: 1}));
      m.position.set(x, y + 0.02 + h / 2, -1.05);
      scene.add(m);
    }
  }

  // the balance: a post, a beam that tips, two pans on chains
  const bal = new THREE.Group();
  bal.position.set(-0.45, 0.93, -0.1);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.03, 20), brass);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.42, 10), brass);
  post.position.y = 0.22;
  const beam = new THREE.Group();
  beam.position.y = 0.43;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 8).rotateZ(Math.PI / 2), brass);
  const pointer = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.08, 6), brass);
  pointer.position.y = 0.05;
  beam.add(bar, pointer);
  bal.add(base, post, beam);
  const pans = [];
  for (const side of [-1, 1]) {
    const hang = new THREE.Group();
    const chainM = new THREE.LineBasicMaterial({color: '#c8a050'});
    for (const a of [0, 2.1, 4.2]) {
      const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(a) * 0.07, -0.26, Math.sin(a) * 0.07)]);
      hang.add(new THREE.Line(g, chainM));
    }
    const pan = new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 6, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), new THREE.MeshStandardMaterial({color: '#b88a3a', metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide}));
    pan.position.y = -0.2;
    hang.add(pan);
    bal.add(hang);
    pans.push([hang, side]);
  }
  // in one pan a few coins, in the other a single folded paper: a deed, a share
  const coinM = new THREE.MeshStandardMaterial({color: '#d4a84a', metalness: 0.9, roughness: 0.25});
  for (let i = 0; i < 5; i++) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.004, 16), coinM);
    c.position.set((i % 2) * 0.012 - 0.006, -0.262 + i * 0.0045, (i % 3) * 0.008 - 0.008);
    pans[0][0].add(c);
  }
  const paper = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.004, 0.05), new THREE.MeshStandardMaterial({color: '#efe4c8', roughness: 0.9}));
  paper.position.set(0, -0.262, 0);
  pans[1][0].add(paper);
  scene.add(bal);
  // a stack of coins on the counter
  for (let i = 0; i < 9; i++) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.005, 16), coinM);
    c.position.set(-0.05 + (i % 2) * 0.002, 0.935 + i * 0.0052, 0.12);
    scene.add(c);
  }

  // the ledger: two ruled pages; a tally grows on the right page
  const lcv = document.createElement('canvas');
  lcv.width = 512;
  lcv.height = 340;
  const lx = lcv.getContext('2d');
  const ltex = new THREE.CanvasTexture(lcv);
  ltex.colorSpace = THREE.SRGBColorSpace;
  const drawLedger = (n) => {
    lx.fillStyle = '#ece0c2';
    lx.fillRect(0, 0, 512, 340);
    lx.fillStyle = 'rgba(120,90,50,0.25)';
    lx.fillRect(254, 0, 4, 340);
    lx.strokeStyle = 'rgba(80,100,140,0.35)';
    lx.lineWidth = 1;
    for (let y = 40; y < 340; y += 24) {
      lx.beginPath();
      lx.moveTo(12, y);
      lx.lineTo(500, y);
      lx.stroke();
    }
    lx.strokeStyle = 'rgba(160,60,50,0.5)';
    for (const x of [60, 316]) {
      lx.beginPath();
      lx.moveTo(x, 20);
      lx.lineTo(x, 330);
      lx.stroke();
    }
    // left page: rows of figures already entered, faint
    lx.fillStyle = 'rgba(40,30,20,0.55)';
    lx.font = '15px serif';
    for (let i = 0; i < 11; i++) lx.fillText('·  ' + ['12', '7', '30', '4', '18', '25', '9', '14', '3', '21', '16'][i], 70, 58 + i * 24);
    // right page: tally marks in groups of five
    lx.strokeStyle = '#2a1c10';
    lx.lineWidth = 2.6;
    lx.lineCap = 'round';
    for (let k = 0; k < n; k++) {
      const g = Math.floor(k / 5), j = k % 5;
      const gx = 330 + (g % 5) * 34, gy = 46 + Math.floor(g / 5) * 48;
      lx.beginPath();
      if (j < 4) {
        lx.moveTo(gx + j * 6, gy);
        lx.lineTo(gx + j * 6 + 1, gy + 26);
      } else {
        lx.moveTo(gx - 4, gy + 20);
        lx.lineTo(gx + 24, gy + 4);
      }
      lx.stroke();
    }
    ltex.needsUpdate = true;
  };
  let lastN = -1;
  const ledger = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.33).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map: ltex, roughness: 0.9, color: '#8a7c64'}));
  ledger.position.set(0.35, 0.934, 0.05);
  ledger.rotation.y = -0.12;
  scene.add(ledger);
  const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.18, 8), new THREE.MeshStandardMaterial({color: '#6a4a2a', roughness: 0.6}));
  pen.rotation.set(0, 0.3, Math.PI / 2 - 0.15);
  scene.add(pen);

  // tea in a small glass on a saucer, steam rising; a bottle of attar
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.024, 0.085, 20, 1, true), new THREE.MeshStandardMaterial({color: '#f0e8dc', transparent: true, opacity: 0.35, roughness: 0.05, side: THREE.DoubleSide}));
  glass.position.set(0.72, 0.98, -0.18);
  const tea = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.023, 0.065, 20), new THREE.MeshStandardMaterial({color: '#8a3a12', transparent: true, opacity: 0.85, roughness: 0.1}));
  tea.position.set(0.72, 0.97, -0.18);
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.008, 24), brass);
  saucer.position.set(0.72, 0.937, -0.18);
  scene.add(glass, tea, saucer);
  const steam = motes(60, [0.69, 1.03, -0.21, 0.06, 0.22, 0.06], {size: 0.03, color: '#fff6ea', opacity: 0.08, seed: 3});
  scene.add(steam);
  const bottle = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.022, 0], [0.026, 0.02], [0.022, 0.045], [0.008, 0.055], [0.007, 0.075], [0, 0.08]].map(([a, b]) => new THREE.Vector2(a, b)), 20), new THREE.MeshStandardMaterial({color: '#7a2a5a', transparent: true, opacity: 0.75, roughness: 0.05, metalness: 0.2}));
  bottle.position.set(0.88, 0.933, 0.05);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.01, 10, 8), brass);
  cap.position.set(0.88, 1.015, 0.05);
  scene.add(bottle, cap);

  const lamp = oilLamp();
  lamp.position.set(0.05, 1.0, -0.35);
  scene.add(lamp);
  const warm = glow('#ffb060', 2.6, 0.2);
  warm.position.set(0.1, 1.2, -0.3);
  scene.add(warm);
  scene.add(new THREE.HemisphereLight('#6a5a50', '#1a1008', 0.55));
  const key = new THREE.PointLight('#ffc27a', 4, 5, 1.6);
  key.position.set(0.2, 1.6, 0.6);
  scene.add(key);
  const dust = motes(90, [-1.2, 0.9, -1, 2.4, 1.6, 1.6], {size: 0.008, color: '#ffe2b0', opacity: 0.35});
  scene.add(dust);

  const shots = {
    // the counter in lamplight, a slow push in
    desk: (u, d, cam) => {
      rig(cam, u, d, {pos: [[0.6, 1.55, 1.9], [0.35, 1.4, 1.45]], look: [[0, 0.98, -0.1], [-0.05, 0.98, -0.1]], fov: [40, 36], drift: 0.02});
      return {exp: 1.15};
    },
    // low at the balance: the pans swaying, settling
    scale: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-0.05, 1.1, 0.55], [-0.15, 1.07, 0.45]], look: [[-0.45, 1.12, -0.1], [-0.45, 1.1, -0.1]], fov: [36, 32], drift: 0.008});
      return {exp: 1.15};
    },
    // over the ledger: one more stroke, and one more
    ledger: (u, d, cam) => {
      rig(cam, u, d, {pos: [[0.42, 1.38, 0.38], [0.38, 1.3, 0.3]], look: [[0.36, 0.93, 0.04], [0.36, 0.93, 0.04]], fov: [36, 33], drift: 0.006});
      return {exp: 1.15};
    },
    // the tea glass, still steaming, and the attar beside it
    tea: (u, d, cam) => {
      rig(cam, u, d, {pos: [[1.05, 1.06, 0.35], [0.98, 1.04, 0.28]], look: [[0.76, 1.0, -0.12], [0.76, 1.0, -0.12]], fov: [32, 29], drift: 0.005});
      return {exp: 1.15};
    },
  };
  return {
    scene,
    shots,
    update(t, cam) {
      lamp.userData.update(t, cam);
      steam.userData.update(t * 6);
      dust.userData.update(t);
      // the balance swings and slowly settles, tipping toward the paper (the share)
      const tilt = 0.09 + 0.12 * Math.exp(-((t % 40) / 9)) * Math.cos((t % 40) * 1.6);
      beam.rotation.z = -tilt;
      for (const [h, side] of pans) {
        h.position.set(side * 0.25 * Math.cos(tilt), 0.43 + side * -0.25 * Math.sin(tilt), 0);
      }
      // a tally stroke every 1.6 s; the pen sits where the last stroke ends
      const n = Math.min(125, Math.floor(t / 1.6));
      if (n !== lastN) {
        drawLedger(n);
        lastN = n;
      }
      const g = Math.floor(n / 5), j = n % 5;
      const px = (330 + (g % 5) * 34 + j * 6) / 512 - 0.5, pz = (46 + Math.floor(g / 5) * 48 + 26) / 340 - 0.5;
      const lp = new THREE.Vector3(px * 0.5, 0, pz * 0.33).applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.12);
      pen.position.set(0.35 + lp.x + 0.07, 0.95, 0.05 + lp.z + 0.02);
    },
  };
}
