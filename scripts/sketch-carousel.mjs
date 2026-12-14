// Sketch carousel: one hand-drawn metaphor per slide, ink on white, one yellow accent.
// carousels/<name>/sketch.json → carousels/<name>/sketch/*.png (1080×1350).
// Scenes are drawn with roughjs from fixed seeds, so every render is identical.
// Usage: node scripts/sketch-carousel.mjs <name>
import { chromium } from 'playwright';
import rough from 'roughjs';
import fs from 'node:fs';
import path from 'node:path';

const name = process.argv[2];
if (!name) throw new Error('usage: node scripts/sketch-carousel.mjs <name>');
const root = path.resolve(import.meta.dirname, '..');
const dir = path.join(root, 'carousels', name);
const data = JSON.parse(fs.readFileSync(path.join(dir, 'sketch.json'), 'utf8'));
const out = path.join(dir, 'sketch');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const W = 1080, H = 1350;
const C = { paper: '#FBFAF7', ink: '#1C1B19', soft: '#77736B', yellow: '#FFCB3D' };

// ---------- drawing kit ----------
const gen = rough.generator();
let seed = 1, buf = [];
const ink = () => ({ stroke: C.ink, strokeWidth: 5, roughness: 1.4, bowing: 1.2, disableMultiStroke: true, seed: seed++ });
const emit = (d) => { for (const p of gen.toPaths(d)) buf.push(`<path d="${p.d}" stroke="${p.stroke}" stroke-width="${p.strokeWidth}" fill="${p.fill ?? 'none'}" stroke-linecap="round" stroke-linejoin="round"/>`); };
const L = (x1, y1, x2, y2, o = {}) => emit(gen.line(x1, y1, x2, y2, { ...ink(), ...o }));
const Cv = (pts, o = {}) => emit(gen.curve(pts, { ...ink(), ...o }));
const E = (x, y, w, h, o = {}) => emit(gen.ellipse(x, y, w, h, { ...ink(), ...o }));
const R = (x, y, w, h, o = {}) => emit(gen.rectangle(x, y, w, h, { ...ink(), ...o }));
const Pg = (pts, o = {}) => emit(gen.polygon(pts, { ...ink(), ...o }));
const Pa = (d, o = {}) => emit(gen.path(d, { ...ink(), ...o }));
// Accent colour is laid down first and a little off the ink line, the way a marker fills a sketch.
const fill = (o = {}) => ({ fill: C.yellow, fillStyle: 'solid', stroke: 'none', roughness: 1, ...o });
const T = (x, y, s, size = 40, o = {}) =>
  buf.push(`<text x="${x}" y="${y}" font-family="Hand" font-weight="${o.w ?? 700}" font-size="${size}" fill="${o.c ?? C.ink}" text-anchor="${o.a ?? 'middle'}"${o.rot ? ` transform="rotate(${o.rot} ${x} ${y})"` : ''}>${s}</text>`);
const arrowHead = (x, y, ang, s = 26, o = {}) => {
  L(x, y, x - Math.cos(ang - 0.5) * s, y - Math.sin(ang - 0.5) * s, o);
  L(x, y, x - Math.cos(ang + 0.5) * s, y - Math.sin(ang + 0.5) * s, o);
};
// Faceless figure: x, feet y, height. Hands go to given points (or hang).
function fig(x, foot, h, hands = {}) {
  const r = h * 0.11, hy = foot - h + r, sh = hy + r + h * 0.08, hip = foot - h * 0.42;
  E(x, hy, r * 2, r * 2.1);
  L(x, hy + r, x, hip);
  L(x, hip, x - h * 0.13, foot); L(x, hip, x + h * 0.13, foot);
  const lh = hands.l ?? [x - h * 0.2, sh + h * 0.3], rh = hands.r ?? [x + h * 0.2, sh + h * 0.3];
  L(x, sh, ...lh); L(x, sh, ...rh);
  return { sh, hy };
}
// Parent and child holding hands.
function pair(x, foot, hp = 260, hc = 150, gap = 110) {
  const hand = [x + gap * 0.5, foot - hc * 0.45];
  fig(x, foot, hp, { r: hand }); fig(x + gap, foot, hc, { l: hand });
}
function gate(x, base, w, h, o = {}) {
  const arch = (k, dx = 0, dy = 0) => {
    const pts = [[x - w * k + dx, base + dy]];
    for (let i = 0; i <= 16; i++) { const a = Math.PI + (i / 16) * Math.PI; pts.push([x + Math.cos(a) * w * k + dx, base - h + w * k + Math.sin(a) * w * k * 1.1 + dy]); }
    pts.push([x + w * k + dx, base + dy]);
    return pts;
  };
  Pg(arch(0.62, 8, 6), fill());
  emit(gen.linearPath(arch(1), ink()));
  emit(gen.linearPath(arch(0.62), ink()));
  if (o.rays) for (let i = 0; i < 7; i++) { const a = Math.PI * (1.12 + i * 0.13), r0 = w * 1.25, r1 = w * 1.55, cy = base - h + w; L(x + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 1.1, x + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 1.1, { strokeWidth: 4 }); }
}
function palm(x, base, h, s = 1) {
  const top = base - h;
  Cv([[x, base], [x + 6 * s, base - h * 0.5], [x + 18 * s, top]]);
  Cv([[x + 14 * s, base], [x + 20 * s, base - h * 0.5], [x + 30 * s, top]]);
  for (const [dx, dy] of [[-90, 30], [-70, -20], [-10, -45], [60, -25], [95, 25], [40, 45], [-50, 50]])
    Cv([[x + 24 * s, top], [x + 24 * s + dx * s * 0.55, top + dy * s * 0.6 - 18 * s], [x + 24 * s + dx * s, top + dy * s]]);
}
function flame(x, y, s) {
  Pa(`M${x} ${y} C${x - 40 * s} ${y - 30 * s} ${x - 30 * s} ${y - 90 * s} ${x - 6 * s} ${y - 140 * s} C${x} ${y - 100 * s} ${x + 22 * s} ${y - 90 * s} ${x + 18 * s} ${y - 60 * s} C${x + 34 * s} ${y - 72 * s} ${x + 44 * s} ${y - 40 * s} ${x + 36 * s} ${y - 14 * s} C${x + 30 * s} ${y} ${x + 12 * s} ${y + 6 * s} ${x} ${y}Z`, { strokeWidth: 4.5 });
}

// ---------- scenes (drawing area roughly y 400–1080) ----------
const SCENES = {
  cover() {
    Cv([[40, 1090], [320, 1030], [640, 930], [1040, 880]]);
    gate(820, 905, 95, 230, { rays: true });
    Cv([[400, 1170], [600, 1040], [800, 910]], { strokeWidth: 4 });
    Cv([[600, 1170], [720, 1040], [845, 910]], { strokeWidth: 4 });
    pair(250, 1120, 250, 145, 105);
  },
  hook() {
    L(540, 470, 540, 1060, { strokeWidth: 3.5 });
    T(270, 520, 'Us', 54); T(810, 520, 'Them', 54);
    [['No!', -6, 600], ["Don't", 4, 690], ['Stop', -3, 780]].forEach(([w, rot, y], i) => {
      buf.push(`<g transform="rotate(${rot} 270 ${y})">`); R(190 + i * 6, y - 40, 160, 70); T(270 + i * 6, y + 12, w, 38); buf.push('</g>');
    });
    fig(270, 1050, 170);
    gate(870, 820, 60, 150);
    fig(690, 1050, 170, { r: [800, 860] });
    Cv([[720, 1050], [790, 960], [860, 840]], { strokeLineDash: [14, 16], strokeWidth: 4 });
  },
  roots() {
    E(552, 968, 520, 230, fill());
    E(540, 580, 430, 250);
    T(540, 595, "Qur'an &amp; deeds", 40);
    L(520, 860, 512, 700); L(562, 860, 570, 700);
    L(130, 860, 950, 860, { strokeWidth: 4 });
    for (const [ex, ey] of [[340, 1010], [430, 1050], [540, 1065], [650, 1045], [740, 1000], [480, 960], [610, 955]])
      Cv([[540, 862], [(540 + ex) / 2, 900 + (ey - 860) * 0.3], [ex, ey]], { strokeWidth: 4.5 });
    T(830, 1000, 'īmān', 58, { a: 'start' });
    Cv([[820, 985], [780, 975], [745, 990]], { strokeWidth: 3.5 }); arrowHead(745, 990, Math.PI * 0.95, 18, { strokeWidth: 3.5 });
    T(830, 1048, 'grows first', 32, { a: 'start', w: 400, c: C.soft });
  },
  ask() {
    L(540, 450, 540, 1060, { strokeWidth: 3.5 });
    E(260, 590, 360, 230);
    for (let i = 0; i < 4; i++) Cv([[140, 540 + i * 32], [200, 528 + i * 32], [260, 548 + i * 32], [330, 530 + i * 32], [380, 544 + i * 32]], { strokeWidth: 3.5 });
    fig(200, 1040, 300); fig(400, 1040, 110);
    T(270, 1110, 'telling', 40, { c: C.soft });
    E(712, 690, 90, 80); T(712, 708, '?', 52);
    fig(680, 1040, 300);
    E(896, 578, 280, 240, fill()); E(888, 570, 280, 240);
    E(855, 720, 34, 30); E(840, 768, 20, 18);
    palm(870, 650, 150, 0.8);
    fig(880, 1040, 170);
    T(810, 1110, 'asking', 40, { c: C.soft });
  },
  bigger() {
    E(552, 742, 640, 640, fill()); E(540, 735, 640, 640);
    T(540, 560, 'what no eye', 46); T(540, 612, 'has seen', 46);
    E(470, 880, 200, 200, { fill: C.paper, fillStyle: 'solid' });
    T(470, 870, 'their biggest', 28, { w: 400 }); T(470, 906, 'dream', 28, { w: 400 });
  },
  fork() {
    Cv([[500, 1040], [520, 930], [470, 820], [330, 720]], { strokeWidth: 4 });
    Cv([[600, 1040], [580, 930], [630, 820], [790, 710]], { strokeWidth: 4 });
    Cv([[540, 880], [450, 790], [360, 760]], { strokeWidth: 4 });
    Cv([[560, 880], [640, 790], [730, 760]], { strokeWidth: 4 });
    [[230, 720, 1.9], [330, 700, 1.35], [140, 730, 1.1]].forEach(([x, y, k]) => { flame(x, y, k); flame(x + 4 * k, y - 8 * k, k * 0.45); });
    gate(840, 690, 70, 180, { rays: true });
    fig(550, 1090, 150);
    Cv([[430, 960], [560, 870], [700, 830]], { stroke: C.yellow, strokeWidth: 16, roughness: 0.8 });
    arrowHead(700, 830, -0.15, 34, { stroke: C.yellow, strokeWidth: 16, roughness: 0.6 });
    T(360, 1000, 'saved', 46);
  },
  chart() {
    L(200, 1030, 200, 440); arrowHead(200, 440, -Math.PI / 2, 24);
    L(200, 1030, 940, 1030); arrowHead(940, 1030, 0, 24);
    T(160, 735, 'what they remember', 34, { rot: -90, c: C.soft });
    T(570, 1090, 'how long we talk', 34, { c: C.soft });
    Cv([[240, 510], [380, 600], [560, 820], [760, 940], [920, 975]], { strokeWidth: 6 });
    E(246, 512, 46, 46, fill()); E(240, 508, 40, 40);
    T(290, 488, 'one sentence', 42, { a: 'start' });
    T(900, 925, 'a lecture', 38, { a: 'end' });
  },
  stairs() {
    const pts = [[100, 1060]];
    for (let i = 0; i < 6; i++) { pts.push([100 + i * 130, 1060 - (i + 1) * 75]); pts.push([100 + (i + 1) * 130, 1060 - (i + 1) * 75]); }
    emit(gen.linearPath(pts, ink()));
    gate(905, 610, 62, 170, { rays: true });
    E(512, 806, 70, 66, fill()); E(505, 800, 70, 66);
    Cv([[476, 776], [505, 800], [522, 836]], { strokeWidth: 3 }); Cv([[490, 768], [520, 792], [538, 822]], { strokeWidth: 3 }); Cv([[472, 806], [500, 818], [530, 834]], { strokeWidth: 3 });
    Cv([[540, 812], [600, 850], [660, 820]], { strokeWidth: 3 });
    fig(340, 910, 150);
    fig(190, 985, 250, { r: [300, 860] });
  },
  list(s) {
    s.items.forEach((it, i) => {
      const y = 470 + i * 112;
      R(130, y - 46, 58, 58, { strokeWidth: 4.5 });
      if (i === 0) R(232, y - 30, 470, 40, fill());
      T(230, y, it, 52, { a: 'start' });
    });
    T(720, 446, '← start here', 34, { a: 'start', c: C.soft, w: 400 });
  },
  sunrise() {
    Cv([[40, 1010], [400, 980], [700, 990], [1040, 1000]]);
    Pa('M560 990 A150 150 0 0 1 860 990 Z', fill());
    Pa('M552 985 A150 150 0 0 1 852 985', ink());
    for (let i = 0; i < 7; i++) { const a = Math.PI * (1.08 + i * 0.14); L(702 + Math.cos(a) * 185, 985 + Math.sin(a) * 185, 702 + Math.cos(a) * 235, 985 + Math.sin(a) * 235, { strokeWidth: 4 }); }
    pair(330, 990, 230, 135, 100);
  },
};

// ---------- text ----------
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const txt = (s) => esc(s).replace(/ﷺ/g, '<span style="font-family:Amiri">ﷺ</span>');
const fontFile = (pkg, sub, w) => `file://${root}/node_modules/@fontsource/${pkg}/files/${pkg}-${sub}-${w}-normal.woff2`;
const CSS = `
${['latin', 'latin-ext'].flatMap((sub) => [400, 700].map((w) => `@font-face{font-family:Hand;src:url(${fontFile('kalam', sub, w)});font-weight:${w}}`)).join('\n')}
@font-face{font-family:Amiri;src:url(${fontFile('amiri', 'arabic', 400)})}
*{margin:0;padding:0;box-sizing:border-box}
body{width:${W}px;height:${H}px;background:${C.paper};color:${C.ink};font-family:Hand;overflow:hidden;position:relative}
svg{position:absolute;inset:0}
.title{position:absolute;left:96px;right:96px;top:96px;font-weight:700;font-size:80px;line-height:1.08}
.foot{position:absolute;left:96px;right:96px;top:1140px}
.q{font-weight:400;font-size:38px;line-height:1.25}
.src{font-weight:400;font-size:27px;color:${C.soft};margin-top:10px}
.handle{position:absolute;right:96px;bottom:44px;font-size:26px;color:${C.soft}}
.ar{font-family:Amiri;direction:rtl;text-align:center;font-size:58px;line-height:1.7}
`;
function page(s) {
  seed = [...s.scene].reduce((a, c) => a * 7 + c.charCodeAt(0), 3) % 100000; buf = [];
  SCENES[s.scene](s);
  const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${buf.join('')}</svg>`;
  let html = '';
  if (s.scene === 'sunrise') {
    html = `<div style="position:absolute;left:96px;right:96px;top:110px;text-align:center">
      <div class="ar">${esc(s.arabic)}</div><p class="q" style="margin-top:14px">${txt(s.quote)}</p><p class="src">${txt(s.src)}</p></div>
      <div class="title" style="top:1080px;font-size:66px;text-align:center">${txt(s.title)}</div>`;
  } else {
    html = `<div class="title"${s.scene === 'cover' ? ' style="font-size:94px"' : ''}>${txt(s.title)}</div>`;
    if (s.note) html += `<div class="foot" style="top:1215px"><p class="q" style="color:${C.soft}">${txt(s.note)}</p></div>`;
    if (s.quote) html += `<div class="foot"><p class="q">${txt(s.quote)}</p><p class="src">${txt(s.src)}</p></div>`;
  }
  return `<!doctype html><meta charset="utf-8"><style>${CSS}</style><body>${svg}${html}<div class="handle">${esc(data.handle)}</div></body>`;
}

const exe = process.env.CHROMIUM ?? '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const browser = await chromium.launch(fs.existsSync(exe) ? { executablePath: exe } : {});
const pg = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const tmp = path.join(out, '.slide.html');
for (const [i, s] of data.slides.entries()) {
  fs.writeFileSync(tmp, page(s));
  await pg.goto('file://' + tmp);
  await pg.evaluate(() => document.fonts.ready);
  const file = path.join(out, `${String(i + 1).padStart(2, '0')}-${s.scene}.png`);
  await pg.screenshot({ path: file });
  console.log(path.relative(root, file));
}
fs.rmSync(tmp);
await browser.close();
