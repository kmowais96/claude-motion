// node capture.cjs stills 0,1,11.5 out/stills  |  node capture.cjs video out/one-drop-silent.mp4  |  node capture.cjs cues cues.json
// Steps the page's render(t) and grabs each frame as a JPEG straight off the canvas.
(async () => {
const {chromium} = require('playwright');
const {spawn} = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
const [mode, arg, out] = process.argv.slice(2);
const b = await chromium.launch();
const p = await b.newPage({viewport: {width: 1080, height: 1920}, deviceScaleFactor: 1});
p.on('console', (m) => console.log('[page]', m.text()));
p.on('pageerror', (e) => { console.error('[page error]', e.message); process.exitCode = 1; });
await p.goto('file://' + path.resolve(__dirname, 'index.html') + '?capture');
await p.waitForFunction(() => window.READY, null, {timeout: 30000});
const frame = async (t) => {
  const url = await p.evaluate((t) => { window.render(t); return document.getElementById('c').toDataURL('image/jpeg', 0.93); }, t);
  return Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
};
if (mode === 'cues') {
  fs.writeFileSync(arg, JSON.stringify(await p.evaluate(() => window.CUES), null, 1));
} else if (mode === 'stills') {
  fs.mkdirSync(out, {recursive: true});
  for (const t of arg.split(',').map(Number)) fs.writeFileSync(`${out}/t${t.toFixed(2)}.jpg`, await frame(t));
} else {
  const {fps, duration} = await p.evaluate(() => window.D.format);
  const n = Math.round(duration * fps);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', arg], {stdio: ['pipe', 'inherit', 'inherit']});
  for (let i = 0; i < n; i++) {
    const buf = await frame(i / fps);
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 120 === 0) console.log(i, '/', n);
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
}
await b.close();
})();
