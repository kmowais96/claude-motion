import * as THREE from 'three';
import {OBJLoader} from 'three/addons/loaders/OBJLoader.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {runSim} from '../kit/runtime.js';
import {createStage} from '../kit/stage3d.js';
import {clamp01, lerp, rng, smooth} from '../kit/util.js';
import SHIP from './ship.js';
import TL from './timeline.json';

// "The Oak and the Fly", test shot: a tall ship in a night storm. Every frame is
// drawn from t: Gerstner swell + noise chop, the ship riding it (pitch and roll
// read from the same waves), rain, two lightning strikes, a slow camera arc and
// a painterly (Kuwahara) pass so it sits next to the painted illustrations.
// Ship: "Sail ship" by Quaternius, CC0.

const DEFAULTS = {duration: TL.duration, fps: 30, hud: {enabled: false, title: 'oak-storm', subtitle: ''}, director: {enabled: false}, watermark: ''};

// ---- waves: one definition used by the shader and by the ship ----
const WAVES = [
  // dirX, dirZ, wavelength, amplitude, steepness
  [0.94, 0.34, 58, 1.6, 0.6],
  [0.72, -0.69, 33, 0.95, 0.65],
  [0.99, 0.12, 19, 0.5, 0.7],
  [0.4, 0.92, 12, 0.26, 0.6],
];
const G = 9.8;
const waveH = (x, z, t) => {
  let h = 0;
  for (const [dx, dz, L, A] of WAVES) {
    const n = Math.hypot(dx, dz);
    const k = (2 * Math.PI) / L;
    const c = Math.sqrt(G / k);
    h += A * Math.sin(k * ((dx * x + dz * z) / n - c * t));
  }
  return h;
};
const glslWaves = WAVES.map(([dx, dz, L, A, Q]) => `wave(p, vec2(${dx.toFixed(3)}, ${dz.toFixed(3)}), ${L.toFixed(1)}, ${A.toFixed(3)}, ${Q.toFixed(3)}, d);`).join('\n    ');

const NOISE = /* glsl */ `
float hash21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash21(i), hash21(i+vec2(1,0)), f.x), mix(hash21(i+vec2(0,1)), hash21(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a*vnoise(p); p = p*2.03 + 7.1; a *= 0.5; } return s; }
`;

const oceanVert = /* glsl */ `
uniform float uTime;
varying vec3 vWorld;
varying float vH;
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
  // wind chop on top of the swell
  d.y += (fbm(p.xz*0.18 + vec2(uTime*0.35, uTime*0.12)) - 0.5)*0.55;
  vec3 w = p + d;
  vWorld = w; vH = d.y;
  gl_Position = projectionMatrix*viewMatrix*vec4(w, 1.0);
}`;

const oceanFrag = /* glsl */ `
uniform float uTime, uFlash;
uniform vec3 uCam, uFog;
varying vec3 vWorld;
varying float vH;
${NOISE}
void main(){
  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  if (n.y < 0.0) n = -n;
  vec3 v = normalize(uCam - vWorld);
  float fres = pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 4.0);
  vec3 deep = vec3(0.012, 0.035, 0.045), crest = vec3(0.07, 0.16, 0.17), sky = vec3(0.16, 0.2, 0.24);
  vec3 col = mix(deep, crest, smoothstep(-1.2, 1.6, vH));
  col = mix(col, sky*(1.0 + uFlash*1.2), fres*0.6);
  // foam on the crests and streaks blown along the wind
  float streak = fbm(vWorld.xz*vec2(0.6, 0.12) + vec2(uTime*0.4, 0.0));
  float foam = smoothstep(1.7, 2.6, vH + streak*0.8)*0.8 + smoothstep(0.82, 0.97, streak)*0.15;
  col = mix(col, vec3(0.5, 0.58, 0.6)*(1.0 + uFlash*0.6), clamp(foam, 0.0, 0.7));
  // lightning lights the whole sea for an instant
  col += vec3(0.1, 0.13, 0.17)*uFlash*(0.25 + 0.75*max(n.y, 0.0));
  float dist = length(uCam - vWorld);
  col = mix(col, uFog*(1.0 + uFlash*0.8), 1.0 - exp(-dist*0.0075));
  gl_FragColor = vec4(col, 1.0);
}`;

const skyFrag = /* glsl */ `
uniform float uTime, uFlash;
uniform vec3 uBolt;
varying vec3 vDir;
${NOISE}
void main(){
  vec3 d = normalize(vDir);
  float y = d.y;
  vec3 col = mix(vec3(0.16, 0.2, 0.24), vec3(0.03, 0.045, 0.06), smoothstep(0.0, 0.45, y));
  vec2 uv = d.xz/(max(y, 0.0) + 0.12);
  float cl = fbm(uv*0.9 + vec2(uTime*0.05, uTime*0.015));
  float cl2 = fbm(uv*2.3 - vec2(uTime*0.08, 0.0));
  float cloud = smoothstep(0.35, 0.8, cl*0.75 + cl2*0.35);
  col = mix(col, vec3(0.2, 0.23, 0.27), cloud*0.65*smoothstep(-0.02, 0.15, y));
  // the flash glows inside the clouds around the bolt
  float near = pow(max(dot(d, normalize(uBolt)), 0.0), 6.0);
  col += uFlash*(vec3(0.3, 0.33, 0.45)*(0.25 + cloud) + vec3(0.6, 0.65, 0.9)*near*1.4);
  gl_FragColor = vec4(col, 1.0);
}`;

// generalised Kuwahara, 4 sectors: flattens strokes, keeps edges, reads as paint
const KUWAHARA = {
  uniforms: {tDiffuse: {value: null}, uRes: {value: new THREE.Vector2(1, 1)}, uR: {value: 3}},
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
uniform sampler2D tDiffuse; uniform vec2 uRes; uniform int uR; varying vec2 vUv;
void main(){
  vec2 px = 1.0/uRes;
  vec3 m[4]; vec3 s[4];
  for (int k = 0; k < 4; k++){ m[k] = vec3(0.0); s[k] = vec3(0.0); }
  float cnt = float((uR + 1)*(uR + 1));
  for (int j = 0; j <= 4; j++) for (int i = 0; i <= 4; i++){
    if (i > uR || j > uR) continue;
    vec3 a = texture2D(tDiffuse, vUv + vec2(-i, -j)*px).rgb; m[0] += a; s[0] += a*a;
    vec3 b = texture2D(tDiffuse, vUv + vec2( i, -j)*px).rgb; m[1] += b; s[1] += b*b;
    vec3 c = texture2D(tDiffuse, vUv + vec2(-i,  j)*px).rgb; m[2] += c; s[2] += c*c;
    vec3 e = texture2D(tDiffuse, vUv + vec2( i,  j)*px).rgb; m[3] += e; s[3] += e*e;
  }
  float best = 1e9; vec3 col = vec3(0.0);
  for (int k = 0; k < 4; k++){
    vec3 mu = m[k]/cnt; vec3 var = abs(s[k]/cnt - mu*mu);
    float v = var.r + var.g + var.b;
    if (v < best){ best = v; col = mu; }
  }
  // soft vignette
  vec2 q = vUv - 0.5; col *= 1.0 - dot(q, q)*0.7;
  gl_FragColor = vec4(col, 1.0);
}`,
};

// lightning: a quick double strike and an afterglow
const flashAt = (t) => {
  let f = 0;
  for (const s of TL.flashes) {
    const u = t - s;
    f += Math.exp(-((u / 0.05) ** 2)) + 0.7 * Math.exp(-(((u - 0.2) / 0.06) ** 2));
    if (u > 0) f += 0.22 * Math.exp(-u / 0.5);
  }
  return Math.min(f, 1.0);
};

// subtitle lines: whole phrases, broken at punctuation or after seven words
const LINES = (() => {
  const out = [];
  let cur = [];
  TL.words.forEach(([w, s, e], i) => {
    cur.push([w, s, e]);
    const last = i === TL.words.length - 1;
    if (/[.,?!]$/.test(w) || cur.length >= 7 || last) {
      out.push({text: cur.map((x) => x[0]).join(' '), s: cur[0][1] - 0.1, e: cur[cur.length - 1][2] + 0.35});
      cur = [];
    }
  });
  for (let i = 0; i < out.length - 1; i++) out[i].e = Math.max(out[i].e, out[i + 1].s - 0.05);
  return out;
})();

runSim(DEFAULTS, async ({canvas, hud}) => {
  const st = createStage(canvas, hud, {bg: '#0b1118', fov: 34, bloom: {strength: 0.22, radius: 0.5, threshold: 0.9}, capture: true, exposure: 1.05});
  const {scene, camera, composer} = st;
  camera.far = 4000;
  const FOG = new THREE.Color('#1a232c');

  const kuwa = new ShaderPass(KUWAHARA);
  composer.insertPass(kuwa, 1);

  // sky dome
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {uTime: {value: 0}, uFlash: {value: 0}, uBolt: {value: new THREE.Vector3(-0.55, 0.32, 0.77)}},
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
    fragmentShader: skyFrag,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24), skyMat);
  scene.add(sky);

  // ocean, moved with the ship in whole grid steps so it never swims
  const oceanMat = new THREE.ShaderMaterial({
    uniforms: {uTime: {value: 0}, uFlash: {value: 0}, uCam: {value: new THREE.Vector3()}, uFog: {value: FOG}},
    vertexShader: oceanVert,
    fragmentShader: oceanFrag,
  });
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(520, 520, 400, 400).rotateX(-Math.PI / 2), oceanMat);
  scene.add(ocean);

  // lights
  const hemi = new THREE.HemisphereLight('#6d7f92', '#0a1418', 0.9);
  const key = new THREE.DirectionalLight('#a9bcd0', 0.7);
  key.position.set(-40, 60, 30);
  scene.add(hemi, key);

  // the ship
  const COLORS = {DarkRed: '#4a3020', DarkWood: '#3a2414', Fabric: '#b9ab8c', LightWood: '#8a5634', Wood: '#5c3a22'};
  const shipObj = new OBJLoader().parse(SHIP);
  const flutter = {value: 0};
  const mats = {};
  const matFor = (name) => {
    if (mats[name]) return mats[name];
    const m = new THREE.MeshStandardMaterial({color: COLORS[name] || '#5c3a22', roughness: 0.85, metalness: 0, flatShading: true});
    if (name === 'Fabric') {
      m.side = THREE.DoubleSide;
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uT = flutter;
        sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\ntransformed += objectNormal*sin(uT*4.3 + position.y*2.6 + position.z*1.7)*0.035*smoothstep(0.6, 3.5, position.y);',
        );
      };
    }
    return (mats[name] = m);
  };
  shipObj.traverse((o) => {
    if (!o.isMesh) return;
    o.material = Array.isArray(o.material) ? o.material.map((m) => matFor(m.name)) : matFor(o.material.name);
  });
  const S = 2.6;
  shipObj.scale.setScalar(S);
  const ship = new THREE.Group();
  const pitchG = new THREE.Group();
  pitchG.add(shipObj);
  ship.add(pitchG);
  // stern lanterns: the only warm light in the frame
  const lampMat = new THREE.MeshBasicMaterial({color: '#ffc46a'});
  for (const x of [-0.55, 0.55]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), lampMat);
    lamp.position.set(x * S, 1.55 * S, -2.35 * S);
    pitchG.add(lamp);
  }
  const lampLight = new THREE.PointLight('#ffb35c', 30, 30, 2);
  lampLight.position.set(0, 1.7 * S, -2.6 * S);
  pitchG.add(lampLight);
  scene.add(ship);

  // lightning bolt: a jagged line far off in the sky, fixed at setup
  const r = rng(7);
  const boltPts = [];
  let bp = new THREE.Vector3(-480, 380, 680);
  for (let i = 0; i < 26; i++) {
    boltPts.push(bp.clone());
    bp = bp.clone().add(new THREE.Vector3((r() - 0.5) * 34, -16 - r() * 6, (r() - 0.5) * 22));
  }
  const boltMat = new THREE.LineBasicMaterial({color: '#e8eeff', transparent: true, opacity: 0, fog: false});
  const bolt = new THREE.Line(new THREE.BufferGeometry().setFromPoints(boltPts), boltMat);
  scene.add(bolt);

  // rain: streaks in a box around the camera
  const N = 5200;
  const seeds = new Float32Array(N * 4);
  const rr = rng(11);
  for (let i = 0; i < N; i++) seeds.set([rr(), rr(), rr(), 26 + rr() * 10], i * 4);
  const rainPos = new Float32Array(N * 6);
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({color: '#aebdcc', transparent: true, opacity: 0.32, depthWrite: false});
  const rain = new THREE.LineSegments(rainGeo, rainMat);
  rain.frustumCulled = false;
  scene.add(rain);

  // subtitles
  const cap = document.createElement('div');
  cap.className = 'os-cap';
  const capSpan = document.createElement('span');
  cap.appendChild(capSpan);
  document.getElementById('app').appendChild(cap);

  const SPEED = 2.2; // ship moves along +z
  const shipAt = (t) => {
    const z = SPEED * t;
    const L = 7 * S * 0.5, B = 0.8 * S;
    const hc = waveH(0, z, t), hb = waveH(0, z + L, t), hs = waveH(0, z - L, t);
    const hp = waveH(-B, z, t), hsb = waveH(B, z, t);
    return {z, y: hc * 0.9 - 0.5 * S, pitch: Math.atan2(hs - hb, 2 * L) * 0.8, roll: Math.atan2(hsb - hp, 2 * B) * 0.35};
  };

  const tmp = new THREE.Vector3();
  return {
    render(t) {
      const fl = flashAt(t);
      // the ship, the swell's own pitch and roll
      const sp = shipAt(t);
      ship.position.set(0, sp.y, sp.z);
      pitchG.rotation.set(sp.pitch, 0, sp.roll);
      flutter.value = t;

      // camera: one slow arc from off the bow to abeam, riding a little of the swell
      const k = smooth(t / TL.duration);
      const cx = lerp(-17, -27, k), cz = sp.z + lerp(24, 6, k);
      const cy = 3.2 + lerp(0, 1.6, k) + waveH(cx, cz, t) * 0.3;
      camera.position.set(cx, cy, cz);
      camera.lookAt(tmp.set(0, sp.y + 4.2, sp.z + lerp(2, 0, k)));

      ocean.position.set(Math.round(cx), 0, Math.round(cz));
      sky.position.copy(camera.position);
      for (const m of [oceanMat, skyMat]) {
        m.uniforms.uTime.value = t;
        m.uniforms.uFlash.value = fl;
      }
      oceanMat.uniforms.uCam.value.copy(camera.position);
      hemi.intensity = 1.5 + fl * 1.4;
      key.intensity = 1.1 + fl * 2.0;
      boltMat.opacity = clamp01(fl * 1.4 - 0.3);
      bolt.position.copy(camera.position).setY(0);

      // rain falls and wraps inside a 70 × 45 × 70 box centred on the camera
      for (let i = 0; i < N; i++) {
        const [a, b, c, v] = [seeds[i * 4], seeds[i * 4 + 1], seeds[i * 4 + 2], seeds[i * 4 + 3]];
        const y = ((((b * 45 - v * t) % 45) + 45) % 45) - 18;
        const x = cx + (a - 0.5) * 70 + (y + 18) * 0.22;
        const z = cz + (c - 0.5) * 70;
        rainPos.set([x, y + cy, z, x + 0.28, y + cy + 1.3, z], i * 6);
      }
      rainGeo.attributes.position.needsUpdate = true;

      // one calm line at a time, fading in and out
      const line = LINES.find((l) => t >= l.s && t < l.e);
      if (line) {
        if (capSpan.textContent !== line.text) capSpan.textContent = line.text;
        cap.style.opacity = String(Math.min(clamp01((t - line.s) / 0.25), clamp01((line.e - t) / 0.25)));
      } else cap.style.opacity = '0';

      const w = canvas.width, h = canvas.height;
      kuwa.uniforms.uRes.value.set(w, h);
      st.render();
      return {};
    },
    resize() {
      st.resize();
    },
  };
});
