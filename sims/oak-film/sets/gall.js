import * as THREE from 'three';
import {leafTexture, makeShafts, rig} from '../lib.js';
import {bokeh, groundMat, lights, motes} from './common.js';
import {makeGall, makeLarva, makeWasp} from './bugs.js';
import {clamp01, lerp, smooth} from '../../kit/util.js';

// Macro on the forest floor, units in centimetres: the gall turned in the
// light, split open, the larva inside eating its way out, the wasp emerging.
export default function gall() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#2a2418');
  scene.fog = new THREE.FogExp2('#3a3424', 0.012);
  const L = lights(scene, {sky: '#d8d0b0', ground: '#3a2a1a', hemi: 1.0, sun: '#ffe2b0', sunI: 2.8, dir: [20, 40, 10]});
  const gm = groundMat({c1: '#3b2a1a', c2: '#6a4c2c', c3: '#4a3a22', scale: 0.06, fog: '#3a3424', fogD: 0.012});
  gm.uniforms.uSun.value.set(0.4, 0.85, 0.2).normalize();
  gm.uniforms.uAmb.value.set('#5a5240');
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(800, 800, 4, 4).rotateX(-Math.PI / 2), gm));
  // dry oak leaves lying around
  const dry = new THREE.MeshStandardMaterial({map: leafTexture('#5a3a1c', '#9a6a34'), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9});
  let s = 21;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 40; i++) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(6, 10), dry);
    const a = r() * Math.PI * 2, d = 3 + r() * 40;
    l.position.set(Math.cos(a) * d, 0.05 + r() * 0.3, Math.sin(a) * d);
    l.rotation.set(-Math.PI / 2 + (r() - 0.5) * 0.3, 0, r() * 6);
    scene.add(l);
  }
  const bk = bokeh(30, {center: [0, 30, -110], spread: [240, 90, 30], size: [10, 30], opacity: 0.22});
  scene.add(bk);
  scene.add(makeShafts(3, 20, {opacity: 0.05, height: 120}));
  const dust = motes(300, [-20, 0, -20, 40, 30, 40], {size: 0.12});
  scene.add(dust);

  const G = makeGall();
  G.scale.setScalar(1.5);
  G.position.set(0, 1.45, 0);
  scene.add(G);
  const larva = makeLarva();
  larva.scale.setScalar(1.15);
  larva.position.set(0, 1.55, 0);
  scene.add(larva);
  const pupa = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.6, 6, 14), new THREE.MeshStandardMaterial({color: '#7a5226', roughness: 0.4}));
  pupa.rotation.z = Math.PI / 2;
  pupa.position.set(0, 1.6, 0);
  scene.add(pupa);
  const wasp = makeWasp();
  wasp.scale.setScalar(0.85);
  scene.add(wasp);

  const ck = (u, d) => 0.4 * (u / d) + 0.6 * smooth(u / d);
  const near = (cam) => {
    cam.near = 0.05;
    cam.updateProjectionMatrix();
  };
  const shots = {
    // a slow orbit round the closed gall: leaves pressed into a ball
    turn: (u, d, cam) => {
      near(cam);
      const a = lerp(-0.6, 0.5, ck(u, d));
      cam.position.set(Math.sin(a) * 7, 2.6, Math.cos(a) * 7);
      cam.lookAt(0, 1.4, 0);
      cam.fov = 30;
      cam.updateProjectionMatrix();
    },
    // it splits; the camera pushes in to find the caterpillar inside
    open: (u, d, cam) => {
      near(cam);
      rig(cam, u, d, {pos: [[5, 3.4, 6.5], [2.6, 3.2, 3.6]], look: [[0, 1.6, 0], [0, 1.5, 0]], fov: [32, 30]});
    },
    // the cutaway: the larva in its chamber, surrounded by its food
    inside: (u, d, cam) => {
      near(cam);
      rig(cam, u, d, {pos: [[2.4, 4.4, 3.2], [1.2, 3.6, 2.0]], look: [[0, 1.4, 0], [0, 1.45, 0]], fov: [34, 32]});
    },
    eat: (u, d, cam) => {
      near(cam);
      rig(cam, u, d, {pos: [[-1.2, 3.8, 2.6], [-1.8, 3.4, 1.4]], look: [[0, 1.45, 0], [0, 1.5, 0]], fov: [32, 32]});
    },
    // the chrysalis splits, the fly climbs out and lifts off; we tilt up after it
    emerge: (u, d, cam) => {
      near(cam);
      const k = clamp01((u - 4.2) / 3.5);
      rig(cam, u, d, {pos: [[2.2, 3.0, 3.6], [2.6, 3.4, 4.6]], look: [[0, 1.8, 0], [0, 1.8, 0]], fov: [34, 34]});
      cam.lookAt(0, lerp(1.8, 9, smooth(k)), lerp(0, -2, k));
    },
  };
  return {scene, shots, exp: 1.0, update(t, cam, shot, u) {
    dust.userData.update(t);
    let open = 0, eat = 0.12, showL = false, showP = false, showW = false;
    if (shot === 'turn') G.rotation.y = t * 0.05;
    if (shot === 'open') {
      open = smooth(clamp01((u - 1.5) / 3.5));
      showL = true;
    }
    if (shot === 'inside') {
      open = 3;
      eat = lerp(0.12, 0.25, u / 8.2);
      showL = true;
    }
    if (shot === 'eat') {
      open = 3;
      eat = lerp(0.25, 0.62, smooth(u / 7.5));
      showL = true;
    }
    if (shot === 'emerge') {
      open = 3;
      eat = 0.62;
      showP = u < 3.4;
      showW = u > 2.2;
    }
    G.userData.open(open);
    G.userData.eat(eat);
    larva.visible = showL;
    larva.userData.pose(t, shot === 'eat' ? 0.75 : 1, shot === 'eat' ? 1 : 0.3);
    larva.rotation.set(0, t * (shot === 'eat' ? 0.35 : 0.05), 0);
    pupa.visible = showP;
    pupa.scale.set(1, 1 + (shot === 'emerge' ? clamp01((u - 2.2) / 1) * 0.3 : 0), 1);
    wasp.visible = showW;
    if (showW) {
      const k = clamp01((u - 4.2) / 3.5);
      const crawl = smooth(clamp01((u - 2.2) / 2));
      wasp.position.set(0, lerp(1.4, 2.0, crawl) + k * k * 8, lerp(0, 0.4, crawl) - k * 2);
      wasp.rotation.set(-0.3 * crawl - k * 0.6, 0.6, 0);
      wasp.userData.pose(t, smooth(clamp01((u - 3.6) / 0.6)));
    }
  }};
}
