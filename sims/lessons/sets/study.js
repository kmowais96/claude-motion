import * as THREE from 'three';
import {grainTexture, rig} from '../../oak-film/lib.js';
import {motes} from '../../oak-film/sets/common.js';
import {glow} from './glow.js';

// A scholar's study at night: shelves of old bound books, a low desk with an
// open manuscript (lines of script suggested, never legible), an inkwell and
// reed pen, an oil lamp whose flame barely moves. The scene for niyyah: the
// intention behind every word, act and state.

/** Pages of a manuscript: soft lines of script suggested with a margin frame. */
function pageTexture(seed = 1) {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 340;
  const x = cv.getContext('2d');
  x.fillStyle = '#e9dcbc';
  x.fillRect(0, 0, 256, 340);
  const gr = x.createRadialGradient(128, 170, 40, 128, 170, 220);
  gr.addColorStop(0, 'rgba(0,0,0,0)');
  gr.addColorStop(1, 'rgba(110,70,30,0.35)');
  x.fillStyle = gr;
  x.fillRect(0, 0, 256, 340);
  x.strokeStyle = 'rgba(150,40,30,0.6)';
  x.lineWidth = 2;
  x.strokeRect(22, 24, 212, 292);
  let s = seed * 9301;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  x.fillStyle = 'rgba(40,28,20,0.7)';
  for (let y = 40; y < 304; y += 16) {
    // right-to-left strokes of varying length: script, not letters
    let px = 222;
    while (px > 34) {
      const w = 6 + r() * 26;
      x.fillRect(px - w, y + r() * 2, w, 2.2);
      if (r() > 0.6) x.fillRect(px - w * 0.5, y - 4, 1.6, 5);
      px -= w + 4 + r() * 6;
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A bound book on its side or upright. */
function book(w, h, d, color) {
  const g = new THREE.Group();
  const cover = new THREE.Mesh(new THREE.BoxGeometry(d, h, w), new THREE.MeshStandardMaterial({color, roughness: 0.75}));
  const pages = new THREE.Mesh(new THREE.BoxGeometry(d * 0.86, h * 0.94, w * 0.96), new THREE.MeshStandardMaterial({color: '#d9c9a0', roughness: 1}));
  pages.position.x = d * 0.05;
  g.add(cover, pages);
  // two gilt bands on the spine
  for (const y of [-0.3, 0.3]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(d * 1.02, h * 0.03, w * 0.08), new THREE.MeshStandardMaterial({color: '#b8903e', metalness: 0.7, roughness: 0.35}));
    b.position.set(0, y * h, -w * 0.47);
    g.add(b);
  }
  return g;
}

/** Oil lamp: a brass dish, a wick and a flame that breathes very slowly. */
export function oilLamp() {
  const g = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({color: '#a37a3a', metalness: 0.75, roughness: 0.35});
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), brass);
  dish.scale.set(1.6, 0.55, 1);
  const spout = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.14, 10).rotateZ(Math.PI / 2), brass);
  spout.position.set(0.15, 0.0, 0);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.04, 16), brass);
  foot.position.y = -0.06;
  const flameM = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 vU; void main(){ vec2 p = vU - vec2(0.5, 0.3); p.y *= 0.55; float d = length(p); float core = smoothstep(0.16, 0.0, d);
      float halo = smoothstep(0.5, 0.0, d)*0.35; vec3 c = mix(vec3(1.0, 0.45, 0.12), vec3(1.0, 0.92, 0.7), core);
      gl_FragColor = vec4(c*(core*1.6 + halo), 1.0); }`,
  });
  const flame = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.2), flameM);
  flame.position.set(0.21, 0.07, 0);
  const halo = glow('#ffb560', 0.7, 0.35);
  halo.position.copy(flame.position);
  const light = new THREE.PointLight('#ffb062', 3.2, 6, 2);
  light.position.set(0.21, 0.12, 0);
  g.add(dish, spout, foot, flame, halo, light);
  g.userData.update = (t, cam) => {
    // a steady flame: barely moving, like the awareness it stands for
    const k = 1 + 0.04 * Math.sin(t * 2.3) + 0.025 * Math.sin(t * 5.1 + 1);
    flame.scale.set(1, k, 1);
    light.intensity = 3.2 * k;
    if (cam) flame.quaternion.copy(cam.quaternion);
  };
  return g;
}

export default function study() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b0806');
  const wood = new THREE.MeshStandardMaterial({map: grainTexture('#3a2414', '#5a3a20', 60, 4, 2, 1), roughness: 0.7});
  const darkWood = new THREE.MeshStandardMaterial({map: grainTexture('#22140a', '#3a2414', 50, 8, 1, 3), roughness: 0.8});
  // room: back wall of plaster, a night window on the left
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), new THREE.MeshStandardMaterial({color: '#5a4632', roughness: 1}));
  wall.position.set(0, 3, -2.2);
  scene.add(wall);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 8).rotateX(-Math.PI / 2), darkWood);
  scene.add(floor);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.8), new THREE.MeshBasicMaterial({color: '#1b2a48'}));
  win.position.set(-2.6, 2.3, -2.18);
  scene.add(win);
  for (const [w, h, x, y] of [[1.36, 0.08, -2.6, 3.24], [1.36, 0.08, -2.6, 1.36], [0.08, 1.9, -3.24, 2.3], [0.08, 1.9, -1.96, 2.3], [0.05, 1.8, -2.6, 2.3]]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), darkWood);
    f.position.set(x, y, -2.15);
    scene.add(f);
  }
  // shelves along the back wall, full of books
  const shelf = new THREE.Group();
  const cols = ['#5a1f1a', '#2a3a2a', '#3a2a1a', '#6a4a22', '#1f2a3a', '#4a1a22', '#2e2418'];
  let seed = 7;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let row = 0; row < 4; row++) {
    const y = 0.6 + row * 0.9;
    const board = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.05, 0.42), wood);
    board.position.set(1.2, y, -1.95);
    shelf.add(board);
    let x = -0.95;
    while (x < 3.35) {
      const w = 0.05 + r() * 0.07, h = 0.5 + r() * 0.28;
      const b = book(0.3, h, w, cols[Math.floor(r() * cols.length)]);
      b.position.set(x + w / 2, y + 0.025 + h / 2, -1.92);
      b.rotation.y = Math.PI / 2;
      if (r() > 0.93) b.rotation.z = 0.12;
      shelf.add(b);
      x += w + 0.008;
    }
  }
  for (const x of [-1.0, 3.4]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.7, 0.44), wood);
    side.position.set(x, 1.85, -1.95);
    shelf.add(side);
  }
  scene.add(shelf);
  // low desk (a reading table) with the open manuscript on a stand
  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.8), wood);
  desk.position.set(0, 0.42, 0.4);
  scene.add(desk);
  for (const [x, z] of [[-0.72, 0.08], [0.72, 0.08], [-0.72, 0.72], [0.72, 0.72]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.4, 0.06), wood);
    leg.position.set(x, 0.2, z);
    scene.add(leg);
  }
  // the manuscript: two curved pages
  const open = new THREE.Group();
  for (const side of [-1, 1]) {
    const pg = new THREE.PlaneGeometry(0.34, 0.46, 12, 1);
    const pp = pg.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      const x = pp.getX(i) + 0.17;
      pp.setXYZ(i, side * x, pp.getY(i), Math.sin((x / 0.34) * Math.PI) * 0.025 + x * 0.06);
    }
    pg.computeVertexNormals();
    const m = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({map: pageTexture(side + 3), roughness: 1, side: THREE.DoubleSide}));
    open.add(m);
  }
  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.5, 0.01), new THREE.MeshStandardMaterial({color: '#4a1a14', roughness: 0.7}));
  cover.position.z = -0.012;
  open.add(cover);
  open.rotation.x = -1.15;
  open.position.set(-0.05, 0.47, 0.42);
  scene.add(open);
  // inkwell and a reed pen
  const ink = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.07, 16), new THREE.MeshStandardMaterial({color: '#151515', roughness: 0.2, metalness: 0.3}));
  ink.position.set(0.5, 0.485, 0.3);
  const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.28, 6), new THREE.MeshStandardMaterial({color: '#b8955a'}));
  pen.position.set(0.48, 0.53, 0.33);
  pen.rotation.z = 0.5;
  scene.add(ink, pen);
  // a pile of books on the desk corner
  const pile = new THREE.Group();
  [['#4a1a22', 0.06], ['#2a3a2a', 0.05], ['#5a3a1a', 0.07]].forEach(([c, d], i) => {
    const b = book(0.24, 0.32, d, c);
    b.rotation.z = Math.PI / 2;
    b.rotation.y = i * 0.15;
    b.position.set(-0.55, 0.45 + 0.035 + i * 0.065, 0.55);
    pile.add(b);
  });
  scene.add(pile);
  const lamp = oilLamp();
  lamp.position.set(0.48, 0.51, 0.6);
  scene.add(lamp);
  scene.add(new THREE.HemisphereLight('#3a4a70', '#1a1008', 0.3));
  // the lamp's light spilling onto the shelves behind the desk
  const spill = new THREE.PointLight('#ff9e52', 2.2, 7, 1.5);
  spill.position.set(0.6, 1.2, 0.2);
  scene.add(spill);
  const moon = new THREE.DirectionalLight('#7a90c0', 0.35);
  moon.position.set(-6, 4, -1);
  scene.add(moon);
  const dust = motes(140, [-1.2, 0.4, -0.5, 2.4, 1.6, 1.6], {size: 0.012, opacity: 0.5});
  scene.add(dust);

  const shots = {
    // a slow track along the shelves, settling on the lamp-lit desk
    shelves: (u, d, cam) => {
      rig(cam, u, d, {pos: [[2.6, 1.9, 0.9], [0.9, 1.25, 1.7]], look: [[2.0, 1.7, -1.9], [0.1, 0.55, 0.3]], fov: [38, 34], drift: 0.03});
      return {exp: 1.15};
    },
    // over the open manuscript: a slow push down toward the page by lamplight
    page: (u, d, cam) => {
      rig(cam, u, d, {pos: [[0.35, 1.05, 1.25], [0.12, 0.82, 0.86]], look: [[-0.05, 0.45, 0.35], [-0.08, 0.47, 0.38]], fov: [36, 30], drift: 0.01});
      return {exp: 1.2};
    },
    // the lamp flame close: barely moving, a slow arc around it
    flame: (u, d, cam) => {
      rig(cam, u, d, {pos: [[1.3, 0.85, 1.6], [0.35, 0.8, 1.75]], look: [[0.62, 0.6, 0.6], [0.6, 0.6, 0.6]], fov: [30, 27], drift: 0.006});
      return {exp: 1.1};
    },
    // wide: the whole study, the night window, a slow dolly back
    room: (u, d, cam) => {
      rig(cam, u, d, {pos: [[0.4, 1.4, 2.4], [0.8, 1.6, 3.6]], look: [[0, 0.9, -0.6], [0, 1.1, -0.8]], fov: [40, 42], drift: 0.03});
      return {exp: 1.15};
    },
  };
  return {
    scene,
    shots,
    update(t, cam) {
      lamp.userData.update(t, cam);
      dust.userData.update(t);
    },
  };
}
