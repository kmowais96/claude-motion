import * as THREE from 'three';
import {NOISE, fbm, makeSky, rig} from '../../oak-film/lib.js';
import {canopyField, groundMat, lights, motes} from '../../oak-film/sets/common.js';

// "These friends of mine told me, we will go to Wilpattu, to the wildlife
// sanctuary ... no phone, no signal, no nothing ... all the leopards there are
// asking for me." Sri Lanka's dry-zone jungle in late afternoon: a villu (a
// shallow rain-fed lake) ringed with scrub, a red sand track with an empty open
// jeep parked on it, egrets wading, and far off on a rock a leopard lying in the
// last sun, its tail hanging down.

let s = 41;
const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
const LAKE = (x, z) => Math.hypot((x - 10) / 34, (z + 40) / 20); // < 1 inside the villu
function height(x, z) {
  const l = LAKE(x, z);
  const bowl = l < 1.25 ? -0.9 * (1 - Math.min(1, l / 1.25)) ** 1.5 : 0;
  return bowl + fbm(x * 0.02, z * 0.02) * 1.6 * Math.min(1, Math.max(0, l - 1.1));
}
const TRACK = (z) => -8 + Math.sin(z * 0.04) * 5; // the sand track's centre, x at z

function lakeMat(sun, fog, fogD) {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {uTime: {value: 0}, uSun: {value: new THREE.Vector3(...sun).normalize()}, uFog: {value: new THREE.Color(fog)}, uFogD: {value: fogD}},
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `
uniform float uTime, uFogD; uniform vec3 uSun, uFog; varying vec3 vW;
${NOISE}
void main(){
  vec2 p = vW.xz*0.35 + vec2(uTime*0.05, uTime*0.03);
  float e = 0.05, h = fbm(p), hx = fbm(p + vec2(e, 0.0)), hz = fbm(p + vec2(0.0, e));
  vec3 n = normalize(vec3((h - hx)*0.8, 1.0, (h - hz)*0.8));
  vec3 v = normalize(cameraPosition - vW);
  float fr = pow(1.0 - max(dot(n, v), 0.0), 4.0);
  vec3 col = mix(vec3(0.12, 0.16, 0.11), vec3(0.66, 0.56, 0.42), 0.08 + 0.3*fr);
  col += vec3(1.0, 0.85, 0.6)*pow(max(dot(reflect(-v, n), uSun), 0.0), 60.0)*1.4;
  // lily pads in drifts near the edges
  float pad = smoothstep(0.62, 0.66, fbm(vW.xz*0.9))*smoothstep(0.55, 0.9, length((vW.xz - vec2(10.0, -40.0))/vec2(34.0, 20.0)));
  col = mix(col, vec3(0.2, 0.32, 0.14), pad*0.85);
  float d = length(cameraPosition - vW);
  col = mix(col, uFog, 1.0 - exp(-d*uFogD));
  gl_FragColor = vec4(col, 0.95);
}`,
  });
}

function leopardTex() {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 128;
  const x = cv.getContext('2d');
  x.fillStyle = '#c8943e';
  x.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 90; i++) { // rosettes
    const px = r() * 256, py = r() * 128, rr = 3 + r() * 4;
    x.strokeStyle = '#2a1a0e';
    x.lineWidth = 2;
    x.beginPath();
    x.arc(px, py, rr, r() * 2, r() * 2 + 4.5);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function leopard() {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({map: leopardTex(), roughness: 0.9});
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.0, 6, 12).rotateZ(Math.PI / 2), m);
  body.scale.set(1, 0.85, 1);
  body.position.y = 0.26;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), m);
  head.scale.set(1.15, 0.95, 1);
  head.position.set(0.82, 0.42, 0.05);
  for (const z of [-0.09, 0.09]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.08, 6), m);
    ear.position.set(0.8, 0.6, z);
    g.add(ear);
  }
  for (const z of [-0.12, 0.12]) { // forelegs stretched out in front
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.4, 4, 8).rotateZ(Math.PI / 2), m);
    leg.position.set(0.85, 0.08, z + 0.1);
    g.add(leg);
  }
  // the tail hanging off the rock in a long curve
  const pts = [];
  for (let i = 0; i <= 10; i++) pts.push(new THREE.Vector3(-0.75 - i * 0.05, 0.2 - i * i * 0.012, 0.1 + Math.sin(i * 0.4) * 0.08));
  const tail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.045, 6), m);
  g.add(body, head, tail);
  g.userData.tail = tail;
  return g;
}

function egret() {
  const g = new THREE.Group();
  const w = new THREE.MeshStandardMaterial({color: '#f2f0e8', roughness: 0.8});
  const y = new THREE.MeshStandardMaterial({color: '#c8a030', roughness: 0.8});
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), w);
  body.scale.set(1.6, 0.8, 0.8);
  body.position.y = 0.7;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.42, 6), w);
  neck.position.set(0.22, 0.9, 0);
  neck.rotation.z = -0.5;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), w);
  head.position.set(0.33, 1.08, 0);
  const bill = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.14, 5).rotateZ(-Math.PI / 2), y);
  bill.position.set(0.42, 1.06, 0);
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 4).translate(0, 0.3, 0), new THREE.MeshStandardMaterial({color: '#2a2a22'}));
  g.add(body, neck, head, bill, legs);
  g.userData.head = [neck, head, bill];
  return g;
}

function jeep() {
  const g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({color: '#5a6248', roughness: 0.7, metalness: 0.2});
  const dark = new THREE.MeshStandardMaterial({color: '#1e1e1c', roughness: 0.9});
  const tub = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.8, 1.7), paint);
  tub.position.y = 1.0;
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, 1.6), paint);
  hood.position.set(1.45, 1.5, 0);
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 1.6), new THREE.MeshStandardMaterial({color: '#8aa0a8', roughness: 0.1, metalness: 0.5, transparent: true, opacity: 0.5}));
  screen.position.set(0.85, 1.9, 0);
  // the open back: bench seats under a canvas canopy on a frame
  for (const z of [-0.6, 0.6]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.15, 0.4), new THREE.MeshStandardMaterial({color: '#6a4a30', roughness: 0.9}));
    bench.position.set(-0.8, 1.6, z);
    g.add(bench);
    for (const x of [-1.7, 0.1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6), dark);
      post.position.set(x, 2.1, z * 1.3);
      g.add(post);
    }
  }
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.05, 1.9), new THREE.MeshStandardMaterial({color: '#b8a888', roughness: 1}));
  canopy.position.set(-0.8, 2.8, 0);
  const wg = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 18).rotateX(Math.PI / 2);
  for (const [x, z] of [[1.2, 0.85], [1.2, -0.85], [-1.2, 0.85], [-1.2, -0.85]]) {
    const w = new THREE.Mesh(wg, dark);
    w.position.set(x, 0.42, z);
    g.add(w);
  }
  g.add(tub, hood, screen, canopy);
  return g;
}

export default function villu() {
  const scene = new THREE.Scene();
  const SUNV = [-0.75, 0.12, -0.55];
  const FOG = '#d9b88a', FD = 0.0035;
  const sky = makeSky({top: '#6a8cb0', horizon: '#f2c890', sun: SUNV, sunColor: '#ffe0a8', glow: 0.7, clouds: 0.35, cloudColor: '#f0d8b8'});
  scene.add(sky.mesh);
  scene.fog = new THREE.FogExp2(FOG, FD);
  lights(scene, {sky: '#d8d8d0', ground: '#6a4a2a', hemi: 0.9, sun: '#ffd8a0', sunI: 2.6, dir: [SUNV[0] * 100, SUNV[1] * 100 + 10, SUNV[2] * 100]});

  const gg = new THREE.PlaneGeometry(500, 500, 220, 220).rotateX(-Math.PI / 2);
  const gp = gg.attributes.position;
  for (let i = 0; i < gp.count; i++) gp.setY(i, height(gp.getX(i), gp.getZ(i)));
  gg.computeVertexNormals();
  const gm = groundMat({c1: '#8a6a40', c2: '#a8884e', c3: '#6a7038', scale: 0.3, fog: FOG, fogD: FD});
  gm.uniforms.uSun.value.set(...SUNV).normalize();
  gm.uniforms.uSunC.value.set('#ffd8a0');
  gm.uniforms.uAmb.value.set('#7a6a58');
  scene.add(new THREE.Mesh(gg, gm));
  // the red sand track
  const tg = new THREE.PlaneGeometry(3.4, 160, 4, 160).rotateX(-Math.PI / 2);
  const tp = tg.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const z = tp.getZ(i) + 20, x = tp.getX(i) + TRACK(z);
    tp.setXYZ(i, x, height(x, z) + 0.03, z);
  }
  tg.computeVertexNormals();
  const tm = groundMat({c1: '#9a6a44', c2: '#ae7c50', c3: '#8a5e3c', scale: 1.4, fog: FOG, fogD: FD});
  tm.uniforms.uSun.value.set(...SUNV).normalize();
  tm.uniforms.uSunC.value.set('#ffd8a0');
  tm.uniforms.uAmb.value.set('#7a5a48');
  scene.add(new THREE.Mesh(tg, tm));

  const lake = new THREE.Mesh(new THREE.CircleGeometry(1, 80).rotateX(-Math.PI / 2), lakeMat(SUNV, FOG, FD));
  lake.scale.set(34 * 1.12, 1, 20 * 1.12);
  lake.position.set(10, -0.25, -40);
  scene.add(lake);

  // scrub jungle: dense, low, dusty green, kept off the lake and the track
  const TP = [];
  for (let i = 0; i < 1600; i++) {
    const x = -160 + r() * 320, z = -170 + r() * 260;
    if (LAKE(x, z) < 1.3 || Math.abs(x - TRACK(z)) < 4.5) continue;
    if (Math.abs(x + 10) < 8 && z > -8 && z < 12) continue; // the jeep's clearing
    const sc = 1.0 + r() * 2.2;
    TP.push([x, height(x, z), z, sc, r()]);
  }
  scene.add(canopyField(TP.length, (i) => [TP[i][0], TP[i][1] + TP[i][3] * 1.3, TP[i][2], TP[i][3], TP[i][4]], {c1: '#3e4a26', c2: '#7a7a3e'}));
  const o = new THREE.Object3D();
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.14, 1, 5).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({color: '#5a4636', roughness: 1}), TP.length);
  TP.forEach(([x, y, z, sc], i) => {
    o.position.set(x, y - 0.2, z);
    o.scale.set(sc * 0.4, sc * 1.1, sc * 0.4);
    o.updateMatrix();
    trunks.setMatrixAt(i, o.matrix);
  });
  scene.add(trunks);
  // the bare white skeleton of a drowned tree standing in the water
  const dead = new THREE.Group();
  const bm = new THREE.MeshStandardMaterial({color: '#cfc6b4', roughness: 1});
  const main = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 6, 7).translate(0, 3, 0), bm);
  dead.add(main);
  for (let k = 0; k < 5; k++) {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.1, 2.4, 5).translate(0, 1.2, 0), bm);
    br.position.y = 2.6 + k * 0.6;
    br.rotation.set(0, k * 1.3, 0.7 + (k % 2) * 0.3);
    dead.add(br);
  }
  dead.position.set(-4, -0.4, -36);
  scene.add(dead);

  // the rock across the water, and the leopard lying on it
  const rockG = new THREE.DodecahedronGeometry(1, 2);
  const rp = rockG.attributes.position;
  for (let i = 0; i < rp.count; i++) rp.setY(i, rp.getY(i) * 0.6 + Math.sin(rp.getX(i) * 3) * 0.05);
  rockG.computeVertexNormals();
  const rock = new THREE.Mesh(rockG, new THREE.MeshStandardMaterial({color: '#8a7a6a', roughness: 0.9}));
  rock.scale.set(4.5, 2.6, 3.2);
  rock.position.set(30, 0.3, -64);
  scene.add(rock);
  const cat = leopard();
  cat.scale.setScalar(1.6);
  cat.position.set(29.5, 1.85, -63.5);
  cat.rotation.y = 0.5;
  scene.add(cat);

  const birds = [];
  for (let i = 0; i < 7; i++) {
    const b = egret();
    b.position.set(-2 + i * 2.7 + r() * 2, -0.3, -24 - r() * 5);
    b.rotation.y = r() * 6.28;
    b.scale.setScalar(1.4 + r() * 0.4);
    scene.add(b);
    birds.push(b);
  }
  const car = jeep();
  car.position.set(TRACK(4), height(TRACK(4), 4), 4);
  car.rotation.y = Math.PI / 2 + 0.1;
  scene.add(car);
  const dust = motes(200, [-30, 0.3, -60, 70, 6, 80], {size: 0.05, color: '#ffe4b0', opacity: 0.45});
  scene.add(dust);

  const on = (x, z, y) => [x, Math.max(0, height(x, z)) + y, z];
  const shots = {
    // over the villu at the golden hour: the water, the egrets, the drowned tree
    lake: (u, d, cam) => {
      rig(cam, u, d, {pos: [on(-16, -6, 2.4), on(-13, -7, 2.2)], look: [[18, 0.5, -48], [22, 0.5, -50]], fov: [44, 40], drift: 0.05});
      return {exp: 1.0};
    },
    // down the sand track to the empty jeep in the clearing
    track: (u, d, cam) => {
      rig(cam, u, d, {pos: [on(TRACK(22) + 0.6, 22, 1.5), on(TRACK(18) + 0.6, 18, 1.4)], look: [on(TRACK(4), 4, 1.2), on(TRACK(2), 2, 1.2)], fov: [38, 36], drift: 0.03});
      return {exp: 1.0};
    },
    // long lens across the water: a leopard on the rock in the last sun
    rock: (u, d, cam) => {
      rig(cam, u, d, {pos: [on(2, -14, 2.6), on(2.5, -14.5, 2.6)], look: [[29.5, 2.2, -63.5], [29.7, 2.2, -63.4]], fov: [9, 8], drift: 0.004});
      return {exp: 1.0};
    },
    // high over the jungle: nothing to the horizon, no phone, no signal
    wide: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-60, 24, 50], [-52, 22, 44]], look: [[20, 0, -40], [24, 0, -44]], fov: [44, 40], drift: 0.2});
      return {exp: 1.0};
    },
  };
  return {
    scene,
    shots,
    update(t, cam) {
      sky.update(t, cam);
      lake.material.uniforms.uTime.value = t;
      dust.userData.update(t);
      cat.userData.tail.rotation.x = Math.sin(t * 0.8) * 0.12; // the tail tip flicks
      birds.forEach((b, i) => {
        const k = Math.sin(t * 0.6 + i * 1.7); // heads dip to the water now and then
        const dip = Math.max(0, k - 0.6) * 0.5;
        for (const m of b.userData.head) m.position.y -= m.userData.dy || 0;
        for (const m of b.userData.head) {
          m.userData.dy = -dip;
          m.position.y += -dip;
        }
      });
    },
  };
}
