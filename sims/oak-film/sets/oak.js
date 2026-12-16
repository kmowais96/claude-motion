import * as THREE from 'three';
import {fbm, leafTexture, makePerson, makeSky, rig} from '../lib.js';
import {canopyField, groundMat, lights, makeOak, motes} from './common.js';
import {makeWasp} from './bugs.js';
import {clamp01, lerp, smooth} from '../../kit/util.js';

// The colossal oak alone on a hilltop meadow. Units are metres; the tree is
// scaled to ~58 m (190 ft) so two men at its foot are specks.
const HH = (x, z) => 7 * Math.exp(-((Math.hypot(x, z) / 140) ** 2)) + 6 * fbm(x * 0.004, z * 0.004, 3) - 3;

export default function oak() {
  const scene = new THREE.Scene();
  const sky = makeSky({top: '#4f7fb0', horizon: '#e9d7b8', sun: [-0.5, 0.3, 0.8], sunColor: '#ffe2b0', glow: 0.7, clouds: 0.45, cloudColor: '#e8ddd0'});
  scene.add(sky.mesh);
  scene.fog = new THREE.FogExp2('#cfd3cf', 0.0016);
  const L = lights(scene, {sky: '#b5cbe0', ground: '#4a4a2a', hemi: 1.15, sun: '#ffe5bf', sunI: 2.6, dir: [-200, 140, 320]});

  const g = new THREE.PlaneGeometry(3000, 3000, 260, 260).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, HH(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const gm = groundMat({c1: '#4f6a28', c2: '#7d8a3a', c3: '#8a7a48', scale: 0.03, fog: '#cfd3cf', fogD: 0.0016});
  scene.add(new THREE.Mesh(g, gm));

  // woods ringing the meadow
  let s = 3;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const ring = [];
  for (let i = 0; i < 1600; i++) {
    const a = r() * Math.PI * 2, d = 260 + r() * 700;
    ring.push([Math.cos(a) * d, Math.sin(a) * d, r(), r()]);
  }
  scene.add(canopyField(ring.length, (i) => {
    const [x, z, a, b] = ring[i];
    const rad = 9 + a * 9;
    return [x, HH(x, z) + rad * 0.8 + 6, z, rad, b];
  }, {c1: '#2c4620', c2: '#5c7a32'}));

  // the oak
  const tree = makeOak(1906, 'Oak Large');
  const box = new THREE.Box3().setFromObject(tree);
  const S = 58 / (box.max.y - box.min.y);
  tree.scale.setScalar(S);
  tree.position.y = HH(0, 0) - 0.3;
  scene.add(tree);
  const TOP = (box.max.y - box.min.y) * S;

  // the two men at its foot, seen from behind, looking up
  const men = [makePerson({coat: '#3a3f46'}), makePerson({coat: '#5a4a3a', h: 1.84})];
  men[0].position.set(-1.4, HH(-1.4, -13), -13);
  men[1].position.set(1.2, HH(1.2, -12.4), -12.4);
  men.forEach((m) => {
    m.lookAt(0, m.position.y, 0);
    m.userData.limbs.head.rotation.x = -0.5;
    scene.add(m);
  });

  // a twig in the foreground with the wasp on a leaf (for the scale shot)
  const twig = new THREE.Group();
  const leafMat = new THREE.MeshStandardMaterial({map: leafTexture('#3f5f22', '#7a9a3a'), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6});
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0025, 0.2, 6), new THREE.MeshStandardMaterial({color: '#5a4630'}));
  stem.rotation.z = 1.2;
  twig.add(stem);
  const leaves = [];
  for (let i = 0; i < 5; i++) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.1), leafMat);
    l.position.set(-0.08 + i * 0.04, 0.02 + (i % 2) * 0.01, (i % 3 - 1) * 0.02);
    l.rotation.set(-1.2 + (i % 2) * 0.3, i * 0.9, 0.3);
    twig.add(l);
    leaves.push(l);
  }
  const hero = leaves[2];
  hero.rotation.set(-1.45, 0.2, 0);
  const wasp = makeWasp();
  wasp.scale.setScalar(0.011);
  wasp.position.set(hero.position.x, hero.position.y + 0.004, hero.position.z);
  wasp.rotation.y = 2.3;
  twig.add(wasp);
  twig.position.set(14, HH(14, -95) + 1.6, -95);
  scene.add(twig);
  const pollen = motes(500, [-30, 0, -110, 60, 25, 100], {size: 0.12, opacity: 0.5});
  scene.add(pollen);

  // one continuous move for the scale reveal: wasp close-up → the whole oak
  const W = new THREE.Vector3();
  const reveal = (t, cam) => {
    const k = clamp01((t - 409.4) / (423.2 - 409.4));
    twig.updateMatrixWorld();
    wasp.getWorldPosition(W);
    const e = 0.35 * k + 0.65 * smooth(k);
    // distance grows geometrically, so the pull keeps the same feel all the way out
    const dist = 0.045 * Math.pow(160 / 0.045, e);
    const dir = new THREE.Vector3(0.25, 0.12 + e * 0.25, -1).normalize();
    cam.position.copy(W).addScaledVector(dir, dist);
    const tgt = W.clone().lerp(new THREE.Vector3(0, TOP * 0.45, 0), smooth(clamp01((e - 0.15) / 0.75)));
    cam.lookAt(tgt);
    cam.near = Math.max(0.004, dist * 0.05);
    cam.fov = lerp(30, 40, e);
    cam.updateProjectionMatrix();
  };
  const far = (cam) => {
    cam.near = 0.3;
    cam.updateProjectionMatrix();
  };
  const shots = {
    // from behind the two men, crane up the trunk into the crown
    craneUp: (u, d, cam) => {
      far(cam);
      return rig(cam, u, d, {pos: [[0.5, 1.7, -22], [1.5, 12, -18], [3, TOP * 0.55, -14]], look: [[0, 8, 0], [0, 24, 0], [0, TOP * 0.85, 4]], fov: [38, 44]});
    },
    // the drone climbs the windward side of the crown to its highest shoots
    crown: (u, d, cam) => {
      far(cam);
      rig(cam, u, d, {pos: [[26, TOP * 0.55, -22], [18, TOP * 0.9, -16], [10, TOP + 6, -10]], look: [[0, TOP * 0.7, 0], [0, TOP * 0.95, 0], [2, TOP + 2, 0]], fov: [42, 36], drift: 0.6});
      return {exp: 0.9, tint: [0.92, 0.95, 1.02]};
    },
    waspScale: (u, d, cam, t) => reveal(t, cam),
    pullBack: (u, d, cam, t) => reveal(t, cam),
    // a slow orbit while the day moves on round the tree
    dayArc: (u, d, cam) => {
      far(cam);
      const k = 0.4 * (u / d) + 0.6 * smooth(u / d);
      const a = lerp(-1.75, -0.95, k);
      cam.position.set(Math.cos(a) * 78, 4 + k * 6, Math.sin(a) * 78);
      cam.lookAt(0, TOP * 0.42, 0);
      cam.fov = 40;
      cam.updateProjectionMatrix();
    },
  };
  const sunAt = (shot, t) => {
    if (shot === 'dayArc') {
      const k = clamp01((t - 423.2) / 11);
      const a = lerp(2.2, 0.7, k);
      return [Math.cos(a) * 0.9, lerp(0.45, 0.14, k), Math.sin(a) * 0.9];
    }
    if (shot === 'crown') return [0.4, 0.5, 0.6];
    return [-0.5, 0.3, 0.8];
  };
  return {scene, shots, exp: 1.0, update(t, cam, shot) {
    sky.update(t, cam);
    const sd = new THREE.Vector3(...sunAt(shot, t)).normalize();
    sky.u.uSun.value.copy(sd);
    L.sun.position.copy(sd).multiplyScalar(400);
    gm.uniforms.uSun.value.copy(sd);
    const storm = shot === 'crown' ? 1 : 0;
    sky.u.uClouds.value = 0.45 + storm * 0.5;
    sky.u.uCloudC.value.set(storm ? '#8d939a' : '#e8ddd0');
    sky.u.uTop.value.set(storm ? '#5d6670' : '#4f7fb0');
    scene.fog.color.set(storm ? '#9ea4a8' : '#cfd3cf');
    L.sun.intensity = storm ? 1.2 : 2.6;
    const late = shot === 'dayArc' ? clamp01((t - 423.2) / 11) : 0;
    L.sun.color.set('#ffe5bf').lerp(new THREE.Color('#ffb36a'), late);
    sky.u.uHor.value.set('#e9d7b8').lerp(new THREE.Color('#f0b47a'), late);
    tree.update(t);
    const sh = tree.leavesMesh.material.userData.shader;
    if (sh) {
      const w = storm ? 2.6 : 0.6;
      sh.uniforms.uWindStrength.value.set(w, 0, w * 0.7);
      sh.uniforms.uWindFrequency.value = storm ? 1.4 : 0.6;
    }
    twig.rotation.z = Math.sin(t * 1.3) * 0.03;
    wasp.userData.pose(t, 0);
    pollen.userData.update(t);
    twig.visible = shot === 'waspScale' || shot === 'pullBack';
    men.forEach((m) => (m.visible = shot === 'craneUp'));
  }};
}
