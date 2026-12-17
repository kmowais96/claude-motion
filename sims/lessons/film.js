import * as THREE from 'three';
import {runSim} from '../kit/runtime.js';
import {clamp01, smooth} from '../kit/util.js';
import {POST_VERT, MIX_FRAG, PAINT_FRAG} from './post.js';

// The engine every lesson film runs on (grown out of oak-film/main.js):
// painted 3D sets, one motivated camera move per shot, dissolves, one calm
// caption line at a time, and text cards that take the caption's place.
//
// film({
//   end, dis,              length and dissolve (s)
//   shots,                 [[start, set, shot, {cut, toff}], ...] in video seconds; toff shifts the set's clock
//   buildSets(renderer),   async → {name: {scene, shots: {name(u, d, cam, t)}, update(t, cam, shot, u)}}
//   lines,                 captions [{text, s, e}] (see phrases())
//   cards,                 [{s, e, cls, html, fi, fo, quiet}]: quiet hides captions while shown
//   fade(t),               picture fade 0..1 (default: in from black, out at the end)
//   fonts,                 CSS font strings to wait for before the first frame
// })

const RES = 2 / 3; // GL renders at 2/3 of the page size; text stays crisp

// Words [{start, end, text}] → caption phrases, shifted into video time.
export function phrases(words, shift = 0, max = 8) {
  const out = [];
  let cur = [];
  words.forEach((w, i) => {
    cur.push(w);
    const last = i === words.length - 1;
    const gap = !last && words[i + 1].start - w.end > 0.6;
    if (/[.,?!;:]$/.test(w.text) || cur.length >= max || gap || last) {
      out.push({text: cur.map((x) => x.text).join(' '), s: cur[0].start + shift - 0.08, e: cur[cur.length - 1].end + shift + 0.3});
      cur = [];
    }
  });
  // merge tiny fragments into the next line so nothing flashes
  for (let i = 0; i < out.length - 1; i++) {
    if (out[i].text.split(' ').length <= 2 && out[i + 1].s - out[i].e < 0.4 && (out[i].text + ' ' + out[i + 1].text).split(' ').length <= max + 2) {
      out[i + 1] = {text: out[i].text + ' ' + out[i + 1].text, s: out[i].s, e: out[i + 1].e};
      out[i] = null;
    }
  }
  const lines = out.filter(Boolean);
  // a line stays up until the next begins if the gap is short, never overlapping it
  for (let i = 0; i < lines.length - 1; i++) {
    const nx = lines[i + 1].s;
    lines[i].e = nx - lines[i].e < 0.9 ? nx - 0.02 : Math.min(lines[i].e + 0.4, nx - 0.02);
  }
  return lines;
}

export function film(cfg) {
  const {end, dis = 1.4, shots: SHOTS, buildSets, lines = [], cards = [], fonts = []} = cfg;
  const fadeOf = cfg.fade || ((t) => clamp01(t / 1.2) * (1 - smooth((t - (end - 1.4)) / 1.2)));
  const DEFAULTS = {duration: end, fps: 30, hud: {enabled: false, title: '', subtitle: ''}, director: {enabled: false}, watermark: ''};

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

    await Promise.all(fonts.map((f) => document.fonts.load(f))).catch(() => {});
    const sets = await buildSets(renderer);
    for (const [, s, n] of SHOTS) if (!sets[s]?.shots[n]) throw new Error(`no shot ${s}.${n}`);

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
    const cardEls = cards.map((c) => el(c.cls, c.html));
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
    const span = (i) => [SHOTS[i][0], i < SHOTS.length - 1 ? SHOTS[i + 1][0] : end];

    const draw = (i, t, cam, rt) => {
      const [a, b] = span(i);
      const [, setName, shotName] = SHOTS[i];
      const set = sets[setName];
      const tt = t - (SHOTS[i][3]?.toff ?? 0); // the set's own clock (reused films keep theirs)
      cam.aspect = 16 / 9;
      cam.up.set(0, 1, 0);
      cam.near = 0.3;
      cam.far = 8000;
      cam.fov = 35;
      // update twice: once so cameras that ride on moving things read their
      // current pose, once more so camera-following parts (sky, rain) follow
      set.update(tt, cam, shotName, t - a);
      const info = set.shots[shotName](t - a, b - a, cam, tt) || {};
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      set.update(tt, cam, shotName, t - a);
      renderer.setRenderTarget(rt);
      renderer.render(set.scene, cam);
      return {exp: info.exp ?? set.exp ?? 1, tint: info.tint ?? set.tint ?? [1, 1, 1]};
    };

    return {
      render(t) {
        const i = shotAt(t);
        const [a, b] = span(i);
        let j = -1, m = 0;
        if (i < SHOTS.length - 1 && t > b - dis / 2 && !SHOTS[i + 1][3]?.cut) {
          j = i + 1;
          m = smooth((t - (b - dis / 2)) / dis);
        } else if (i > 0 && t < a + dis / 2 && !SHOTS[i][3]?.cut) {
          j = i - 1;
          m = 1 - smooth((t - (a - dis / 2)) / dis);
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
        u.uFade.value = fadeOf(t);
        quad.material = mixMat;
        renderer.setRenderTarget(rtC);
        renderer.render(post, ortho);
        quad.material = paintMat;
        renderer.setRenderTarget(null);
        renderer.render(post, ortho);

        let quiet = false;
        cards.forEach((c, k) => {
          const v = t > c.s - 0.1 && t < c.e + 0.1 ? fadeIO(t, c.s, c.e, c.fi ?? 0.6, c.fo ?? 0.6) : 0;
          op(cardEls[k], v);
          if (c.step) c.step(cardEls[k], t, v);
          if (v > 0.02 && c.quiet !== false) quiet = true;
        });
        const line = quiet ? null : lines.find((l) => t >= l.s && t < l.e);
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
}
