import * as THREE from 'three';
import {fbm, makeOcean, makeSky, rig} from '../../oak-film/lib.js';
import {groundMat, lights, motes} from '../../oak-film/sets/common.js';
import {worshipper} from './masjid.js';

// Two open horizons: the sun going down into a calm sea ("people only remember
// the ending"), and a man standing on a grassy ridge at first light, mist in
// the valleys ("live deliberately, consciously, with awareness").

export default function horizon() {
  const scene = new THREE.Scene();
  // ---------- sea at sunset (origin) ----------
  const skyS = makeSky({top: '#24304f', horizon: '#f0905a', sun: [0, 0.012, -1], sunColor: '#ffc98a', sunSize: 0.99962, glow: 0.42, clouds: 0.45, cloudColor: '#8a5a6a', ground: '#3a2a30'});
  const ocean = makeOcean({
    waves: [[0.2, -1, 38, 0.35, 0.5], [-0.5, -1, 21, 0.18, 0.6], [0.8, -1, 11, 0.07, 0.6]],
    chop: 0.12, deep: '#1d1f2e', crest: '#4a3a48', skyC: '#e08a62', foam: 0.08, fog: '#d98a66', fogD: 0.0016, sun: [0, 0.012, -1], sunC: '#ffb066', spec: 1.6,
  });
  scene.add(skyS.mesh, ocean.mesh);

  // ---------- ridge at dawn (far away at z = 5000) ----------
  const R = new THREE.Group();
  R.position.set(0, 0, 5000);
  const skyD = makeSky({top: '#3a5784', horizon: '#f1b27c', sun: [0.5, 0.03, 1], sunColor: '#ffe6bc', sunSize: 0.9996, glow: 0.45, clouds: 0.3, cloudColor: '#b9a2a8', ground: '#4a5848'});
  scene.add(skyD.mesh);
  const N = 220, S = 1400;
  const g = new THREE.PlaneGeometry(S, S, N, N).rotateX(-Math.PI / 2);
  const P = g.attributes.position;
  const H = (x, z) => {
    // a ridge running along x through the origin, valleys falling away on both sides
    const ridge = 26 * Math.exp(-((z + 0) ** 2) / 900) + 18 * Math.exp(-((z - 260) ** 2) / 4000) + 30 * Math.exp(-((z - 520) ** 2) / 9000);
    return ridge + fbm(x * 0.006 + 3, z * 0.006) * 34 - 30;
  };
  for (let i = 0; i < P.count; i++) P.setY(i, H(P.getX(i), P.getZ(i)));
  g.computeVertexNormals();
  const ground = new THREE.Mesh(g, groundMat({c1: '#3c5a2c', c2: '#6c8a3e', c3: '#8a8a52', scale: 0.08, fog: '#c9b4a4', fogD: 0.0016}));
  R.add(ground);
  // valley mist: a few soft horizontal sheets
  const mistM = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {uT: {value: 0}},
    vertexShader: `varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 w = modelMatrix*vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uT; varying vec2 vU; varying vec3 vW;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
void main(){ vec2 p = vW.xz*0.006 + vec2(uT*0.004, 0.0); float m = n(p)*0.6 + n(p*2.7)*0.4; float e = smoothstep(0.5, 0.3, length(vU - 0.5));
  gl_FragColor = vec4(vec3(1.0, 0.93, 0.86), smoothstep(0.4, 0.85, m)*e*0.4); }`,
  });
  for (const [y, z] of [[-14, 120], [-10, 330], [-6, 640]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1600, 500).rotateX(-Math.PI / 2), mistM);
    m.position.set(0, y, z);
    R.add(m);
  }
  const man = worshipper({thobe: '#e8e1d2', pose: 'stand'});
  man.userData.setPose('stand');
  const {armL, armR} = man.userData.limbs;
  armL.rotation.set(0, 0, 0.08);
  armR.rotation.set(0, 0, -0.08);
  man.position.set(0, H(0, 0), 0);
  R.add(man);
  const pollen = motes(160, [-8, 0, -6, 16, 4, 14], {size: 0.04, opacity: 0.5});
  pollen.position.y = H(0, 0);
  R.add(pollen);
  scene.add(R);
  const L = lights(scene, {sky: '#c9b7c0', ground: '#3a3a2a', hemi: 0.7, sun: '#ffc28a', sunI: 1.4, dir: [0, 8, -200]});
  const y0 = H(0, 0);

  const shots = {
    // low over the water, a very slow push toward the sun as it touches the sea
    sunset: (u, d, cam) => {
      rig(cam, u, d, {pos: [[0, 3.2, 60], [0, 2.4, 20]], look: [[0, 6, -800], [0, 4, -800]], fov: [36, 33], drift: 0.4});
      return {exp: 1.0};
    },
    // a high wide on the sea, booming down toward the horizon line
    sunsetHigh: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-30, 26, 80], [-20, 9, 40]], look: [[0, 0, -600], [0, 6, -800]], fov: [42, 38], drift: 0.4});
      return {exp: 1.0};
    },
    // behind the man on the ridge: a slow crane up and over his shoulder to the valleys
    ridge: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-1.8, y0 + 1.2, -7], [-0.9, y0 + 3.4, -4.2]], look: [[0, y0 + 1.5, 12], [0, y0 - 6, 80]], fov: [38, 40], drift: 0.08});
      cam.position.z += 5000; // the move is written around the ridge; orientation is kept
      return {exp: 0.9};
    },
    // far wide: the tiny figure on the ridge line against the dawn, a slow lateral truck
    ridgeWide: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-90, y0 - 6, -120], [-55, y0 - 4, -126]], look: [[0, y0 + 2, 0], [6, y0 + 2, 0]], fov: [24, 22], drift: 0.2});
      cam.position.z += 5000;
      return {exp: 0.9};
    },
  };
  return {
    scene,
    shots,
    update(t, cam) {
      const dawn = cam.position.z > 2500;
      skyS.mesh.visible = ocean.mesh.visible = !dawn;
      skyD.mesh.visible = dawn;
      if (dawn) skyD.update(t, cam);
      else {
        skyS.update(t, cam);
        ocean.update(t, cam);
      }
      mistM.uniforms.uT.value = t;
      pollen.userData.update(t);
      L.sun.position.set(...(dawn ? [300, 30, 5600] : [0, 8, -200]));
      L.sun.target.position.set(0, 0, dawn ? 5000 : 0);
      L.sun.intensity = dawn ? 1.8 : 0.9;
    },
  };
}
