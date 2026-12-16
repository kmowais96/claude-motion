import * as THREE from 'three';
import {runSim} from '../kit/runtime.js';
import {clamp01, lerp, smooth} from '../kit/util.js';
import {DIS, END, MAIN, SHOTS} from './shots.js';
import WORDS from '../../public/oak-words.json';
import {buildSets} from './sets/index.js';

// "The Oak and the Fly", every frame drawn in code: painted 3D sets, slow
// motivated camera moves, dissolves, one calm subtitle line at a time.

const DEFAULTS = {duration: END, fps: 30, hud: {enabled: false, title: 'oak-film', subtitle: ''}, director: {enabled: false}, watermark: ''};
const RES = 2 / 3; // GL renders at 2/3 of the page size; text stays crisp
const HOOK = [391.1, 403.95];
const URDU = [254.3, 263.1]; // clip seconds of the Urdu aside
const RABB = [401.07, 403.35];
const FIN = {words: 440.65, tasbih: 441.75, credit: 442.65, fade: 445.65};
const CHAPTERS = [[33.61, 'I', 'The Forest'], [79.85, 'II', 'The Ships'], [204.35, 'III', 'The Berries'], [295.75, 'IV', 'The Fly'], [396.75, 'V', 'My Rabb']];

// ---- subtitles: phrases in video time ----
const phrases = (words, shift) => {
  const out = [];
  let cur = [];
  words.forEach((w, i) => {
    cur.push(w);
    const last = i === words.length - 1;
    const gap = !last && words[i + 1].start - w.end > 0.6;
    if (/[.,?!]$/.test(w.text) || cur.length >= 8 || gap || last) {
      out.push({text: cur.map((x) => x.text).join(' '), s: cur[0].start + shift - 0.08, e: cur[cur.length - 1].end + shift + 0.3});
      cur = [];
    }
  });
  // merge tiny fragments into the next line so nothing flashes
  for (let i = 0; i < out.length - 1; i++) {
    if (out[i].text.split(' ').length <= 2 && out[i + 1].s - out[i].e < 0.4 && (out[i].text + out[i + 1].text).split(' ').length <= 10) {
      out[i + 1] = {text: out[i].text + ' ' + out[i + 1].text, s: out[i].s, e: out[i + 1].e};
      out[i] = null;
    }
  }
  const lines = out.filter(Boolean);
  for (let i = 0; i < lines.length - 1; i++) lines[i].e = Math.min(Math.max(lines[i].e, lines[i + 1].s - 0.05), lines[i + 1].s - 0.02);
  return lines;
};
const W = WORDS.words;
const LINES = [
  ...phrases(W.filter((w) => w.start >= HOOK[0] && w.end <= HOOK[1] + 0.05), -HOOK[0]),
  ...phrases(W.filter((w) => !(w.start >= URDU[0] && w.end <= URDU[1] + 0.1)), MAIN),
];

const POST_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
// 1: mix the two shots, tone map (ACES), grade, to sRGB
const MIX_FRAG = /* glsl */ `
uniform sampler2D tA, tB; uniform float uMix, uExpA, uExpB, uFade; uniform vec3 uTintA, uTintB;
varying vec2 vUv;
vec3 aces(vec3 x){ return clamp((x*(2.51*x + 0.03))/(x*(2.43*x + 0.59) + 0.14), 0.0, 1.0); }
vec3 srgb(vec3 c){ return mix(c*12.92, 1.055*pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
void main(){
  vec3 a = aces(texture2D(tA, vUv).rgb*uExpA)*uTintA;
  vec3 b = uMix > 0.0 ? aces(texture2D(tB, vUv).rgb*uExpB)*uTintB : a;
  vec3 c = mix(a, b, uMix);
  gl_FragColor = vec4(srgb(c)*uFade, 1.0);
}`;
// 2: painterly Kuwahara (4 sectors), paper grain, vignette
const PAINT_FRAG = /* glsl */ `
uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uT;
varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
void main(){
  vec2 px = 1.0/uRes;
  vec3 m0 = vec3(0.0), m1 = vec3(0.0), m2 = vec3(0.0), m3 = vec3(0.0);
  vec3 s0 = vec3(0.0), s1 = vec3(0.0), s2 = vec3(0.0), s3 = vec3(0.0);
  for (int j = 0; j <= 2; j++) for (int i = 0; i <= 2; i++){
    vec3 a = texture2D(tDiffuse, vUv + vec2(-i, -j)*px).rgb; m0 += a; s0 += a*a;
    vec3 b = texture2D(tDiffuse, vUv + vec2( i, -j)*px).rgb; m1 += b; s1 += b*b;
    vec3 c = texture2D(tDiffuse, vUv + vec2(-i,  j)*px).rgb; m2 += c; s2 += c*c;
    vec3 e = texture2D(tDiffuse, vUv + vec2( i,  j)*px).rgb; m3 += e; s3 += e*e;
  }
  m0 /= 9.0; m1 /= 9.0; m2 /= 9.0; m3 /= 9.0;
  vec3 v0 = abs(s0/9.0 - m0*m0), v1 = abs(s1/9.0 - m1*m1), v2 = abs(s2/9.0 - m2*m2), v3 = abs(s3/9.0 - m3*m3);
  float a0 = v0.r + v0.g + v0.b, a1 = v1.r + v1.g + v1.b, a2 = v2.r + v2.g + v2.b, a3 = v3.r + v3.g + v3.b;
  vec3 col = m0; float best = a0;
  if (a1 < best){ best = a1; col = m1; }
  if (a2 < best){ best = a2; col = m2; }
  if (a3 < best){ best = a3; col = m3; }
  // canvas tooth: a static paper grain, not animated noise
  float g = h(floor(vUv*uRes*0.5)) - 0.5;
  col += g*0.018;
  vec2 q = vUv - 0.5; col *= 1.0 - dot(q, q)*0.85;
  gl_FragColor = vec4(col, 1.0);
}`;

runSim(DEFAULTS, async ({canvas}) => {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true});
  renderer.setPixelRatio(RES);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  const mkRT = (ms) => new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: ms});
  const rtA = mkRT(4), rtB = mkRT(4), rtC = new THREE.WebGLRenderTarget(4, 4);
  const cams = [new THREE.PerspectiveCamera(35, 16 / 9, 0.05, 8000), new THREE.PerspectiveCamera(35, 16 / 9, 0.05, 8000)];

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  const post = new THREE.Scene();
  post.add(quad);
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mixMat = new THREE.ShaderMaterial({
    vertexShader: POST_VERT, fragmentShader: MIX_FRAG, depthTest: false,
    uniforms: {tA: {value: rtA.texture}, tB: {value: rtB.texture}, uMix: {value: 0}, uExpA: {value: 1}, uExpB: {value: 1}, uFade: {value: 1}, uTintA: {value: new THREE.Vector3(1, 1, 1)}, uTintB: {value: new THREE.Vector3(1, 1, 1)}},
  });
  const paintMat = new THREE.ShaderMaterial({
    vertexShader: POST_VERT, fragmentShader: PAINT_FRAG, depthTest: false,
    uniforms: {tDiffuse: {value: rtC.texture}, uRes: {value: new THREE.Vector2(1, 1)}, uT: {value: 0}},
  });

  await Promise.all(['400 40px "Instrument Serif"', 'italic 400 40px "Instrument Serif"', '700 40px Amiri'].map((f) => document.fonts.load(f))).catch(() => {});
  const sets = await buildSets(renderer);

  // ---- overlay text ----
  const app = document.getElementById('app');
  const el = (cls, html = '') => {
    const d = document.createElement('div');
    d.className = cls;
    d.innerHTML = html;
    app.appendChild(d);
    return d;
  };
  const cap = el('of-cap', '<span></span>');
  const capSpan = cap.firstChild;
  const urdu = el('of-urdu', '<span>( speaking in Urdu )</span>');
  const title = el('of-title', '<div class="t1">The Oak</div><div class="t2">and the Fly</div><div class="t3">Shaikh Mirza Yawar Baig · 10 Lessons From My Life</div>');
  const chap = el('of-chap', '<span class="n"></span><span class="w"></span>');
  const rabb = el('of-rabb', '<div>This is my <em>Rabb.</em></div>');
  const fin = el('of-fin', '<div class="f1">Recognise <em>Allah</em> in His creation.</div><div class="f2">سُبْحَانَ ٱللَّٰهِ</div><div class="f3">Shaikh Mirza Yawar Baig · 10 Lessons From My Life</div>');
  const op = (e, v) => {
    const s = v.toFixed(3);
    if (e.style.opacity !== s) e.style.opacity = s;
  };
  const fadeIO = (t, a, b, fi = 0.6, fo = 0.6) => Math.min(clamp01((t - a) / fi), clamp01((b - t) / fo));

  const shotAt = (t) => {
    let i = 0;
    while (i < SHOTS.length - 1 && SHOTS[i + 1][0] <= t) i++;
    return i;
  };
  const span = (i) => [SHOTS[i][0], i < SHOTS.length - 1 ? SHOTS[i + 1][0] : END];

  const draw = (i, t, cam, rt) => {
    const [a, b] = span(i);
    const [, setName, shotName] = SHOTS[i];
    const set = sets[setName];
    const shot = set.shots[shotName];
    if (!shot) throw new Error(`no shot ${setName}.${shotName}`);
    cam.aspect = 16 / 9;
    cam.up.set(0, 1, 0);
    cam.near = 0.3;
    cam.far = 8000;
    // update twice: once so cameras that ride on moving things read their
    // current pose, once more so camera-following parts (sky, rain) follow
    set.update(t, cam, shotName, t - a);
    const info = shot(t - a, b - a, cam, t) || {};
    cam.updateMatrixWorld();
    set.update(t, cam, shotName, t - a);
    renderer.setRenderTarget(rt);
    renderer.render(set.scene, cam);
    return {exp: info.exp ?? set.exp ?? 1, tint: info.tint ?? set.tint ?? [1, 1, 1]};
  };

  return {
    render(t) {
      const i = shotAt(t);
      const [a, b] = span(i);
      // dissolve window around each boundary (none into/out of black cards)
      let j = -1, m = 0;
      const nextB = b, prevA = a;
      if (i < SHOTS.length - 1 && t > nextB - DIS / 2 && !SHOTS[i + 1][3]?.cut) {
        j = i + 1;
        m = smooth((t - (nextB - DIS / 2)) / DIS);
      } else if (i > 0 && t < prevA + DIS / 2 && !SHOTS[i][3]?.cut) {
        j = i - 1;
        m = 1 - smooth((t - (prevA - DIS / 2)) / DIS);
      }
      if (j >= 0 && (SHOTS[i][1] === 'black' || SHOTS[j][1] === 'black')) j = -1;
      const A = draw(i, t, cams[0], rtA);
      let B = A;
      if (j >= 0 && m > 0.001) B = draw(j, t, cams[1], rtB);
      else m = 0;
      const u = mixMat.uniforms;
      u.uMix.value = m;
      u.uExpA.value = A.exp;
      u.uExpB.value = B.exp;
      u.uTintA.value.set(...A.tint);
      u.uTintB.value.set(...B.tint);
      // fade from black at the start of the main film and to black at the end
      let fade = 1;
      fade *= clamp01(t / 1.2);
      fade *= 1 - smooth((t - 11.6) / 1.25) * (t < MAIN ? 1 : 0);
      if (t >= MAIN && t < MAIN + 1.6) fade = smooth((t - MAIN) / 1.6);
      fade *= 1 - smooth((t - FIN.fade) / 1.1);
      u.uFade.value = fade;
      quad.material = mixMat;
      renderer.setRenderTarget(rtC);
      renderer.render(post, ortho);
      quad.material = paintMat;
      paintMat.uniforms.uT.value = t;
      renderer.setRenderTarget(null);
      renderer.render(post, ortho);

      // ---- text ----
      op(title, t > 12.85 - 0.5 && t < MAIN + 0.6 ? fadeIO(t, 12.95, MAIN - 0.05, 0.7, 0.45) : 0);
      const ch = CHAPTERS.find(([c]) => t >= c + 0.6 && t < c + 5.2);
      if (ch) {
        chap.children[0].textContent = ch[1];
        chap.children[1].textContent = ch[2];
        op(chap, fadeIO(t, ch[0] + 0.6, ch[0] + 5.2, 0.9, 0.9));
      } else op(chap, 0);
      const r = fadeIO(t, RABB[0] + MAIN - 0.05, RABB[1] + MAIN + 0.8, 0.6, 0.7);
      op(rabb, t > 300 ? r : 0);
      const ur = fadeIO(t, URDU[0] + MAIN, URDU[1] + MAIN, 0.4, 0.4);
      op(urdu, ur);
      const f = clamp01((t - FIN.words) / 1.2);
      op(fin, f * (1 - smooth((t - FIN.fade - 0.2) / 1.0)));
      fin.children[1].style.opacity = clamp01((t - FIN.tasbih) / 1.2).toFixed(3);
      fin.children[2].style.opacity = clamp01((t - FIN.credit) / 1.0).toFixed(3);
      const line = r > 0.02 || f > 0.02 || ur > 0.02 ? null : LINES.find((l) => t >= l.s && t < l.e);
      if (line) {
        if (capSpan.textContent !== line.text) capSpan.textContent = line.text;
        op(cap, Math.min(clamp01((t - line.s) / 0.3), clamp01((line.e - t) / 0.3)));
      } else op(cap, 0);
      return {};
    },
    resize() {
      const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
      renderer.setSize(w, h, false);
      const pw = Math.round(w * RES), ph = Math.round(h * RES);
      rtA.setSize(pw, ph);
      rtB.setSize(pw, ph);
      rtC.setSize(pw, ph);
      paintMat.uniforms.uRes.value.set(pw, ph);
    },
  };
});
