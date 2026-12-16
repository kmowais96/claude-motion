import * as THREE from 'three';
import {Tree} from '@dgreenheck/ez-tree';
import {NOISE} from '../lib.js';

/** A procedural oak (ez-tree, MIT). Wind sways the leaves through tree.update(t). */
export function makeOak(seed, preset = 'Oak Large', {leafTint = null, barkTint = null, count = null} = {}) {
  const t = new Tree();
  t.loadPreset(preset);
  t.options.seed = seed;
  if (leafTint) t.options.leaves.tint = leafTint;
  if (barkTint) t.options.bark.tint = barkTint;
  if (count) t.options.leaves.count = count;
  t.generate();
  t.traverse((o) => {
    if (o.isMesh) o.frustumCulled = false;
  });
  return t;
}

/** Ground with a painted texture made in the shader: leaf litter, grass or rock. */
export function groundMat({c1 = '#3a2a1a', c2 = '#5a4226', c3 = '#2a3a1c', scale = 0.4, fog = '#8a8f80', fogD = 0.004, grass = 0} = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uC1: {value: new THREE.Color(c1)}, uC2: {value: new THREE.Color(c2)}, uC3: {value: new THREE.Color(c3)},
      uS: {value: scale}, uFog: {value: new THREE.Color(fog)}, uFogD: {value: fogD}, uGrass: {value: grass},
      uSun: {value: new THREE.Vector3(0.4, 0.8, 0.2).normalize()}, uSunC: {value: new THREE.Color('#fff1d6')}, uAmb: {value: new THREE.Color('#6d7466')},
      uShade: {value: 0}, uTime: {value: 0},
    },
    vertexShader: `varying vec3 vW; varying vec3 vN; void main(){ vec4 w = modelMatrix*vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `
uniform vec3 uC1, uC2, uC3, uFog, uSun, uSunC, uAmb; uniform float uS, uFogD, uGrass, uShade, uTime;
varying vec3 vW; varying vec3 vN;
${NOISE}
void main(){
  vec2 p = vW.xz*uS;
  float a = fbm(p), b = fbm(p*4.3 + 3.0), c = vnoise(p*19.0);
  vec3 col = mix(uC1, uC2, smoothstep(0.35, 0.7, a));
  col = mix(col, uC3, smoothstep(0.55, 0.8, b)*0.7);
  col *= 0.8 + 0.4*c;
  // dappled canopy shade
  float dap = smoothstep(0.42, 0.62, fbm(vW.xz*0.05 + vec2(uTime*0.01, 0.0)));
  float lit = max(dot(normalize(vN), uSun), 0.0)*mix(1.0, dap, uShade);
  col = col*(uAmb + uSunC*lit);
  float d = length(cameraPosition - vW);
  col = mix(col, uFog, 1.0 - exp(-d*uFogD));
  gl_FragColor = vec4(col, 1.0);
}`,
  });
}

/** Many small canopy blobs (distant woods) on an InstancedMesh. place(i) -> [x, y, z, r, shade]. */
export function canopyField(n, place, {c1 = '#2f4a22', c2 = '#55702e', detail = 2} = {}) {
  // a cauliflower crown: a few lumps merged, smooth shaded, darker in the folds
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const lumps = [[0.5, 0.3, 0.2], [-0.45, 0.25, 0.3], [0.1, 0.5, -0.5], [-0.2, 0.1, -0.55], [0.35, -0.1, 0.55]];
  for (let i = 0; i < pos.count; i++) {
    const v = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i));
    let k = 0.82;
    for (const [a, b, c] of lumps) k += 0.32 * Math.max(0, v.dot(new THREE.Vector3(a, b, c).normalize())) ** 3;
    k += 0.05 * Math.sin(v.x * 9 + v.z * 7) * Math.sin(v.y * 8);
    pos.setXYZ(i, v.x * k, v.y * k * 0.78, v.z * k);
    const sh = 0.55 + 0.45 * Math.min(1, Math.max(0, (k - 0.8) * 2.4)) * (0.7 + 0.3 * v.y);
    col.set([sh, sh, sh], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({roughness: 1, vertexColors: true});
  const m = new THREE.InstancedMesh(geo, mat, n);
  const d = new THREE.Object3D();
  const A = new THREE.Color(c1), B = new THREE.Color(c2), C = new THREE.Color();
  let k = 0;
  for (let i = 0; i < n; i++) {
    const p = place(i);
    if (!p) continue;
    d.position.set(p[0], p[1], p[2]);
    d.scale.setScalar(p[3]);
    d.rotation.set(0, p[0] * 0.37 + p[2] * 0.11, 0);
    d.updateMatrix();
    m.setMatrixAt(k, d.matrix);
    m.setColorAt(k, C.copy(A).lerp(B, p[4] ?? 0.5));
    k++;
  }
  m.count = k;
  m.instanceMatrix.needsUpdate = true;
  m.frustumCulled = false;
  return m;
}

/** Floating dust motes / pollen caught in light: points drifting as a pure function of t. */
export function motes(n, box, {color = '#ffe8b8', size = 0.06, seed = 5, opacity = 0.7} = {}) {
  const base = new Float32Array(n * 3), pos = new Float32Array(n * 3);
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) base.set([r(), r(), r()], i * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({color, size, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true});
  const p = new THREE.Points(g, mat);
  p.frustumCulled = false;
  p.userData.update = (t) => {
    const [x0, y0, z0, w, h, d] = box;
    for (let i = 0; i < n; i++) {
      const a = base[i * 3], b = base[i * 3 + 1], c = base[i * 3 + 2];
      pos[i * 3] = x0 + w * (a + 0.02 * Math.sin(t * 0.3 + c * 40));
      pos[i * 3 + 1] = y0 + h * ((((b + t * 0.006 * (0.5 + a)) % 1) + 1) % 1);
      pos[i * 3 + 2] = z0 + d * (c + 0.02 * Math.cos(t * 0.25 + a * 40));
    }
    g.attributes.position.needsUpdate = true;
  };
  return p;
}

/** Soft background bokeh discs (macro shots). */
export function bokeh(n, {center = [0, 0, -30], spread = [40, 20, 5], colors = ['#ffd98a', '#c8e07a', '#fff2c8'], size = [0.6, 2.2], seed = 9, opacity = 0.35} = {}) {
  const g = new THREE.Group();
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const x = cv.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)');
  gr.addColorStop(0.7, 'rgba(255,255,255,0.75)');
  gr.addColorStop(0.85, 'rgba(255,255,255,0.95)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr;
  x.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cv);
  for (let i = 0; i < n; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: tex, color: colors[i % colors.length], transparent: true, opacity: opacity * (0.4 + 0.6 * r()), depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
    sp.position.set(center[0] + (r() - 0.5) * spread[0], center[1] + (r() - 0.5) * spread[1], center[2] + (r() - 0.5) * spread[2]);
    sp.scale.setScalar(size[0] + r() * (size[1] - size[0]));
    g.add(sp);
  }
  return g;
}

/** Sun + sky light rig, re-aimable per shot. */
export function lights(scene, {sky = '#a9c0d8', ground = '#3a3326', hemi = 1.0, sun = '#ffe6c0', sunI = 2.2, dir = [40, 60, 20]} = {}) {
  const h = new THREE.HemisphereLight(sky, ground, hemi);
  const d = new THREE.DirectionalLight(sun, sunI);
  d.position.set(...dir);
  scene.add(h, d, d.target);
  return {hemi: h, sun: d};
}
