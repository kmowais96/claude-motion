import * as THREE from 'three';
import {NOISE} from '../lib.js';

// The small cast: the gall wasp, its larva, the oak gall. All built facing +z,
// body length ~1 unit; scale them per set.

export function makeWasp() {
  const g = new THREE.Group();
  const shell = (c) => new THREE.MeshStandardMaterial({color: c, roughness: 0.32, metalness: 0.15});
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), shell('#1a120c'));
  head.position.set(0, 0.04, 0.46);
  const thorax = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), shell('#2a1a0e'));
  thorax.scale.set(0.15, 0.15, 0.22);
  thorax.position.set(0, 0.05, 0.24);
  const abd = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), shell('#7a3e12'));
  abd.scale.set(0.19, 0.21, 0.32);
  abd.position.set(0, 0.02, -0.2);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), shell('#1d120a'));
  tip.scale.set(0.12, 0.13, 0.16);
  tip.position.set(0, 0.0, -0.42);
  g.add(head, thorax, abd, tip);
  // eyes: dark glossy caps (an insect, no face to read)
  for (const x of [-0.08, 0.08]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), shell('#0a0705'));
    e.position.set(x, 0.07, 0.5);
    g.add(e);
  }
  // antennae
  const antMat = new THREE.LineBasicMaterial({color: '#1a120c'});
  for (const s of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const k = i / 10;
      pts.push(new THREE.Vector3(s * (0.04 + k * 0.22), 0.1 + Math.sin(k * 2.2) * 0.22, 0.52 + k * 0.32));
    }
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), antMat));
  }
  // legs: two segments each
  const legMat = shell('#3a2412');
  const legs = [];
  for (const s of [-1, 1]) for (const z of [0.36, 0.24, 0.12]) {
    const a = new THREE.Group();
    a.position.set(s * 0.1, -0.04, z);
    const up = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.015, 0.26, 6), legMat);
    up.position.set(s * 0.1, 0.02, 0);
    up.rotation.z = s * 1.1;
    const lo = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.01, 0.3, 6), legMat);
    lo.position.set(s * 0.25, -0.12, (z - 0.24) * 0.8);
    lo.rotation.z = -s * 0.35;
    a.add(up, lo);
    g.add(a);
    legs.push(a);
  }
  // wings: clear, veined, iridescent; a blurred fan when flying
  const wingMat = new THREE.ShaderMaterial({
    uniforms: {uBlur: {value: 0}},
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
    fragmentShader: `uniform float uBlur; varying vec2 vUv;
void main(){ vec2 q = vUv - vec2(0.5, 0.5); float e = length(q*vec2(2.0, 0.9));
  float edge = smoothstep(0.5, 0.46 - uBlur*0.12, e);
  float vein = (1.0 - uBlur)*(smoothstep(0.012, 0.0, abs(q.x + q.y*0.25 - 0.05)) + smoothstep(0.01, 0.0, abs(q.y - 0.1 + q.x*0.3)))*0.6;
  vec3 c = mix(vec3(0.85, 0.92, 1.0), vec3(1.0, 0.85, 0.95), vUv.x) + vein*0.2;
  gl_FragColor = vec4(c, edge*mix(0.32, 0.12, uBlur) + vein*0.4*edge); }`,
  });
  const wings = [];
  for (const s of [-1, 1]) for (const [len, z] of [[0.95, 0.3], [0.6, 0.2]]) {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.05, 0.17, z);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(len * 0.42, len), wingMat);
    w.rotation.x = -Math.PI / 2;
    w.position.set(s * len * 0.12, 0, -len * 0.45);
    pivot.add(w);
    pivot.userData = {s, len};
    g.add(pivot);
    wings.push(pivot);
  }
  /** flying: 0 = folded at rest, 1 = in flight. */
  g.userData.pose = (t, flying = 1) => {
    wingMat.uniforms.uBlur.value = flying;
    for (const w of wings) {
      const {s} = w.userData;
      // at rest the wings lie along the back; in flight they open into a blurred stroke
      const open = flying * (0.9 + 0.5 * Math.sin(t * 97.0));
      w.rotation.set(0, s * (0.12 + flying * 0.9), s * (open * 0.9));
      w.scale.set(1 + flying * 0.6, 1, 1);
    }
    legs.forEach((l, i) => {
      l.rotation.x = flying * 0.5 + Math.sin(t * 6 + i) * 0.05 * (1 - flying);
    });
  };
  g.userData.abdomen = abd;
  g.userData.tip = tip;
  return g;
}

/** A gall-wasp larva: a curled, soft, cream grub. wiggle(t, k). */
export function makeLarva() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({color: '#efe2c2', roughness: 0.45, emissive: '#3a3020', emissiveIntensity: 0.25});
  const segs = [];
  for (let i = 0; i < 11; i++) {
    const r = 0.16 * Math.sin(0.25 + (i / 10) * 2.7) + 0.05;
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat);
    g.add(m);
    segs.push(m);
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshStandardMaterial({color: '#8a5a2a', roughness: 0.5}));
  g.add(head);
  g.userData.pose = (t, curl = 1, crawl = 0) => {
    segs.forEach((m, i) => {
      const k = i / 10;
      const a = (k - 0.5) * Math.PI * 1.3 * curl + Math.sin(t * 2.2 - i * 0.7) * 0.08 * (0.4 + crawl);
      const R = 0.42;
      m.position.set(Math.sin(a) * R * curl + (1 - curl) * (k - 0.5) * 1.3, Math.cos(a) * R * curl - R * curl, Math.sin(t * 3 - i) * 0.015 * crawl);
      m.scale.setScalar(1 + Math.sin(t * 2.2 - i * 0.7) * 0.04);
    });
    head.position.copy(segs[10].position).add(new THREE.Vector3(0.05, 0.03, 0));
  };
  g.userData.pose(0);
  return g;
}

const gallShader = (inner = false) => ({
  uniforms: {uT: {value: 0}, uRipe: {value: 0}},
  vertexShader: /* glsl */ `
varying vec3 vN; varying vec3 vP; varying vec3 vV;
${NOISE}
void main(){
  vec3 p = position;
  float b = fbm(normalize(p).xy*3.0 + normalize(p).z*2.0);
  p *= 1.0 + (b - 0.5)*0.12;
  vP = position;
  vec4 lp = vec4(p, 1.0); vec3 nn = normal;
#ifdef USE_INSTANCING
  lp = instanceMatrix*lp; nn = mat3(instanceMatrix)*nn;
#endif
  vec4 mv = modelViewMatrix*lp;
  vN = normalize(normalMatrix*nn); vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix*mv;
}`,
  fragmentShader: /* glsl */ `
uniform float uT, uRipe; varying vec3 vN; varying vec3 vP; varying vec3 vV;
${NOISE}
void main(){
  vec3 n = normalize(vN);
  vec3 d = normalize(vP);
  // overlapping leaf scales wrapped round the ball
  float lat = atan(d.z, d.x)*3.0/3.14159, lon = d.y*4.0;
  float sc = fract(lat + lon*0.5 + fbm(d.xy*5.0)*0.6);
  float edge = smoothstep(0.82, 0.98, sc);
  float vein = smoothstep(0.03, 0.0, abs(fract(lat*3.0 + d.y*2.0) - 0.5) - 0.47);
  vec3 g1 = mix(vec3(0.24, 0.42, 0.12), vec3(0.45, 0.55, 0.18), uRipe);
  vec3 g2 = mix(vec3(0.5, 0.68, 0.24), vec3(0.62, 0.6, 0.26), uRipe);
  vec3 col = mix(g1, g2, fbm(d.xz*6.0 + d.y*3.0));
  col = mix(col, col*0.55, edge) + vec3(0.12, 0.15, 0.05)*vein;
  float lit = 0.35 + 0.65*max(dot(n, normalize(vec3(0.4, 0.8, 0.5))), 0.0);
  col *= lit;
  col += vec3(0.25, 0.3, 0.18)*pow(1.0 - max(dot(n, vV), 0.0), 3.0);
  col += vec3(1.0, 0.95, 0.8)*pow(max(dot(reflect(-vV, n), normalize(vec3(0.3, 0.8, 0.6))), 0.0), 40.0)*0.35;
  gl_FragColor = vec4(col, 1.0);
}`,
});

/** The oak gall: a green ball of tightly wrapped leaves. open(k) splits it. */
export function makeGall() {
  const g = new THREE.Group();
  const mat = new THREE.ShaderMaterial(gallShader());
  const whole = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat);
  g.add(whole);
  // halves for the opened gall
  const half = (a) => {
    const h = new THREE.Group();
    const shellM = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), mat);
    shellM.rotation.x = a;
    // the cut face: concentric layers of compacted leaf, a hollow at the centre
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.985, 64), new THREE.ShaderMaterial({
      uniforms: {uEat: {value: 0}},
      side: THREE.DoubleSide,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
      fragmentShader: `uniform float uEat; varying vec2 vUv; ${NOISE}
void main(){ vec2 q = vUv - 0.5; float r = length(q)*2.0; float a = atan(q.y, q.x);
  float wob = fbm(vec2(a*2.0, r*3.0))*0.08;
  float ring = sin((r + wob)*58.0)*0.5 + 0.5;
  vec3 c = mix(vec3(0.62, 0.74, 0.36), vec3(0.42, 0.56, 0.2), ring);
  c = mix(c, vec3(0.86, 0.88, 0.62), smoothstep(0.42, 0.2, r)*0.5);
  float hole = smoothstep(0.30 + uEat*0.4, 0.26 + uEat*0.4, r + wob);
  c = mix(c, vec3(0.16, 0.12, 0.06), hole);
  c *= 0.9 + 0.2*vnoise(q*80.0);
  gl_FragColor = vec4(c, 1.0); }`,
    }));
    face.rotation.x = a - Math.PI / 2;
    h.add(shellM, face);
    return h;
  };
  const top = half(0), bot = half(Math.PI);
  g.add(top, bot);
  g.userData.open = (k) => {
    whole.visible = k <= 0;
    top.visible = bot.visible = k > 0;
    top.position.y = k * 0.6;
    top.rotation.z = k * 0.5;
    bot.position.y = -k * 0.1;
  };
  g.userData.eat = (k) => {
    for (const h of [top, bot]) h.children[1].material.uniforms.uEat.value = k;
  };
  g.userData.mat = mat;
  g.userData.open(0);
  return g;
}

/** Instanced galls strewn on a ground: n positions from place(i) -> [x, y, z, s]. */
export function gallField(n, place) {
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), new THREE.ShaderMaterial(gallShader()), n);
  const d = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const [x, y, z, s] = place(i);
    d.position.set(x, y, z);
    d.scale.setScalar(s);
    d.rotation.set(i, i * 2.1, 0);
    d.updateMatrix();
    m.setMatrixAt(i, d.matrix);
  }
  m.frustumCulled = false;
  return m;
}
