import * as THREE from 'three';
import {makePerson, makeSky, rig} from '../../oak-film/lib.js';
import {groundMat, lights, motes} from '../../oak-film/sets/common.js';

// A small stone masjid of our own design: dome on a drum, one minaret, an arched
// door, a courtyard; inside, a prayer hall of arches, carpet rows, hanging lamps,
// a lit mihrab and one worshipper seen only from behind.

/** Ashlar: courses of cut stone blocks with thin mortar joints, each block a slightly different tone. */
export function stoneTex(c1, c2, seed, rx, ry) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const x = cv.getContext('2d');
  let r0 = seed * 7919;
  const r = () => ((r0 = (r0 * 16807) % 2147483647) / 2147483647);
  const A = new THREE.Color(c1), B = new THREE.Color(c2), C = new THREE.Color();
  x.fillStyle = '#' + A.clone().multiplyScalar(0.8).getHexString();
  x.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const off = row % 2 ? 0 : 24;
    for (let col = -1; col < 6; col++) {
      C.copy(A).lerp(B, 0.35 + r() * 0.65);
      x.fillStyle = '#' + C.getHexString();
      x.fillRect(off + col * 48 + 1.5, row * 32 + 1.5, 45, 29);
      x.globalAlpha = 0.08;
      for (let k = 0; k < 6; k++) {
        x.fillStyle = r() > 0.5 ? '#ffffff' : '#000000';
        x.fillRect(off + col * 48 + r() * 40, row * 32 + r() * 26, 2 + r() * 6, 1 + r() * 3);
      }
      x.globalAlpha = 1;
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  return t;
}

/** A pointed-arch outline shape (width w, spring height h, total height H). */
export function archShape(w, h, H) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(-w / 2, h);
  s.quadraticCurveTo(-w / 2, h + (H - h) * 0.75, 0, H);
  s.quadraticCurveTo(w / 2, h + (H - h) * 0.75, w / 2, h);
  s.lineTo(w / 2, 0);
  s.closePath();
  return s;
}

/** Lamp: a glowing glass bulb on a chain. */
function lamp(len, glow = '#ffc46a') {
  const g = new THREE.Group();
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, len, 4), new THREE.MeshBasicMaterial({color: '#2a1d10'}));
  chain.position.y = len / 2;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshBasicMaterial({color: glow}));
  bulb.scale.y = 1.25;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.18, 12), new THREE.MeshStandardMaterial({color: '#6b4a22', metalness: 0.6, roughness: 0.4}));
  cap.position.y = 0.3;
  g.add(chain, bulb, cap);
  return g;
}

/** A worshipper from behind. pose: 'stand' | 'sit' | 'dua' (sitting, hands raised). */
export function worshipper({thobe = '#ece6da', cap = '#f1ece2', pose = 'sit'} = {}) {
  const p = makePerson({coat: thobe, trousers: thobe, hair: '#6e5040', skin: '#8a6448'});
  const {legL, legR, armL, armR, torso, head} = p.userData.limbs;
  // a white kufi on the back of the head
  const kufi = new THREE.Mesh(new THREE.SphereGeometry(0.124, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({color: cap, roughness: 0.9}));
  kufi.position.y = 0.012;
  head.add(kufi);
  // a long garment: a cone from the waist down
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 0.9, 16, 1, true), new THREE.MeshStandardMaterial({color: thobe, roughness: 0.95, side: THREE.DoubleSide}));
  robe.position.y = 0.5;
  p.add(robe);
  const set = (pz) => {
    if (pz === 'stand') {
      robe.visible = true;
      armL.rotation.set(-0.9, 0, 0.55);
      armR.rotation.set(-0.9, 0, -0.55);
      return;
    }
    // sitting on the heels: everything above the hips drops, legs fold under
    robe.visible = true;
    robe.scale.set(1.3, 0.42, 1.5);
    robe.position.set(0, 0.17, 0.08);
    legL.visible = legR.visible = false;
    for (const o of [torso, head, armL, armR]) o.position.y -= 0.6;
    p.children.find((c) => c.geometry?.type === 'CylinderGeometry' && c !== robe).position.y -= 0.6; // neck
    if (pz === 'dua') {
      armL.rotation.set(-1.9, 0, 0.32);
      armR.rotation.set(-1.9, 0, -0.32);
    } else {
      armL.rotation.set(-0.4, 0, -0.08);
      armR.rotation.set(-0.4, 0, 0.08);
      armL.position.x = -0.23;
      armR.position.x = 0.23;
    }
  };
  set(pose);
  p.userData.setPose = set;
  return p;
}

/** A figure in congregational prayer, from behind; pose k: 0 standing (qiyam) … 1 bowing (ruku). */
export function prayer({thobe = '#ece6da', cap = '#f1ece2'} = {}) {
  const M = (c) => new THREE.MeshStandardMaterial({color: c, roughness: 0.92});
  const g = new THREE.Group();
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.29, 0.96, 14), M(thobe));
  robe.position.y = 0.48;
  const upper = new THREE.Group();
  upper.position.y = 0.94;
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.36, 4, 10), M(thobe));
  torso.position.y = 0.3;
  torso.scale.set(1.08, 1, 0.74);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), M('#6e5040'));
  head.position.y = 0.7;
  head.scale.set(1, 1.12, 1.05);
  const kufi = new THREE.Mesh(new THREE.SphereGeometry(0.124, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), M(cap));
  kufi.position.y = -0.004;
  head.add(kufi);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.1, 8), M('#8a6448'));
  neck.position.y = 0.58;
  upper.add(torso, head, neck);
  const arm = (x) => {
    const a = new THREE.Group();
    a.position.set(x, 0.5, 0);
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.46, 3, 8), M(thobe));
    m.position.y = -0.28;
    a.add(m);
    upper.add(a);
    return a;
  };
  const aL = arm(-0.25), aR = arm(0.25);
  g.add(robe, upper);
  g.userData.pose = (k) => {
    upper.rotation.x = 1.3 * k;
    // qiyam: hands folded over the chest; ruku: hands down on the knees
    aL.rotation.set(-0.95 * (1 - k) - 1.15 * k, 0, 0.55 * (1 - k) + 0.05 * k);
    aR.rotation.set(-0.95 * (1 - k) - 1.15 * k, 0, -0.55 * (1 - k) - 0.05 * k);
  };
  g.userData.pose(0);
  return g;
}

export default function masjid({jamaah = false} = {}) {
  const scene = new THREE.Scene();
  // ---------- exterior (around the origin, door faces -z toward the camera) ----------
  const ext = new THREE.Group();
  const sky = makeSky({top: '#1a2340', horizon: '#e39a62', sun: [-0.2, 0.02, -1], sunColor: '#ffb070', glow: 0.8, clouds: 0.35, cloudColor: '#6c5a66', stars: 0.25, ground: '#2a2018'});
  scene.add(sky.mesh);
  const stone = new THREE.MeshStandardMaterial({map: stoneTex('#b9ab95', '#e8dcc6', 3, 6, 3), roughness: 0.95});
  const hall = new THREE.Mesh(new THREE.BoxGeometry(22, 9, 18), stone);
  hall.position.set(0, 4.5, 9);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, 2.4, 40), stone);
  drum.position.set(0, 10.2, 9);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5.4, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({color: '#c9d6cf', roughness: 0.6, metalness: 0.1}));
  dome.position.set(0, 11.4, 9);
  dome.scale.y = 1.15;
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.6, 8), new THREE.MeshStandardMaterial({color: '#c9a04a', metalness: 0.8, roughness: 0.3}));
  finial.position.set(0, 18.4, 9);
  ext.add(hall, drum, dome, finial);
  // minaret
  const mn = new THREE.Group();
  const tiers = [[1.6, 1.8, 14, 7], [1.35, 1.5, 8, 18.2], [1.1, 1.2, 5, 25]];
  for (const [r1, r2, h, y] of tiers) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 16), stone);
    c.position.y = y;
    mn.add(c);
  }
  for (const y of [14.2, 22.4]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.7, 0.5, 16), stone);
    b.position.y = y;
    mn.add(b);
  }
  const mcap = new THREE.Mesh(new THREE.ConeGeometry(1.25, 3.2, 16), dome.material);
  mcap.position.y = 29.1;
  mn.add(mcap);
  mn.position.set(13.5, 0, 16);
  ext.add(mn);
  // door and windows: warm light from inside
  const warm = new THREE.MeshBasicMaterial({color: '#ffc27a'});
  const door = new THREE.Mesh(new THREE.ShapeGeometry(archShape(3, 3.6, 5.6)), warm);
  door.position.set(0, 0, -0.02);
  door.rotation.y = Math.PI;
  ext.add(door);
  for (const x of [-7.5, -4.5, 4.5, 7.5]) {
    const w = new THREE.Mesh(new THREE.ShapeGeometry(archShape(1.3, 1.8, 2.9)), warm);
    w.position.set(x, 4.2, -0.02);
    w.rotation.y = Math.PI;
    ext.add(w);
  }
  // courtyard
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), groundMat({c1: '#a88f6c', c2: '#c4ab84', c3: '#8a7a5c', scale: 0.12, fog: '#b48a78', fogD: 0.004}));
  ext.add(yard);
  const glowL = new THREE.PointLight('#ffb766', 30, 25, 2);
  glowL.position.set(0, 3, -2.5);
  ext.add(glowL);
  // parapet and a darker plinth
  for (let x = -10.5; x <= 10.5; x += 1.5) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.7, 0.8), stone);
    m.position.set(x, 9.35, 0.4);
    ext.add(m);
  }
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(22.6, 0.8, 18.6), new THREE.MeshStandardMaterial({color: '#9a856a', roughness: 1}));
  plinth.position.set(0, 0.4, 9);
  ext.add(plinth);
  // two lamp posts flanking the path
  for (const x of [-4.5, 4.5]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3, 8), new THREE.MeshStandardMaterial({color: '#2a2420'}));
    post.position.set(x, 1.5, -9);
    const glass = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), warm);
    glass.position.set(x, 3.1, -9);
    const pl = new THREE.PointLight('#ffb766', 6, 10, 2);
    pl.position.set(x, 3.0, -9);
    ext.add(post, glass, pl);
  }
  scene.add(ext);

  // ---------- interior (far away at x = 500, facing +z toward the mihrab) ----------
  const int = new THREE.Group();
  int.position.set(500, 0, 0);
  const W = 24, D = 30, H = 9;
  const wallM = new THREE.MeshStandardMaterial({map: stoneTex('#e2d3ba', '#f2e8d6', 7, 12, 5), roughness: 0.95, side: THREE.BackSide});
  const room = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), wallM);
  room.position.set(0, H / 2, D / 2 - 4);
  int.add(room);
  // carpet: prayer rows (stripes across x) drawn on a canvas
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 256;
  const cx = cv.getContext('2d');
  for (let r = 0; r < 8; r++) {
    cx.fillStyle = '#7a1f24';
    cx.fillRect(0, r * 32, 64, 32);
    cx.fillStyle = '#9a2c2c';
    cx.fillRect(0, r * 32 + 4, 64, 22);
    cx.fillStyle = '#c99a52';
    cx.fillRect(0, r * 32 + 28, 64, 2);
    // a simple arch motif at the head of each row
    cx.fillStyle = '#6a1a20';
    cx.beginPath();
    cx.ellipse(32, r * 32 + 8, 14, 6, 0, Math.PI, 0);
    cx.fill();
  }
  const ct = new THREE.CanvasTexture(cv);
  ct.colorSpace = THREE.SRGBColorSpace;
  ct.wrapS = ct.wrapT = THREE.RepeatWrapping;
  ct.repeat.set(W / 1.2, D / 9.6);
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.2, D - 0.2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map: ct, roughness: 1}));
  carpet.position.set(0, 0.01, D / 2 - 4);
  int.add(carpet);
  // arcades: rows of columns with pointed arches between them
  const colM = new THREE.MeshStandardMaterial({color: '#f0e4cf', roughness: 0.9});
  const archM = new THREE.MeshStandardMaterial({map: stoneTex('#e0cfb2', '#f3e8d4', 11, 0.4, 0.8), roughness: 0.9});
  for (const z of [2, 9, 16]) {
    for (const x of [-6.75, -2.25, 2.25, 6.75]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 3.9, 14), colM);
      c.position.set(x, 1.95, z);
      int.add(c);
    }
    // a wall pierced by arches; the piers between them carry the columns
    const s2 = new THREE.Shape();
    s2.moveTo(-12, -0.5);
    s2.lineTo(12, -0.5);
    s2.lineTo(12, H);
    s2.lineTo(-12, H);
    s2.closePath();
    for (const x of [-9, -4.5, 0, 4.5, 9]) {
      const a2 = archShape(3.9, 3.9, 6.6);
      const pts = a2.getPoints(16).map((p) => new THREE.Vector2(p.x + x, p.y));
      pts.pop();
      s2.holes.push(new THREE.Path(pts));
    }
    const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(s2, {depth: 0.6, bevelEnabled: false, curveSegments: 16}), archM);
    wall.position.z = z - 0.3;
    int.add(wall);
  }
  // mihrab: a lit niche in the far wall
  const mcv = document.createElement('canvas');
  mcv.width = 128;
  mcv.height = 256;
  const mx = mcv.getContext('2d');
  const mg = mx.createLinearGradient(0, 256, 0, 0);
  mg.addColorStop(0, '#e9b56a');
  mg.addColorStop(0.6, '#c98a48');
  mg.addColorStop(1, '#7a4a2a');
  mx.fillStyle = mg;
  mx.fillRect(0, 0, 128, 256);
  mx.strokeStyle = 'rgba(255,230,180,0.35)';
  mx.lineWidth = 2;
  for (let yy = 0; yy < 256; yy += 32) for (let xx = 0; xx < 128; xx += 32) {
    mx.beginPath();
    mx.moveTo(xx + 16, yy);
    mx.lineTo(xx + 32, yy + 16);
    mx.lineTo(xx + 16, yy + 32);
    mx.lineTo(xx, yy + 16);
    mx.closePath();
    mx.stroke();
  }
  const mtex = new THREE.CanvasTexture(mcv);
  mtex.colorSpace = THREE.SRGBColorSpace;
  const mgeo = new THREE.ShapeGeometry(archShape(2.6, 3.2, 5.0), 16);
  const mp = mgeo.attributes.position, muv = mgeo.attributes.uv;
  for (let i = 0; i < mp.count; i++) muv.setXY(i, (mp.getX(i) + 1.3) / 2.6, mp.getY(i) / 5.0);
  const mih = new THREE.Mesh(mgeo, new THREE.MeshBasicMaterial({map: mtex}));
  mih.position.set(0, 0, D - 4 - 0.05);
  mih.rotation.y = Math.PI;
  int.add(mih);
  const mihFrame = new THREE.Mesh(new THREE.ShapeGeometry(archShape(3.4, 3.4, 5.8), 16), new THREE.MeshStandardMaterial({color: '#2e5a52', roughness: 0.6}));
  mihFrame.position.set(0, 0, D - 4 - 0.03);
  mihFrame.rotation.y = Math.PI;
  int.add(mihFrame);
  const mihL = new THREE.PointLight('#ffd08a', 40, 18, 2);
  mihL.position.set(0, 2.5, D - 6);
  int.add(mihL);
  // hanging lamps in a grid, each a small warm light
  const lampsG = new THREE.Group();
  for (const x of [-4.5, 0, 4.5]) {
    for (const z of [5.5, 12.5, 19.5]) {
      const l = lamp(3.2);
      l.position.set(x, H - 3.2, z);
      lampsG.add(l);
    }
  }
  int.add(lampsG);
  for (const z of [5.5, 12.5, 19.5]) {
    const pl = new THREE.PointLight('#ffbf70', 22, 16, 2);
    pl.position.set(0, 5.2, z);
    int.add(pl);
  }
  // the worshipper: alone, sitting near the front row, facing the mihrab
  const man = worshipper({pose: 'sit'});
  man.position.set(0.6, 0, 20);
  int.add(man);
  // the congregation: rows behind an imam, all moving together
  const rows = [];
  if (jamaah) {
    man.visible = false;
    const imam = prayer({thobe: '#f4efe4'});
    imam.position.set(0, 0, 22.6);
    int.add(imam);
    rows.push(imam);
    const tones = ['#ece6da', '#e4dccb', '#d8d2c6', '#f0ebe0', '#c9c2b4', '#e8e2d4'];
    let q = 7;
    for (const z of [21.2, 20.2, 19.2, 18.2]) {
      for (let x = -6.3; x <= 6.31; x += 0.7) {
        q = (q * 16807) % 2147483647;
        if (z < 18.5 && Math.abs(x) > 4.3) continue; // the back rows not yet full
        const f = prayer({thobe: tones[q % tones.length], cap: q % 5 ? '#f1ece2' : '#e6dfcf'});
        f.position.set(x, 0, z);
        f.scale.setScalar(0.94 + (q % 9) * 0.015);
        int.add(f);
        rows.push(f);
      }
    }
  }
  const dust = motes(260, [-10, 0.5, 0, 20, 7, 24], {size: 0.05, opacity: 0.45});
  int.add(dust);
  scene.add(int);
  scene.fog = new THREE.FogExp2('#5a4a50', 0.004);
  const L = lights(scene, {sky: '#ffcf9a', ground: '#3a2418', hemi: 0.35, sun: '#ffb070', sunI: 0.6, dir: [-20, 10, -40]});

  const shots = {
    // dusk: a slow dolly toward the lit door, rising a little
    approach: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-6, 1.7, -46], [-1.5, 2.6, -22]], look: [[0, 8, 6], [0, 6, 6]], fov: [36, 33], drift: 0.25});
      return {exp: 1.1};
    },
    // wide dusk: minaret and dome against the sky, a slow truck right
    dusk: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-30, 3, -40], [-18, 4, -46]], look: [[4, 13, 10], [8, 15, 10]], fov: [38, 36], drift: 0.3});
      return {exp: 1.15};
    },
    // inside: crane down from the lamps to the worshipper's back, toward the mihrab
    hall: (u, d, cam) => {
      rig(cam, u, d, {pos: [[500, 6.2, -2.5], [500.3, 2.2, 12]], look: [[500, 3.4, 26], [500.5, 1.0, 25]], fov: [42, 36], drift: 0.15});
      return {exp: 1.0};
    },
    // inside: a slow lateral truck across the rows, the lone figure ahead
    rows: (u, d, cam) => {
      rig(cam, u, d, {pos: [[495, 1.3, 9], [497.5, 1.4, 10.5]], look: [[500.6, 1.0, 20], [501.6, 1.1, 21]], fov: [34, 32], drift: 0.1});
      return {exp: 1.05};
    },
    // close behind the worshipper: a very slow push toward the mihrab light
    // the congregation from behind the last row: a slow rise to see the rows and the imam
    jamaahWide: (u, d, cam) => {
      rig(cam, u, d, {pos: [[500, 1.6, 11.5], [500.4, 4.2, 9.5]], look: [[500, 1.2, 22], [500.2, 1.0, 23]], fov: [40, 42], drift: 0.1});
      return {exp: 1.0};
    },
    // low along the back row, shoulder to shoulder, a slow truck
    jamaahRow: (u, d, cam) => {
      rig(cam, u, d, {pos: [[492.2, 1.7, 16.9], [493.4, 1.8, 17.0]], look: [[499, 1.0, 21.5], [500, 1.0, 21.8]], fov: [40, 38], drift: 0.04});
      return {exp: 1.0};
    },
    behind: (u, d, cam) => {
      rig(cam, u, d, {pos: [[499.4, 1.3, 16.4], [498.6, 1.45, 13.6]], look: [[500.6, 1.0, 25], [500.4, 1.4, 25]], fov: [34, 36], drift: 0.05});
      return {exp: 0.95};
    },
  };
  return {
    scene,
    shots,
    update(t, cam, shot) {
      sky.update(t, cam);
      if (rows.length) {
        // qiyam ~7 s, the imam bows and the rows follow a beat later, ruku ~4 s, rise
        const c = t % 16;
        rows.forEach((f, i) => {
          const lag = i === 0 ? 0 : 0.35 + ((i * 7) % 5) * 0.05;
          const x = c - lag;
          const k = x < 7 ? 0 : x < 8.2 ? (x - 7) / 1.2 : x < 12 ? 1 : x < 13.2 ? 1 - (x - 12) / 1.2 : 0;
          f.userData.pose(k * k * (3 - 2 * k));
        });
      }
      dust.userData.update(t);
      const inside = cam.position.x > 300;
      sky.mesh.visible = !inside;
      L.sun.intensity = inside ? 0 : 0.6;
      L.hemi.intensity = inside ? (rows.length ? 0.55 : 0.22) : 0.35;
      scene.fog.density = inside ? 0 : 0.004;
    },
  };
}
