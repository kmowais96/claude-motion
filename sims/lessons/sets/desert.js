import * as THREE from 'three';
import {fbm, makeSky, rig} from '../../oak-film/lib.js';
import {groundMat, lights} from '../../oak-film/sets/common.js';
import {worshipper} from './masjid.js';
import {starfield} from './stars.js';

// Dunes under a deep night sky with the Milky Way, one small figure on a crest;
// and the same dunes at dawn. "He is the One who hears, the One who sees."

const DUNE = (x, z) => {
  // long transverse dunes with sharp crests, plus a slow swell
  const v = z * 0.018 + fbm(x * 0.004, z * 0.002) * 3.0;
  const ph = v - Math.floor(v); // (a plain % 1 goes negative, and pow() of that is NaN)
  const crest = Math.pow(ph < 0.7 ? ph / 0.7 : (1 - ph) / 0.3, 1.6);
  return crest * 14 + fbm(x * 0.002 + 5, z * 0.002) * 30 - 18;
};

export default function desert({mode = 'night'} = {}) {
  const scene = new THREE.Scene();
  const night = mode === 'night';
  const sky = night
    ? makeSky({top: '#020611', horizon: '#1a2238', sun: [0.4, -0.3, -1], sunColor: '#000', glow: 0, clouds: 0, stars: 0.55, ground: '#0b0d14'})
    : makeSky({top: '#4e6a96', horizon: '#f4c08a', sun: [0.2, 0.04, -1], sunColor: '#ffe2b0', sunSize: 0.9996, glow: 0.45, clouds: 0.2, cloudColor: '#c9a8a0', ground: '#a87a50'});
  scene.add(sky.mesh);
  const sf = night ? starfield(6000, {band: 0.6}) : null;
  if (sf) scene.add(sf);
  const N = 260, S = 2400;
  const g = new THREE.PlaneGeometry(S, S, N, N).rotateX(-Math.PI / 2);
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) P.setY(i, DUNE(P.getX(i), P.getZ(i)));
  g.computeVertexNormals();
  const sand = night
    ? groundMat({c1: '#4a4a5e', c2: '#62627a', c3: '#3a3a4a', scale: 0.05, fog: '#1a2034', fogD: 0.0009})
    : groundMat({c1: '#c08a52', c2: '#e2b47a', c3: '#a8703e', scale: 0.05, fog: '#e6b88a', fogD: 0.0012});
  if (night) {
    sand.uniforms.uSun.value.set(-0.5, 0.5, -0.6).normalize();
    sand.uniforms.uSunC.value.set('#7a8ac0');
    sand.uniforms.uAmb.value.set('#2a2e44');
  } else {
    sand.uniforms.uSun.value.set(0.2, 0.15, -1).normalize();
    sand.uniforms.uSunC.value.set('#ffd9a8');
    sand.uniforms.uAmb.value.set('#6a5a66');
  }
  const ground = new THREE.Mesh(g, sand);
  scene.add(ground);
  // heights as the coarse mesh actually renders them (the formula's sharp crests
  // fall between its 9 m vertices), so figure and cameras sit on visible sand
  const ray = new THREE.Raycaster(), dn = new THREE.Vector3(0, -1, 0), o = new THREE.Vector3();
  const meshH = (x, z) => {
    ray.set(o.set(x, 500, z), dn);
    const h = ray.intersectObject(ground)[0];
    return h ? h.point.y : DUNE(x, z);
  };
  // the figure on a crest, facing -z (toward the dawn sun), seen from behind
  const fz = -40, fx = 0;
  // find the local crest near (fx, fz)
  let best = fz, bh = -1e9;
  for (let z = fz - 30; z <= fz + 30; z += 0.5) {
    const h = meshH(fx, z);
    if (h > bh) {
      bh = h;
      best = z;
    }
  }
  const man = worshipper({thobe: night ? '#9a96a0' : '#efe8da', pose: night ? 'stand' : 'dua'});
  if (!night) man.userData.setPose('dua');
  const {armL, armR} = man.userData.limbs;
  if (night) {
    armL.rotation.set(0, 0, 0.06);
    armR.rotation.set(0, 0, -0.06);
  }
  man.position.set(fx, bh - (night ? 0.05 : 0.02), best);
  man.rotation.y = Math.PI; // face -z
  scene.add(man);
  const L = lights(scene, night
    ? {sky: '#3a4a7a', ground: '#0a0a12', hemi: 0.45, sun: '#8a9ad0', sunI: 0.6, dir: [-40, 50, -60]}
    : {sky: '#c9b0a0', ground: '#7a5a40', hemi: 0.7, sun: '#ffd0a0', sunI: 1.6, dir: [40, 12, -200]});
  const M = man.position;
  // cameras ride the dunes: y is given above the sand under the camera
  const onSand = (cam, h) => {
    cam.position.y = Math.max(cam.position.y, meshH(cam.position.x, cam.position.z) + h);
  };

  const shots = {
    // very wide: the Milky Way over the dunes, a slow tilt down to the small figure
    stars: (u, d, cam) => {
      const k = rig(cam, u, d, {pos: [[M.x + 14, M.y + 2, M.z + 70], [M.x + 10, M.y + 1.2, M.z + 50]], look: [[M.x - 60, M.y + 220, M.z - 400], [M.x, M.y + 3, M.z - 60]], fov: [50, 40], drift: 0.3});
      onSand(cam, 1.7);
      return {exp: 1.35};
    },
    // behind the figure: a slow crane up over his shoulder into the sky
    witness: (u, d, cam) => {
      rig(cam, u, d, {pos: [[M.x + 1.4, M.y + 0.6, M.z + 6.5], [M.x + 0.8, M.y + 1.6, M.z + 4.5]], look: [[M.x, M.y + 2.2, M.z - 20], [M.x - 6, M.y + 40, M.z - 200]], fov: [38, 44], drift: 0.06});
      return {exp: 1.35};
    },
    // dawn: a slow lateral truck along the dunes, the figure in dua on the crest
    dawn: (u, d, cam) => {
      rig(cam, u, d, {pos: [[M.x - 1.9, M.y + 0.8, M.z + 3.4], [M.x - 0.7, M.y + 0.78, M.z + 3.7]], look: [[M.x + 0.8, M.y + 0.62, M.z - 3], [M.x + 1.0, M.y + 0.62, M.z - 3]], fov: [34, 31], drift: 0.04});
      onSand(cam, 0.5);
      return {exp: 1.0};
    },
    // dawn, close behind him: hands raised, the sun ahead
    duaClose: (u, d, cam) => {
      rig(cam, u, d, {pos: [[M.x + 1.4, M.y + 0.9, M.z + 3.6], [M.x + 0.6, M.y + 1.0, M.z + 2.7]], look: [[M.x, M.y + 0.9, M.z - 20], [M.x, M.y + 1.2, M.z - 20]], fov: [36, 32], drift: 0.03});
      return {exp: 0.95};
    },
  };
  return {
    scene,
    shots,
    update(t, cam) {
      sky.update(t, cam);
      if (sf) sf.userData.update(t, cam);
      L.sun.target.position.copy(M);
    },
  };
}
