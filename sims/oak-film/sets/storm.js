import * as THREE from 'three';
import {NOISE, loadObj, makeOcean, makePerson, ride, rig} from '../lib.js';
import {lights} from './common.js';
import SAIL from '../sailship.js';
import BOAT from '../boat.js';
import {clamp01, lerp, rng, smooth} from '../../kit/util.js';

// Weather at sea. mode 'storm': a tall ship in a night gale, men in the
// rigging, the crow's nest; 'ice': the same ship in snow and icy wind;
// 'rough': daylight, a rough (not stormy) sea and a small open boat.
// Units: metres. The ship is 51 m long; the swell is scaled to match.
const FLASHES = [155.0, 159.3, 170.6, 179.8, 186.4, 193.6];

export default function storm({mode = 'storm'} = {}) {
  const ICE = mode === 'ice', ROUGH = mode === 'rough';
  const scene = new THREE.Scene();
  const FOG = new THREE.Color(ROUGH ? '#8f9aa0' : ICE ? '#3a4652' : '#1a232c');
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {uTime: {value: 0}, uFlash: {value: 0}, uBolt: {value: new THREE.Vector3(-0.55, 0.32, 0.77)}, uLo: {value: FOG.clone()}, uHi: {value: new THREE.Color(ROUGH ? '#56626c' : ICE ? '#141c26' : '#070b10')}, uCl: {value: new THREE.Color(ROUGH ? '#a7aeb2' : ICE ? '#4a5664' : '#20262c')}},
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix*modelViewMatrix*vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */ `
uniform float uTime, uFlash; uniform vec3 uBolt, uLo, uHi, uCl; varying vec3 vDir;
${NOISE}
void main(){
  vec3 d = normalize(vDir); float y = d.y;
  vec3 col = mix(uLo, uHi, smoothstep(0.0, 0.45, y));
  vec2 uv = d.xz/(max(y, 0.0) + 0.12);
  float cl = fbm(uv*0.9 + vec2(uTime*0.05, uTime*0.015)), cl2 = fbm(uv*2.3 - vec2(uTime*0.08, 0.0));
  float cloud = smoothstep(0.35, 0.8, cl*0.75 + cl2*0.35);
  col = mix(col, uCl, cloud*0.65*smoothstep(-0.02, 0.15, y));
  float near = pow(max(dot(d, normalize(uBolt)), 0.0), 6.0);
  col += uFlash*(vec3(0.3, 0.33, 0.45)*(0.25 + cloud) + vec3(0.6, 0.65, 0.9)*near*1.4);
  col = mix(col, uLo, smoothstep(0.02, -0.05, y));
  gl_FragColor = vec4(col, 1.0);
}`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), skyMat);
  sky.frustumCulled = false;
  scene.add(sky);
  scene.fog = new THREE.FogExp2(FOG, ROUGH ? 0.006 : 0.0055);
  const ocean = makeOcean({
    waves: ROUGH
      ? [[0.94, 0.34, 30, 0.9, 0.55], [0.72, -0.69, 18, 0.5, 0.6], [0.99, 0.12, 10, 0.25, 0.65], [0.4, 0.92, 6, 0.12, 0.55]]
      : [[0.94, 0.34, 120, 3.6, 0.55], [0.72, -0.69, 70, 2.0, 0.6], [0.99, 0.12, 38, 1.0, 0.7], [0.4, 0.92, 20, 0.45, 0.6]],
    chop: ROUGH ? 0.35 : 0.9,
    deep: ROUGH ? '#1a3036' : ICE ? '#0e1c24' : '#03090b', crest: ROUGH ? '#4a6a6c' : ICE ? '#2e4a54' : '#12282a',
    skyC: ROUGH ? '#9aa6ac' : ICE ? '#5a6a78' : '#26303a', foam: ROUGH ? 0.35 : 0.6, fog: FOG.getStyle(), fogD: ROUGH ? 0.006 : 0.0055,
    spec: ROUGH ? 0.25 : 0.1, sun: [0.3, 0.5, -0.6], sunC: '#dfe6ee', size: 900, seg: 400,
  });
  scene.add(ocean.mesh);
  const L = lights(scene, {sky: ROUGH ? '#c0c8cc' : ICE ? '#7d90a6' : '#6d7f92', ground: '#0a1418', hemi: ROUGH ? 1.4 : 1.5, sun: ROUGH ? '#e8ecee' : '#a9bcd0', sunI: ROUGH ? 1.4 : 1.1, dir: [-40, 60, 30]});

  const flutter = {value: 0};
  let S, boat, pitchG, sailors = [], nest;
  const ship = new THREE.Group();
  pitchG = new THREE.Group();
  ship.add(pitchG);
  scene.add(ship);
  if (ROUGH) {
    S = 12;
    boat = loadObj(BOAT, {DarkWood: '#3a2414', Wood: '#6a4426'}, {scale: S});
    pitchG.add(boat);
    const rower = makePerson({coat: '#4a4f3a'});
    rower.scale.setScalar(0.9);
    rower.userData.limbs.legL.rotation.x = rower.userData.limbs.legR.rotation.x = -1.4;
    rower.position.set(0, 0.25, -1.0);
    pitchG.add(rower);
    sailors.push(rower);
  } else {
    S = 8;
    const COLORS = ICE
      ? {DarkRed: '#5a4a48', DarkWood: '#4a3c34', Fabric: '#d8e2e8', LightWood: '#9a8a7c', Wood: '#6a5a50'}
      : {DarkRed: '#5a3a28', DarkWood: '#3a2414', Fabric: '#b9ab8c', LightWood: '#8a5634', Wood: '#5c3a22'};
    pitchG.add(loadObj(SAIL, COLORS, {flutter, scale: S}));
    // the crow's nest: a platform with a rail, high on the mainmast
    nest = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({color: ICE ? '#7a6c62' : '#4a3020', roughness: 0.9});
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.1, 0.25, 16), wood);
    const rail = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.06, 6, 24).rotateX(Math.PI / 2), wood);
    rail.position.y = 1.0;
    nest.add(plat, rail);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 5), wood);
      p.position.set(Math.cos(a) * 1.25, 0.5, Math.sin(a) * 1.25);
      nest.add(p);
    }
    nest.position.set(0, 3.05 * S, 0.05 * S);
    pitchG.add(nest);
    // a lookout in the nest, seen from behind (faces the bow, +z)
    const look = makePerson({coat: ICE ? '#5a6068' : '#2e3338'});
    look.position.set(-0.75, 0.12, 0.35);
    look.rotation.y = -Math.PI / 2;
    nest.add(look);
    sailors.push(look);
    // men climbing the shrouds on the windward side
    for (let i = 0; i < 4; i++) {
      const m = makePerson({coat: ['#2e3338', '#3a3226', '#30302a', '#3a2e2a'][i]});
      m.scale.setScalar(0.95);
      pitchG.add(m);
      sailors.push(m);
    }
    // stern lanterns
    const lampMat = new THREE.MeshBasicMaterial({color: '#ffc46a'});
    for (const x of [-0.55, 0.55]) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), lampMat);
      lamp.position.set(x * S, 1.55 * S, -2.35 * S);
      pitchG.add(lamp);
    }
    const ll = new THREE.PointLight('#ffb35c', 300, 60, 2);
    ll.position.set(0, 1.7 * S, -2.6 * S);
    pitchG.add(ll);
  }
  const climbers = sailors.slice(1);
  // shroud line, ship-local: from the rail up to below the nest
  const SH0 = new THREE.Vector3(-0.75 * S, 1.25 * S, -0.1 * S), SH1 = new THREE.Vector3(-0.15 * S, 2.95 * S, 0);

  // lightning bolt
  const r = rng(7);
  const boltPts = [];
  let bp = new THREE.Vector3(-480, 380, 680);
  for (let i = 0; i < 26; i++) {
    boltPts.push(bp.clone());
    bp = bp.clone().add(new THREE.Vector3((r() - 0.5) * 34, -16 - r() * 6, (r() - 0.5) * 22));
  }
  const boltMat = new THREE.LineBasicMaterial({color: '#e8eeff', transparent: true, opacity: 0, fog: false});
  const bolt = new THREE.Line(new THREE.BufferGeometry().setFromPoints(boltPts), boltMat);
  bolt.visible = mode === 'storm';
  scene.add(bolt);

  // rain streaks (storm), snow (ice), nothing (rough)
  const N = ICE ? 6000 : 5200;
  const seeds = new Float32Array(N * 4);
  const rr = rng(11);
  for (let i = 0; i < N; i++) seeds.set([rr(), rr(), rr(), ICE ? 2 + rr() * 2 : 26 + rr() * 10], i * 4);
  const pos = new Float32Array(N * (ICE ? 3 : 6));
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const precip = ICE
    ? new THREE.Points(pg, new THREE.PointsMaterial({color: '#e8eef4', size: 0.09, transparent: true, opacity: 0.85, depthWrite: false}))
    : new THREE.LineSegments(pg, new THREE.LineBasicMaterial({color: '#aebdcc', transparent: true, opacity: 0.32, depthWrite: false}));
  precip.frustumCulled = false;
  precip.visible = !ROUGH;
  scene.add(precip);

  const flashAt = (t) => {
    if (mode !== 'storm') return 0;
    let f = 0;
    for (const s of FLASHES) {
      const u = t - s;
      f += Math.exp(-((u / 0.05) ** 2)) + 0.7 * Math.exp(-(((u - 0.2) / 0.06) ** 2));
      if (u > 0) f += 0.22 * Math.exp(-u / 0.5);
    }
    return Math.min(f, 1);
  };
  const SPEED = ROUGH ? 0.8 : 3.0;
  const shipAt = (t) => {
    const z = SPEED * t;
    const len = ROUGH ? 0.33 * S : 3.2 * S, beam = ROUGH ? 0.18 * S : 0.8 * S;
    const rd = ride(ocean.height, 0, z, t, len, beam, ROUGH ? 0.03 * S : 0.5 * S);
    return {z, y: rd.y, pitch: rd.pitch, roll: rd.roll * (ROUGH ? 1.6 : 1.3)};
  };
  // a point in the ship's own frame → world
  const W = (x, y, z) => pitchG.localToWorld(new THREE.Vector3(x, y, z));
  const inShip = (cam, p, l) => {
    ship.updateMatrixWorld(true);
    cam.position.copy(W(...p));
    cam.up.copy(W(0, 1, 0).sub(W(0, 0, 0)).normalize().lerp(new THREE.Vector3(0, 1, 0), 0.6).normalize());
    cam.lookAt(W(...l));
  };
  const lerp3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const ck = (u, d) => 0.4 * (u / d) + 0.6 * smooth(u / d);
  const shots = {
    // crane up the shrouds past the climbing men, toward the top of the mast
    mastClimb: (u, d, cam) => {
      const k = ck(u, d);
      inShip(cam, lerp3([-2.4 * S, 1.6 * S, -1.6 * S], [-2.0 * S, 3.0 * S, -1.2 * S], k), lerp3([-0.3 * S, 1.8 * S, 0], [-0.1 * S, 3.3 * S, 0], k));
      cam.fov = 40;
      cam.updateProjectionMatrix();
    },
    // the small boat on a rough sea, camera low on the water beside it
    smallBoat: (u, d, cam, t) => {
      const sp = shipAt(t);
      rig(cam, u, d, {pos: [[-15, 2.0, sp.z - 14], [-13, 1.8, sp.z - 7]], look: [[0, 1.0, sp.z], [0, 0.8, sp.z + 2]], fov: [38, 36]});
      cam.position.y += ocean.height(cam.position.x, cam.position.z, t) * 0.6 + 0.6;
      cam.updateMatrixWorld();
    },
    // from the deck all the way up the mainmast to the crow's nest
    toNest: (u, d, cam) => {
      const k = ck(u, d);
      inShip(cam, lerp3([1.4 * S, 1.45 * S, -1.2 * S], [0.9 * S, 3.4 * S, -0.7 * S], k), lerp3([0, 2.2 * S, 0], [0, 3.15 * S, 0.05 * S], k));
      cam.fov = 42;
      cam.updateProjectionMatrix();
    },
    // the view from the nest: the deck far below, every roll magnified
    nestPOV: (u, d, cam) => {
      const k = ck(u, d);
      inShip(cam, [1.25 * S, 3.4 * S, -0.25 * S], lerp3([1.0 * S, 0.8 * S, -0.9 * S], [1.25 * S, 0.7 * S, 0.3 * S], k));
      cam.fov = 58;
      cam.updateProjectionMatrix();
    },
    // outside, level with the masthead: the nest sweeping across the sky
    nestWide: (u, d, cam, t) => {
      const sp = shipAt(t);
      rig(cam, u, d, {pos: [[-75, 3.4 * S, sp.z - 30], [-70, 3.0 * S, sp.z - 5]], look: [[0, 2.6 * S, sp.z], [0, 2.6 * S, sp.z + 4]], fov: [40, 36]});
    },
    // over the lookout's shoulder from behind, out across the heaving sea
    lookout: (u, d, cam) => {
      const k = ck(u, d);
      inShip(cam, lerp3([0.9, 26.7, 1.75], [0.75, 26.6, 1.6], k), lerp3([-60, 18, -30], [-60, 19, -24], k));
      cam.fov = 44;
      cam.updateProjectionMatrix();
    },
    // icy wind: a slow push toward the frozen ship plunging through the swell
    icy: (u, d, cam, t) => {
      const sp = shipAt(t);
      rig(cam, u, d, {pos: [[-60, 14, sp.z + 70], [-42, 12, sp.z + 42]], look: [[0, 1.8 * S, sp.z], [0, 2.0 * S, sp.z]], fov: [38, 36], drift: 0.6});
    },
  };
  return {scene, shots, exp: ROUGH ? 0.95 : 1.05, update(t, cam, shot, u) {
    const fl = flashAt(t);
    const sp = shipAt(t);
    ship.position.set(0, sp.y, sp.z);
    pitchG.rotation.set(sp.pitch, 0, sp.roll);
    flutter.value = t;
    // climbers, moving up the shrouds; faces stay toward the mast, away from the camera
    climbers.forEach((m, i) => {
      const k = clamp01(0.15 + i * 0.2 + (t - 152.5) * 0.012);
      m.position.copy(SH0).lerp(SH1, k).add(new THREE.Vector3(0, -1.0, 0));
      m.rotation.set(-0.35, Math.PI / 2 - 0.2, 0);
      m.userData.walk(t * 0.4 + i, 0.5);
      m.visible = shot === 'mastClimb' || shot === 'toNest';
    });
    sky.position.copy(cam.position);
    skyMat.uniforms.uTime.value = t;
    skyMat.uniforms.uFlash.value = fl;
    ocean.u.uFlash.value = fl;
    ocean.update(t, cam);
    L.hemi.intensity = (ROUGH ? 1.4 : 1.5) + fl * 1.4;
    L.sun.intensity = (ROUGH ? 1.4 : 1.1) + fl * 2.0;
    boltMat.opacity = clamp01(fl * 1.4 - 0.3);
    bolt.position.copy(cam.position).setY(0);
    if (!ROUGH) {
      const c = cam.position;
      for (let i = 0; i < N; i++) {
        const a = seeds[i * 4], b = seeds[i * 4 + 1], cc = seeds[i * 4 + 2], v = seeds[i * 4 + 3];
        if (ICE) {
          const y = ((((b * 40 - v * t) % 40) + 40) % 40) - 20;
          const x = c.x + ((((a * 60 + t * 5 + Math.sin(t * 0.7 + cc * 30) * 0.6) % 60) + 60) % 60) - 30;
          pos.set([x, y + c.y, c.z + (cc - 0.5) * 60], i * 3);
        } else {
          const y = ((((b * 45 - v * t) % 45) + 45) % 45) - 18;
          const x = c.x + (a - 0.5) * 70 + (y + 18) * 0.22;
          const z = c.z + (cc - 0.5) * 70;
          pos.set([x, y + c.y, z, x + 0.28, y + c.y + 1.3, z], i * 6);
        }
      }
      pg.attributes.position.needsUpdate = true;
    }
  }};
}
