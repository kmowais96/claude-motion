import * as THREE from 'three';
import {makeSky, rig} from '../../oak-film/lib.js';
import {glow, glowTex} from './glow.js';
import {starfield} from './stars.js';

// "You cannot pay back. You can pay forward." A long stone ledge in a courtyard at
// night, clay lamps set along it. The first is lit; its flame jumps to the next,
// and that one to the next, on and on into the dark. Each lamp's ignition is a
// pure function of the set clock: lamp i catches at IGN * i seconds.

const GAP = 1.15, N = 64, IGN = 0.85;
const lz = (i) => 1 - i * GAP;
const LEDGE = 0.62;

function stoneTex(seed, base, spots) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const x = cv.getContext('2d');
  x.fillStyle = base;
  x.fillRect(0, 0, 256, 256);
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 1400; i++) {
    x.fillStyle = spots[i % spots.length];
    x.globalAlpha = 0.25 + r() * 0.3;
    x.fillRect(r() * 256, r() * 256, 1 + r() * 6, 1 + r() * 3);
  }
  // block joints
  x.globalAlpha = 0.35;
  x.strokeStyle = '#2a2018';
  for (let y = 0; y < 256; y += 64) {
    x.beginPath();
    x.moveTo(0, y);
    x.lineTo(256, y);
    x.stroke();
    for (let k = 0; k < 2; k++) {
      const xx = ((y / 64) % 2) * 64 + k * 128;
      x.beginPath();
      x.moveTo(xx, y);
      x.lineTo(xx, y + 64);
      x.stroke();
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function flameTex() {
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 128;
  const x = cv.getContext('2d');
  const g = x.createRadialGradient(32, 92, 2, 32, 80, 46);
  g.addColorStop(0, 'rgba(255,255,235,1)');
  g.addColorStop(0.25, 'rgba(255,214,120,0.95)');
  g.addColorStop(0.6, 'rgba(255,140,40,0.45)');
  g.addColorStop(1, 'rgba(255,90,20,0)');
  x.fillStyle = g;
  x.beginPath();
  x.moveTo(32, 4);
  x.bezierCurveTo(52, 50, 58, 92, 32, 124);
  x.bezierCurveTo(6, 92, 12, 50, 32, 4);
  x.fill();
  const t = new THREE.CanvasTexture(cv);
  return t;
}

export default function lamps() {
  const scene = new THREE.Scene();
  const sky = makeSky({top: '#04060e', horizon: '#18203a', sun: [0.3, 0.25, -1], sunColor: '#cfd8ff', sunSize: 0.99985, glow: 0.05, clouds: 0, stars: 0.8, ground: '#06070c'});
  scene.add(sky.mesh);
  const sf = starfield(2500, {band: 0.25, size: 2});
  scene.add(sf);
  scene.fog = new THREE.FogExp2('#0b0e1a', 0.03);

  // courtyard floor
  const floorT = stoneTex(7, '#5a4a3a', ['#4a3c2e', '#6a5a46', '#3e3226']);
  floorT.repeat.set(20, 40);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 120).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map: floorT, roughness: 1}));
  floor.position.z = -50;
  scene.add(floor);
  // the ledge, and the wall behind it with shallow arched niches
  const ledgeT = stoneTex(11, '#8a7258', ['#7a6248', '#9a8266', '#6a5440']);
  ledgeT.repeat.set(1, 40);
  const len = N * GAP + 6;
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(0.6, LEDGE, len), new THREE.MeshStandardMaterial({map: ledgeT, roughness: 0.95}));
  ledge.position.set(0, LEDGE / 2, 3 - len / 2);
  scene.add(ledge);
  const wallT = stoneTex(23, '#7a6650', ['#6a5640', '#8a765e', '#5e4c3a']);
  wallT.repeat.set(30, 3);
  const wallM = new THREE.MeshStandardMaterial({map: wallT, roughness: 1});
  const wall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.2, len), wallM);
  wall.position.set(-0.75, 2.1, 3 - len / 2);
  scene.add(wall);
  const nicheM = new THREE.MeshStandardMaterial({color: '#3a2e24', roughness: 1});
  for (let i = 0; i < N; i += 3) {
    const n = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.5).rotateY(Math.PI / 2), nicheM);
    n.position.set(-0.49, 1.5, lz(i) - GAP);
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.35, 16, 0, Math.PI).rotateY(Math.PI / 2), nicheM);
    top.position.set(-0.49, 2.25, lz(i) - GAP);
    scene.add(n, top);
  }

  // the lamps: a terracotta bowl with a pinched spout, a wick, a flame
  const clay = new THREE.MeshStandardMaterial({color: '#9a5a34', roughness: 0.85});
  const bowlG = new THREE.LatheGeometry([[0, 0], [0.05, 0.004], [0.075, 0.02], [0.08, 0.035], [0.072, 0.04], [0.062, 0.03]].map(([a, b]) => new THREE.Vector2(a, b)), 18);
  const spoutG = new THREE.ConeGeometry(0.022, 0.07, 8).rotateZ(-Math.PI / 2);
  const ft = flameTex();
  const L = [];
  for (let i = 0; i < N; i++) {
    const g = new THREE.Group();
    const bowl = new THREE.Mesh(bowlG, clay);
    bowl.scale.set(1, 1, 0.82);
    const spout = new THREE.Mesh(spoutG, clay);
    spout.position.set(0.085, 0.032, 0);
    g.add(bowl, spout);
    const flame = new THREE.Sprite(new THREE.SpriteMaterial({map: ft, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
    flame.center.set(0.5, 0.05);
    flame.position.set(0.11, 0.045, 0);
    const halo = glow('#ffb050', 0.9, 0.5);
    halo.position.set(0.11, 0.1, 0);
    // warm wash on the wall behind and the ledge top
    const wash = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.6).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({map: glowTex(), color: '#ff9a40', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0}));
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map: glowTex(), color: '#ff9a40', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0}));
    pool.position.set(0.05, 0.002, 0);
    g.add(flame, halo, pool);
    g.position.set(0.05, LEDGE, lz(i));
    g.rotation.y = Math.PI * 0.5;
    wash.position.set(-0.49, LEDGE + 0.5, lz(i));
    scene.add(g, wash);
    L.push({flame, halo, wash, pool, ph: i * 1.7});
  }
  // the spark that carries the flame from one lamp to the next
  const spark = glow('#ffe0a0', 0.35, 0.9);
  scene.add(spark);
  const fire = new THREE.PointLight('#ffa850', 6, 7, 1.6);
  scene.add(fire);
  scene.add(new THREE.HemisphereLight('#2a3460', '#120c08', 0.35));
  const moon = new THREE.DirectionalLight('#8a9ad0', 0.35);
  moon.position.set(20, 30, 10);
  scene.add(moon);
  const P = (i) => new THREE.Vector3(0.05, LEDGE + 0.06, lz(i));
  // ignition front (in lamp units) on the set clock
  const front = (t) => t / IGN;

  const shots = {
    // low at the start of the ledge: the first flame, and the next catching from it
    first: (u, d, cam, t) => {
      const f = Math.max(0, front(t));
      const z = lz(Math.min(f, N - 1));
      rig(cam, u, d, {pos: [[1.5, 0.95, 2.6], [1.3, 0.95, z + 2.2]], look: [[-0.2, 0.7, -2], [-0.2, 0.7, z - 3]], fov: [40, 38], drift: 0.04});
      return {exp: 1.25};
    },
    // alongside the line as it runs on: the camera keeps pace with the flame
    run: (u, d, cam, t) => {
      const z = lz(Math.max(0, Math.min(front(t), N - 1)));
      rig(cam, u, d, {pos: [[2.2, 1.3, z + 3.5], [2.0, 1.4, z + 3.2]], look: [[-0.3, 0.6, z - 2.5], [-0.3, 0.6, z - 2.5]], fov: [42, 42], drift: 0.08});
      return {exp: 1.25};
    },
    // high and back: the whole line glowing, the last lamps still catching far off
    row: (u, d, cam) => {
      rig(cam, u, d, {pos: [[3.5, 3.2, 6], [4.5, 4.4, 4]], look: [[-0.4, 0.4, -14], [-0.4, 0.4, -30]], fov: [44, 40], drift: 0.15});
      return {exp: 1.3};
    },
  };
  return {
    scene,
    shots,
    update(t, cam) {
      sky.update(t, cam);
      sf.userData.update?.(t, cam);
      const f = front(t);
      for (let i = 0; i < N; i++) {
        const o = L[i];
        const k = Math.max(0, Math.min(1, (f - i) / 0.5));
        const fl = 1 + 0.08 * Math.sin(t * 9 + o.ph) + 0.05 * Math.sin(t * 23 + o.ph * 2);
        o.flame.scale.set(0.055 * k * fl, 0.13 * k * (2 - fl), 1);
        o.flame.visible = k > 0.01;
        o.halo.material.opacity = 0.45 * k * fl;
        o.wash.material.opacity = 0.22 * k * fl;
        o.pool.material.opacity = 0.3 * k * fl;
      }
      // the spark arcs from lamp i to i+1 during the last part of each interval
      const i = Math.floor(f), a = f - i;
      if (f > 0 && i < N - 1 && a > 0.35) {
        const s = (a - 0.35) / 0.65;
        const p = P(i).lerp(P(i + 1), s);
        p.y += Math.sin(s * Math.PI) * 0.22;
        spark.position.copy(p);
        spark.visible = true;
      } else spark.visible = false;
      const fz = lz(Math.max(0, Math.min(f, N - 1)));
      fire.position.set(0.3, LEDGE + 0.35, fz);
      fire.intensity = f > 0 ? 6 : 0;
    },
  };
}
