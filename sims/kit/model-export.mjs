#!/usr/bin/env node
// Turns a generate-3d model (.claude/skills/generate-3d) into JSON a sim can import:
//
//   node sims/kit/model-export.mjs model.js sims/<name>/lamp.json [--poses 30] [--open 1]
//
// Units stay centimetres, Y up, +Z front. Colors are sampled per corner (textures baked in).
// --poses N adds N+1 frames of the model's moving parts, from closed (0) to open (1), for
// morphing in render(t); without it the model is exported at --open (default 1).
import {writeFileSync} from 'node:fs';
import {load} from '../../.claude/skills/generate-3d/scripts/load.mjs';

const [file, out, ...rest] = process.argv.slice(2);
if (!out) { console.error('node sims/kit/model-export.mjs model.js out.json [--poses N] [--open 0..1]'); process.exit(1); }
const flag = (k, d) => { const i = rest.indexOf(k); return i < 0 ? d : +rest[i + 1]; };
const poses = flag('--poses', 0), open = flag('--open', 1);

const {id, model} = load(file);
const {faces} = model, F = faces.length / 5;
const GLOW = 0x1000000, GLASS = 0x2000000, CLEAR = 0x4000000;

// Per triangle corner: color and kind (0 solid, 1 glow, 2 frosted glass, 3 clear glass).
const color = [], kind = [];
for (let f = 0; f < F; f++) {
  const [, , , paint, tex] = faces.slice(f * 5, f * 5 + 5);
  for (const [u, v] of [[0, 0], [1, 0], [0, 1]]) {
    let c = paint;
    if (tex) {
      const [t, tu, tv, bu, bv, cu, cv] = tex, cell = (s, n) => Math.max(0, Math.min(n - 1, Math.floor(s * n)));
      const px = t.data[cell(tv + u * bv + v * cv, t.h) * t.w + cell(tu + u * bu + v * cu, t.w)];
      if (px !== -1) c = px | (paint & ~0xffffff);
    }
    color.push((c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255);
    kind.push(c & GLASS ? (c & CLEAR ? 3 : 2) : c & GLOW ? 1 : 0);
  }
}

const snapshot = () => {
  const v = model.verts, p = new Array(F * 9);
  for (let f = 0; f < F; f++) for (let j = 0; j < 3; j++) { const a = faces[f * 5 + j]; p[f * 9 + j * 3] = +v[a].toFixed(2); p[f * 9 + j * 3 + 1] = +v[a + 1].toFixed(2); p[f * 9 + j * 3 + 2] = +v[a + 2].toFixed(2); }
  return p;
};
const frames = [];
if (poses > 0 && model.moves) for (let i = 0; i <= poses; i++) { model.pose(i / poses); frames.push(snapshot()); }
else { model.pose(open); frames.push(snapshot()); }

writeFileSync(out, JSON.stringify({id, triangles: F, color: color.map((c) => +c.toFixed(3)), kind, frames}));
console.log(`${id}: ${F} triangles, ${frames.length} frame${frames.length > 1 ? 's' : ''} → ${out}`);
