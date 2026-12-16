import * as THREE from 'three';
import {fbm, loadObj, makeOcean, makeSky, ride, rig} from '../lib.js';
import {groundMat, lights} from './common.js';
import SAIL from '../sailship.js';
import DHOW from '../boatwsail.js';
import VIKING from '../vikingboat.js';
import {lerp, smooth} from '../../kit/util.js';

// The open sea: fleets of tall ships, Arab dhows, Norse longships, a rocky
// coast. One ocean, re-lit per shot. Units: metres; ships sail toward +z.
const LOOKS = {
  day: {top: '#3d6f9e', hor: '#cfd9de', sun: [0.5, 0.45, 0.6], sunC: '#fff2d8', clouds: 0.55, cloudC: '#eef0f0', fog: '#b9c6cc', fogD: 0.0012, deep: '#0d3442', crest: '#2b6672', skyC: '#a7bccb', exp: 1.0},
  sunset: {top: '#3a3d5c', hor: '#f0a060', sun: [-0.2, 0.06, 1], sunC: '#ffb066', clouds: 0.5, cloudC: '#c98a70', fog: '#c08a6e', fogD: 0.0014, deep: '#141c2a', crest: '#3a3a44', skyC: '#d89a78', exp: 1.0},
  golden: {top: '#4c6e92', hor: '#f2c48a', sun: [0.6, 0.16, 0.8], sunC: '#ffd090', clouds: 0.4, cloudC: '#efd2b2', fog: '#d2b99a', fogD: 0.0013, deep: '#12303c', crest: '#3c6266', skyC: '#d8c2a6', exp: 1.0},
  fog: {top: '#8a949a', hor: '#b8bcbc', sun: [0.3, 0.3, 0.9], sunC: '#f4efe4', clouds: 0.0, cloudC: '#bbbbbb', fog: '#a9b0b2', fogD: 0.012, deep: '#1c2a30', crest: '#40545a', skyC: '#aab3b6', exp: 1.05},
};
const SHOT_LOOK = {fleet: 'day', dhowsLow: 'sunset', dhowsWide: 'golden', vikings: 'fog', galleons: 'day', crossing: 'day', coastDhow: 'golden', coastViking: 'day', tallArc: 'sunset', tallLow: 'sunset'};

export default function sea() {
  const scene = new THREE.Scene();
  const sky = makeSky({});
  scene.add(sky.mesh);
  scene.fog = new THREE.FogExp2('#b9c6cc', 0.0012);
  const ocean = makeOcean({
    waves: [[0.9, 0.4, 64, 0.75, 0.5], [0.6, -0.8, 37, 0.45, 0.55], [1.0, 0.1, 19, 0.22, 0.6], [0.3, 0.95, 11, 0.12, 0.5]],
    chop: 0.22, foam: 0.12, size: 1500, seg: 380, spec: 0.8,
  });
  scene.add(ocean.mesh);
  const L = lights(scene, {});

  const flutter = {value: 0};
  const ship = (text, colors, S, draft, len, beam) => {
    const obj = loadObj(text, colors, {flutter, scale: S});
    const g = new THREE.Group();
    const pitch = new THREE.Group();
    pitch.add(obj);
    g.add(pitch);
    scene.add(g);
    return {g, pitch, S, draft: draft * S, len: len * S, beam: beam * S};
  };
  const BRIT = {DarkRed: '#5a2a1c', DarkWood: '#3a2414', Fabric: '#e6dcc4', LightWood: '#9a6a40', Wood: '#5c3a22'};
  const SPAN = {DarkRed: '#8a6a20', DarkWood: '#2a1a10', Fabric: '#d8c8a0', LightWood: '#7a4a2a', Wood: '#4a2c18'};
  const DH = {DarkWood: '#4a2c18', LightWood: '#a8784a', Sail: '#efe2c4', Steel: '#555'};
  const VK = {DarkWood: '#3a2414', LightWood: '#8a6038', Red: '#8a2a20', White: '#e8e0cc', Wood: '#6a4426'};
  const tall = [0, 1, 2].map(() => ship(SAIL, BRIT, 8, 0.5, 3.2, 0.8));
  const spanish = ship(SAIL, SPAN, 8.5, 0.5, 3.2, 0.8);
  const dhows = [0, 1].map(() => ship(DHOW, DH, 18, 0.06, 0.38, 0.19));
  const vik = [0, 1, 2].map(() => ship(VIKING, VK, 5, 0.25, 1.9, 0.75));
  const all = [...tall, spanish, ...dhows, ...vik];

  // the coast: cliffs and green headlands west of x = -90
  const CH = (x, z) => 70 * smooth((-x - 80) / 90) * (0.55 + 0.9 * fbm(x * 0.006, z * 0.004, 4)) - 8 + 6 * fbm(x * 0.03, z * 0.03, 2);
  const cg = new THREE.PlaneGeometry(700, 3000, 180, 500).rotateX(-Math.PI / 2);
  const cp = cg.attributes.position;
  for (let i = 0; i < cp.count; i++) cp.setY(i, CH(cp.getX(i) - 330, cp.getZ(i)));
  cg.computeVertexNormals();
  const cm = groundMat({c1: '#5a5548', c2: '#6f7a3a', c3: '#8a8270', scale: 0.02, fogD: 0.0012});
  const coast = new THREE.Mesh(cg, cm);
  coast.position.x = -330;
  scene.add(coast);

  const place = (s, x, z, t, heading = 0) => {
    const rd = ride(ocean.height, x, z, t, s.len, s.beam, s.draft);
    s.g.visible = true;
    s.g.position.set(x, rd.y, z);
    s.g.rotation.y = heading;
    s.pitch.rotation.set(rd.pitch, 0, rd.roll);
  };
  const V = 2.4; // knots-ish, all ships
  const layout = (shot, t, t0) => {
    all.forEach((s) => (s.g.visible = false));
    const z = (dz = 0, v = V) => (t - t0) * v + dz;
    if (shot === 'fleet') tall.forEach((s, i) => place(s, i * 26, z(-i * 70), t));
    if (shot === 'dhowsLow' || shot === 'dhowsWide') dhows.forEach((s, i) => place(s, i * 22 - 6, z(-i * 30, 3), t, 0.1));
    if (shot === 'vikings') vik.forEach((s, i) => place(s, i * 14, z(-i * 26, 3.2), t));
    if (shot === 'galleons') {
      place(tall[0], 0, z(0), t);
      place(spanish, 70, z(-90), t);
    }
    if (shot === 'crossing' || shot === 'tallArc' || shot === 'tallLow') place(tall[0], 0, z(0, 2.8), t);
    if (shot === 'coastDhow') dhows.forEach((s, i) => place(s, -40 + i * 16, z(-i * 26, 3), t));
    if (shot === 'coastViking') vik.forEach((s, i) => place(s, -36 + i * 12, z(-i * 24, 3.2), t));
  };
  const at = (s, dy = 0) => [s.g.position.x, s.g.position.y + dy, s.g.position.z];
  const shots = {
    // a high wide truck beside the fleet in line ahead
    fleet: (u, d, cam) => rig(cam, u, d, {pos: [[180, 60, -160], [170, 55, -40]], look: [[20, 6, -80], [20, 8, 10]], fov: [36, 34]}),
    // low dolly at the waterline beside a dhow at sunset
    dhowsLow: (u, d, cam) => rig(cam, u, d, {pos: [[-26, 2.2, -14 + 0], [-22, 2.6, 4]], look: [[-6, 6, -2], [-6, 7, 12]], fov: [36, 34]}),
    // crane down from high behind the dhows toward the sun
    dhowsWide: (u, d, cam) => rig(cam, u, d, {pos: [[-30, 50, -70], [-10, 8, -40]], look: [[10, 0, 60], [10, 8, 60]], fov: [40, 36]}),
    // tracking alongside the longships in the fog
    vikings: (u, d, cam) => rig(cam, u, d, {pos: [[-18, 3.5, -10], [-17, 4, 6]], look: [[6, 3, 6], [6, 3.5, 24]], fov: [38, 36], drift: 0.4}),
    // low arc round two great ships
    galleons: (u, d, cam) => rig(cam, u, d, {pos: [[40, 3, 70], [-30, 5, 60]], look: [[20, 18, -20], [20, 20, -10]], fov: [36, 38]}),
    // the drone pulls back and up until the ship is a speck on the ocean
    crossing: (u, d, cam) => rig(cam, u, d, {pos: [[30, 14, 60], [160, 260, 360]], look: [[0, 10, 20], [0, 0, 50]], fov: [38, 42]}),
    // aerial lateral track between the coast and the boats hugging it
    coastDhow: (u, d, cam) => rig(cam, u, d, {pos: [[60, 70, -20], [70, 70, 30]], look: [[-70, 0, 20], [-70, 0, 70]], fov: [40, 40]}),
    coastViking: (u, d, cam) => rig(cam, u, d, {pos: [[-150, 90, -40], [-140, 80, 20]], look: [[-30, 0, 10], [-30, 0, 60]], fov: [42, 40]}),
    // the tall ship at sunset: an arc from off the bow round to the beam
    tallArc: (u, d, cam) => {
      const k = 0.4 * (u / d) + 0.6 * smooth(u / d);
      const a = lerp(1.15, 0.2, k);
      const s = tall[0].g.position;
      cam.position.set(s.x + Math.cos(a) * 85, 9, s.z + Math.sin(a) * 85);
      cam.lookAt(s.x, 16, s.z);
      cam.fov = 36;
      cam.updateProjectionMatrix();
    },
    // at the waterline along the hull, tilting up the towering sails
    tallLow: (u, d, cam) => rig(cam, u, d, {pos: [[-22, 1.8, -40], [-18, 1.6, -8]], look: [[0, 12, -10], [0, 26, 12]], fov: [44, 50]}),
  };
  // ships are laid out relative to the middle of their shot, so each shot's
  // framing is fixed; the same layout is used again in update()
  let t0 = 0;
  const wrap = {};
  for (const [k, f] of Object.entries(shots)) {
    wrap[k] = (u, d, cam, t) => {
      t0 = t - u + d / 2;
      layout(k, t, t0);
      cam.near = 0.3;
      cam.up.set(0, 1, 0);
      f(u, d, cam, t);
      return {exp: LOOKS[SHOT_LOOK[k]].exp};
    };
  }
  return {scene, shots: wrap, exp: 1.0, update(t, cam, shot, u) {
    const lk = LOOKS[SHOT_LOOK[shot]];
    layout(shot, t, t0);
    flutter.value = t;
    sky.u.uTop.value.set(lk.top);
    sky.u.uHor.value.set(lk.hor);
    sky.u.uGround.value.set(lk.fog);
    sky.u.uSun.value.set(...lk.sun).normalize();
    sky.u.uSunC.value.set(lk.sunC);
    sky.u.uClouds.value = lk.clouds;
    sky.u.uCloudC.value.set(lk.cloudC);
    sky.update(t, cam);
    scene.fog.color.set(lk.fog);
    scene.fog.density = lk.fogD;
    const o = ocean.u;
    o.uDeep.value.set(lk.deep);
    o.uCrest.value.set(lk.crest);
    o.uSky.value.set(lk.skyC);
    o.uFog.value.set(lk.fog);
    o.uFogD.value = lk.fogD;
    o.uSun.value.copy(sky.u.uSun.value);
    o.uSunC.value.set(lk.sunC);
    ocean.update(t, cam);
    cm.uniforms.uFog.value.set(lk.fog);
    cm.uniforms.uFogD.value = lk.fogD;
    cm.uniforms.uSun.value.copy(sky.u.uSun.value);
    coast.visible = shot.startsWith('coast');
    L.sun.position.copy(sky.u.uSun.value).multiplyScalar(500);
    L.sun.color.set(lk.sunC);
    L.sun.intensity = lk === LOOKS.fog ? 0.8 : 2.4;
    L.hemi.color.set(lk.skyC);
    L.hemi.intensity = lk === LOOKS.fog ? 1.5 : 1.0;
  }};
}
