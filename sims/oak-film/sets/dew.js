import * as THREE from 'three';
import {NOISE, rig} from '../lib.js';
import {bokeh, lights} from './common.js';

// Beat 2: macro. A dewdrop at the tip of a grass blade catches the first light.
// Units are millimetres.
export default function dew() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1e2414');
  lights(scene, {sky: '#c9d6b0', ground: '#2a3018', hemi: 0.9, sun: '#ffd29a', sunI: 3, dir: [-30, 20, -60]});
  // backdrop: warm out-of-focus meadow
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(600, 340), new THREE.ShaderMaterial({
    uniforms: {uT: {value: 0}},
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
    fragmentShader: `uniform float uT; varying vec2 vUv; ${NOISE}
void main(){ float n = fbm(vUv*vec2(3.0, 2.0) + vec2(uT*0.01, 0.0));
  vec3 c = mix(vec3(0.05, 0.08, 0.03), vec3(0.32, 0.3, 0.12), smoothstep(0.3, 0.8, n));
  c += vec3(0.5, 0.35, 0.15)*smoothstep(0.4, 1.0, vUv.y)*smoothstep(0.2, 0.9, vUv.x)*0.6;
  gl_FragColor = vec4(c, 1.0); }`,
    fog: false,
  }));
  bg.position.set(0, 20, -180);
  scene.add(bg);
  scene.add(bokeh(26, {center: [0, 20, -120], spread: [260, 140, 20], size: [8, 26], opacity: 0.25}));
  // grass blades: bent ribbons
  const blade = (len, w, bend, c) => {
    const g = new THREE.PlaneGeometry(w, len, 1, 24);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) + len / 2, k = y / len;
      p.setXYZ(i, p.getX(i) * (1 - k * 0.85), y, -bend * k * k * len);
    }
    g.computeVertexNormals();
    return new THREE.Mesh(g, new THREE.MeshStandardMaterial({color: c, roughness: 0.55, side: THREE.DoubleSide}));
  };
  const hero = blade(60, 4, 0.35, '#5f7f2c');
  hero.position.set(0, -50, 0);
  hero.rotation.y = 0.3;
  scene.add(hero);
  for (const [x, z, l, b, r] of [[-14, -30, 70, 0.5, 0.2], [18, -45, 80, 0.2, -0.4], [-30, 10, 55, 0.6, 0.9], [26, 14, 65, 0.4, 2.2], [6, -70, 90, 0.3, 1.2]]) {
    const m = blade(l, 4.5, b, '#3f5a1e');
    m.position.set(x, -60, z);
    m.rotation.y = r;
    scene.add(m);
  }
  // the drop: refraction faked in the shader, an inverted little world inside
  const TIP = new THREE.Vector3(0, 59.5, -0.35 * 60 * 0.98);
  hero.updateMatrixWorld();
  const tip = hero.localToWorld(TIP.clone());
  const drop = new THREE.Mesh(new THREE.SphereGeometry(3.2, 48, 32), new THREE.ShaderMaterial({
    uniforms: {uT: {value: 0}},
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position, 1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float uT; varying vec3 vN; varying vec3 vV;
void main(){ vec3 n = normalize(vN); float f = pow(1.0 - max(dot(n, vV), 0.0), 3.0);
  // inside: the meadow upside down, sky below, warm light above
  float y = -n.y;
  vec3 inside = mix(vec3(0.12, 0.16, 0.06), vec3(0.9, 0.78, 0.5), smoothstep(-0.2, 0.7, y));
  vec3 col = mix(inside, vec3(0.75, 0.82, 0.9), f*0.7);
  float s = pow(max(dot(reflect(-vV, n), normalize(vec3(-0.4, 0.5, 0.75))), 0.0), 90.0);
  col += vec3(1.0, 0.92, 0.75)*s*4.0;
  col += vec3(1.0, 0.85, 0.6)*pow(max(dot(n, normalize(vec3(0.3, -0.6, 0.7))), 0.0), 6.0)*0.8;
  gl_FragColor = vec4(col, 1.0); }`,
  }));
  drop.scale.set(1, 1.08, 1);
  scene.add(drop);
  const shots = {
    // a slow push and arc around the drop, like a macro slider
    macro: (u, d, cam) => rig(cam, u, d, {pos: [[-26, tip.y + 2, tip.z + 40], [6, tip.y - 1, tip.z + 20]], look: [[tip.x, tip.y - 2, tip.z], [tip.x, tip.y - 0.5, tip.z]], fov: [30, 26]}),
  };
  return {scene, shots, exp: 1.1, update(t) {
    const sway = Math.sin(t * 0.9) * 0.04;
    hero.rotation.z = sway;
    hero.updateMatrixWorld();
    drop.position.copy(hero.localToWorld(TIP.clone())).add(new THREE.Vector3(0, -3.0, 0));
    drop.scale.y = 1.08 + Math.sin(t * 3.1) * 0.015;
  }};
}
