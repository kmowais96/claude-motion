import * as THREE from 'three';
import {grainTexture, makePerson, makeSky, makeShafts, rig} from '../lib.js';
import {groundMat, lights, motes} from './common.js';

// A shipyard at golden hour: the oak skeleton of a hull on the slipway, rib
// after curved rib, timber stacked beside it. Units: metres.
export default function yard() {
  const scene = new THREE.Scene();
  const sky = makeSky({top: '#58789a', horizon: '#f3c88e', sun: [0.7, 0.2, 0.6], sunColor: '#ffcf8a', glow: 0.9, clouds: 0.35, cloudColor: '#f0d2ae'});
  scene.add(sky.mesh);
  scene.fog = new THREE.FogExp2('#d6b48c', 0.006);
  lights(scene, {sky: '#bcc8d6', ground: '#6a5034', hemi: 0.9, sun: '#ffcf8a', sunI: 3.0, dir: [140, 40, 120]});
  const gm = groundMat({c1: '#7a6446', c2: '#9a8058', c3: '#5a4a34', scale: 0.08, fog: '#d6b48c', fogD: 0.006});
  gm.uniforms.uSun.value.set(0.7, 0.2, 0.6).normalize();
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200, 10, 10).rotateX(-Math.PI / 2), gm));

  const oakMat = new THREE.MeshStandardMaterial({color: '#ffffff', map: grainTexture('#5a3a1e', '#a0703e', 50, 3, 1, 4), roughness: 0.85});
  const dark = new THREE.MeshStandardMaterial({color: '#4a3220', roughness: 0.9});
  const hull = new THREE.Group();
  hull.position.y = 1.6;
  scene.add(hull);
  const LEN = 44;
  // keel and keelson
  hull.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, LEN), dark));
  // ribs: each a curved frame, fuller amidships, finer toward bow and stern
  for (let i = 0; i <= 34; i++) {
    const z = -LEN / 2 + 1.5 + i * ((LEN - 3) / 34);
    const k = 1 - Math.pow(Math.abs(z) / (LEN / 2), 2.2);
    const beam = 1.2 + 5.4 * k, depth = 6 + 1.5 * k;
    for (const s of [-1, 1]) {
      const pts = [];
      for (let j = 0; j <= 16; j++) {
        const a = (j / 16) * Math.PI * 0.5;
        pts.push(new THREE.Vector3(s * Math.sin(a) * beam * (1 + 0.12 * Math.sin(a * 2)), (1 - Math.cos(a)) * depth * 0.55 + Math.max(0, a - 1.2) * depth * 0.9, 0));
      }
      const rib = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.17, 6), oakMat);
      rib.position.z = z;
      hull.add(rib);
    }
  }
  // stem and sternpost
  const stem = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, LEN / 2 - 1), new THREE.Vector3(0, 4, LEN / 2 + 2), new THREE.Vector3(0, 9, LEN / 2 + 3.4)]), 16, 0.35, 8), dark);
  const stern = new THREE.Mesh(new THREE.BoxGeometry(0.6, 9, 0.6), dark);
  stern.position.set(0, 4.5, -LEN / 2 + 0.4);
  hull.add(stem, stern);
  // a few planks already fastened low on one side
  for (let i = 0; i < 5; i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, LEN * 0.7), oakMat);
    const a = 0.25 + i * 0.12;
    p.position.set(Math.sin(a) * 6.4, (1 - Math.cos(a)) * 4 + 0.2, -2);
    p.rotation.z = -a;
    hull.add(p);
  }
  // blocks under the keel, scaffold poles, stacked timber
  for (let z = -LEN / 2; z <= LEN / 2; z += 4) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.0), dark);
    b.position.set(0, 0.6, z);
    scene.add(b);
    for (const s of [-1, 1]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 12, 6), dark);
      pole.position.set(s * 9, 6, z);
      pole.rotation.z = s * 0.05;
      scene.add(pole);
    }
  }
  for (let i = 0; i < 14; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 16, 10), oakMat);
    log.rotation.x = Math.PI / 2;
    log.position.set(-16 - (i % 5) * 1.05 - Math.floor(i / 5) * 0.5, 0.5 + Math.floor(i / 5) * 0.92, 6);
    scene.add(log);
  }
  const w = makePerson({coat: '#5a4632'});
  w.position.set(-14, 0, 14);
  w.lookAt(-14, 0, 30);
  scene.add(w);
  const dust = motes(700, [-10, 0, -20, 20, 12, 40], {size: 0.06});
  scene.add(dust);
  scene.add(makeShafts(6, 30, {opacity: 0.035, height: 30}));
  const shots = {
    // a dolly up the inside of the hull from stern toward bow, rising slowly
    ribs: (u, d, cam) => rig(cam, u, d, {pos: [[0.8, 3.2, -18], [0.4, 4.6, 2]], look: [[0, 6, 20], [0, 7.5, 30]], fov: [44, 40]}),
  };
  return {scene, shots, exp: 0.95, update(t, cam) {
    sky.update(t, cam);
    dust.userData.update(t);
  }};
}
