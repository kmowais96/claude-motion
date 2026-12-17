import * as THREE from 'three';
import {rig} from '../../oak-film/lib.js';
import {motes} from '../../oak-film/sets/common.js';
import {glow} from './glow.js';

// "Life is finite, resources are finite, time is finite ... the day we were born
// the clock started ticking backwards." An hourglass on a dark wooden desk in the
// light of an oil lamp: the sand in the upper bulb sinking, a thin stream falling,
// the heap below growing. It runs once over RUN seconds of the set's clock and is
// never turned over.

const RUN = 240;
const H = 0.11; // half height of one bulb

function bulbGeo() {
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const y = (i / 24) * 2 * H;
    const k = y / (2 * H);
    const r = 0.008 + 0.062 * Math.cos((k * Math.PI) / 2) ** 0.6; // wide at the cap, narrow at the neck
    pts.push(new THREE.Vector2(r, y));
  }
  return new THREE.LatheGeometry(pts, 40);
}

export default function hourglass() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0e0a07');
  scene.fog = new THREE.Fog('#0e0a07', 2, 7);
  const wood = new THREE.MeshStandardMaterial({color: '#4a3020', roughness: 0.55});
  const desk = new THREE.Mesh(new THREE.BoxGeometry(3, 0.06, 1.6), wood);
  desk.position.y = -0.03;
  scene.add(desk);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshStandardMaterial({color: '#2a1e16', roughness: 1}));
  back.position.set(0, 1.2, -0.9);
  scene.add(back);

  // frame: two turned discs and three spindles
  const brass = new THREE.MeshStandardMaterial({color: '#8a6a3a', roughness: 0.35, metalness: 0.7});
  const g = new THREE.Group();
  const capG = new THREE.CylinderGeometry(0.095, 0.1, 0.022, 40);
  const bot = new THREE.Mesh(capG, wood), top = new THREE.Mesh(capG, wood);
  bot.position.y = 0.011;
  top.position.y = 0.022 + 4 * H + 0.011;
  g.add(bot, top);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 4 * H, 10), brass);
    sp.position.set(Math.cos(a) * 0.082, 0.022 + 2 * H, Math.sin(a) * 0.082);
    g.add(sp);
  }
  // a faint shell; blended so it never changes the frame's alpha
  const glassM = new THREE.MeshBasicMaterial({color: '#5a4630', transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor});
  const lower = new THREE.Mesh(bulbGeo(), glassM);
  lower.position.y = 0.022;
  const upper = new THREE.Mesh(bulbGeo(), glassM);
  upper.rotation.x = Math.PI;
  upper.position.y = 0.022 + 4 * H;
  // sand: a cone in the upper bulb that sinks and narrows, a heap below that grows
  const sandM = new THREE.MeshStandardMaterial({color: '#d8b070', roughness: 0.9});
  const topSand = new THREE.Mesh(new THREE.ConeGeometry(0.058, 1, 32).rotateX(Math.PI).translate(0, -0.5, 0), sandM);
  const heap = new THREE.Mesh(new THREE.ConeGeometry(0.062, 1, 32).translate(0, 0.5, 0), sandM);
  heap.position.y = 0.024;
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 1, 6).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({color: '#e8c890'}));
  stream.position.y = 0.022 + 2 * H;
  g.add(topSand, heap, stream, lower, upper);
  scene.add(g);

  // the oil lamp beside it, and a few things on the desk: a closed book, a pen
  const lampBody = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 12), new THREE.MeshStandardMaterial({color: '#7a4a2a', roughness: 0.6}));
  lampBody.scale.set(1.6, 0.6, 1);
  lampBody.position.set(0.42, 0.04, -0.12);
  const flame = glow('#ffc070', 0.12, 0.9);
  flame.position.set(0.5, 0.11, -0.12);
  const halo = glow('#ff9a40', 0.9, 0.22);
  halo.position.set(0.5, 0.12, -0.12);
  const light = new THREE.PointLight('#ffb060', 2.4, 3.5, 1.6);
  light.position.set(0.5, 0.16, -0.12);
  const book = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.24), new THREE.MeshStandardMaterial({color: '#4a1e18', roughness: 0.8}));
  book.position.set(-0.4, 0.025, 0.05);
  book.rotation.y = 0.3;
  const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.16, 8).rotateZ(Math.PI / 2), brass);
  pen.position.set(-0.36, 0.056, 0.06);
  pen.rotation.y = 0.5;
  scene.add(lampBody, flame, halo, light, book, pen);
  scene.add(new THREE.HemisphereLight('#5a6070', '#2a1a10', 0.35));
  const moon = new THREE.DirectionalLight('#8aa0c8', 0.4);
  moon.position.set(-2, 2, 1);
  scene.add(moon);
  const dust = motes(60, [-0.6, 0.02, -0.4, 1.4, 0.6, 0.7], {size: 0.004, color: '#ffd8a0', opacity: 0.5});
  scene.add(dust);

  const shots = {
    // the hourglass by the lamp, the desk in the dark
    desk: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-0.55, 0.32, 0.85], [-0.45, 0.3, 0.75]], look: [[0.05, 0.22, 0], [0.05, 0.22, 0]], fov: [32, 30], drift: 0.006});
      return {exp: 1.0};
    },
    // close on the neck: the stream of sand
    neck: (u, d, cam) => {
      rig(cam, u, d, {pos: [[0.24, 0.26, 0.44], [0.21, 0.25, 0.4]], look: [[0, 0.23, 0], [0, 0.23, 0]], fov: [26, 24], drift: 0.002});
      return {exp: 1.0};
    },
    // low, from the lamp's side: the heap growing
    low: (u, d, cam) => {
      rig(cam, u, d, {pos: [[0.66, 0.13, 0.7], [0.6, 0.12, 0.64]], look: [[0.05, 0.25, 0], [0.05, 0.25, 0]], fov: [36, 34], drift: 0.003});
      return {exp: 1.0};
    },
  };
  return {
    scene,
    shots,
    update(t) {
      dust.userData.update(t);
      const k = Math.min(1, Math.max(0, t / RUN)); // how much has run through
      const left = Math.max(0.0001, 1 - k);
      // upper sand: a downward cone whose height and radius shrink with what is left
      const hTop = 0.16 * Math.cbrt(left);
      topSand.scale.set(Math.cbrt(left), hTop, Math.cbrt(left));
      topSand.position.y = 0.022 + 2 * H + 0.012 + hTop;
      topSand.visible = left > 0.002;
      const hb = 0.012 + 0.07 * Math.cbrt(k);
      heap.scale.set(0.4 + 0.6 * Math.cbrt(k), hb, 0.4 + 0.6 * Math.cbrt(k));
      stream.visible = left > 0.002;
      stream.scale.y = 2 * H - hb + 0.002;
      flame.scale.setScalar(0.12 * (1 + 0.08 * Math.sin(t * 9) + 0.05 * Math.sin(t * 23)));
      light.intensity = 2.4 * (1 + 0.05 * Math.sin(t * 11));
    },
  };
}
