// Writes a lesson's shot list as timelines/<name>.json for its cue sheet:
//   node sims/lessons/export-timeline.mjs lesson-01
import fs from 'node:fs';
const name = process.argv[2];
const {SHOTS, END, OFF, AUDIO_END} = await import(`../${name}/shots.js`);
const shots = SHOTS.map(([t, set, shot, o], i) => ({t: +t.toFixed(3), end: +(i < SHOTS.length - 1 ? SHOTS[i + 1][0] : END).toFixed(3), set, shot, toff: o?.toff ?? 0}));
fs.writeFileSync(`timelines/${name}.json`, JSON.stringify({duration: END, end: END, off: OFF, audioEnd: AUDIO_END, shots}, null, 1));
console.log(shots.length, 'shots');
