import * as THREE from 'three';
import {makeSky, rig, fbm} from '../../oak-film/lib.js';
import {groundMat, lights, motes} from '../../oak-film/sets/common.js';
import {worshipper} from './masjid.js';
import {glow} from './glow.js';

// "There are many ways of living your life, and many are good ways. But there is
// only one way in which there is a guarantee of success." Rolling country at dawn,
// trails branching everywhere and wandering off into the mist; one straight path,
// lined with small lamps, runs on toward the rising sun. A man walks it, stepping
// in the footprints of the one who walked it before him.

const H = (x, z) => 6 * fbm(x * 0.012, z * 0.012, 3) + 2.5 * Math.sin(x * 0.03) * Math.cos(z * 0.025) - 0.6 * Math.exp(-(x * x) / 30);
const ON = (x, z) => H(x, z) + 0.12;

function ribbon(pts, w, mat) {
  // a flat strip along pts (Vector3, y ignored), draped on the terrain
  const pos = [], idx = [], uv = [];
  let len = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
    const nx = -dz / l, nz = dx / l;
    if (i) len += pts[i].distanceTo(pts[i - 1]);
    for (const s of [-1, 1]) {
      const x = pts[i].x + nx * s * w / 2, z = pts[i].z + nz * s * w / 2;
      pos.push(x, ON(x, z), z);
      uv.push((s + 1) / 2, len / 4);
    }
    if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}

function printTex() {
  // a sandy strip with a line of footprints down its middle
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 512;
  const x = cv.getContext('2d');
  x.fillStyle = '#d9c39a';
  x.fillRect(0, 0, 128, 512);
  let s = 5;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 900; i++) {
    x.fillStyle = `rgba(${150 + r() * 60},${120 + r() * 50},${80 + r() * 40},0.25)`;
    x.fillRect(r() * 128, r() * 512, 2, 2);
  }
  for (let k = 0; k < 4; k++) {
    const y = 40 + k * 128, side = k % 2 ? 1 : -1;
    x.save();
    x.translate(64 + side * 14, y);
    const g = x.createRadialGradient(0, 0, 2, 0, 0, 26);
    g.addColorStop(0, 'rgba(150,118,82,0.55)');
    g.addColorStop(1, 'rgba(150,118,82,0)');
    x.fillStyle = g;
    x.beginPath();
    x.ellipse(0, 0, 10, 24, 0, 0, Math.PI * 2);
    x.fill();
    x.beginPath();
    x.ellipse(0, -30, 8, 9, 0, 0, Math.PI * 2);
    x.fill();
    x.restore();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

export default function paths() {
  const scene = new THREE.Scene();
  const SUN = [0.05, 0.07, -1];
  const sky = makeSky({top: '#6a86b0', horizon: '#f2c894', sun: SUN, sunColor: '#fff0c8', glow: 0.55, clouds: 0.3, cloudColor: '#f4d8b8'});
  scene.add(sky.mesh);
  scene.fog = new THREE.FogExp2('#e8cfae', 0.0035);
  const G = 700, N = 220;
  const geo = new THREE.PlaneGeometry(G, G, N, N).rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  const gm = groundMat({c1: '#6a7a3a', c2: '#8a9a4a', c3: '#a08a50', scale: 0.25, fog: '#e8cfae', fogD: 0.0022, grass: 0.6});
  gm.uniforms.uSun.value.set(...SUN).normalize();
  gm.uniforms.uSunC.value.set('#ffe0b0');
  gm.uniforms.uAmb.value.set('#7a7a80');
  const land = new THREE.Mesh(geo, gm);
  land.position.z = -200;
  scene.add(land);
  // the ground mesh is offset; sample heights in world space accordingly
  const Hw = (x, z) => H(x, z + 200);
  const ONw = (x, z) => Hw(x, z) + 0.04;

  // many wandering trails, branching from the start and fading out
  let s = 17;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const trailM = new THREE.MeshStandardMaterial({color: '#e0c48e', roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4});
  const mk = (pts, w, m) => {
    const rb = ribbon(pts.map((q) => new THREE.Vector3(q.x, 0, q.z + 200)), w, m);
    rb.position.z = -200;
    rb.position.y = 0.02;
    return rb;
  };
  for (let k = 0; k < 14; k++) {
    const ang = (k / 14 - 0.5) * 2.6 + (r() - 0.5) * 0.15;
    if (Math.abs(ang) < 0.12) continue;
    const pts = [];
    let x = 0, z = 0, a = ang;
    for (let i = 0; i < 120; i++) {
      pts.push(new THREE.Vector3(x, 0, z));
      a += (r() - 0.5) * 0.18 + Math.sin(i * 0.1 + k) * 0.02;
      x += Math.sin(a) * 2.2;
      z -= Math.cos(a) * 2.2;
    }
    scene.add(mk(pts, 1.4, trailM));
  }
  // the one straight path: pale stone toward the sun, footprints down it
  const way = [];
  for (let i = 0; i <= 260; i++) way.push(new THREE.Vector3(Math.sin(i * 0.01) * 0.3, 0, 6 - i * 2.4));
  const tex = printTex();
  tex.repeat.set(1, 1);
  const wayM = new THREE.MeshStandardMaterial({map: tex, roughness: 1, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6});
  scene.add(mk(way, 1.9, wayM));
  // its lamps, every 9 m on both sides, still glowing in the dawn
  const lampM = new THREE.MeshStandardMaterial({color: '#6a5a46', roughness: 0.8});
  for (let i = 1; i < 34; i++) {
    for (const sx of [-1.6, 1.6]) {
      const z = 6 - i * 9, x = Math.sin(((6 - z) / 2.4) * 0.01) * 0.3 + sx, y = ONw(x, z);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.9, 6), lampM);
      post.position.set(x, y + 0.45, z);
      const g = glow('#ffcf80', 0.55, 0.75);
      g.position.set(x, y + 0.98, z);
      scene.add(post, g);
    }
  }
  // the walker on the path, seen from behind, walking toward the sun
  const man = worshipper({pose: 'stand'});
  man.rotation.y = Math.PI;
  scene.add(man);
  const manZ = (t) => 2 - t * 0.9;
  const pollen = motes(300, [-12, 0.2, -40, 24, 4, 50], {size: 0.04, color: '#fff2d0', opacity: 0.5});
  scene.add(pollen);
  lights(scene, {sky: '#c8d8f0', ground: '#6a5a3a', hemi: 0.9, sun: '#ffe0b0', sunI: 2.2, dir: [SUN[0] * 100, SUN[1] * 100 + 10, SUN[2] * 100]});
  const ride = (cam, h) => {
    cam.position.y = Math.max(cam.position.y, Hw(cam.position.x, cam.position.z) + h);
  };

  const shots = {
    // high above the crossroads at dawn: the trails fan out and wander away; one runs straight
    many: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-14, 14, 26], [-4, 18, 18]], look: [[0, 0, -30], [0, 0, -50]], fov: [46, 42], drift: 0.2});
      return {exp: 1.0};
    },
    // low over the straight path, gliding forward between its lamps
    oneWay: (u, d, cam) => {
      rig(cam, u, d, {pos: [[0.6, 0.9, 10], [0.4, 1.0, -26]], look: [[0, 0.8, -60], [0, 1.0, -100]], fov: [40, 38], drift: 0.05});
      ride(cam, 0.8);
      return {exp: 1.0};
    },
    // behind the walker: he follows the line of footprints toward the sun
    walker: (u, d, cam, t) => {
      const z = manZ(t);
      rig(cam, u, d, {pos: [[1.4, 1.9, z + 8.5], [0.8, 2.1, z + 6.8]], look: [[0, 1.2, z - 30], [0, 1.4, z - 30]], fov: [38, 36], drift: 0.04});
      ride(cam, 1.4);
      return {exp: 1.0};
    },
    // at the feet: the prints ahead, his steps falling into them
    prints: (u, d, cam, t) => {
      const z = manZ(t);
      rig(cam, u, d, {pos: [[0.75, 1.25, z + 2.6], [0.6, 1.15, z + 2.3]], look: [[0, 0.0, z - 3.2], [0, 0.0, z - 3.4]], fov: [40, 38], drift: 0.02});
      ride(cam, 1.0);
      return {exp: 1.0};
    },
  };
  return {
    scene,
    shots,
    update(t, cam, shot) {
      sky.update(t, cam);
      pollen.userData.update(t);
      const z = manZ(t);
      man.visible = shot === 'walker' || shot === 'prints';
      man.position.set(0.05, Hw(0, z), z);
      man.userData.walk?.(t, 0.55);
    },
  };
}
