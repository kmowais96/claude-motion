import * as THREE from 'three';
import {OBJLoader} from 'three/addons/loaders/OBJLoader.js';
import {clamp01, lerp, smooth} from '../kit/util.js';

// Shared pieces for every set of the oak film: noise, a camera rig that moves
// like a crane / dolly / drone operator, sky, ocean, ground, people seen from
// behind, models. All animation is a pure function of t.

export const NOISE = /* glsl */ `
float hash21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash21(i), hash21(i+vec2(1,0)), f.x), mix(hash21(i+vec2(0,1)), hash21(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a*vnoise(p); p = p*2.03 + 7.1; a *= 0.5; } return s; }
`;

// ---- JS value noise (matches nothing in GLSL; used for terrain, drift) ----
const h2 = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const vnoise = (x, y) => {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(h2(ix, iy), h2(ix + 1, iy), fx), lerp(h2(ix, iy + 1), h2(ix + 1, iy + 1), fx), fy);
};
export const fbm = (x, y, o = 5) => {
  let s = 0, a = 0.5;
  for (let i = 0; i < o; i++) {
    s += a * vnoise(x, y);
    x = x * 2.03 + 7.1;
    y = y * 2.03 + 3.3;
    a *= 0.5;
  }
  return s;
};

// ---- camera language ----
// A move is eased like a real head: it accelerates out of rest and settles in,
// but keeps 40% linear so it is still travelling through the dissolves.
export const cine = (x) => 0.4 * x + 0.6 * smooth(x);

const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const spline = (pts, k) => {
  if (pts.length === 1) return V(pts[0]);
  if (pts.length === 2) return V(pts[0]).lerp(V(pts[1]), k);
  const c = new THREE.CatmullRomCurve3(pts.map(V), false, 'centripetal');
  return c.getPointAt(clamp01(k)).add(V(pts[pts.length - 1]).sub(V(pts[0])).multiplyScalar(k < 0 ? k : k > 1 ? k - 1 : 0));
};

/**
 * Place a camera along a move. pos / look: lists of points the move passes
 * through (Catmull-Rom). fov: [from, to]. drift: slow operator float in units.
 * u is local time in the shot, d its length.
 */
export function rig(cam, u, d, {pos, look, fov = [35, 35], drift = 0, roll = 0, ease = cine}) {
  const k = ease(u / d);
  const p = spline(pos, k);
  const l = spline(look, k);
  if (drift) {
    p.x += (vnoise(u * 0.13, 1.7) - 0.5) * drift;
    p.y += (vnoise(u * 0.11, 5.3) - 0.5) * drift * 0.6;
    l.x += (vnoise(u * 0.09, 9.1) - 0.5) * drift * 0.5;
  }
  cam.position.copy(p);
  cam.up.set(Math.sin(roll), Math.cos(roll), 0);
  cam.lookAt(l);
  cam.fov = lerp(fov[0], fov[1], k);
  cam.updateProjectionMatrix();
  return k;
}

// ---- sky dome ----
export function makeSky({top = '#1b2a3a', horizon = '#c9a27a', sun = [0.3, 0.12, -1], sunColor = '#ffd9a0', sunSize = 0.9994, glow = 0.5, clouds = 0.4, cloudColor = '#8a8f99', stars = 0, ground = null} = {}) {
  const u = {
    uTime: {value: 0},
    uTop: {value: new THREE.Color(top)},
    uHor: {value: new THREE.Color(horizon)},
    uGround: {value: new THREE.Color(ground || horizon)},
    uSun: {value: new THREE.Vector3(...sun).normalize()},
    uSunC: {value: new THREE.Color(sunColor)},
    uSunSize: {value: sunSize},
    uGlow: {value: glow},
    uClouds: {value: clouds},
    uCloudC: {value: new THREE.Color(cloudColor)},
    uStars: {value: stars},
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix*modelViewMatrix*vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */ `
uniform float uTime, uSunSize, uGlow, uClouds, uStars;
uniform vec3 uTop, uHor, uGround, uSun, uSunC, uCloudC;
varying vec3 vDir;
${NOISE}
void main(){
  vec3 d = normalize(vDir);
  float y = d.y;
  vec3 col = mix(uHor, uTop, pow(smoothstep(-0.02, 0.6, y), 0.7));
  float s = max(dot(d, uSun), 0.0);
  col += uSunC*uGlow*(pow(s, 12.0)*0.6 + pow(s, 120.0)*0.8);
  col = mix(col, uSunC*1.6, smoothstep(uSunSize, uSunSize + 0.0003, s));
  if (uStars > 0.0){
    vec2 g = d.xz/(abs(y) + 0.3)*260.0;
    float st = step(0.9975, hash21(floor(g)))*smoothstep(0.0, 0.25, y);
    float band = fbm(d.xz*3.0 + d.y*2.0)*smoothstep(0.1, 0.7, 1.0 - abs(dot(d, normalize(vec3(0.6, 0.5, -0.6)))));
    col += uStars*(vec3(st)*(0.6 + 0.4*sin(uTime*2.0 + hash21(floor(g))*40.0)) + vec3(0.5, 0.55, 0.7)*band*0.18);
  }
  if (uClouds > 0.0){
    vec2 uv = d.xz/(max(y, 0.0) + 0.1);
    float c = fbm(uv*0.7 + vec2(uTime*0.01, 0.0))*0.7 + fbm(uv*2.1 - vec2(uTime*0.015, 0.0))*0.4;
    float cl = smoothstep(0.55, 0.95, c)*uClouds*smoothstep(-0.02, 0.12, y);
    vec3 cc = uCloudC + uSunC*0.35*pow(s, 4.0);
    col = mix(col, cc, cl);
  }
  col = mix(col, uGround, smoothstep(0.0, -0.08, y));
  gl_FragColor = vec4(col, 1.0);
}`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return {mesh, u, update(t, cam) {
    u.uTime.value = t;
    mesh.position.copy(cam.position);
  }};
}

// ---- ocean (Gerstner swell + chop), one definition for shader and JS ----
export function makeOcean({waves, chop = 0.3, deep = '#0b2530', crest = '#2f5f68', skyC = '#9fb0bc', foam = 0.3, fog = '#9aa7ae', fogD = 0.004, sun = [0.3, 0.12, -1], sunC = '#ffe0b0', spec = 0.6, size = 900, seg = 360} = {}) {
  const G = 9.8;
  const height = (x, z, t) => {
    let h = 0;
    for (const [dx, dz, L, A] of waves) {
      const n = Math.hypot(dx, dz);
      const k = (2 * Math.PI) / L;
      h += A * Math.sin(k * ((dx * x + dz * z) / n - Math.sqrt(G / k) * t));
    }
    return h;
  };
  const glslWaves = waves.map(([dx, dz, L, A, Q]) => `wave(p, vec2(${dx.toFixed(3)}, ${dz.toFixed(3)}), ${L.toFixed(1)}, ${A.toFixed(3)}, ${Q.toFixed(3)}, d);`).join('\n  ');
  const u = {
    uTime: {value: 0}, uFlash: {value: 0}, uCam: {value: new THREE.Vector3()},
    uDeep: {value: new THREE.Color(deep)}, uCrest: {value: new THREE.Color(crest)}, uSky: {value: new THREE.Color(skyC)},
    uFog: {value: new THREE.Color(fog)}, uFogD: {value: fogD}, uFoam: {value: foam}, uChop: {value: chop},
    uSun: {value: new THREE.Vector3(...sun).normalize()}, uSunC: {value: new THREE.Color(sunC)}, uSpec: {value: spec},
    uMaxA: {value: waves.reduce((s, w) => s + w[3], 0)},
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: /* glsl */ `
uniform float uTime, uChop;
varying vec3 vWorld; varying float vH;
${NOISE}
void wave(vec3 p0, vec2 dir, float L, float A, float Q, inout vec3 d){
  float k = 6.2831853/L; float c = sqrt(9.8/k); vec2 n = normalize(dir);
  float f = k*(dot(n, p0.xz) - c*uTime);
  d.x += Q*A*n.x*cos(f); d.z += Q*A*n.y*cos(f); d.y += A*sin(f);
}
void main(){
  vec3 p = (modelMatrix*vec4(position, 1.0)).xyz;
  vec3 d = vec3(0.0);
  ${glslWaves}
  d.y += (fbm(p.xz*0.18 + vec2(uTime*0.35, uTime*0.12)) - 0.5)*uChop;
  vec3 w = p + d; vWorld = w; vH = d.y;
  gl_Position = projectionMatrix*viewMatrix*vec4(w, 1.0);
}`,
    fragmentShader: /* glsl */ `
uniform float uTime, uFlash, uFogD, uFoam, uSpec, uMaxA;
uniform vec3 uCam, uDeep, uCrest, uSky, uFog, uSun, uSunC;
varying vec3 vWorld; varying float vH;
${NOISE}
void main(){
  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  if (n.y < 0.0) n = -n;
  // fine ripples
  float e = 0.35; vec2 q = vWorld.xz*0.9 + vec2(uTime*0.6, uTime*0.2);
  n = normalize(n + vec3(fbm(q) - fbm(q + vec2(e, 0.0)), 0.0, fbm(q) - fbm(q + vec2(0.0, e)))*0.9);
  vec3 v = normalize(uCam - vWorld);
  float fres = pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 4.0);
  vec3 col = mix(uDeep, uCrest, smoothstep(-uMaxA*0.6, uMaxA, vH));
  col = mix(col, uSky*(1.0 + uFlash*1.2), fres*0.65);
  vec3 r = reflect(-v, n);
  col += uSunC*uSpec*(pow(max(dot(r, uSun), 0.0), 220.0)*3.0 + pow(max(dot(r, uSun), 0.0), 18.0)*0.12);
  float streak = fbm(vWorld.xz*vec2(0.6, 0.12) + vec2(uTime*0.4, 0.0));
  float foam = smoothstep(uMaxA*0.75, uMaxA*1.15, vH + streak*0.8)*0.8 + smoothstep(0.82, 0.97, streak)*0.15;
  col = mix(col, uSky*0.9 + 0.1, clamp(foam*uFoam*2.0, 0.0, 0.7));
  col += vec3(0.1, 0.13, 0.17)*uFlash*(0.25 + 0.75*max(n.y, 0.0));
  float dist = length(uCam - vWorld);
  col = mix(col, uFog*(1.0 + uFlash*0.8), 1.0 - exp(-dist*uFogD));
  gl_FragColor = vec4(col, 1.0);
}`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2), mat);
  mesh.frustumCulled = false;
  return {mesh, u, height, update(t, cam) {
    u.uTime.value = t;
    u.uCam.value.copy(cam.position);
    const step = size / seg;
    mesh.position.set(Math.round(cam.position.x / step) * step, 0, Math.round(cam.position.z / step) * step);
  }};
}

/** A floating hull riding the swell: returns {y, pitch, roll}. */
export const ride = (height, x, z, t, len, beam, draft) => {
  const hc = height(x, z, t), hb = height(x, z + len, t), hs = height(x, z - len, t);
  const hp = height(x - beam, z, t), hsb = height(x + beam, z, t);
  return {y: hc * 0.9 - draft, pitch: Math.atan2(hs - hb, 2 * len) * 0.8, roll: Math.atan2(hsb - hp, 2 * beam) * 0.35};
};

// ---- models ----
export function loadObj(text, colors, {flutter = null, scale = 1} = {}) {
  const obj = new OBJLoader().parse(text);
  const mats = {};
  const matFor = (name) => {
    if (mats[name]) return mats[name];
    const m = new THREE.MeshStandardMaterial({color: colors[name] || '#5c3a22', roughness: 0.85, metalness: 0, flatShading: true});
    if (flutter && (name === 'Fabric' || name === 'Sail' || name === 'White' || name === 'Red')) {
      m.side = THREE.DoubleSide;
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uT = flutter;
        sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\ntransformed += objectNormal*sin(uT*3.1 + position.y*2.6 + position.z*1.7)*0.025*smoothstep(0.3, 2.0, position.y);',
        );
      };
    }
    return (mats[name] = m);
  };
  obj.traverse((o) => {
    if (!o.isMesh) return;
    o.material = Array.isArray(o.material) ? o.material.map((m) => matFor(m.name)) : matFor(o.material.name);
  });
  obj.scale.setScalar(scale);
  return obj;
}

/**
 * A person seen from behind or far away: no face is ever modelled, the head is
 * a dark cap of hair. pose(t) can swing arms / legs for walking.
 */
export function makePerson({coat = '#3b3f45', trousers = '#24262a', hair = '#1b1612', skin = '#9a7356', pack = null, h = 1.78} = {}) {
  const g = new THREE.Group();
  const M = (c) => new THREE.MeshStandardMaterial({color: c, roughness: 0.9});
  const s = h / 1.78;
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.42, 4, 10), M(coat));
  torso.position.y = 1.22;
  torso.scale.set(1.08, 1, 0.72);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 10), M(hair));
  head.position.y = 1.62;
  head.scale.set(1, 1.15, 1.05);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 8), M(skin));
  neck.position.y = 1.5;
  g.add(torso, head, neck);
  const limb = (r, l, c) => {
    const p = new THREE.Group();
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 3, 8), M(c));
    m.position.y = -l / 2 - r;
    p.add(m);
    return p;
  };
  const legL = limb(0.075, 0.72, trousers), legR = limb(0.075, 0.72, trousers);
  legL.position.set(-0.1, 0.92, 0);
  legR.position.set(0.1, 0.92, 0);
  const armL = limb(0.055, 0.5, coat), armR = limb(0.055, 0.5, coat);
  armL.position.set(-0.27, 1.44, 0);
  armR.position.set(0.27, 1.44, 0);
  g.add(legL, legR, armL, armR);
  if (pack) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.5, 0.2), M(pack));
    b.position.set(0, 1.2, -0.2);
    g.add(b);
  }
  g.scale.setScalar(s);
  // walk cycle; the figure faces +z (so the camera behind it looks along +z)
  g.userData.walk = (t, speed = 1) => {
    const a = Math.sin(t * 5.2 * speed) * 0.45;
    legL.rotation.x = a;
    legR.rotation.x = -a;
    armL.rotation.x = -a * 0.7;
    armR.rotation.x = a * 0.7;
    torso.position.y = 1.22 + Math.abs(Math.sin(t * 5.2 * speed)) * 0.03;
  };
  g.userData.limbs = {legL, legR, armL, armR, head, torso};
  return g;
}

/** A plain car, seen at a distance from behind. Faces +z. */
export function makeCar(color = '#5a2a22') {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.62, 4.6), new THREE.MeshStandardMaterial({color, roughness: 0.4, metalness: 0.2}));
  body.position.y = 0.62;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.52, 2.4), new THREE.MeshStandardMaterial({color: '#1d2228', roughness: 0.15, metalness: 0.5}));
  cab.position.set(0, 1.18, -0.2);
  g.add(body, cab);
  const wm = new THREE.MeshStandardMaterial({color: '#111', roughness: 0.9});
  for (const [x, z] of [[-0.85, 1.45], [0.85, 1.45], [-0.85, -1.45], [0.85, -1.45]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 14).rotateZ(Math.PI / 2), wm);
    w.position.set(x, 0.33, z);
    g.add(w);
  }
  const tl = new THREE.MeshBasicMaterial({color: '#ff3a2a'});
  for (const x of [-0.68, 0.68]) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.05), tl);
    l.position.set(x, 0.75, -2.31);
    g.add(l);
  }
  return g;
}

/** An oak-leaf texture drawn on a canvas, for leaves and galls. */
export function leafTexture(c1 = '#4f6b2a', c2 = '#7d9a3c') {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const x = cv.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 128, 128);
  gr.addColorStop(0, c2);
  gr.addColorStop(1, c1);
  x.fillStyle = gr;
  x.beginPath();
  // lobed outline: 4 lobes each side
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const v = i / 40;
    const w = Math.sin(v * Math.PI) * (0.32 + 0.12 * Math.cos(v * Math.PI * 9)) * 128;
    pts.push([64 + w, 8 + v * 112]);
  }
  x.moveTo(64, 8);
  pts.forEach(([px, py]) => x.lineTo(px, py));
  pts.reverse().forEach(([px, py]) => x.lineTo(128 - px, py));
  x.fill();
  x.strokeStyle = 'rgba(230,240,190,0.45)';
  x.lineWidth = 2;
  x.beginPath();
  x.moveTo(64, 10);
  x.lineTo(64, 122);
  for (let i = 1; i < 5; i++) {
    x.moveTo(64, 20 + i * 20);
    x.lineTo(64 + 26, 10 + i * 20);
    x.moveTo(64, 20 + i * 20);
    x.lineTo(64 - 26, 10 + i * 20);
  }
  x.stroke();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Light shafts: additive cones that read as god rays through a canopy. */
export function makeShafts(n, area, {color = '#ffe3a8', opacity = 0.06, height = 40, seed = 3, center = [0, 0]} = {}) {
  const g = new THREE.Group();
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  // soft beams: bright in the middle of the cone, fading to nothing at its edges and ends
  const mat = new THREE.ShaderMaterial({
    uniforms: {uC: {value: new THREE.Color(color)}, uO: {value: opacity}},
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 mv = modelViewMatrix*vec4(position, 1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); vY = uv.y; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uC; uniform float uO; varying vec3 vN; varying vec3 vV; varying float vY;
void main(){ float e = pow(abs(dot(normalize(vN), normalize(vV))), 2.5); float f = smoothstep(0.0, 0.35, vY)*smoothstep(1.0, 0.6, vY);
  gl_FragColor = vec4(uC*e*f*uO*4.0, 1.0); }`,
  });
  g.userData.mat = mat;
  for (let i = 0; i < n; i++) {
    const w = 0.6 + r() * 2.2;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.6, w * 1.6, height, 12, 1, true), mat);
    m.position.set(center[0] + (r() - 0.5) * area, height / 2 - 1, center[1] + (r() - 0.5) * area);
    m.rotation.z = 0.32;
    m.rotation.x = 0.12;
    g.add(m);
  }
  return g;
}

/** A wood / bark grain texture, so plain materials get a painted grain. */
export function grainTexture(c1 = '#6a4426', c2 = '#9a6a40', lines = 60, seed = 1, rx = 1, ry = 1) {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const x = cv.getContext('2d');
  x.fillStyle = c2;
  x.fillRect(0, 0, 256, 256);
  let s = seed * 7919;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < lines; i++) {
    x.strokeStyle = c1;
    x.globalAlpha = 0.25 + r() * 0.5;
    x.lineWidth = 1 + r() * 5;
    const x0 = r() * 256, a = r() * 6;
    x.beginPath();
    for (let y = -8; y <= 264; y += 8) x.lineTo(x0 + Math.sin(y * 0.03 + a) * 6, y);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  return t;
}
