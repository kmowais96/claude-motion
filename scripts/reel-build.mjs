#!/usr/bin/env node
// One command from script to postable reel.
//
//   node scripts/reel-build.mjs <name>            full cut  → out/<name>.mp4
//   node scripts/reel-build.mjs <name> --short    drops "optional" scenes → out/<name>-short.mp4
//   node scripts/reel-build.mjs <name> --draft    half resolution, fast, for review
//
// Steps: reel-prep (timeline from VO) → sfx cue sheet (voice + sound, −14 LUFS)
// → Remotion render → mux → cover still → loudness report.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const name = args.find((a) => !a.startsWith('--'));
const short = args.includes('--short');
const draft = args.includes('--draft');
if (!name) {
  console.error('usage: node scripts/reel-build.mjs <name> [--short] [--draft]');
  process.exit(1);
}

const run = (cmd, a) => {
  console.log(`\n$ ${cmd} ${a.join(' ')}`);
  execFileSync(cmd, a, {cwd: ROOT, stdio: 'inherit'});
};

// Prefer a local Chromium so Remotion doesn't need to download one.
if (!process.env.REMOTION_BROWSER) {
  const candidates = [
    '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell',
    '/usr/bin/chromium',
  ];
  const found = candidates.find((p) => fs.existsSync(p));
  if (found) process.env.REMOTION_BROWSER = found;
}

const suffix = short ? '-short' : '';
const tlFile = `reels/${name}/timeline${short ? '.short' : ''}.json`;
const comp = `Reel-${name}${suffix}`;
const wav = `public/${name}${suffix}.wav`;
const silent = `out/${name}${suffix}${draft ? '-draft' : ''}-silent.mp4`;
const final = `out/${name}${suffix}${draft ? '-draft' : ''}.mp4`;
fs.mkdirSync(path.join(ROOT, 'out'), {recursive: true});

run('node', ['scripts/reel-prep.mjs', name]);
run('python3', ['-m', 'sfx', `sfx/cues/${name}.py`, '--timeline', tlFile, '--out', wav]);
run('npx', ['remotion', 'render', comp, silent, ...(draft ? ['--scale=0.5', '--crf=26'] : ['--crf=18'])]);
run('ffmpeg', [
  '-loglevel', 'error', '-y', '-i', silent, '-i', wav, '-map', '0:v', '-map', '1:a',
  // 4× oversampled limiter keeps AAC's inter-sample overshoot under −1 dBTP
  '-c:v', 'copy', '-af', 'aresample=192000,alimiter=limit=0.6:attack=0.5:release=40:level=false,aresample=48000', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-shortest', final,
]);
if (!draft && !short) run('npx', ['remotion', 'still', `Cover-${name}`, `out/${name}-cover.png`]);
run('node', ['scripts/wave.mjs', final, '--timeline', tlFile]);
console.log(`\ndone → ${final}`);
