import * as THREE from 'three';
import {fbm, makeSky, rig} from '../../oak-film/lib.js';
import {canopyField, groundMat, lights, motes} from '../../oak-film/sets/common.js';
import {glow} from './glow.js';

// Quality is the only thing. Two evenings on grass, nobody in them:
//  golf:  "a hole in one happens once in a blue moon ... if you can do a hole in
//         one every single time, that's expertise." A green at sunset, a row of
//         balls at one spot, and one after another each rolls the same curving
//         line and drops into the cup. Repeatability.
//  field: "Winning is not everything. Winning is the only thing." An empty
//         football field under floodlights at dusk, the ball on its tee.

let s = 23;
const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);

// golf: the line every ball takes, from P0 to the cup, breaking left
const P0 = new THREE.Vector3(-2.2, 0, 2.0), CUP = new THREE.Vector3(3.4, 0, -0.8), BEND = new THREE.Vector3(1.2, 0, 2.4);
const greenH = (x, z) => 0.18 * Math.sin(x * 0.11 + 0.4) * Math.cos(z * 0.09) + 0.05 * Math.sin(x * 0.3 + z * 0.2);
const linePt = (k) => {
  const a = P0.clone().lerp(BEND, k), b = BEND.clone().lerp(CUP, k);
  const p = a.lerp(b, k);
  p.y = greenH(p.x, p.z);
  return p;
};
const NB = 12, CYCLE = 7; // a ball every 7 s

function lineTex() {
  // yard lines and numbers for the football field, on a 120 x 54 m canvas
  const cv = document.createElement('canvas');
  cv.width = 2400;
  cv.height = 1080;
  const x = cv.getContext('2d');
  for (let i = 0; i < 24; i++) {
    x.fillStyle = i % 2 ? '#3f6a2c' : '#477633'; // mowing stripes
    x.fillRect(i * 100, 0, 100, 1080);
  }
  x.fillStyle = 'rgba(240,240,230,0.9)';
  for (let yd = 0; yd <= 100; yd += 5) x.fillRect(200 + yd * 20 - 3, 40, 6, 1000);
  x.fillRect(200, 40, 2000, 6);
  x.fillRect(200, 1034, 2000, 6);
  x.font = 'bold 72px Georgia, serif';
  x.textAlign = 'center';
  for (let yd = 10; yd <= 90; yd += 10) {
    const n = String(yd <= 50 ? yd : 100 - yd);
    x.fillText(n, 200 + yd * 20, 260);
    x.fillText(n, 200 + yd * 20, 860);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export default function green({mode = 'golf'} = {}) {
  const field = mode === 'field';
  const scene = new THREE.Scene();
  const SUNV = field ? [0.6, 0.03, -0.8] : [-0.7, 0.09, -0.7];
  const FOG = field ? '#48506a' : '#e0cca8', FD = field ? 0.006 : 0.0035;
  const sky = makeSky(field
    ? {top: '#121a30', horizon: '#c07a52', sun: SUNV, sunColor: '#ffb070', glow: 0.5, clouds: 0.25, cloudColor: '#4a4a60'}
    : {top: '#5e7ea6', horizon: '#f4c88e', sun: SUNV, sunColor: '#ffe0a0', glow: 0.7, clouds: 0.3, cloudColor: '#f2d2b0'});
  scene.add(sky.mesh);
  scene.fog = new THREE.FogExp2(FOG, FD);
  lights(scene, field
    ? {sky: '#7080a8', ground: '#2a3a22', hemi: 0.7, sun: '#ffb880', sunI: 0.8, dir: [SUNV[0] * 100, SUNV[1] * 100 + 6, SUNV[2] * 100]}
    : {sky: '#c8d4e8', ground: '#4a5a30', hemi: 0.9, sun: '#ffd8a0', sunI: 2.6, dir: [SUNV[0] * 100, SUNV[1] * 100 + 8, SUNV[2] * 100]});

  // land around: rough, then trees
  const gg = new THREE.PlaneGeometry(600, 600, 160, 160).rotateX(-Math.PI / 2);
  const gp = gg.attributes.position;
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), z = gp.getZ(i), d = Math.hypot(x, z);
    gp.setY(i, (field ? -0.05 : greenH(x, z) - (d < 18 ? 0.25 : 0.02)) + Math.max(0, d - (field ? 80 : 22)) * 0.03 + fbm(x * 0.02, z * 0.02) * Math.min(1, Math.max(0, d - 30) / 40) * 6);
  }
  gg.computeVertexNormals();
  const gm = groundMat({c1: field ? '#3e5a26' : '#4a5a26', c2: field ? '#5e7a34' : '#6a6a30', c3: '#4a5a2a', scale: 0.25, fog: FOG, fogD: FD});
  gm.uniforms.uSun.value.set(...SUNV).normalize();
  gm.uniforms.uSunC.value.set(field ? '#806050' : '#ffd8a0');
  gm.uniforms.uAmb.value.set(field ? '#3a4a40' : '#6a7460');
  scene.add(new THREE.Mesh(gg, gm));
  const TP = [];
  for (let i = 0; i < 500; i++) {
    const a = r() * Math.PI * 2, d = (field ? 110 : 50) + r() ** 1.5 * 150;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (!field && z > 0 && Math.abs(x) < 40) continue; // open behind the camera's line
    TP.push([x, Math.max(0, d - (field ? 80 : 22)) * 0.03, z, 2.2 + r() * 3, r()]);
  }
  scene.add(canopyField(TP.length, (i) => [TP[i][0], TP[i][1] + TP[i][3] * 2.0, TP[i][2], TP[i][3], TP[i][4]], {c1: field ? '#1a2a1c' : '#2e4424', c2: field ? '#2e3e26' : '#5a6e34'}));

  const ballM = new THREE.MeshStandardMaterial({color: '#f4f2ea', roughness: 0.45});
  const balls = [];
  let flag = null;
  if (!field) {
    // the putting surface: a smooth, finer, brighter oval
    const pg = new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2);
    const pp = pg.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      const x = pp.getX(i) * 14, z = pp.getZ(i) * 9;
      pp.setXYZ(i, x, greenH(x, z) + 0.01, z);
    }
    pg.computeVertexNormals();
    const sc = document.createElement('canvas'); // mown stripes
    sc.width = 256;
    sc.height = 8;
    const sx = sc.getContext('2d');
    for (let i = 0; i < 8; i++) {
      sx.fillStyle = i % 2 ? '#5c9036' : '#6aa040';
      sx.fillRect(i * 32, 0, 32, 8);
    }
    const st = new THREE.CanvasTexture(sc);
    st.colorSpace = THREE.SRGBColorSpace;
    st.wrapS = st.wrapT = THREE.RepeatWrapping;
    pg.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({length: pp.count}, (_, i) => [pp.getX(i) / 16, pp.getZ(i) / 16]).flat(), 2));
    const pm = new THREE.MeshStandardMaterial({map: st, roughness: 0.85});
    scene.add(new THREE.Mesh(pg, pm));
    // the cup: a white liner and the dark inside
    const cupY = greenH(CUP.x, CUP.z) + 0.012;
    const liner = new THREE.Mesh(new THREE.RingGeometry(0.054, 0.062, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#e8e4d8'}));
    liner.position.set(CUP.x, cupY, CUP.z);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.055, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#0a0a08'}));
    hole.position.set(CUP.x, cupY - 0.001, CUP.z);
    scene.add(liner, hole);
    // the flagstick and a pale flag lifting in the evening air
    flag = new THREE.Group();
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.3, 8).translate(0, 1.15, 0), new THREE.MeshStandardMaterial({color: '#f0ece0', roughness: 0.6}));
    const fg = new THREE.PlaneGeometry(0.6, 0.38, 12, 4).translate(0.3, 2.08, 0);
    const cloth = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({color: '#e8c25a', roughness: 0.9, side: THREE.DoubleSide}));
    cloth.userData.base = fg.attributes.position.array.slice();
    flag.add(stick, cloth);
    flag.position.set(CUP.x, cupY, CUP.z);
    flag.userData.cloth = cloth;
    scene.add(flag);
    // the balls, waiting in a row at the same spot
    const bg = new THREE.SphereGeometry(0.026, 20, 14); // a touch large, to read on screen
    for (let i = 0; i < NB; i++) {
      const b = new THREE.Mesh(bg, ballM);
      scene.add(b);
      balls.push(b);
    }
  } else {
    // the field, its lines, the goalposts at the far end, the floodlights
    const fm = new THREE.MeshStandardMaterial({map: lineTex(), roughness: 1});
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(120, 54).rotateX(-Math.PI / 2), fm);
    scene.add(pitch);
    const postM = new THREE.MeshStandardMaterial({color: '#e8c840', roughness: 0.5, emissive: '#3a3010'});
    for (const sx of [-1, 1]) {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.05, 10).translate(0, 1.52, 0), postM);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 5.64, 10).rotateX(Math.PI / 2), postM);
      bar.position.y = 3.05;
      const up = new THREE.CylinderGeometry(0.06, 0.06, 9, 10).translate(0, 4.5 + 3.05, 0);
      const u1 = new THREE.Mesh(up, postM), u2 = new THREE.Mesh(up, postM);
      u1.position.z = -2.82;
      u2.position.z = 2.82;
      g.add(base, bar, u1, u2);
      g.position.x = sx * 60;
      scene.add(g);
    }
    // stands: dark stepped banks along one side, empty
    for (let k = 0; k < 8; k++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(110, 0.8, 1.6), new THREE.MeshStandardMaterial({color: '#2a2c34', roughness: 1}));
      st.position.set(0, 0.4 + k * 0.8, -33 - k * 1.6);
      scene.add(st);
    }
    // floodlight towers: a pole, a bank of lamps, a halo
    for (const [x, z] of [[-45, -36], [0, -38], [45, -36], [-45, 34], [45, 34]]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 30, 8).translate(0, 15, 0), new THREE.MeshStandardMaterial({color: '#3a3c44', roughness: 0.8}));
      pole.position.set(x, 0, z);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(6, 2.4, 0.4), new THREE.MeshBasicMaterial({color: '#fff6e0'}));
      bank.position.set(x, 30, z);
      bank.lookAt(0, 0, 0);
      const h = glow('#fff2d0', 22, 0.55);
      h.position.set(x, 30, z);
      scene.add(pole, bank, h);
    }
    const flood = new THREE.DirectionalLight('#fff0d8', 1.6);
    flood.position.set(-20, 40, -30);
    scene.add(flood);
    const flood2 = new THREE.DirectionalLight('#fff0d8', 0.9);
    flood2.position.set(30, 40, 30);
    scene.add(flood2);
    // the ball on its tee at the 35, pointing at the posts
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), new THREE.MeshStandardMaterial({color: '#6a3a22', roughness: 0.6}));
    ball.scale.set(1, 1.7, 1);
    ball.rotation.z = -0.25;
    ball.position.set(-10, 0.42, 0);
    const lace = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.06), new THREE.MeshStandardMaterial({color: '#f0eee6'}));
    lace.position.set(-10.04, 0.46, 0.165);
    lace.rotation.z = -0.25;
    const tee = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.14, 12), new THREE.MeshStandardMaterial({color: '#d8a030', roughness: 0.7}));
    tee.position.set(-10, 0.07, 0);
    scene.add(ball, lace, tee);
  }
  const dust = motes(field ? 200 : 120, field ? [-40, 2, -30, 80, 20, 60] : [-12, 0.3, -8, 24, 3, 14], {size: field ? 0.08 : 0.025, color: field ? '#fff4dc' : '#ffe6b0', opacity: field ? 0.35 : 0.5});
  scene.add(dust);

  // ball i starts rolling at i*CYCLE (+1 s), rolls 4.2 s, decelerating, then drops
  const ballAt = (i, t) => {
    const tt = ((t % (NB * CYCLE)) + NB * CYCLE) % (NB * CYCLE);
    const t0 = i * CYCLE + 1;
    const wait = P0.clone().add(new THREE.Vector3(-0.25 + (i % 2) * 0.04, 0, -0.3 - i * 0.075)); // the row, off to the side
    wait.y = greenH(wait.x, wait.z);
    if (tt < t0 - 0.8) return {p: wait, vis: true, roll: 0};
    if (tt < t0) { // set down on the spot
      const k = (tt - (t0 - 0.8)) / 0.8;
      const p = wait.clone().lerp(P0, k * k * (3 - 2 * k));
      p.y = greenH(p.x, p.z);
      return {p, vis: true, roll: 0};
    }
    const k = Math.min(1, (tt - t0) / 4.2);
    const e = 1 - (1 - k) ** 2.2;
    if (k < 1) return {p: linePt(e), vis: true, roll: e * 260};
    return {p: CUP, vis: false, roll: 0};
  };

  const shots = field ? {
    // low on the grass behind the ball on its tee, the posts far off under the lights
    tee: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-13.5, 0.6, 1.2], [-12.8, 0.55, 0.8]], look: [[40, 4.5, 0], [45, 5, 0]], fov: [38, 34], drift: 0.02});
      return {exp: 1.0};
    },
    // looking up at a bank of floodlights against the dusk
    lights: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-30, 1.8, -20], [-28, 1.8, -21]], look: [[-45, 28, -36], [-44, 29, -36]], fov: [40, 36], drift: 0.02});
      return {exp: 1.0};
    },
    // high over the empty field
    wide: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-78, 16, 6], [-72, 15, 10]], look: [[10, 0, 0], [14, 0, 0]], fov: [46, 42], drift: 0.1});
      return {exp: 1.0};
    },
  } : {
    // low behind the spot, along the line: ball after ball rolls away to the cup
    putt: (u, d, cam) => {
      rig(cam, u, d, {pos: [[P0.x - 1.1, greenH(P0.x, P0.z) + 0.3, P0.z + 0.75], [P0.x - 0.95, greenH(P0.x, P0.z) + 0.28, P0.z + 0.65]], look: [[CUP.x, greenH(CUP.x, CUP.z) + 0.5, CUP.z], [CUP.x, greenH(CUP.x, CUP.z) + 0.45, CUP.z]], fov: [30, 28], drift: 0.01});
      return {exp: 1.0};
    },
    // on the grass at the cup, the balls arriving and dropping in
    cup: (u, d, cam) => {
      rig(cam, u, d, {pos: [[CUP.x + 1.1, greenH(CUP.x, CUP.z) + 0.2, CUP.z - 0.9], [CUP.x + 0.95, greenH(CUP.x, CUP.z) + 0.18, CUP.z - 0.75]], look: [[CUP.x - 1.2, greenH(CUP.x, CUP.z) - 0.05, CUP.z + 1.2], [CUP.x - 1.2, greenH(CUP.x, CUP.z) - 0.05, CUP.z + 1.1]], fov: [34, 32], drift: 0.004});
      return {exp: 1.0};
    },
    // above the green at sunset, the whole line from spot to flag
    wide: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-4, 3.4, 8], [-3, 3.1, 7.6]], look: [[1, 0.3, 0.5], [1.4, 0.3, 0.3]], fov: [40, 38], drift: 0.04});
      return {exp: 1.0};
    },
  };

  return {
    scene,
    shots,
    update(t, cam) {
      sky.update(t, cam);
      dust.userData.update(t);
      if (flag) {
        const c = flag.userData.cloth, a = c.geometry.attributes.position, b = c.userData.base;
        for (let i = 0; i < a.count; i++) {
          const x = b[i * 3];
          a.setZ(i, b[i * 3 + 2] + Math.sin(x * 7 - t * 3.2) * 0.05 * x);
        }
        a.needsUpdate = true;
      }
      balls.forEach((m, i) => {
        const {p, vis, roll} = ballAt(i, t);
        m.visible = vis;
        m.position.set(p.x, p.y + 0.026, p.z);
        m.rotation.set(0, 0, -roll);
      });
    },
  };
}
