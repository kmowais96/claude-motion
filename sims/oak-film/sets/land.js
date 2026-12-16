import * as THREE from 'three';
import {fbm, makePerson, makeCar, makeSky, rig} from '../lib.js';
import {canopyField, groundMat, lights} from './common.js';
import {clamp01, lerp, smooth} from '../../kit/util.js';

// Maine: a forested mountain, a road winding to the top, hikers on an open
// ridge at sunrise. Units are metres. The sun is low in the east (+z, -x).
const PEAK = 360;
export const H = (x, z) => {
  const r = Math.hypot(x, z);
  const mountain = PEAK * Math.exp(-((r / 620) ** 2)) * (0.85 + 0.3 * fbm(x * 0.002, z * 0.002, 3));
  const hills = 90 * fbm(x * 0.0009 + 3, z * 0.0009, 4) + 30 * fbm(x * 0.004, z * 0.004, 3);
  // the hikers' ridge, west of the mountain
  const ridge = 140 * Math.exp(-(((x + 1500) / 160) ** 2)) * smooth((z + 900) / 600);
  return mountain + hills + ridge - 60;
};
// road: a spiral up the mountain
const ROAD = (s) => {
  const a = 0.6 + s * Math.PI * 2.3;
  const r = lerp(1050, 45, s ** 0.9);
  const x = Math.cos(a) * r, z = Math.sin(a) * r;
  return new THREE.Vector3(x, H(x, z) + 0.25, z);
};

export default function land() {
  const scene = new THREE.Scene();
  const SUN = [-0.45, 0.13, 1];
  const sky = makeSky({top: '#3f6d9a', horizon: '#f1c58e', sun: SUN, sunColor: '#ffd09a', glow: 0.9, clouds: 0.35, cloudColor: '#d9c3b0'});
  scene.add(sky.mesh);
  scene.fog = new THREE.FogExp2('#c9b9a4', 0.00042);
  const L = lights(scene, {sky: '#a6c0dc', ground: '#4a4028', hemi: 1.1, sun: '#ffd6a4', sunI: 2.6, dir: [SUN[0] * 500, SUN[1] * 500 + 120, SUN[2] * 500]});

  // terrain
  const g = new THREE.PlaneGeometry(9000, 9000, 420, 420).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const gm = groundMat({c1: '#6b7a3a', c2: '#8a8448', c3: '#9a8a66', scale: 0.01, fog: '#c9b9a4', fogD: 0.00042});
  gm.uniforms.uSun.value.set(...SUN).normalize();
  gm.uniforms.uAmb.value.set('#56604a');
  scene.add(new THREE.Mesh(g, gm));

  // road ribbon
  const N = 900, roadPts = [];
  for (let i = 0; i <= N; i++) roadPts.push(ROAD(i / N));
  const rv = [], ri = [];
  for (let i = 0; i <= N; i++) {
    const a = roadPts[Math.max(0, i - 1)], b = roadPts[Math.min(N, i + 1)];
    const tng = b.clone().sub(a).setY(0).normalize();
    const side = new THREE.Vector3(-tng.z, 0, tng.x).multiplyScalar(3.2);
    const c = roadPts[i];
    rv.push(c.x + side.x, H(c.x + side.x, c.z + side.z) + 0.3, c.z + side.z, c.x - side.x, H(c.x - side.x, c.z - side.z) + 0.3, c.z - side.z);
    if (i < N) ri.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(rv, 3));
  rg.setIndex(ri);
  rg.computeVertexNormals();
  scene.add(new THREE.Mesh(rg, new THREE.MeshStandardMaterial({color: '#6e6a62', roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2})));

  // forest: canopies on the mountain, kept off the road
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const roadD = (x, z) => {
    let m = 1e9;
    for (let i = 0; i <= N; i += 3) m = Math.min(m, (roadPts[i].x - x) ** 2 + (roadPts[i].z - z) ** 2);
    return Math.sqrt(m);
  };
  const cand = [];
  const SP = 21;
  for (let x = -1300; x <= 1300; x += SP) for (let z = -1300; z <= 1300; z += SP) cand.push([x + (r() - 0.5) * SP, z + (r() - 0.5) * SP, r(), r()]);
  const trees = cand.filter(([x, z, a]) => Math.hypot(x, z) < 1150 + a * 120 && roadD(x, z) > 9);
  const canopy = canopyField(trees.length, (i) => {
    const [x, z, a, b] = trees[i];
    const rad = 7 + a * 6;
    return [x, H(x, z) + rad * 0.9 + 4, z, rad, b];
  }, {c1: '#233b1a', c2: '#5d7a30'});
  scene.add(canopy);
  // trunks under the nearest canopies near the summit and along the end of the road
  const trunkGeo = new THREE.CylinderGeometry(0.5, 0.8, 10, 7);
  const near = trees.filter(([x, z]) => Math.hypot(x, z) < 260);
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({color: '#3b2f25', roughness: 1}), near.length);
  const d = new THREE.Object3D();
  near.forEach(([x, z], i) => {
    d.position.set(x, H(x, z) + 4, z);
    d.updateMatrix();
    trunks.setMatrixAt(i, d.matrix);
  });
  scene.add(trunks);

  // the car
  const car = makeCar('#6b2b22');
  scene.add(car);
  const carAt = (sv) => {
    const a = ROAD(sv), b = ROAD(Math.min(1, sv + 0.002));
    car.position.copy(a);
    car.lookAt(b.x, a.y, b.z);
    return a;
  };
  // hikers on the ridge, walking toward the sunrise
  const hikers = [];
  const packs = ['#8a3b26', '#2f4b5e', '#6a6a2a', '#5a3a5a', '#2f5a40'];
  for (let i = 0; i < 5; i++) {
    const h = makePerson({coat: ['#34404a', '#4a3a2e', '#2f3a2c', '#3e3540', '#453c30'][i], pack: packs[i]});
    hikers.push(h);
    scene.add(h);
  }
  const HX = -1500;
  const hikerAt = (i, t) => {
    const z = -620 + t * 1.25 - i * 3.4;
    const x = HX + Math.sin(z * 0.02) * 3 + (i % 2) * 0.6;
    return new THREE.Vector3(x, H(x, z), z);
  };
  // two companions beside the parked car
  const men = [makePerson({coat: '#3a3f46'}), makePerson({coat: '#5a4a3a', h: 1.84})];
  men.forEach((m) => scene.add(m));

  const look = (v, dy = 0) => [v.x, v.y + dy, v.z];
  const SUMMIT = new THREE.Vector3(0, H(0, 0), 0);
  const shots = {
    // Steadicam behind the line of hikers, rising a little as they crest
    hikers: (u, dd, cam, t) => {
      const h0 = hikerAt(0, t), h4 = hikerAt(4, t);
      const k = rig(cam, u, dd, {pos: [[h4.x - 2.2, h4.y + 1.5, h4.z - 7], [h4.x - 3.5, h4.y + 4.2, h4.z - 10]], look: [look(h0, 1.4), look(h0, 2.6)], fov: [38, 34], drift: 0.3});
      cam.lookAt(h0.x, h0.y + lerp(1.4, 2.6, k), h0.z + 30);
      return {};
    },
    // low drone over the canopy toward the mountain, climbing
    flyover: (u, dd, cam) => rig(cam, u, dd, {pos: [[700, H(700, 980) + 70, 980], [380, H(380, 540) + 95, 540]], look: [look(SUMMIT, -60), look(SUMMIT, 10)], fov: [40, 38]}),
    // a wide orbit around the wooded summit
    summit: (u, dd, cam) => {
      const a0 = 0.9, a1 = 1.55;
      const k = smooth(u / dd) * 0.6 + (u / dd) * 0.4;
      const a = lerp(a0, a1, k);
      cam.position.set(Math.cos(a) * 520, PEAK + 120, Math.sin(a) * 520);
      cam.lookAt(SUMMIT.x, SUMMIT.y + 10, SUMMIT.z);
      cam.fov = 36;
      cam.updateProjectionMatrix();
    },
    // drone follows the car up the last bends; it slows and parks under the oaks
    drive: (u, dd) => ({}),
    // finale: crane up over the canopy into the sunrise
    sunrise: (u, dd, cam) => rig(cam, u, dd, {pos: [[220, H(220, -120) + 18, -120], [140, H(220, -120) + 120, -40]], look: [[-600, H(220, -120) + 10, 1300], [-900, 140, 2200]], fov: [36, 40]}),
  };
  shots.drive = (u, dd, cam, t) => {
    const k = clamp01(u / (dd - 1.2));
    const sv = lerp(0.9, 0.985, 1 - (1 - k) ** 2.2);
    const c = carAt(sv);
    const ahead = ROAD(Math.min(1, sv + 0.02));
    const back = ROAD(Math.max(0, sv - 0.03));
    const kk = smooth(u / dd);
    cam.position.set(lerp(back.x, c.x, kk * 0.3) + 0, lerp(back.y + 60, c.y + 22, kk), lerp(back.z, c.z, kk * 0.3));
    cam.lookAt(lerp(ahead.x, c.x, kk), c.y + 1, lerp(ahead.z, c.z, kk));
    cam.fov = 40;
    cam.updateProjectionMatrix();
  };
  return {scene, shots, exp: 1.0, update(t, cam, shot, u) {
    sky.update(t, cam);
    gm.uniforms.uTime.value = t;
    hikers.forEach((h, i) => {
      const a = hikerAt(i, t), b = hikerAt(i, t + 0.5);
      h.position.copy(a);
      h.lookAt(b.x, a.y, b.z);
      h.userData.walk(t + i * 0.37, 0.9);
      h.visible = shot === 'hikers';
    });
    // parked car with the two men beside it (seen from behind, small in frame)
    const parked = ROAD(0.985);
    if (shot !== 'drive') carAt(0.985);
    men.forEach((m, i) => {
      m.visible = shot === 'drive' && u > 6.3;
      m.position.set(parked.x + 2.5 + i * 1.2, parked.y, parked.z + 1.5 + i);
      m.lookAt(0, parked.y, 0);
    });
  }};
}
