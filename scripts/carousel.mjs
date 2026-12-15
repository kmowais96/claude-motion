// Evidence carousel: carousels/<name>/slides.json → 1080×1350 PNGs in carousels/<name>/final/.
// Look: picture-book paper cut-outs on flat colour grounds. Shapes are generated from a seed, never random.
// Usage: node scripts/carousel.mjs <name>
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const name = process.argv[2];
if (!name) throw new Error('usage: node scripts/carousel.mjs <name>');
const root = path.resolve(import.meta.dirname, '..');
const dir = path.join(root, 'carousels', name);
const data = JSON.parse(fs.readFileSync(path.join(dir, 'slides.json'), 'utf8'));
const out = path.join(dir, 'final');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const W = 1080, H = 1350;
// Grounds come from the subject: palm, date, pomegranate, olive, carded wool, a night sky, paper.
// [ground, cut-out, cut-out shadow, text]
const GROUND = {
  palm:        ['#22473A', '#3D6B4F', '#163126', '#F2E6CF'],
  date:        ['#5B3520', '#8A5530', '#3E2314', '#F4E4C8'],
  pomegranate: ['#8E2430', '#C2453F', '#601620', '#F7E3D2'],
  olive:       ['#59642C', '#86904A', '#3D451C', '#F3ECD4'],
  night:       ['#1D2744', '#33406A', '#121A31', '#EFE6D3'],
  wool:        ['#D49A3A', '#F0C46E', '#A8741F', '#2B1C10'],
  paper:       ['#EDE2CB', '#C9B48C', '#B39C72', '#22392D'],
};
const AMBER = '#F2B33D';

const nm = path.join(root, 'node_modules/@fontsource');
const face = (fam, pkg, w, s = 'normal', sub = ['latin', 'latin-ext']) => sub.map((x) =>
  `@font-face{font-family:'${fam}';src:url('file://${nm}/${pkg}/files/${pkg}-${x}-${w}-${s}.woff2') format('woff2');font-weight:${w};font-style:${s};}`).join('\n');
const FONTS = [
  face('Book', 'alegreya', 800), face('Book', 'alegreya', 500, 'italic'), face('Book', 'alegreya', 700, 'italic'),
  face('Text', 'alegreya-sans', 500), face('Text', 'alegreya-sans', 700),
  face('Amiri', 'amiri', 400, 'normal', ['arabic']), face('Amiri', 'amiri', 700, 'normal', ['arabic']),
].join('\n');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const txt = (s) => esc(s).replace(/([\p{L}ʿ']+-[\p{L}ʿ']+)/gu, '<span style="white-space:nowrap">$1</span>').replace(/ﷺ/g, '<span class="saw">ﷺ</span>').replace(/(عليهما? السلام)/g, '<span class="saw" style="white-space:nowrap">$1</span>');

// ---------- seeded cut-paper geometry ----------
let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const jit = (a) => (rnd() - 0.5) * 2 * a;
const poly = (pts) => 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L') + 'Z';
// Scissor-cut outline: a closed curve with a slight wobble.
const blob = (cx, cy, rx, ry, n = 40, wob = 0.03) =>
  poly([...Array(n)].map((_, i) => { const a = (i / n) * Math.PI * 2, r = 1 + jit(wob); return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]; }));

function frond(x, y, ang, len, wid) {
  const up = [], lo = [], N = 16;
  for (let i = 0; i <= N; i++) {
    const t = i / N, d = len * t;
    const px = x + Math.cos(ang) * d, py = y + Math.sin(ang) * d + 0.45 * len * t * t; // droop
    const tx = Math.cos(ang), ty = Math.sin(ang) + 0.9 * t, l = Math.hypot(tx, ty);
    const nx = -ty / l, ny = tx / l, w = wid * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 2;
    up.push([px + nx * w * 0.5, py + ny * w * 0.5]);
    const k = i % 2 ? 1.25 : 0.25; // serrated underside, like cut leaflets
    lo.push([px - nx * w * k, py - ny * w * k]);
  }
  return poly([...up, ...lo.reverse()]);
}
function palm(x, base, h, s = 1) {
  const top = base - h, lean = 40 * s;
  const trunk = poly([[x - 26 * s, base], [x - 14 * s + lean * 0.6, top + h * 0.4], [x + lean - 9 * s, top], [x + lean + 9 * s, top], [x + 12 * s + lean * 0.6, top + h * 0.4], [x + 26 * s, base]]);
  const cx = x + lean;
  const fr = [-3.0, -2.5, -2.0, -1.4, -0.9, -0.35, 0.15].map((a) => frond(cx, top, a + jit(0.06), (210 + jit(30)) * s, 34 * s));
  const dates = [-30, -8, 14].map((dx, i) => blob(cx + dx * s, top + (22 + i * 6) * s, 11 * s, 14 * s, 14));
  return [trunk, ...fr, ...dates];
}
const arch = (x, w, top, bot) => {
  const pts = [];
  for (let i = 0; i <= 24; i++) { const a = Math.PI + (i / 24) * Math.PI; pts.push([x + Math.cos(a) * w, top + w * 1.25 + Math.sin(a) * w * 1.25]); }
  return poly([[x - w, bot], ...pts, [x + w, bot]]);
};
const foot = (x, y, s) => [blob(x, y, 30 * s, 58 * s, 22, 0.04),
  ...[[-22, -78, 10], [-6, -86, 9], [9, -84, 8], [22, -76, 7], [32, -64, 6]].map(([dx, dy, r]) => blob(x + dx * s, y + dy * s, r * s, r * s * 1.2, 10))];

// Each returns { cut: [paths], light?: path (lit amber), lines?: svg }.
const SHAPES = {
  palm: () => ({ cut: palm(780, 1440, 700, 1.3) }),
  palms: () => ({ cut: [...palm(760, 1440, 600, 1.1), ...palm(980, 1440, 330, 0.7)] }),
  seedling: () => ({ cut: [poly([[812, 1380], [798, 1120], [818, 1040], [830, 1040], [816, 1120], [834, 1380]]),
    frond(822, 1050, -2.6, 230, 70), frond(822, 1080, -0.45, 200, 62), blob(830, 1410, 380, 95, 50, 0.04)] }),
  pomegranate: () => ({ cut: [frond(700, 905, -2.3, 170, 50), blob(810, 1140, 250, 240, 60, 0.02),
    poly([[740, 910], [752, 852], [775, 892], [800, 838], [822, 890], [850, 848], [865, 902], [880, 862], [882, 930], [738, 930]])] }),
  lamp: () => ({ cut: [poly([[560, 1150], [500, 1120], [490, 1170], [520, 1220], [590, 1210]]), poly([[960, 1120], [1040, 1070], [1062, 1082], [1000, 1160]]),
    blob(780, 1170, 230, 110, 50, 0.015), poly([[690, 1262], [870, 1262], [900, 1330], [660, 1330]])],
    light: 'M1052 1070 C1026 1020 1042 976 1062 940 C1072 990 1098 1012 1082 1056 C1076 1070 1062 1076 1052 1070Z' }),
  footprints: () => ({ cut: [0, 1, 2, 3].flatMap((i) => foot(660 + (i % 2) * 95, 1340 - i * 175, 1.2))
    .concat([0, 1, 2, 3].flatMap((i) => foot(905 + (i % 2) * 55, 1300 - i * 130, 0.68))) }),
  yarn: () => ({ cut: [blob(800, 1130, 220, 215, 60, 0.02)],
    lines: (c, sh) => [-0.9, -0.35, 0.2, 0.75].map((k, i) => `<path d="M${640 + i * 40} ${960 + i * 10} C${760 + k * 80} 1060 ${700 + k * 120} 1200 ${820 + i * 30} ${1330 - i * 8}" stroke="${sh}" stroke-width="7" fill="none" stroke-linecap="round" opacity=".5"/>`).join('')
      + `<path d="M600 1240 C520 1320 420 1250 330 1310 S180 1340 120 1300" stroke="${c}" stroke-width="9" fill="none" stroke-linecap="round"/>` }),
  gate: () => ({ cut: [arch(540, 300, 720, 1400)], light: arch(540, 190, 880, 1400) }),
  door: () => ({ cut: [arch(810, 230, 830, 1400)], light: arch(810, 145, 960, 1400) }),
  bowl: () => ({ cut: [poly([[655, 1100], ...[...Array(21)].map((_, i) => { const a = Math.PI * (1 - i / 20); return [870 + 215 * Math.cos(a) * (1 + jit(0.01)), 1100 + 160 * Math.sin(a)]; }), [1085, 1100]]),
    poly([[800, 1252], [940, 1252], [958, 1305], [782, 1305]])],
    light: [blob(790, 1078, 38, 26, 18), blob(870, 1066, 42, 29, 18), blob(950, 1080, 36, 25, 18)].join(' ') }),
  nest: () => ({ light: [blob(792, 1070, 50, 64, 30, 0.01), blob(872, 1052, 54, 68, 30, 0.01), blob(948, 1074, 46, 60, 30, 0.01)].join(' '), cut: [
    poly([[640, 1100], ...[...Array(25)].map((_, i) => { const a = Math.PI * (1 - i / 24); return [870 + 230 * Math.cos(a), 1100 + 135 * Math.sin(a) + jit(6)]; }), [1100, 1100], ...[...Array(11)].map((_, i) => [1090 - i * 42, 1100 + jit(16)])])],
    lines: (c, sh) => [0, 1, 2, 3, 4].map((i) => `<path d="M${660 + i * 16} ${1120 + i * 22} C${780} ${1165 + i * 18} ${950} ${1090 + i * 26} ${1085 - i * 18} ${1125 + i * 20}" stroke="${sh}" stroke-width="6" fill="none" stroke-linecap="round" opacity=".6"/>`).join('') }),
  rain: () => {
    const drop = (cx, cy, r) => poly([...Array(24)].map((_, i) => { const a = (i / 24) * Math.PI * 2, sn = Math.sin(a); return [cx + r * Math.cos(a), cy + r * sn * (sn < 0 ? 2.2 : 1)]; }));
    return { cut: [blob(770, 960, 150, 105, 36), blob(895, 925, 145, 120, 36), blob(1000, 985, 115, 90, 36), blob(880, 1010, 225, 80, 36),
      ...[[700, 1150], [790, 1235], [880, 1140], [970, 1250], [1050, 1150], [740, 1320], [920, 1330]].map(([x, y]) => drop(x, y, 22))] };
  },
  moon: () => ({ cut: [[640, 940, 22], [1010, 860, 22], [1020, 1240, 16], [700, 820, 14]].map(([x, y, k]) =>
      poly([[x, y - k * 2], [x + k * 0.5, y - k * 0.5], [x + k * 2, y], [x + k * 0.5, y + k * 0.5], [x, y + k * 2], [x - k * 0.5, y + k * 0.5], [x - k * 2, y], [x - k * 0.5, y - k * 0.5]])),
    light: 'M900 880 A200 200 0 1 0 900 1280 A245 245 0 1 1 900 880 Z' }),
};
function shapeSVG(key, g) {
  if (!key) return '';
  seed = [...key].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 2147483647, 7);
  const [, cut, shadow] = GROUND[g];
  const s = SHAPES[key]();
  const paths = s.cut.map((p) => `<path d="${p}"/>`).join('');
  return `<svg class="cut" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <g fill="${shadow}" transform="translate(9 11)">${paths}</g><g fill="${cut}">${paths}</g>
    ${s.light ? `<path d="${s.light}" fill="${AMBER}"/>` : ''}${s.lines ? s.lines(cut, shadow) : ''}</svg>`;
}

const gradeLine = (s) => s.grade === 'quran' ? `Qur'an, ${s.src}` : `${s.src} (${s.gradeNote ?? 'ṣaḥīḥ'})`;

const CSS = `${FONTS}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;overflow:hidden}
.s{position:relative;width:${W}px;height:${H}px;overflow:hidden;font-family:Text;font-weight:500}
.cut,.grain{position:absolute;inset:0}
.grain{mix-blend-mode:multiply;opacity:.25;pointer-events:none}
.c{position:absolute;left:90px;right:90px;top:100px}
h1,h2{font-family:Book;font-weight:800;letter-spacing:-.015em}
.q{font-family:Book;font-style:italic;font-weight:500}
.saw{font-family:Amiri;font-style:normal}
.ar{font-family:Amiri;direction:rtl;text-align:right;line-height:1.6}
.handle{position:absolute;left:90px;bottom:70px;font-size:28px;opacity:.75}
`;
// Paper fibre: broad mottling plus fine tooth, multiplied onto the ground.
const GRAIN = `<svg class="grain" width="${W}" height="${H}"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .4  0 0 0 0 .35  0 0 0 -1.1 1.2"/></filter><filter id="m"><feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 .6  0 0 0 0 .55  0 0 0 0 .5  0 0 0 -.9 .9"/></filter><rect width="100%" height="100%" filter="url(#m)" opacity=".5"/><rect width="100%" height="100%" filter="url(#n)"/></svg>`;

const handle = () => `<div class="handle">${esc(data.handle)}</div>`;
const T = {
  cover: (s) => `<div class="c">
      <h1 style="font-size:122px;line-height:.98;max-width:860px">${txt(s.title)}</h1>
      <p style="font-size:42px;line-height:1.3;margin-top:44px;opacity:.9">${txt(s.sub)}</p>
    </div>${handle()}`,
  hook: (s) => `<div class="c">
      <h2 style="font-size:84px;line-height:1.05;opacity:.62;max-width:820px">${txt(s.line1)}</h2>
      <h2 style="font-size:118px;line-height:1;margin-top:40px;max-width:900px">${txt(s.line2)}</h2>
    </div>
    <div style="position:absolute;right:90px;bottom:70px;font-size:34px">${txt(s.body)}</div>${handle()}`,
  method: (s) => `<div class="c">
      <h2 style="font-size:112px;line-height:.98">${txt(s.title)}</h2>
      ${s.arabic ? `<div class="ar" style="font-size:54px;margin-top:46px">${esc(s.arabic)}</div>` : '<div style="height:40px"></div>'}
      <p class="q" style="font-size:54px;line-height:1.18;margin-top:12px">${txt(s.quote)}</p>
      <p style="font-size:30px;margin-top:22px;opacity:.78">${txt(gradeLine(s))}</p>
      ${s.quote2 ? `<p class="q" style="font-size:46px;line-height:1.18;margin-top:34px">${txt(s.quote2)}</p>
      <p style="font-size:30px;margin-top:18px;opacity:.78">${txt(gradeLine({ src: s.src2, grade: s.grade2 ?? 'sahih', gradeNote: s.gradeNote2 }))}</p>` : ''}
    </div>
    ${s.try ? `<div style="position:absolute;left:90px;bottom:150px;width:470px">
      <p style="font-size:30px;font-weight:700;opacity:.8">${txt(s.tryLabel ?? 'Tonight')}</p>
      <p style="font-size:44px;line-height:1.2;margin-top:6px">${txt(s.try)}</p>
    </div>` : ''}${handle()}`,
  dua: (s) => `<div class="c">
      <p style="font-size:36px;font-weight:700;opacity:.8">${txt(s.day)}</p>
      <h2 style="font-size:100px;line-height:.98;margin-top:8px">${txt(s.title)}</h2>
      <div class="ar" style="font-size:${s.arSize ?? 64}px;line-height:1.75;margin-top:40px">${esc(s.arabic)}</div>
      <p class="q" style="font-size:38px;line-height:1.25;margin-top:16px;opacity:.85">${txt(s.translit)}</p>
      <p style="font-size:40px;line-height:1.28;margin-top:22px;max-width:${s.narrow ? 640 : 900}px">${txt(s.translation)}</p>
      <p style="font-size:30px;margin-top:20px;opacity:.78">${txt(s.who)}, ${txt(s.src)}</p>
    </div>${handle()}`,
  table: (s) => `<div class="c">
      <h2 style="font-size:104px;line-height:.98;max-width:880px">${txt(s.title)}</h2>
      <div style="margin-top:70px">${s.rows.map(([a, b]) => `
        <div style="display:flex;justify-content:space-between;align-items:baseline;padding:26px 0;border-bottom:2px solid currentColor">
          <span style="font-size:50px">${txt(a)}</span><span class="q" style="font-size:72px;font-weight:700;line-height:1">${txt(b)}</span>
        </div>`).join('')}</div>
      <p style="font-size:32px;margin-top:34px;opacity:.78">${txt(s.note)}</p>
    </div>${handle()}`,
  summary: (s) => `<div class="c">
      <h2 style="font-size:116px;line-height:.98;max-width:800px">${txt(s.title)}</h2>
      ${s.note ? `<p style="font-size:34px;margin-top:22px;opacity:.78">${txt(s.note)}</p>` : ''}
      <ol style="list-style:none;margin-top:64px">${s.items.map((a) => `
        <li style="display:flex;align-items:center;gap:34px;padding:23px 0">
          <svg width="54" height="54" viewBox="0 0 54 54"><path d="M4 6 L49 3 L51 49 L6 51Z" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round"/></svg>
          <span class="q" style="font-size:58px;font-weight:700;line-height:1">${txt(a)}</span>
        </li>`).join('')}</ol>
    </div>${handle()}`,
  cta: (s) => `<div class="c">
      <div class="ar" style="font-size:64px;line-height:1.75">${esc(s.arabic)}</div>
      <p class="q" style="font-size:48px;line-height:1.2;margin-top:18px">${txt(s.translation)}</p>
      <p style="font-size:30px;margin-top:18px;opacity:.78">${txt(gradeLine(s))}</p>
      <h2 style="font-size:86px;line-height:1.02;margin-top:70px;max-width:600px">${txt(s.line)}</h2>
    </div>${handle()}`,
};

const exe = process.env.CHROMIUM ?? '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const browser = await chromium.launch(fs.existsSync(exe) ? { executablePath: exe } : {});
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const tmp = path.join(out, '.slide.html');
for (const [i, s] of data.slides.entries()) {
  const g = s.ground ?? 'paper', [bg, , , ink] = GROUND[g];
  fs.writeFileSync(tmp, `<!doctype html><meta charset="utf-8"><style>${CSS}</style><div class="s" style="background:${bg};color:${ink}">${shapeSVG(s.shape, g)}${GRAIN}${T[s.type](s)}</div>`);
  await page.goto('file://' + tmp);
  await page.evaluate(() => document.fonts.ready);
  const file = path.join(out, `${String(i + 1).padStart(2, '0')}-${s.type}.png`);
  await page.screenshot({ path: file });
  console.log(path.relative(root, file));
}
fs.rmSync(tmp);
await browser.close();
