import * as THREE from 'three';
import {rig} from '../../oak-film/lib.js';
import {starfield} from './stars.js';
import {glow} from './glow.js';

// The heavens: the Earth turning in sunlight, the Moon beside it, the Sun beyond,
// stars everywhere. For "His Kursi extends over the heavens and the earth" and
// "the sun and the moon move by precise calculation".

const NOISE = `
float h3(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h3(i), h3(i+vec3(1,0,0)), f.x), mix(h3(i+vec3(0,1,0)), h3(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i+vec3(0,0,1)), h3(i+vec3(1,0,1)), f.x), mix(h3(i+vec3(0,1,1)), h3(i+vec3(1,1,1)), f.x), f.y), f.z); }
float fb(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a*n3(p); p *= 2.03; a *= 0.5; } return s; }
`;

export default function cosmos() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#010205');
  const sf = starfield(7000, {band: 0.6, size: 2.6, minY: -1.1, seed: 11});
  scene.add(sf);
  const SUN = new THREE.Vector3(-0.8, 0.18, -0.57).normalize();

  // the Earth: oceans, land, ice, clouds, a soft terminator, and a thin blue rim
  const R = 50;
  const earthU = {uSun: {value: SUN}, uT: {value: 0}};
  const earth = new THREE.Mesh(new THREE.SphereGeometry(R, 128, 96), new THREE.ShaderMaterial({
    uniforms: earthU,
    vertexShader: `varying vec3 vN, vP, vW; void main(){ vP = position; vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 uSun; uniform float uT; varying vec3 vN, vP, vW;
${NOISE}
void main(){
  vec3 p = normalize(vP);
  float land = fb(p*2.2 + 3.1);
  float lat = abs(p.y);
  vec3 ocean = mix(vec3(0.02, 0.09, 0.2), vec3(0.04, 0.18, 0.32), fb(p*6.0));
  vec3 ground = mix(vec3(0.16, 0.26, 0.1), vec3(0.5, 0.42, 0.26), smoothstep(0.52, 0.7, fb(p*5.0 + 9.0)));
  ground = mix(ground, vec3(0.6, 0.5, 0.32), smoothstep(0.2, 0.35, 0.4 - lat*0.6)*0.5);
  float isLand = smoothstep(0.52, 0.54, land);
  vec3 c = mix(ocean, ground, isLand);
  c = mix(c, vec3(0.9, 0.93, 0.96), smoothstep(0.8, 0.9, lat + (fb(p*8.0) - 0.5)*0.15));
  // clouds drift
  vec3 q = vec3(p.x*cos(uT*0.01) - p.z*sin(uT*0.01), p.y, p.x*sin(uT*0.01) + p.z*cos(uT*0.01));
  float cl = smoothstep(0.5, 0.72, fb(q*3.4 + vec3(0.0, 0.0, 7.0)) + 0.08*sin(q.y*14.0));
  c = mix(c, vec3(0.95), cl*0.85);
  float d = dot(normalize(vN), uSun);
  float lit = smoothstep(-0.12, 0.25, d);
  vec3 col = c*(0.03 + 1.25*lit*max(d, 0.0) + 0.25*lit);
  // ocean glint
  vec3 v = normalize(cameraPosition - vW);
  float sp = pow(max(dot(reflect(-uSun, normalize(vN)), v), 0.0), 60.0)*(1.0 - isLand)*(1.0 - cl);
  col += vec3(1.0, 0.9, 0.7)*sp*0.8*lit;
  // the rim of air on the day side
  float fr = pow(1.0 - max(dot(normalize(vN), v), 0.0), 3.0);
  col += vec3(0.3, 0.55, 1.0)*fr*(0.15 + 0.85*smoothstep(-0.2, 0.4, d));
  gl_FragColor = vec4(col, 1.0);
}`,
  }));
  earth.rotation.z = 0.41;
  scene.add(earth);
  // the outer glow of the atmosphere
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.035, 96, 64), new THREE.ShaderMaterial({
    uniforms: {uSun: {value: SUN}}, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vN, vW; void main(){ vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 uSun; varying vec3 vN, vW; void main(){ vec3 v = normalize(cameraPosition - vW);
  float e = pow(max(dot(-vN, v), 0.0), 5.0); float s = smoothstep(-0.3, 0.5, dot(-vN, uSun) * -1.0 + 0.2);
  gl_FragColor = vec4(vec3(0.35, 0.6, 1.0)*e*1.6*(0.15 + s), 1.0); }`,
  }));
  scene.add(atmo);

  // the Moon: grey, cratered, lit from the same Sun
  const moon = new THREE.Mesh(new THREE.SphereGeometry(13, 96, 64), new THREE.ShaderMaterial({
    uniforms: {uSun: {value: SUN}},
    vertexShader: `varying vec3 vN, vP; void main(){ vP = position; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uSun; varying vec3 vN, vP;
${NOISE}
void main(){ vec3 p = normalize(vP); float m = fb(p*3.0); float cr = fb(p*14.0);
  vec3 c = mix(vec3(0.62, 0.6, 0.57), vec3(0.34, 0.33, 0.32), smoothstep(0.45, 0.6, m));
  c *= 0.85 + 0.3*smoothstep(0.4, 0.7, cr);
  float d = dot(normalize(vN), uSun);
  gl_FragColor = vec4(c*(0.01 + 1.3*smoothstep(-0.05, 0.3, d)*max(d, 0.0)), 1.0); }`,
  }));
  moon.position.set(150, 26, -120);
  scene.add(moon);

  // the Sun, far beyond, as layered glow
  const sun = new THREE.Group();
  sun.add(glow('#fff6e4', 90, 1.0), glow('#ffd9a0', 260, 0.45), glow('#ff9a50', 700, 0.12));
  sun.position.copy(SUN).multiplyScalar(2400);
  scene.add(sun);

  const shots = {
    // the Earth turning slowly in sunlight, the camera easing around toward the dawn line
    earth: (u, d, cam) => {
      rig(cam, u, d, {pos: [[40, 30, 150], [-10, 34, 156]], look: [[-4, 0, 0], [-8, 4, 0]], fov: [40, 38], drift: 0.6});
      return {exp: 1.0};
    },
    // pull far back from the Earth into the vastness of stars: the heavens and the earth
    heavens: (u, d, cam) => {
      rig(cam, u, d, {pos: [[30, 20, 140], [140, 120, 520], [260, 260, 1100]], look: [[0, 0, 0], [-60, 40, -200], [-200, 120, -900]], fov: [42, 56], drift: 0.8});
      return {exp: 1.0};
    },
    // the Moon in front of the turning Earth, the Sun at the edge: their reckoning
    sunMoon: (u, d, cam) => {
      rig(cam, u, d, {pos: [[205, 45, -175], [198, 56, -152]], look: [[120, 18, -110], [90, 14, -95]], fov: [44, 40], drift: 0.5});
      return {exp: 1.0};
    },
    // over the dark limb into sunrise: the Sun breaks over the edge of the Earth
    sunrise: (u, d, cam) => {
      rig(cam, u, d, {pos: [[30, 12, 80], [26, 18, 74]], look: [[-120, 40, -110], [-130, 24, -100]], fov: [40, 36], drift: 0.3});
      return {exp: 1.0};
    },
  };
  return {
    scene,
    shots,
    update(t, cam) {
      sf.userData.update(t, cam);
      earth.rotation.y = t * 0.012;
      earthU.uT.value = t;
      moon.rotation.y = t * 0.004;
    },
  };
}
