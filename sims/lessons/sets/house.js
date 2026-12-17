import * as THREE from 'three';
import {grainTexture, makePerson, makeSky, rig} from '../../oak-film/lib.js';
import {canopyField, groundMat} from '../../oak-film/sets/common.js';
import {starfield} from './stars.js';
import {glow} from './glow.js';

// "The baby makes a small sound in its sleep. Who hears it first? The mother."
// A house at night seen from the garden: the sitting room lit, guests seated;
// the next room dim, a cot under a night-light. A soft ring of sound spreads
// from the cot; the mother (seen from behind) has already turned toward it.

function room(w, h, d, wallC, floorC) {
  const g = new THREE.Group();
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({color: wallC, roughness: 1, side: THREE.BackSide}));
  walls.position.y = h / 2;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map: grainTexture('#5a3a22', floorC, 40, 3, 2, 2), roughness: 0.8}));
  floor.position.y = 0.01;
  g.add(walls, floor);
  return g;
}

function sofa(color) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({color, roughness: 1});
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2, 0.45, 0.8), m);
  seat.position.y = 0.22;
  const back = new THREE.Mesh(new THREE.BoxGeometry(2, 0.6, 0.2), m);
  back.position.set(0, 0.7, -0.3);
  g.add(seat, back);
  return g;
}

/** A seated figure, from behind or in silhouette only. */
function seated(coat) {
  const p = makePerson({coat, trousers: '#2a2a30', hair: '#1a1410'});
  const {legL, legR, torso, head, armL, armR} = p.userData.limbs;
  for (const o of [torso, head, armL, armR]) o.position.y -= 0.45;
  p.children.find((c) => c.geometry?.type === 'CylinderGeometry').position.y -= 0.45;
  legL.rotation.x = legR.rotation.x = -1.45;
  legL.position.y = legR.position.y = 0.47;
  armL.rotation.x = armR.rotation.x = -0.5;
  return p;
}

export default function house() {
  const scene = new THREE.Scene();
  const sky = makeSky({top: '#050913', horizon: '#1a2236', sun: [0, -0.3, 1], sunColor: '#000', glow: 0, clouds: 0.15, cloudColor: '#1a2030', stars: 0, ground: '#06080c'});
  const sf = starfield(2500, {band: 0.2, size: 2.2});
  scene.add(sky.mesh, sf);
  scene.fog = new THREE.FogExp2('#0a0e18', 0.02);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), groundMat({c1: '#1a2416', c2: '#243020', c3: '#141c12', scale: 0.3, fog: '#0a0e18', fogD: 0.02}));
  lawn.material.uniforms.uAmb.value.set('#20283a');
  lawn.material.uniforms.uSunC.value.set('#28304a');
  scene.add(lawn);
  scene.add(canopyField(18, (i) => [-30 + (i % 9) * 7 + (i * 3.7) % 3, 4 + (i % 3), -18 - (i % 2) * 6 - Math.floor(i / 9) * 8, 3 + (i % 4) * 0.6, (i * 0.37) % 1], {c1: '#0c120c', c2: '#141e12', detail: 1}));

  // the house: front wall (facing +z, toward the camera) with two windows
  const H = 3.2, W = 12, D = 6;
  const wallM = new THREE.MeshStandardMaterial({color: '#c9b89a', roughness: 1});
  const s = new THREE.Shape();
  s.moveTo(-W / 2, 0);
  s.lineTo(W / 2, 0);
  s.lineTo(W / 2, H);
  s.lineTo(-W / 2, H);
  s.closePath();
  const win = [[-2.6, 1.0, 2.6, 1.5], [2.8, 1.0, 1.8, 1.5]]; // x, y, w, h
  for (const [x, y, w, h] of win) {
    const hole = new THREE.Path();
    hole.moveTo(x - w / 2, y);
    hole.lineTo(x + w / 2, y);
    hole.lineTo(x + w / 2, y + h);
    hole.lineTo(x - w / 2, y + h);
    hole.closePath();
    s.holes.push(hole);
  }
  const front = new THREE.Mesh(new THREE.ExtrudeGeometry(s, {depth: 0.25, bevelEnabled: false}), wallM);
  front.position.z = 0;
  scene.add(front);
  // roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(8.6, 2.6, 4, 1), new THREE.MeshStandardMaterial({color: '#3a2a24', roughness: 1}));
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1, 1, 0.55);
  roof.position.set(0, H + 1.3, -D / 2);
  scene.add(roof);
  // frames / mullions
  const frameM = new THREE.MeshStandardMaterial({color: '#e8e0d0', roughness: 0.8});
  for (const [x, y, w, h] of win) {
    for (const [fw, fh, fx, fy] of [[w, 0.08, x, y + h], [w, 0.08, x, y], [0.06, h, x, y + h / 2]]) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.1), frameM);
      f.position.set(fx, fy, 0.28);
      scene.add(f);
    }
  }
  // sitting room (left): warm lamp, sofa, two guests and the host seen from behind / side
  const sit = room(6, H, D, '#d9b98a', '#8a5a34');
  sit.position.set(-3, 0, -D / 2);
  scene.add(sit);
  const sofaA = sofa('#5a3a3a');
  sofaA.position.set(-3.2, 0, -4.6);
  scene.add(sofaA);
  const guests = [seated('#3a4a5a'), seated('#5a3a2a')];
  guests[0].position.set(-3.8, 0, -4.4);
  guests[1].position.set(-2.6, 0, -4.4);
  scene.add(...guests);
  const host = seated('#4a4a40');
  host.position.set(-4.6, 0, -2.0);
  host.rotation.y = Math.PI * 0.85; // facing the guests, his back to the window
  scene.add(host);
  // the mother: seated nearest the window, back to us, head already turned toward the nursery
  const mother = seated('#6a4a5a');
  mother.position.set(-1.9, 0, -1.3);
  mother.rotation.y = Math.PI * 0.82;
  const scarf = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), new THREE.MeshStandardMaterial({color: '#7a5a6a', roughness: 1}));
  scarf.scale.set(1, 1.2, 1.1);
  mother.userData.limbs.head.add(scarf);
  scene.add(mother);
  const lampL = new THREE.PointLight('#ffb86a', 9, 9, 1.5);
  lampL.position.set(-4.8, 2.2, -3.6);
  scene.add(lampL);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.3, 16, 1, true), new THREE.MeshBasicMaterial({color: '#ffcf8a', side: THREE.DoubleSide}));
  shade.position.set(-4.8, 2.0, -3.6);
  scene.add(shade);
  // nursery (right): dim blue night-light, a cot with a sleeping baby under a blanket
  const nur = room(6, H, D, '#8a9ab0', '#6a5a4a');
  nur.position.set(3, 0, -D / 2);
  scene.add(nur);
  const divider = new THREE.Mesh(new THREE.BoxGeometry(0.2, H, D), new THREE.MeshStandardMaterial({color: '#bba888'}));
  divider.position.set(0, H / 2, -D / 2);
  scene.add(divider);
  const cot = new THREE.Group();
  const cotM = new THREE.MeshStandardMaterial({color: '#f0e8dc', roughness: 0.8});
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.7), cotM);
  base.position.y = 0.45;
  cot.add(base);
  for (let i = 0; i <= 13; i++) {
    for (const z of [-0.35, 0.35]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.55, 6), cotM);
      bar.position.set(-0.65 + i * 0.1, 0.72, z);
      cot.add(bar);
    }
  }
  for (const z of [-0.35, 0.35]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.05, 0.05), cotM);
    rail.position.set(0, 1.0, z);
    cot.add(rail);
  }
  const blanket = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 12), new THREE.MeshStandardMaterial({color: '#d8c0d0', roughness: 1}));
  blanket.scale.set(1.3, 0.45, 0.8);
  blanket.position.set(0.1, 0.56, 0);
  cot.add(blanket);
  cot.position.set(3.4, 0, -2.6);
  scene.add(cot);
  const night = new THREE.PointLight('#8aa8ff', 2.2, 6, 1.6);
  night.position.set(4.6, 0.6, -4.8);
  scene.add(night, glow('#9ab8ff', 0.5, 0.6).translateX(4.6).translateY(0.6).translateZ(-4.8));
  // the sound: a faint ring spreading from the cot, every few seconds
  const ringM = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: {uK: {value: 0}},
    vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
    fragmentShader: `uniform float uK; varying vec2 vU; void main(){ float d = length(vU - 0.5)*2.0; float r = smoothstep(0.06, 0.0, abs(d - uK))*(1.0 - uK);
      gl_FragColor = vec4(vec3(1.0, 0.92, 0.8)*r*0.6, 1.0); }`,
  });
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), ringM);
  ring.position.set(3.5, 0.9, -2.6);
  scene.add(ring);
  scene.add(new THREE.HemisphereLight('#2a3a5a', '#0a0a0a', 0.5));
  const moon = new THREE.DirectionalLight('#8a9ad0', 0.7);
  moon.position.set(-20, 30, 40);
  scene.add(moon);
  const porch = new THREE.PointLight('#ffc27a', 5, 8, 1.6);
  porch.position.set(0, 2.6, 1.2);
  scene.add(porch, glow('#ffc27a', 0.4, 0.7).translateY(2.6).translateZ(0.5));

  const shots = {
    // garden: a slow truck along the front of the house, from the lit room to the dim one
    garden: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-5.5, 1.5, 9], [3.5, 1.45, 8]], look: [[-3, 1.4, -3], [3.2, 1.2, -3]], fov: [36, 34], drift: 0.06});
      return {exp: 1.25};
    },
    // through the nursery window: a slow push toward the cot
    cot: (u, d, cam) => {
      rig(cam, u, d, {pos: [[2.8, 1.6, 4.2], [3.1, 1.35, 1.2]], look: [[3.4, 0.7, -2.6], [3.4, 0.62, -2.6]], fov: [34, 30], drift: 0.02});
      return {exp: 1.35};
    },
    // through the sitting-room window: behind the mother, a slow push past her shoulder
    mother: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-2.8, 1.9, 5.0], [-2.5, 1.7, 2.1]], look: [[-1.9, 1.0, -1.3], [-1.0, 0.95, -3.0]], fov: [36, 32], drift: 0.02});
      return {exp: 1.25};
    },
  };
  return {
    scene,
    shots,
    update(t, cam) {
      sky.update(t, cam);
      sf.userData.update(t, cam);
      const k = ((t * 0.33) % 1);
      ringM.uniforms.uK.value = k;
      ring.quaternion.copy(cam.quaternion);
      blanket.scale.y = 0.45 + Math.sin(t * 1.6) * 0.015; // breathing
    },
  };
}
