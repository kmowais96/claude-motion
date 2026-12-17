import * as THREE from 'three';
import {fbm, makeSky, rig} from '../../oak-film/lib.js';
import {bokeh, groundMat, lights, motes} from '../../oak-film/sets/common.js';

// Small birds that nest on the ground, among the snakes and monitor lizards
// whose food is their eggs, and still they thrive. Then the hero: a little black
// bird sitting on a single blade of grass, and the blade does not bend.
// Units: metres at ground scale; the macro shots stay within a metre.

/** A small songbird: body, head, beak, tail and folded wings. Faces +z. */
export function makeBird({body = '#8a6a4a', belly = '#d8c8a8', dark = '#3a2a1a', s = 1} = {}) {
  const g = new THREE.Group();
  const M = (c, r = 0.9) => new THREE.MeshStandardMaterial({color: c, roughness: r});
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.05, 18, 14), M(body));
  torso.scale.set(0.9, 0.85, 1.35);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 12), M(belly));
  chest.position.set(0, -0.012, 0.022);
  chest.scale.set(0.95, 0.9, 1.1);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12), M(body));
  head.position.set(0, 0.04, 0.05);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.028, 8).rotateX(Math.PI / 2), M('#2a2420', 0.5));
  beak.position.set(0, 0.036, 0.084);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 6), M('#050505', 0.2));
  const eye2 = eye.clone();
  eye.position.set(0.024, 0.048, 0.066);
  eye2.position.set(-0.024, 0.048, 0.066);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.006, 0.07), M(dark));
  tail.position.set(0, 0.0, -0.085);
  tail.rotation.x = -0.35;
  const wing = (sd) => {
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8), M(dark));
    w.scale.set(0.28, 0.6, 1.3);
    w.position.set(sd * 0.04, 0.008, -0.012);
    w.rotation.x = 0.15;
    return w;
  };
  g.add(torso, chest, head, beak, eye, eye2, tail, wing(1), wing(-1));
  g.scale.setScalar(s);
  g.userData.head = head;
  g.userData.look = (t) => {
    // small quick head turns, held between
    const k = Math.floor(t * 0.7);
    const a = Math.sin(k * 12.9898) * 0.5;
    head.rotation.y = a;
    beak.position.x = Math.sin(a) * 0.034;
    beak.position.z = 0.05 + Math.cos(a) * 0.034;
    beak.rotation.y = a;
  };
  return g;
}

/** A snake: a tube along a sliding sine path, as a pure function of t. */
function makeSnake(len = 1.4, r = 0.022, color = '#5a5a3a') {
  const N = 80;
  const curve = new THREE.CatmullRomCurve3(Array.from({length: 12}, (_, i) => new THREE.Vector3(0, 0, i * 0.1)));
  const geo = new THREE.TubeGeometry(curve, N, r, 8, false);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color, roughness: 0.45}));
  m.frustumCulled = false;
  const base = geo.attributes.position.array.slice();
  m.userData.pose = (t, path) => {
    const pts = [];
    for (let i = 0; i < 12; i++) {
      const s = i / 11;
      pts.push(path(t - (s * len) / 0.12));
    }
    const c = new THREE.CatmullRomCurve3(pts);
    const g2 = new THREE.TubeGeometry(c, N, r, 8, false);
    // taper the tail
    const p = g2.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const seg = Math.floor(i / 9) / N;
      const ctr = c.getPointAt(Math.min(1, seg));
      const taper = seg < 0.15 ? 0.75 + seg * 1.6 : 1 - Math.max(0, seg - 0.5) * 1.7;
      p.setXYZ(i, ctr.x + (p.getX(i) - ctr.x) * taper, ctr.y + (p.getY(i) - ctr.y) * taper, ctr.z + (p.getZ(i) - ctr.z) * taper);
    }
    g2.computeVertexNormals();
    m.geometry.dispose();
    m.geometry = g2;
  };
  void base;
  return m;
}

/** A grass blade: a thin tapered curved strip. */
function bladeGeo(h, w, bend) {
  const g = new THREE.PlaneGeometry(w, h, 1, 8);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + h / 2;
    const k = y / h;
    p.setXYZ(i, p.getX(i) * (1 - k * 0.85), y, bend * k * k * h);
  }
  g.computeVertexNormals();
  return g;
}

function eggTex0() {
  // dry grass strands for the nest cup
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const x = cv.getContext('2d');
  x.fillStyle = '#7a6440';
  x.fillRect(0, 0, 64, 64);
  x.strokeStyle = '#c8b07a';
  let q = 5;
  const rr = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 60; i++) {
    x.globalAlpha = 0.6;
    x.beginPath();
    const a = rr() * 64;
    x.moveTo(a, 0);
    x.lineTo(a + 20 - rr() * 40, 64);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export default function larks() {
  const scene = new THREE.Scene();
  const sky = makeSky({top: '#7a9ac0', horizon: '#e8d8b0', sun: [0.5, 0.25, -0.8], sunColor: '#fff0c8', glow: 0.4, clouds: 0.3, cloudColor: '#f0ece0'});
  scene.add(sky.mesh);
  scene.fog = new THREE.FogExp2('#d8d0b0', 0.02);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200, 1, 1).rotateX(-Math.PI / 2), groundMat({c1: '#8a7a52', c2: '#a8965e', c3: '#6a7a3e', scale: 2.2, fog: '#d8d0b0', fogD: 0.02}));
  scene.add(ground);
  // dry grassland: instanced blades in a 12 m patch around the nest
  const NB = 9000;
  const bg = bladeGeo(0.35, 0.02, 0.25);
  const bm = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 1, side: THREE.DoubleSide});
  const blades = new THREE.InstancedMesh(bg, bm, NB);
  blades.frustumCulled = false;
  const d = new THREE.Object3D();
  const C = new THREE.Color(), A = new THREE.Color('#9a8a4a'), B = new THREE.Color('#d0c080'), G2 = new THREE.Color('#7a8a42');
  let s = 17;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let k = 0;
  for (let i = 0; i < NB; i++) {
    const x = (r() - 0.5) * 12, z = (r() - 0.5) * 12;
    if (Math.hypot(x, z) < 0.16) continue; // the nest's hollow
    d.position.set(x, 0, z);
    d.rotation.set(0, r() * Math.PI * 2, 0);
    d.scale.set(1, 0.4 + r() * 1.3 * (0.6 + fbm(x * 0.6, z * 0.6)), 1);
    d.updateMatrix();
    blades.setMatrixAt(k, d.matrix);
    blades.setColorAt(k, C.copy(A).lerp(r() > 0.7 ? G2 : B, r()));
    k++;
  }
  blades.count = k;
  scene.add(blades);
  // the nest: a cup of dry grass in a scrape, three speckled eggs
  const nest = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.026, 10, 28).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({map: eggTex0(), color: '#a08a5a', roughness: 1}));
  nest.scale.y = 0.45;
  nest.position.y = 0.008;
  scene.add(nest);
  const eggTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const x = cv.getContext('2d');
    x.fillStyle = '#d8d0b8';
    x.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 120; i++) {
      x.fillStyle = i % 2 ? '#6a5a3a' : '#8a7a5a';
      x.beginPath();
      x.arc(r() * 64, r() * 64, 0.5 + r() * 1.8, 0, Math.PI * 2);
      x.fill();
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  for (let i = 0; i < 3; i++) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.011, 14, 10), new THREE.MeshStandardMaterial({map: eggTex, roughness: 0.6}));
    e.scale.set(1, 1, 1.35);
    e.position.set(Math.cos(i * 2.1) * 0.022, 0.012, Math.sin(i * 2.1) * 0.022);
    e.rotation.y = i;
    scene.add(e);
  }
  const lark = makeBird({body: '#8a6a44', belly: '#d6c49c', dark: '#5a4428', s: 0.9});
  lark.position.set(0.15, 0.03, -0.05);
  lark.rotation.y = -2.2;
  scene.add(lark);
  // a rat snake moving through the grass a metre away, and a monitor lizard further off
  const snake = makeSnake(1.6, 0.024, '#5e5a3c');
  scene.add(snake);
  const snakePath = (t) => new THREE.Vector3(-1.4 + t * 0.12, 0.025, 1.1 + Math.sin(t * 1.3) * 0.18 - t * 0.02);
  const lizard = new THREE.Group();
  const lzM = new THREE.MeshStandardMaterial({color: '#4a4a36', roughness: 0.8});
  const lb = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.45, 6, 12).rotateX(Math.PI / 2), lzM);
  lb.position.y = 0.07;
  const lh = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 10).rotateX(Math.PI / 2), lzM);
  lh.position.set(0, 0.08, 0.36);
  const lt = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.8, 8).rotateX(-Math.PI / 2), lzM);
  lt.position.set(0, 0.05, -0.62);
  lizard.add(lb, lh, lt);
  for (const [x, z] of [[0.09, 0.15], [-0.09, 0.15], [0.09, -0.15], [-0.09, -0.15]]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.08, 3, 6), lzM);
    leg.position.set(x * 1.3, 0.04, z);
    leg.rotation.z = Math.sign(x) * 1.0;
    lizard.add(leg);
  }
  lizard.position.set(2.6, 0, -2.2);
  lizard.rotation.y = -0.9;
  scene.add(lizard);

  // ---- the hero: one tall blade, a little black bird on it (far off at x = 200) ----
  const hero = new THREE.Group();
  hero.position.set(200, 0, 0);
  const blade = new THREE.Mesh(bladeGeo(0.62, 0.016, 0.06), new THREE.MeshStandardMaterial({color: '#7a9a48', roughness: 0.8, side: THREE.DoubleSide}));
  hero.add(blade);
  const black = makeBird({body: '#141414', belly: '#262420', dark: '#0a0a0a', s: 0.52});
  // perched at the tip, feet on the blade
  black.position.set(0, 0.6, 0.012 + 0.06 * 0.62);
  black.rotation.y = 0.7;
  hero.add(black);
  const bok = bokeh(14, {center: [200, 0.55, -2.8], spread: [2.4, 0.9, 0.4], size: [0.06, 0.18], colors: ['#f6e6a8', '#c8d890', '#fff6d8'], opacity: 0.22});
  scene.add(hero, bok);
  // a few soft blurred blades behind the hero for depth
  for (let i = 0; i < 40; i++) {
    const b = new THREE.Mesh(bladeGeo(0.4 + r() * 0.4, 0.03, 0.2), new THREE.MeshBasicMaterial({color: new THREE.Color('#a8b070').lerp(new THREE.Color('#e0d8a0'), r()), side: THREE.DoubleSide, transparent: true, opacity: 0.5, fog: false}));
    b.position.set(200 + (r() - 0.5) * 2, 0, -0.8 - r() * 1.5);
    b.rotation.y = r() * 3;
    scene.add(b);
  }
  const pollen = motes(120, [199, 0, -1, 2, 1.2, 1.6], {size: 0.006, opacity: 0.6});
  scene.add(pollen);
  const L = lights(scene, {sky: '#c8d8f0', ground: '#7a6a40', hemi: 0.9, sun: '#fff0d0', sunI: 2.4, dir: [30, 20, -24]});

  const shots = {
    // at grass level, a slow push between the stalks toward the nest and the lark on guard
    nest: (u, dd, cam) => {
      rig(cam, u, dd, {pos: [[0.9, 0.12, 1.1], [0.35, 0.09, 0.42]], look: [[0, 0.03, 0], [0.04, 0.04, -0.02]], fov: [34, 30], drift: 0.01});
      cam.near = 0.01;
      cam.far = 600;
      return {exp: 1.0};
    },
    // the snake gliding through the grass, followed low and slow
    snake: (u, dd, cam, t) => {
      const p = snakePath(t);
      rig(cam, u, dd, {pos: [[p.x - 0.9, 0.2, p.z + 0.9], [p.x - 0.6, 0.18, p.z + 0.8]], look: [[p.x, 0.03, p.z], [p.x + 0.05, 0.03, p.z]], fov: [36, 34], drift: 0.01});
      cam.near = 0.01;
      cam.far = 600;
      return {exp: 1.0};
    },
    // wide: the grassland, the snake on one side, the lizard on the other, the nest between
    field: (u, dd, cam) => {
      rig(cam, u, dd, {pos: [[-2.5, 1.3, 4.5], [-1.4, 1.0, 4.0]], look: [[0.4, 0, -0.4], [0.4, 0.05, -0.4]], fov: [40, 36], drift: 0.04});
      cam.near = 0.01;
      cam.far = 600;
      return {exp: 1.0};
    },
    // macro: a slow arc around the little black bird on its single blade
    blade: (u, dd, cam) => {
      rig(cam, u, dd, {pos: [[200.55, 0.55, 0.75], [199.75, 0.6, 0.8]], look: [[200, 0.58, 0.04], [200, 0.6, 0.04]], fov: [26, 22], drift: 0.004});
      cam.near = 0.01;
      cam.far = 600;
      return {exp: 1.05};
    },
    // macro: down the blade from the bird to the ground: it does not bend
    bladeDown: (u, dd, cam) => {
      rig(cam, u, dd, {pos: [[200.38, 0.64, 0.42], [200.42, 0.34, 0.5]], look: [[200, 0.62, 0.04], [200, 0.2, 0.02]], fov: [24, 28], drift: 0.004});
      cam.near = 0.01;
      cam.far = 600;
      return {exp: 1.05};
    },
  };
  return {
    scene,
    shots,
    update(t, cam) {
      sky.update(t, cam);
      snake.userData.pose(t, snakePath);
      lark.userData.look(t);
      black.userData.look(t + 3);
      pollen.userData.update(t);
      const hero_ = cam.position.x > 100;
      L.sun.target.position.set(hero_ ? 200 : 0, 0, 0);
      L.sun.position.set((hero_ ? 200 : 0) + 24, 26, hero_ ? 20 : -24);
    },
  };
}
