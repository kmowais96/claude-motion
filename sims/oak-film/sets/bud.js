import * as THREE from 'three';
import {NOISE, grainTexture, leafTexture, makeShafts, rig} from '../lib.js';
import {bokeh, lights, motes} from './common.js';
import {makeGall, makeWasp} from './bugs.js';
import {clamp01, lerp, smooth} from '../../kit/util.js';

// High in the crown, units in centimetres: the gall wasp in a sunbeam, the
// terminal bud at the tip of a twig, the egg, the leaves wrapping it into a
// gall, the gall breaking off and falling.
export default function bud() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#6f8a5a');
  scene.fog = new THREE.FogExp2('#7d9468', 0.004);
  const L = lights(scene, {sky: '#d4e4f0', ground: '#3a4a2a', hemi: 1.1, sun: '#fff0cc', sunI: 2.8, dir: [30, 50, 20]});
  // a soft wall of out-of-focus canopy and sky
  const bgMat = new THREE.ShaderMaterial({
    uniforms: {uT: {value: 0}, uSky: {value: 0}},
    depthWrite: false,
    fog: false,
    side: THREE.BackSide,
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*modelViewMatrix*vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `uniform float uT, uSky; varying vec3 vD; ${NOISE}
void main(){ vec3 d = normalize(vD); float n = fbm(d.xz*2.5 + d.y*1.5 + vec2(uT*0.02, 0.0));
  vec3 c = mix(vec3(0.2, 0.3, 0.12), vec3(0.5, 0.62, 0.28), smoothstep(0.3, 0.75, n));
  vec3 sky = mix(vec3(0.75, 0.82, 0.84), vec3(0.55, 0.66, 0.74), smoothstep(0.0, 0.9, d.y));
  c = mix(c, sky, clamp(smoothstep(0.45, 0.85, n + d.y*0.5) + uSky, 0.0, 1.0)*0.75);
  gl_FragColor = vec4(c, 1.0); }`,
  });
  const bg = new THREE.Mesh(new THREE.SphereGeometry(5000, 32, 16), bgMat);
  bg.frustumCulled = false;
  scene.add(bg);
  scene.add(bokeh(40, {center: [0, 20, -160], spread: [400, 200, 60], size: [12, 40], opacity: 0.25, colors: ['#fff6d0', '#d8f0a0', '#ffffff']}));

  // the twig, the bud and its leaves
  const barkMat = new THREE.MeshStandardMaterial({color: '#5a4a38', roughness: 0.95});
  const twig = new THREE.Group();
  scene.add(twig);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 40, 10).rotateZ(Math.PI / 2), barkMat);
  stem.position.x = -20;
  twig.add(stem);
  const scaleMat = new THREE.MeshStandardMaterial({color: '#8a6a3a', roughness: 0.6});
  const budG = new THREE.Group();
  budG.scale.setScalar(0.6);
  twig.add(budG);
  for (let i = 0; i < 14; i++) {
    const sc = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), scaleMat);
    const ring = Math.floor(i / 5), a = i * 2.4;
    sc.scale.set(0.32 - ring * 0.06, 0.24, 0.7 - ring * 0.15);
    sc.position.set(0.5 + ring * 0.45, Math.cos(a) * (0.2 - ring * 0.05), Math.sin(a) * (0.2 - ring * 0.05));
    sc.rotation.set(a, 0, Math.PI / 2 - 0.25);
    budG.add(sc);
  }
  const TIP = new THREE.Vector3(1.6, 0, 0);
  const leafMat = new THREE.MeshStandardMaterial({map: leafTexture('#3f6a22', '#8ab04a'), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.55});
  const leaves = [];
  for (let i = 0; i < 6; i++) {
    const piv = new THREE.Group();
    piv.position.set(-0.4 - (i % 3) * 0.6, 0, 0);
    piv.rotation.x = (i / 6) * Math.PI * 2;
    const l = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 7).translate(0, 3.5, 0), leafMat);
    piv.add(l);
    piv.userData.l = l;
    twig.add(piv);
    leaves.push(piv);
  }
  // other twigs and leaves around, for depth
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group();
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, 30, 8).rotateZ(Math.PI / 2), barkMat);
    st.position.x = -15;
    g.add(st);
    for (let j = 0; j < 5; j++) {
      const l = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 8).translate(0, 4, 0), leafMat);
      l.position.x = -j * 2.5;
      l.rotation.set(j * 1.3, 0, -0.6);
      g.add(l);
    }
    g.position.set(-30 + (i % 3) * 25, -20 + Math.floor(i / 3) * 18, -40 - (i % 4) * 25);
    g.rotation.set(i, i * 0.7, 0.3);
    scene.add(g);
  }
  const egg = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshStandardMaterial({color: '#f4eedc', roughness: 0.3, emissive: '#3a3628'}));
  egg.scale.set(1, 1, 1.6);
  twig.add(egg);
  const gall = makeGall();
  twig.add(gall);
  const wasp = makeWasp();
  wasp.scale.setScalar(0.55);
  scene.add(wasp);
  // the great trunk the wasp climbs past
  const trunkMat = new THREE.MeshStandardMaterial({map: grainTexture('#2a241e', '#6a5e50', 120, 9, 24, 60), roughness: 1});
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(220, 220, 6000, 64, 1, true), trunkMat);
  trunk.position.set(-260, 0, -40);
  scene.add(trunk);
  const dust = motes(400, [-40, -20, -40, 80, 60, 60], {size: 0.25});
  scene.add(dust);
  scene.add(makeShafts(2, 10, {opacity: 0.05, height: 200, center: [0, -10]}));

  const W = new THREE.Vector3();
  const ck = (u, d) => 0.4 * (u / d) + 0.6 * smooth(u / d);
  const near = (cam, n = 0.05) => {
    cam.near = n;
    cam.updateProjectionMatrix();
  };
  // the wasp's flight path in each shot (world)
  const waspPath = (shot, u) => {
    if (shot === 'waspBeam') return [new THREE.Vector3(-30 + u * 1.2, 30 + Math.sin(u * 1.3) * 1.5, -60 + Math.sin(u * 0.7) * 2), 0.8 + Math.sin(u) * 0.2, 1];
    if (shot === 'waspRise') return [new THREE.Vector3(-34, -200 + u * 26, -40 + Math.sin(u * 1.1) * 3), Math.PI / 2, 1];
    if (shot === 'land') {
      const k = smooth(clamp01((u - 0.5) / 3.2));
      const p = new THREE.Vector3(lerp(9, TIP.x - 0.3, k), lerp(7, 0.55, k) + Math.sin(u * 2) * 0.4 * (1 - k), lerp(-6, 0, k));
      return [p, lerp(-2.2, -Math.PI / 2, k), 1 - smooth(clamp01((u - 3.3) / 0.5))];
    }
    return [new THREE.Vector3(TIP.x - 0.3, 0.55, 0), -Math.PI / 2, 0];
  };
  const shots = {
    // the tiny fly hangs in a sunbeam; a slow arc with it
    waspBeam: (u, d, cam) => {
      near(cam);
      const [p] = waspPath('waspBeam', u);
      const a = lerp(0.4, -0.3, ck(u, d));
      cam.position.set(p.x + Math.sin(a) * 6, p.y + 0.8, p.z + Math.cos(a) * 6);
      cam.lookAt(p);
      cam.fov = 34;
      cam.updateProjectionMatrix();
    },
    // up and up beside the bark, the camera rising with the fly
    waspRise: (u, d, cam) => {
      near(cam);
      const [p] = waspPath('waspRise', u);
      cam.position.set(p.x + 3.5, p.y - 1.8, p.z + 4.5);
      cam.lookAt(p.x, p.y + 1.2, p.z);
      cam.fov = 40;
      cam.updateProjectionMatrix();
    },
    // along the twig to its growing tip: the terminal bud
    bud: (u, d, cam) => {
      near(cam);
      rig(cam, u, d, {pos: [[-22, 4, 10], [-4, 2.2, 6.5]], look: [[-8, 0, 0], [TIP.x - 0.5, 0.2, 0]], fov: [36, 30]});
    },
    // the fly comes in and lands on the bud; the egg is laid
    land: (u, d, cam) => {
      near(cam);
      rig(cam, u, d, {pos: [[4, 3.4, 9], [2.4, 2.2, 5.6]], look: [[TIP.x, 0.6, 0], [TIP.x - 0.2, 0.5, 0]], fov: [32, 28]});
    },
    // the bud stops; the leaves around it grow and fold over the egg
    wrap: (u, d, cam) => {
      near(cam);
      const a = lerp(0.9, 0.2, ck(u, d));
      cam.position.set(Math.sin(a) * 15 - 1, 5, Math.cos(a) * 15);
      cam.lookAt(0, 0.5, 0);
      cam.fov = 34;
      cam.updateProjectionMatrix();
    },
    wrap2: (u, d, cam) => {
      near(cam);
      rig(cam, u, d, {pos: [[2, 5, 13], [1.4, 3.6, 8.5]], look: [[0.5, 0.6, 0], [0.6, 0.6, 0]], fov: [34, 32]});
    },
    // it breaks and drops; the camera follows it down through the leaves
    drop: (u, d, cam) => {
      near(cam);
      gall.getWorldPosition(W);
      const k = clamp01((u - 1.6) / (d - 1.6));
      cam.position.set(W.x + 6, W.y + lerp(3, 10, k), W.z + 9);
      cam.lookAt(W.x, W.y - k * 4, W.z);
      cam.fov = 36;
      cam.updateProjectionMatrix();
    },
  };
  return {scene, shots, exp: 1.0, update(t, cam, shot, u) {
    bgMat.uniforms.uT.value = t;
    bgMat.uniforms.uSky.value = shot === 'waspRise' ? 0.2 : 0;
    dust.userData.update(t);
    bg.position.copy(cam.position);
    // wind in the twig
    const windy = shot === 'drop' || shot === 'wrap' || shot === 'wrap2' ? 1 : 0.5;
    twig.rotation.set(Math.sin(t * 1.1) * 0.03 * windy, 0, Math.sin(t * 0.8) * 0.04 * windy);
    // leaf growth: open → closed round the bud, then a gall
    let grow = 0, ball = 0;
    if (shot === 'wrap') grow = smooth(u / 10.6);
    if (shot === 'wrap2') {
      grow = 1;
      ball = smooth(u / 6.5);
    }
    if (shot === 'drop') {
      grow = 1;
      ball = 1;
    }
    leaves.forEach((p, i) => {
      // open: leaves splay out; closed: they lie along the bud and over it
      const open = 1.0 + (i % 2) * 0.2;
      p.rotation.z = lerp(open, 0.08, grow) * (i % 2 ? 1 : 1);
      p.userData.l.rotation.y = -Math.PI / 2;
      p.userData.l.rotation.x = 0;
      const sc = lerp(1, 1.35, grow) * (1 - ball * 0.9);
      p.userData.l.scale.set(sc * (1 - grow * 0.35), sc, sc);
      p.visible = sc > 0.05;
    });
    // budG: the tip stops growing (shrinks back a little) once the egg is in
    budG.scale.setScalar(0.6 * (1 - grow * 0.25));
    egg.position.copy(TIP).add(new THREE.Vector3(-0.2, 0.32, 0));
    egg.visible = shot === 'land' ? u > 5.2 : shot === 'wrap';
    gall.visible = ball > 0;
    gall.scale.setScalar(lerp(0.3, 1.3, ball));
    gall.userData.mat.uniforms.uRipe.value = 0.15;
    gall.position.set(0.8, 0.2, 0);
    if (shot === 'drop') {
      const k = Math.max(0, u - 1.6);
      gall.position.y = 0.2 - 4.9 * 100 * k * k * 0.02;
      gall.position.x = 0.8 + k * 0.4;
      gall.rotation.z = -k * 2;
    }
    // the fly
    const [p, yaw, fly] = waspPath(shot, u);
    wasp.visible = ['waspBeam', 'waspRise', 'land'].includes(shot);
    wasp.position.copy(p);
    wasp.rotation.set(shot === 'waspRise' ? -1.1 : 0, yaw, 0);
    wasp.userData.pose(t, fly);
    // laying: the abdomen dips toward the bud
    const lay = shot === 'land' ? Math.sin(clamp01((u - 4.0) / 3) * Math.PI) : 0;
    wasp.userData.abdomen.rotation.x = lay * 0.5;
    wasp.userData.tip.position.y = -lay * 0.15;
    trunk.visible = shot === 'waspRise';
  }};
}
