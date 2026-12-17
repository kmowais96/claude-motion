import * as THREE from 'three';
import {NOISE, fbm, makeSky, rig} from '../../oak-film/lib.js';
import {worshipper} from './masjid.js';
import {canopyField, groundMat, lights, motes} from '../../oak-film/sets/common.js';

// "The teacher is like a river. The river has water: do what you want. Drink it,
// jump in it, drown in it, bathe in it." A wide clear river in early-morning
// light winding down a green valley, the water always moving, mist on it,
// stones breaking the current near the bank. What you take from it is up to you.

const C = (z) => Math.sin(z * 0.035) * 9 + Math.sin(z * 0.011 + 1) * 14; // river centre line
const W = 7; // half width of the water
function height(x, z) {
  const d = Math.abs(x - C(z));
  const bank = Math.max(0, d - W);
  const bed = -1.1 * Math.max(0, 1 - d / W) ** 0.6;
  return bed + 0.55 * Math.min(1, bank / 3) + bank * bank * 0.006 + fbm(x * 0.03, z * 0.03) * Math.min(1, bank / 10) * 9;
}

function waterMat(sun, fog, fogD) {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {uTime: {value: 0}, uSun: {value: new THREE.Vector3(...sun).normalize()}, uFog: {value: new THREE.Color(fog)}, uFogD: {value: fogD}},
    vertexShader: `varying vec3 vW; varying float vE; attribute float edge; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; vE = edge; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `
uniform float uTime, uFogD; uniform vec3 uSun, uFog; varying vec3 vW; varying float vE;
${NOISE}
void main(){
  // the current runs toward +z; two layers of ripples slide with it at different speeds
  vec2 p1 = vec2(vW.x*0.55, vW.z*0.22 - uTime*0.9);
  vec2 p2 = vec2(vW.x*1.4 + 3.0, vW.z*0.7 - uTime*1.7);
  float e = 0.05;
  float h = fbm(p1) + 0.45*fbm(p2);
  float hx = fbm(p1 + vec2(e, 0.0)) + 0.45*fbm(p2 + vec2(e, 0.0));
  float hz = fbm(p1 + vec2(0.0, e)) + 0.45*fbm(p2 + vec2(0.0, e));
  vec3 n = normalize(vec3((h - hx)*2.2, 1.0, (h - hz)*2.2));
  vec3 v = normalize(cameraPosition - vW);
  float fr = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  vec3 deep = vec3(0.07, 0.19, 0.21), shallow = vec3(0.22, 0.36, 0.30), sky = vec3(0.55, 0.66, 0.70);
  vec3 col = mix(deep, shallow, smoothstep(0.35, 1.0, vE));
  col = mix(col, sky, 0.08 + 0.55*fr);
  vec3 r = reflect(-v, n);
  col += vec3(1.0, 0.92, 0.75)*pow(max(dot(r, uSun), 0.0), 90.0)*1.6;
  // foam: in streaks where the current is broken, and along the banks
  float foam = smoothstep(0.62, 0.8, fbm(vec2(vW.x*1.8, vW.z*0.5 - uTime*1.3)))*0.22 + smoothstep(0.8, 1.0, vE)*0.4*vnoise(vec2(vW.x*3.0, vW.z*1.2 - uTime*2.0));
  col = mix(col, vec3(0.95, 0.96, 0.92), foam);
  float d = length(cameraPosition - vW);
  col = mix(col, uFog, 1.0 - exp(-d*uFogD));
  gl_FragColor = vec4(col, 0.93 - 0.25*smoothstep(0.85, 1.0, vE));
}`,
  });
}

export default function river() {
  const scene = new THREE.Scene();
  const SUNV = [-0.55, 0.2, -0.8];
  const FOG = '#c4cfc8', FD = 0.004;
  const sky = makeSky({top: '#6f95b8', horizon: '#f1e2c4', sun: SUNV, sunColor: '#fff2d0', glow: 0.55, clouds: 0.3, cloudColor: '#f3ead8'});
  scene.add(sky.mesh);
  scene.fog = new THREE.FogExp2(FOG, FD);

  // the valley floor
  const N = 260, S = 520;
  const gg = new THREE.PlaneGeometry(S, S, N, N).rotateX(-Math.PI / 2);
  const gp = gg.attributes.position;
  for (let i = 0; i < gp.count; i++) gp.setY(i, height(gp.getX(i), gp.getZ(i)));
  gg.computeVertexNormals();
  const gm = groundMat({c1: '#4c5e2e', c2: '#7a8a44', c3: '#6a5a3a', scale: 0.35, fog: FOG, fogD: FD});
  gm.uniforms.uSun.value.set(...SUNV).normalize();
  gm.uniforms.uSunC.value.set('#ffe8c0');
  gm.uniforms.uAmb.value.set('#6a7a70');
  scene.add(new THREE.Mesh(gg, gm));

  // the water: a ribbon following the centre line, slightly wider than the bed
  const Z0 = -240, Z1 = 240, NZ = 480, NX = 24;
  const pos = [], edge = [], idx = [];
  for (let j = 0; j <= NZ; j++) {
    const z = Z0 + (Z1 - Z0) * (j / NZ);
    for (let i = 0; i <= NX; i++) {
      const s = i / NX * 2 - 1;
      pos.push(C(z) + s * (W + 0.6), -0.18, z);
      edge.push(Math.abs(s));
    }
  }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, b = a + NX + 1;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  wg.setAttribute('edge', new THREE.Float32BufferAttribute(edge, 1));
  wg.setIndex(idx);
  const water = waterMat(SUNV, FOG, FD);
  scene.add(new THREE.Mesh(wg, water));

  let s = 17;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  // stones along the near bank and a few in the current
  const stoneG = new THREE.DodecahedronGeometry(1, 1);
  const sgp = stoneG.attributes.position;
  for (let i = 0; i < sgp.count; i++) sgp.setY(i, sgp.getY(i) * 0.55);
  stoneG.computeVertexNormals();
  const stones = new THREE.InstancedMesh(stoneG, new THREE.MeshStandardMaterial({color: '#8a8478', roughness: 0.85}), 160);
  const o = new THREE.Object3D();
  const col = new THREE.Color();
  for (let i = 0; i < 160; i++) {
    const z = -60 + r() * 120;
    const side = i < 120 ? (r() < 0.5 ? -1 : 1) : (r() - 0.5) * 0.9;
    const x = C(z) + side * (i < 120 ? W - 0.6 + r() * 2.4 : W);
    const sc = 0.2 + r() * (i < 120 ? 0.7 : 0.5);
    o.position.set(x, height(x, z) * 0.6 - 0.1, z);
    o.rotation.set(r(), r() * 6, r());
    o.scale.set(sc * (1 + r()), sc, sc * (1 + r() * 0.6));
    o.updateMatrix();
    stones.setMatrixAt(i, o.matrix);
    stones.setColorAt(i, col.set('#7a766c').lerp(new THREE.Color('#b0a690'), r()));
  }
  scene.add(stones);

  // trees on both banks, thinning up the slopes
  const TP = [];
  for (let i = 0; i < 700; i++) {
    const z = -230 + r() * 460;
    const side = r() < 0.5 ? -1 : 1;
    const x = C(z) + side * (W + 7 + r() ** 1.6 * 90);
    const sc = 1.8 + r() * 2.4;
    if (Math.abs(z - 30) < 6 && Math.abs(x - C(z)) < W + 24) continue; // keep the bridge's approaches clear
    TP.push([x, height(x, z), z, sc, r()]);
  }
  scene.add(canopyField(TP.length, (i) => {
    const [x, y, z, sc, k] = TP[i];
    return [x, y + sc * 2.1, z, sc, k];
  }, {c1: '#2f4626', c2: '#6a7e3a'}));
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.2, 1, 6).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({color: '#4a3a2a', roughness: 1}), TP.length);
  TP.forEach(([x, y, z, sc], i) => {
    o.position.set(x, y - 0.3, z);
    o.rotation.set(0, 0, 0);
    o.scale.set(sc * 0.45, sc * 2.0, sc * 0.45);
    o.updateMatrix();
    trunks.setMatrixAt(i, o.matrix);
  });
  scene.add(trunks);
  // reeds at the water's edge
  const reedG = new THREE.ConeGeometry(0.014, 0.9, 3).translate(0, 0.45, 0);
  const reeds = new THREE.InstancedMesh(reedG, new THREE.MeshStandardMaterial({color: '#55683a', roughness: 1}), 1400);
  for (let i = 0; i < 1400; i++) {
    const z = -80 + r() * 160;
    const side = r() < 0.5 ? -1 : 1;
    const x = C(z) + side * (W - 0.2 + r() * 1.6);
    o.position.set(x, height(x, z) - 0.1, z);
    o.rotation.set((r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3);
    o.scale.setScalar(0.6 + r() * 0.8);
    o.updateMatrix();
    reeds.setMatrixAt(i, o.matrix);
  }
  scene.add(reeds);

  // morning mist lying on the water
  const glint = motes(160, [-20, 0.1, -20, 40, 3, 50], {size: 0.04, color: '#fff4d8', opacity: 0.6});
  scene.add(glint);
  // a wooden footbridge arching over the river, and two people crossing it
  // together (relationships), seen only from behind or far off
  const ZB = 30, XB0 = C(ZB) - W - 3, XB1 = C(ZB) + W + 3;
  const deckY = (x) => (x < XB0 || x > XB1 ? -1e9 : 0.7 + 1.3 * Math.sin(Math.PI * (x - XB0) / (XB1 - XB0)));
  const groundY = (x) => Math.max(deckY(x), height(x, ZB));
  const plankM = new THREE.MeshStandardMaterial({color: '#7a5a3a', roughness: 0.9});
  const NP = Math.ceil((XB1 - XB0) / 0.32);
  const planks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.07, 1.7), plankM, NP);
  for (let i = 0; i < NP; i++) {
    const x = XB0 + (i + 0.5) * 0.32;
    const sl = (deckY(x + 0.05) - deckY(x - 0.05)) / 0.1;
    o.position.set(x, deckY(x), ZB);
    o.rotation.set(0, 0, Math.atan(sl));
    o.scale.setScalar(1);
    o.updateMatrix();
    planks.setMatrixAt(i, o.matrix);
  }
  scene.add(planks);
  for (const zs of [-0.8, 0.8]) {
    const pts = [];
    for (let x = XB0; x <= XB1 + 1e-6; x += (XB1 - XB0) / 30) pts.push(new THREE.Vector3(x, deckY(x) + 0.95, ZB + zs));
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.04, 6, false), plankM));
    for (let x = XB0 + 0.2; x < XB1; x += 1.4) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.0, 0.08), plankM);
      post.position.set(x, deckY(x) + 0.5, ZB + zs);
      scene.add(post);
    }
  }
  const pair = [worshipper({thobe: '#e8e0d0', pose: 'stand'}), worshipper({thobe: '#8a7a64', cap: '#e8e0d0', pose: 'stand'})];
  for (const p of pair) {
    const {armL, armR} = p.userData.limbs;
    armL.rotation.set(0, 0, 0.08);
    armR.rotation.set(0, 0, -0.08);
  }
  for (const p of pair) {
    p.rotation.y = Math.PI / 2; // walking toward +x, across
    scene.add(p);
  }
  const walkX = (tt, i) => XB0 - 7 + Math.min(Math.max(0, tt), 60) * 0.8 - i * 0.15;
  lights(scene, {sky: '#c8d8e8', ground: '#5a6a40', hemi: 1.0, sun: '#ffe8c0', sunI: 2.4, dir: [SUNV[0] * 100, SUNV[1] * 100, SUNV[2] * 100]});

  const at = (z, dx = 0, y = 0) => [C(z) + dx, y, z];
  const on = (z, dx, y) => [C(z) + dx, Math.max(0, height(C(z) + dx, z)) + y, z];
  const shots = {
    // low over the water, travelling downstream with the current
    flow: (u, d, cam) => {
      const z0 = -30, z1 = -30 + d * 1.6;
      rig(cam, u, d, {pos: [at(z0, -1.5, 1.1), at(z1, -1.0, 1.0)], look: [at(z0 + 30, 0, 0.2), at(z1 + 30, 1, 0.3)], fov: [44, 42], drift: 0.06});
      return {exp: 1.0};
    },
    // high over the valley: the river winding away into the morning haze
    valley: (u, d, cam) => {
      rig(cam, u, d, {pos: [at(-60, -18, 30), at(-50, -14, 27)], look: [at(30, 0, 0), at(40, 3, 0)], fov: [46, 42], drift: 0.2});
      return {exp: 1.0};
    },
    // on the near bank among the stones: the water running past, close
    bank: (u, d, cam) => {
      rig(cam, u, d, {pos: [on(10, -W + 2.2, 0.75), on(13, -W + 2.4, 0.7)], look: [at(26, -W + 2.5, 0.0), at(29, -W + 3, 0.0)], fov: [40, 36], drift: 0.03});
      return {exp: 1.0};
    },
    // behind the two as they cross the bridge together
    bridge: (u, d, cam, tt) => {
      const x = walkX(tt, 0);
      const cy = (dx) => Math.max(groundY(x + dx) + 0.6, groundY(x) + 2.0);
      rig(cam, u, d, {pos: [[x - 4.6, cy(-4.6), ZB - 1.4], [x - 4.2, cy(-4.2), ZB - 1.1]], look: [[x + 4, groundY(x) + 0.3, ZB + 0.3], [x + 4, groundY(x) + 0.3, ZB + 0.2]], fov: [42, 40], drift: 0.03});
      return {exp: 1.0};
    },
    // from downstream, low on the water: the bridge, two small figures on it
    bridgeWide: (u, d, cam) => {
      rig(cam, u, d, {pos: [at(ZB + 30, -2, 1.2), at(ZB + 26, -1, 1.3)], look: [at(ZB, 0, 2.2), at(ZB, 0.5, 2.2)], fov: [38, 34], drift: 0.05});
      return {exp: 1.0};
    },
    // across: the far bank, the water sliding through the frame
    across: (u, d, cam) => {
      rig(cam, u, d, {pos: [on(0, -W - 0.5, 1.5), on(4, -W - 0.5, 1.4)], look: [at(2, W + 6, 1.2), at(6, W + 6, 1.2)], fov: [36, 34], drift: 0.03});
      return {exp: 1.0};
    },
  };
  return {
    scene,
    shots,
    update(t, cam) {
      sky.update(t, cam);
      pair.forEach((p, i) => {
        const x = walkX(t, i);
        p.position.set(x, groundY(x), ZB + (i ? 0.32 : -0.32));
        p.userData.walk(t + i * 0.3, x < walkX(60, 0) ? 0.9 : 0);
      });
      water.uniforms.uTime.value = t;
      glint.userData.update(t);
    },
  };
}
