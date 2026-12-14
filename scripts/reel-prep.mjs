#!/usr/bin/env node
// Lay out a reel's timeline from its script and voiceover.
//
//   node scripts/reel-prep.mjs <name>        reads reels/<name>/script.json + vo/*
//
// Writes reels/<name>/build/*.wav (tempo-adjusted mono VO, 48 kHz),
// reels/<name>/timeline.json (every scene) and reels/<name>/timeline.short.json
// (scenes marked "optional" dropped). Every time in a timeline is absolute seconds.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const name = process.argv[2];
if (!name) {
  console.error('usage: node scripts/reel-prep.mjs <name>');
  process.exit(1);
}
const dir = path.join(ROOT, 'reels', name);
const script = JSON.parse(fs.readFileSync(path.join(dir, 'script.json'), 'utf8'));
const tempo = script.tempo ?? 1;
const build = path.join(dir, 'build');
fs.mkdirSync(build, {recursive: true});

const dur = (f) =>
  Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());

// Tempo-adjust each line once; both cuts share the files.
const lines = script.scenes.map((s, i) => {
  const wav = path.join(build, `${String(i + 1).padStart(2, '0')}-${s.id}.wav`);
  execFileSync('ffmpeg', [
    '-loglevel', 'error', '-y', '-i', path.join(dir, s.vo),
    '-af', `atempo=${tempo},aresample=48000`, '-ac', '1', '-c:a', 'pcm_s16le', wav,
  ]);
  return {wav: path.relative(ROOT, wav), voDur: dur(wav)};
});

const r3 = (x) => Math.round(x * 1000) / 1000;
const layout = (keep) => {
  let t = script.lead;
  const scenes = [];
  script.scenes.forEach((s, i) => {
    if (!keep(s)) return;
    const {wav, voDur} = lines[i];
    const local = (x) => r3(t + x / tempo);
    const marks = Object.fromEntries(Object.entries(s.marks ?? {}).map(([k, v]) => [k, local(v)]));
    scenes.push({
      id: s.id, visual: s.visual, grade: s.grade, src: s.src,
      arabic: s.arabic, arabic2: s.arabic2,
      start: r3(t), end: r3(t + voDur), vo: wav,
      captions: s.captions.map(([c, text]) => ({t: local(c), text})),
      marks,
    });
    t += voDur + script.gap;
  });
  const outro = r3(t - script.gap + 0.4);
  return {
    fps: 30,
    duration: r3(outro + script.outro),
    title: script.title, brand: script.brand, handle: script.handle, cta: script.cta,
    outro, scenes,
  };
};

const write = (file, tl) => {
  fs.writeFileSync(path.join(dir, file), JSON.stringify(tl, null, 1) + '\n');
  console.log(`${file}: ${tl.scenes.length} scenes, ${tl.duration}s`);
};
write('timeline.json', layout(() => true));
write('timeline.short.json', layout((s) => !s.optional));
