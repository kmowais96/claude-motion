import * as THREE from 'three';
import {rig} from '../../oak-film/lib.js';
import {glow} from './glow.js';

// The text-expander story. A phone lying on a wooden desk at night beside prayer
// beads and a pen. Its screen is drawn on a canvas from the talk clock: "jzk"
// typed key by key becomes "Jazakallahu khayran", "asa" becomes the full salam,
// and later the usage statistics come up with one phrase at the top.
// The set clock is the TALK clock (main.js passes toff so that tt = talk seconds);
// `ev` holds the talk times of each event.

const W = 600, H = 1240;

function woodTex() {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 512;
  const x = cv.getContext('2d');
  x.fillStyle = '#5a3a22';
  x.fillRect(0, 0, 1024, 512);
  let s = 9;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) {
    const y = r() * 512;
    x.strokeStyle = ['#4a2e1a', '#6a4628', '#3e2614', '#704c2c'][i % 4];
    x.globalAlpha = 0.25 + r() * 0.35;
    x.lineWidth = 1 + r() * 3;
    x.beginPath();
    x.moveTo(0, y);
    for (let k = 0; k <= 16; k++) x.lineTo(k * 64, y + Math.sin(k * 0.7 + i) * (2 + r() * 4));
    x.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
}

// rounded rectangle path
function rr(x, X, Y, w, h, r) {
  x.beginPath();
  x.moveTo(X + r, Y);
  x.arcTo(X + w, Y, X + w, Y + h, r);
  x.arcTo(X + w, Y + h, X, Y + h, r);
  x.arcTo(X, Y + h, X, Y, r);
  x.arcTo(X, Y, X + w, Y, r);
  x.closePath();
}

function wrap(x, text, maxW) {
  const words = text.split(' ');
  const out = [];
  let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (x.measureText(t).width > maxW && line) {
      out.push(line);
      line = w;
    } else line = t;
  }
  if (line) out.push(line);
  return out;
}

const KEYS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const PHRASES = [
  ['jzk', 'Jazakallahu khayran'],
  ['asa', 'As-salamu alaykum wa rahmatullahi wa barakatuh'],
  ['alh', 'Alhamdulillah'],
  ['isa', 'In sha Allah'],
  ['msa', 'Masha Allah'],
];

export default function phone({ev}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c0906');
  scene.fog = new THREE.FogExp2('#0c0906', 0.012);
  // modelled in metres, shown 10x so the camera's near plane never clips the desk
  const root = new THREE.Group();
  root.scale.setScalar(10);
  scene.add(root);
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(4, 3).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map: woodTex(), roughness: 0.6}));
  root.add(desk);
  // the phone
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.009, 0.162), new THREE.MeshStandardMaterial({color: '#15171c', roughness: 0.35, metalness: 0.4}));
  body.position.y = 0.0045;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const cx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.072, 0.1488).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map: tex, toneMapped: false}));
  screen.position.y = 0.0092;
  const ph = new THREE.Group();
  ph.add(body, screen);
  ph.rotation.y = 0.12;
  root.add(ph);
  const sglow = glow('#9ab0ff', 0.35, 0.12);
  sglow.position.y = 0.03;
  root.add(sglow);
  // prayer beads in a loose loop, and a pen
  const beadM = new THREE.MeshStandardMaterial({color: '#3a2418', roughness: 0.4});
  const beadG = new THREE.SphereGeometry(0.0055, 10, 8);
  for (let i = 0; i < 33; i++) {
    const a = (i / 33) * Math.PI * 2;
    const b = new THREE.Mesh(beadG, beadM);
    b.position.set(0.13 + Math.cos(a) * 0.045 + Math.sin(a * 2) * 0.008, 0.0055, 0.04 + Math.sin(a) * 0.06);
    root.add(b);
  }
  const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.14, 10).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({color: '#1a1a22', roughness: 0.3, metalness: 0.6}));
  pen.position.set(-0.08, 0.0045, 0.06);
  pen.rotation.y = 0.5;
  root.add(pen);
  // a desk lamp somewhere off to the left: warm pool of light
  const lamp = new THREE.SpotLight('#ffcf90', 6, 30, 0.6, 0.7, 0);
  lamp.position.set(-0.5, 0.9, -0.3);
  lamp.target.position.set(0.02, 0, 0.02);
  root.add(lamp, lamp.target);
  scene.add(new THREE.HemisphereLight('#3a3040', '#140c06', 0.5));

  // ---- the screen, drawn from the talk clock ----
  const typed = (t, keys) => keys.filter((k) => t >= k[1]).map((k) => k[0]).join('');
  let last = '';
  function draw(t) {
    // what is on the screen at talk time t
    const blink = Math.floor(t * 2) % 2 === 0;
    const sent = [];
    let comp = '', pressed = null, kb = false, stats = 0, reveal = 0;
    for (const m of ev.msgs || []) {
      if (m.at !== undefined) {
        // a message that simply goes out, no typing shown
        if (t >= m.at) sent.push(m.text);
        continue;
      }
      if (t < m.keys[0][1] - 0.6) break;
      kb = true;
      const ty = typed(t, m.keys);
      const lastKey = m.keys.filter((k) => t >= k[1]).pop();
      if (lastKey && t - lastKey[1] < 0.18) pressed = lastKey[0];
      if (t >= m.send) sent.push(m.text);
      else comp = t >= m.expand ? m.text : ty;
    }
    const toast = (ev.toasts || []).find((o) => t >= o.t && t < o.t + 2.6);
    const toastK = toast ? Math.min(1, (t - toast.t) / 0.3, (toast.t + 2.6 - t) / 0.3) : 0;
    const call = ev.call !== undefined && t >= ev.call && t < (ev.callEnd ?? 1e9) ? t - ev.call : -1;
    if (ev.stats !== undefined && t >= ev.stats) {
      stats = Math.min(1, (t - ev.stats) / 0.6);
      reveal = t >= ev.reveal ? Math.min(1, (t - ev.reveal) / 0.8) : 0;
      kb = false;
    }
    const key = [sent.join('|'), comp, pressed, kb, blink, stats.toFixed(2), reveal.toFixed(2), toast?.text, toastK.toFixed(2), call < 0 ? -1 : Math.floor(call * 4)].join('#');
    if (key === last) return;
    last = key;
    const x = cx;
    x.fillStyle = '#0e1116';
    x.fillRect(0, 0, W, H);
    // status bar + header
    x.fillStyle = '#c8ccd4';
    x.font = '600 26px Inter, sans-serif';
    x.fillText('21:40', 40, 52);
    x.fillStyle = '#1a1f27';
    x.fillRect(0, 78, W, 96);
    x.fillStyle = '#2c6e5a';
    x.beginPath();
    x.arc(78, 126, 30, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = '#e8ecf2';
    x.font = '600 40px Inter, sans-serif';
    x.fillText('Brother', 126, 126);
    x.fillStyle = '#8a93a0';
    x.font = '400 22px Inter, sans-serif';
    x.fillText('online', 126, 152);
    // the conversation: earlier messages as soft grey bars, then what was sent
    const bottom = kb ? H - 470 : H - 120;
    const bubbles = [{me: false, lines: [380, 220]}, {me: true, lines: [300]}, {me: false, lines: [420, 340, 160]}];
    x.font = '500 42px Inter, sans-serif';
    for (const s of sent) bubbles.push({me: true, text: wrap(x, s, 440)});
    let y = bottom;
    for (let i = bubbles.length - 1; i >= 0 && y > 190; i--) {
      const b = bubbles[i];
      const n = b.text ? b.text.length : b.lines.length;
      const h = 34 + n * 54;
      const w = b.text ? Math.max(...b.text.map((l) => x.measureText(l).width)) + 44 : Math.max(...b.lines) + 44;
      y -= h + 18;
      const X = b.me ? W - 30 - w : 30;
      x.fillStyle = b.me ? '#1f5c4a' : '#232a34';
      rr(x, X, y, w, h, 22);
      x.fill();
      for (let k = 0; k < n; k++) {
        if (b.text) {
          x.fillStyle = '#eef4f0';
          x.fillText(b.text[k], X + 22, y + 62 + k * 54);
        } else {
          x.fillStyle = '#3a4350';
          rr(x, X + 22, y + 30 + k * 54, b.lines[k], 18, 9);
          x.fill();
        }
      }
    }
    // composer
    const cy = bottom + 24;
    x.fillStyle = '#1a1f27';
    x.fillRect(0, cy - 8, W, 96);
    x.fillStyle = '#262d38';
    rr(x, 24, cy + 6, W - 120, 68, 34);
    x.fill();
    x.font = '500 40px Inter, sans-serif';
    const cl = wrap(x, comp, W - 200);
    const shown = cl.length > 1 ? cl[cl.length - 1] : cl[0] || '';
    x.fillStyle = comp ? '#eef2f6' : '#6a7380';
    x.fillText(comp ? (cl.length > 1 ? '… ' + shown : shown) : 'Message', 52, cy + 54);
    if (blink && kb) {
      const cwid = comp ? x.measureText(cl.length > 1 ? '… ' + shown : shown).width : 0;
      x.fillStyle = '#5ec2a0';
      x.fillRect(54 + cwid, cy + 22, 3, 38);
    }
    x.fillStyle = '#2c8a6c';
    x.beginPath();
    x.arc(W - 56, cy + 40, 32, 0, Math.PI * 2);
    x.fill();
    // keyboard
    if (kb) {
      const ky = H - 380;
      x.fillStyle = '#161a20';
      x.fillRect(0, ky, W, 380);
      KEYS.forEach((row, ri) => {
        const kw = 52, gap = 7, rowW = row.length * kw + (row.length - 1) * gap;
        let kx = (W - rowW) / 2;
        for (const ch of row) {
          const down = pressed === ch;
          x.fillStyle = down ? '#5ec2a0' : '#2c333e';
          rr(x, kx, ky + 30 + ri * 92, kw, 78, 10);
          x.fill();
          x.fillStyle = down ? '#0e1116' : '#dfe4ea';
          x.font = '600 38px Inter, sans-serif';
          x.fillText(ch, kx + kw / 2 - x.measureText(ch).width / 2, ky + 80 + ri * 92);
          kx += kw + gap;
        }
      });
      x.fillStyle = '#2c333e';
      rr(x, 150, ky + 306, 300, 60, 10);
      x.fill();
    }
    // a system banner dropping in from the top
    if (toastK > 0) {
      const ty = -130 + 170 * toastK;
      x.fillStyle = '#e8ebf0';
      rr(x, 24, ty, W - 48, 112, 26);
      x.fill();
      x.fillStyle = '#3a6fd8';
      rr(x, 44, ty + 26, 60, 60, 14);
      x.fill();
      x.fillStyle = '#ffffff';
      x.fillRect(56, ty + 42, 36, 26);
      x.fillStyle = '#3a6fd8';
      x.beginPath();
      x.moveTo(56, ty + 42);
      x.lineTo(74, ty + 58);
      x.lineTo(92, ty + 42);
      x.fill();
      x.fillStyle = '#1a1c20';
      x.font = '700 32px Inter, sans-serif';
      x.fillText(toast.title, 124, ty + 52);
      x.fillStyle = '#4a4e56';
      x.font = '400 28px Inter, sans-serif';
      x.fillText(toast.text, 124, ty + 90);
    }
    // the outgoing call
    if (call >= 0) {
      x.fillStyle = '#10241e';
      x.fillRect(0, 0, W, H);
      x.fillStyle = '#2c6e5a';
      x.beginPath();
      x.arc(W / 2, 360, 110, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = '#eef4f0';
      x.font = '600 52px Inter, sans-serif';
      x.fillText('Brother', W / 2 - x.measureText('Brother').width / 2, 560);
      x.fillStyle = '#9ab8ac';
      x.font = '400 34px Inter, sans-serif';
      const lbl = 'Calling' + '.'.repeat(1 + (Math.floor(call * 2) % 3));
      x.fillText(lbl, W / 2 - x.measureText('Calling...').width / 2, 620);
      // a ring pulsing round the avatar
      const k = (call * 0.8) % 1;
      x.strokeStyle = 'rgba(94,194,160,' + (1 - k) * 0.6 + ')';
      x.lineWidth = 6;
      x.beginPath();
      x.arc(W / 2, 360, 110 + k * 70, 0, Math.PI * 2);
      x.stroke();
      x.fillStyle = '#d8423a';
      x.beginPath();
      x.arc(W / 2, H - 200, 64, 0, Math.PI * 2);
      x.fill();
    }
    // the statistics sheet sliding up over everything
    if (stats > 0) {
      const sy = H - (H - 200) * (1 - Math.pow(1 - stats, 3));
      x.fillStyle = 'rgba(0,0,0,' + 0.5 * stats + ')';
      x.fillRect(0, 0, W, H);
      x.fillStyle = '#f3efe6';
      rr(x, 0, sy, W, H, 36);
      x.fill();
      x.fillStyle = '#2a2a2a';
      x.font = '700 44px Inter, sans-serif';
      x.fillText('Most used phrases', 40, sy + 84);
      x.fillStyle = '#7a7466';
      x.font = '400 26px Inter, sans-serif';
      x.fillText('shortcut  ·  expands to  ·  times used', 40, sy + 126);
      const counts = [1874, 912, 655, 430, 298];
      PHRASES.forEach(([k, p], i) => {
        const ry = sy + 180 + i * 170;
        const top = i === 0;
        const vis = top ? reveal : 1;
        x.globalAlpha = top ? 0.25 + 0.75 * vis : 1;
        if (top && vis > 0) {
          x.fillStyle = 'rgba(232,180,70,' + 0.25 * vis + ')';
          rr(x, 20, ry - 14, W - 40, 150, 20);
          x.fill();
        }
        x.fillStyle = top ? '#b07a1a' : '#4a4a4a';
        x.font = '700 36px Inter, sans-serif';
        x.fillText(top && vis === 0 ? '???' : k, 40, ry + 40);
        x.fillStyle = '#2a2a2a';
        x.font = (top ? '700 ' : '500 ') + '36px Inter, sans-serif';
        const pl = wrap(x, top && vis === 0 ? '· · ·' : p, W - 180);
        x.fillText(pl[0] + (pl.length > 1 ? '…' : ''), 130, ry + 40);
        const bw = (W - 170) * (counts[i] / counts[0]) * (top ? vis : Math.min(1, stats * 1.2));
        x.fillStyle = top ? '#d8a030' : '#b8b0a0';
        rr(x, 130, ry + 70, Math.max(8, bw), 22, 11);
        x.fill();
        x.fillStyle = '#6a6458';
        x.font = '500 26px Inter, sans-serif';
        if (!top || vis > 0.5) x.fillText(String(counts[i]), 130 + Math.max(8, bw) + 12, ry + 91);
        x.globalAlpha = 1;
      });
    }
    tex.needsUpdate = true;
  }

  const S = new THREE.Vector3();
  const shots = {
    // the desk at night, the phone lit among the beads and the pen
    desk: (u, d, cam) => {
      rig(cam, u, d, {pos: [[4.2, 3.4, 4.6], [3.0, 2.6, 3.4]], look: [[0.2, 0.0, 0.0], [0.1, 0.0, 0.0]], fov: [34, 32], drift: 0.06});
      return {exp: 1.1};
    },
    // straight down on the screen: the words being typed
    screen: (u, d, cam) => {
      rig(cam, u, d, {pos: [[0.1, 2.75, 0.1], [0.05, 2.45, 0.06]], look: [[0.0, 0.0, 0.0], [0.0, 0.0, 0.0]], fov: [36, 34], drift: 0.02});
      cam.up.set(-Math.sin(0.12), 0, -Math.cos(0.12));
      cam.lookAt(S.set(0, 0, 0));
      return {exp: 1.0};
    },
    // low and angled across the screen
    angle: (u, d, cam) => {
      rig(cam, u, d, {pos: [[1.6, 1.2, 1.8], [1.2, 1.0, 1.5]], look: [[0.0, 0.0, -0.1], [0.0, 0.0, -0.2]], fov: [32, 30], drift: 0.03});
      return {exp: 1.05};
    },
  };
  return {
    scene,
    shots,
    update(t) {
      draw(t);
    },
  };
}
