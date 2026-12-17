import * as THREE from 'three';
import {makeSky, rig} from '../../oak-film/lib.js';
import {groundMat, lights, motes} from '../../oak-film/sets/common.js';
import {starfield} from './stars.js';
import {glow} from './glow.js';
import {oilLamp} from './study.js';

// An old lane of mud-brick houses with palm-trunk beams, in two lights, and
// nobody in it. Night: a door ajar on a lit room, and at the threshold a clay
// ewer beside a basin of water, a last drop falling from the spout ("I ran to
// get water for wudu"). Noon: the same lane under a hard sun, a strip of shade
// along one wall, and in it a pair of sandals set neatly side by side where a
// visitor sat down to wait rather than knock ("I was afraid you might be sleeping").

function plaster(base, seed, lines = false) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const x = cv.getContext('2d');
  x.fillStyle = base;
  x.fillRect(0, 0, 256, 256);
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 3000; i++) {
    x.fillStyle = r() > 0.5 ? 'rgba(255,240,210,0.06)' : 'rgba(70,45,25,0.08)';
    x.fillRect(r() * 256, r() * 256, 1 + r() * 5, 1 + r() * 4);
  }
  if (lines) {
    // faint courses of mud brick under the render
    x.strokeStyle = 'rgba(80,55,30,0.12)';
    for (let y = 0; y < 256; y += 16) {
      x.beginPath();
      x.moveTo(0, y + r() * 2);
      x.lineTo(256, y + r() * 2);
      x.stroke();
      for (let k = (y / 16) % 2 ? 0 : 20; k < 256; k += 40) {
        x.beginPath();
        x.moveTo(k, y);
        x.lineTo(k, y + 16);
        x.stroke();
      }
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function planks() {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 256;
  const x = cv.getContext('2d');
  for (let i = 0; i < 4; i++) {
    x.fillStyle = ['#5a3a22', '#634026', '#56361f', '#5e3d24'][i];
    x.fillRect(i * 32, 0, 32, 256);
    x.fillStyle = 'rgba(20,10,5,0.6)';
    x.fillRect(i * 32, 0, 2, 256);
    x.strokeStyle = 'rgba(30,18,8,0.25)';
    for (let k = 0; k < 6; k++) {
      x.beginPath();
      x.moveTo(i * 32 + 4 + k * 5, 0);
      x.bezierCurveTo(i * 32 + 8 + k * 4, 90, i * 32 + k * 5, 170, i * 32 + 5 + k * 5, 256);
      x.stroke();
    }
  }
  x.fillStyle = '#2a1a10';
  for (const y of [40, 216]) x.fillRect(0, y, 128, 10);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A clay ewer (ibriq): a lathe body, a long spout, a loop handle. Spout tip returned. */
function ewer() {
  const g = new THREE.Group();
  const clay = new THREE.MeshStandardMaterial({color: '#a5603a', roughness: 0.75});
  const pts = [[0, 0], [0.07, 0], [0.085, 0.02], [0.12, 0.09], [0.13, 0.15], [0.11, 0.22], [0.055, 0.27], [0.045, 0.33], [0.06, 0.36], [0.055, 0.365]].map(([a, b]) => new THREE.Vector2(a, b));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), clay);
  const spoutC = new THREE.CatmullRomCurve3([new THREE.Vector3(0.1, 0.12, 0), new THREE.Vector3(0.18, 0.2, 0), new THREE.Vector3(0.24, 0.3, 0), new THREE.Vector3(0.28, 0.33, 0)]);
  const spout = new THREE.Mesh(new THREE.TubeGeometry(spoutC, 12, 0.014, 8, false), clay);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 6, 16, Math.PI * 1.1), clay);
  handle.rotation.z = Math.PI * 0.45;
  handle.position.set(-0.12, 0.24, 0);
  g.add(body, spout, handle);
  g.userData.tip = new THREE.Vector3(0.285, 0.33, 0);
  return g;
}

export default function lane({mode = 'night'} = {}) {
  const night = mode === 'night';
  const scene = new THREE.Scene();
  const SUNV = night ? [0.3, 0.6, -0.5] : [0.35, 0.92, 0.2];
  const sky = night
    ? makeSky({top: '#040814', horizon: '#18203a', sun: [0.4, -0.3, -1], sunColor: '#000', glow: 0, clouds: 0, stars: 0.5, ground: '#0a0c12'})
    : makeSky({top: '#4a7ab8', horizon: '#e8dcc0', sun: SUNV, sunColor: '#fffaf0', sunSize: 0.9993, glow: 0.4, clouds: 0.05, cloudColor: '#ffffff'});
  scene.add(sky.mesh);
  if (night) scene.add(starfield(3000, {band: 0.4}));
  const FOG = night ? '#0c1020' : '#e8dcc4';
  scene.fog = new THREE.FogExp2(FOG, night ? 0.025 : 0.012);
  const earth = groundMat({c1: '#a07850', c2: '#c09a6a', c3: '#8a6a48', scale: 0.6, fog: FOG, fogD: night ? 0.025 : 0.012});
  earth.uniforms.uSun.value.set(...SUNV).normalize();
  earth.uniforms.uSunC.value.set(night ? '#4a5a8a' : '#fff0d8');
  earth.uniforms.uAmb.value.set(night ? '#1a1e30' : '#9a8a7a');
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(300, 300).rotateX(-Math.PI / 2), earth));

  // two rows of houses facing each other across a lane running along z
  const wallTex = plaster('#c2a27a', 3, true);
  const beamM = new THREE.MeshStandardMaterial({color: '#5a4630', roughness: 1});
  const darkM = new THREE.MeshStandardMaterial({color: '#1a120c', roughness: 1});
  const doorTex = planks();
  const HW = 2.1; // half the lane's width
  let s = 41;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const doors = [];
  for (const side of [-1, 1]) {
    let z = 22;
    while (z > -60) {
      const len = 5 + r() * 4, h = 3.2 + r() * 2.2, dep = 6;
      const m = new THREE.MeshStandardMaterial({map: wallTex.clone(), roughness: 1, color: new THREE.Color('#ffffff').lerp(new THREE.Color('#d8c0a0'), r())});
      m.map.repeat.set(len / 3, h / 3);
      m.map.needsUpdate = true;
      const b = new THREE.Mesh(new THREE.BoxGeometry(dep, h, len), m);
      b.position.set(side * (HW + dep / 2), h / 2, z - len / 2);
      scene.add(b);
      // parapet lip and the palm-trunk beam ends poking out under the roof
      const lip = new THREE.Mesh(new THREE.BoxGeometry(dep + 0.1, 0.18, len + 0.1), m);
      lip.position.set(b.position.x, h + 0.09, b.position.z);
      scene.add(lip);
      for (let k = 0.5; k < len; k += 0.7) {
        const bm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.5, 7).rotateZ(Math.PI / 2), beamM);
        bm.position.set(side * (HW + 0.15), h - 0.35, z - k);
        scene.add(bm);
      }
      // a small high window
      if (r() > 0.4) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.4), darkM);
        w.position.set(side * HW, h - 1.2, z - len * (0.3 + r() * 0.4));
        scene.add(w);
      }
      // a door
      const dz = z - len * (0.4 + r() * 0.2);
      const door = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.0), new THREE.MeshStandardMaterial({map: doorTex, roughness: 0.9}));
      door.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      door.position.set(side * (HW - 0.01), 1.0, dz);
      scene.add(door);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 1.3), beamM);
      lintel.position.set(side * HW, 2.07, dz);
      scene.add(lintel);
      doors.push([side, dz, door]);
      z -= len + 0.02;
    }
  }

  // the hero door: on the left (-x), near the camera, standing ajar on a lit room
  const [hs, hz, hdoor] = doors.find(([sd, dz]) => sd < 0 && dz < 14 && dz > 4) || doors[0];
  const DX = hs * HW;
  hdoor.visible = false;
  const leaf = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.0).translate(0.5, 0, 0), new THREE.MeshStandardMaterial({map: doorTex, roughness: 0.9, side: THREE.DoubleSide}));
  leaf.position.set(DX + 0.02, 1.0, hz + 0.5);
  leaf.rotation.y = Math.PI / 2;
  leaf.visible = !night; // shut at noon; at night it stands open (painted in the opening)
  scene.add(leaf);
  // the doorway: a painted opening on the wall face. Night: lamplight inside and
  // the edge of the leaf swung in; noon: the shut door (the leaf mesh) covers it
  const ocv = document.createElement('canvas');
  ocv.width = 128;
  ocv.height = 256;
  const ox = ocv.getContext('2d');
  const og = ox.createRadialGradient(70, 230, 4, 70, 200, 220);
  og.addColorStop(0, '#ffd890');
  og.addColorStop(0.35, '#c87a3a');
  og.addColorStop(1, '#2a160c');
  ox.fillStyle = og;
  ox.fillRect(0, 0, 128, 256);
  ox.fillStyle = 'rgba(40,22,12,0.95)';
  ox.fillRect(0, 0, 22, 256); // the leaf, swung in, seen edge-on
  ox.fillStyle = 'rgba(90,60,40,0.5)';
  ox.fillRect(22, 0, 3, 256);
  const otex = new THREE.CanvasTexture(ocv);
  otex.colorSpace = THREE.SRGBColorSpace;
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.0), new THREE.MeshBasicMaterial({map: otex, fog: false}));
  inside.rotation.y = Math.PI / 2;
  inside.position.set(DX + 0.006, 1.0, hz);
  inside.visible = night;
  scene.add(inside);
  // a sill of light spilling out onto the lane
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#ffb060', transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending}));
  spill.position.set(DX + 1.1, 0.01, hz);
  spill.visible = night;
  scene.add(spill);
  const roomL = new THREE.PointLight('#ffb062', night ? 5 : 0, 7, 2);
  roomL.position.set(DX + 0.4, 1.4, hz);
  scene.add(roomL);
  const lamp = oilLamp();
  lamp.position.set(DX + 0.25, 0.12, hz + 0.75);
  lamp.visible = night;
  scene.add(lamp);

  // at the threshold: the ewer beside a basin, a drop falling from the spout
  const ew = ewer();
  ew.position.set(DX + 0.55, 0, hz - 0.62);
  ew.rotation.y = -Math.PI / 2 + 0.25;
  scene.add(ew);
  const basin = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.08, 0], [0.16, 0.03], [0.2, 0.09], [0.21, 0.1]].map(([a, b]) => new THREE.Vector2(a, b)), 28), new THREE.MeshStandardMaterial({color: '#8a6a4a', metalness: 0.5, roughness: 0.4, side: THREE.DoubleSide}));
  ew.updateMatrixWorld();
  const tip = ew.userData.tip.clone().applyMatrix4(ew.matrixWorld);
  basin.position.set(tip.x, 0, tip.z);
  scene.add(basin);
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.19, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: '#1a2228', roughness: 0.08, metalness: 0.5}));
  const rings = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#ffc890', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending}));
    m.position.set(tip.x, 0.077, tip.z);
    scene.add(m);
    return m;
  });
  water.position.set(tip.x, 0.075, tip.z);
  scene.add(water);
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6).scale(1, 1.6, 1), new THREE.MeshStandardMaterial({color: '#e8f0ff', roughness: 0.05, metalness: 0.2, emissive: '#ffb870', emissiveIntensity: 0.4}));
  scene.add(drop);
  ew.visible = basin.visible = water.visible = drop.visible = night;
  for (const m of rings) m.visible = night;

  // noon: the shade along the right-hand wall, and in it the visitor's sandals
  const SX = HW - 0.45, SZ = hz - 3.0;
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#3a2a3a', transparent: true, opacity: 0.5, depthWrite: false}));
  shade.position.set(HW - 0.55, 0.012, -6);
  shade.visible = !night;
  scene.add(shade);
  const sandals = new THREE.Group();
  const soleM = new THREE.MeshStandardMaterial({color: '#6a4a2e', roughness: 0.85});
  const strapM = new THREE.MeshStandardMaterial({color: '#4a2e1a', roughness: 0.8});
  for (const sx of [-0.07, 0.07]) {
    const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.015, 16), soleM);
    sole.scale.set(1, 1, 2.6);
    sole.position.set(sx, 0.008, 0);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 6, 14, Math.PI), strapM);
    strap.rotation.y = Math.PI / 2;
    strap.position.set(sx, 0.012, -0.02);
    sandals.add(sole, strap);
  }
  sandals.position.set(SX - 0.05, 0, SZ);
  sandals.rotation.y = Math.PI / 2; // toes toward the wall, set down neatly
  sandals.visible = !night;
  scene.add(sandals);
  // a folded cloak on the ground beside them, and the dust where someone sat
  const cloak = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10), new THREE.MeshStandardMaterial({color: '#7a6a52', roughness: 1}));
  cloak.scale.set(0.22, 0.07, 0.14);
  cloak.position.set(SX + 0.05, 0.03, SZ + 0.5);
  cloak.rotation.y = 0.1;
  cloak.visible = !night;
  scene.add(cloak);
  const heat = motes(night ? 0 : 160, [-HW, 0.2, -30, HW * 2, 3, 40], {size: 0.03, color: '#fff6e0', opacity: 0.4});
  scene.add(heat);

  const L = lights(scene, night
    ? {sky: '#2a3a6a', ground: '#0a0a12', hemi: 0.4, sun: '#7a8ac0', sunI: 0.45, dir: [30, 60, -40]}
    : {sky: '#b8d0f0', ground: '#c0a078', hemi: 1.0, sun: '#fff4e0', sunI: 2.8, dir: [SUNV[0] * 100, SUNV[1] * 100, SUNV[2] * 100]});
  void L;
  const glowD = glow('#ffb060', 3.5, 0.35);
  glowD.position.set(DX + 0.2, 1.2, hz);
  glowD.visible = night;
  scene.add(glowD);

  const shots = {
    // night: down the dark lane toward the one door standing open on lamplight
    lane: (u, d, cam) => {
      rig(cam, u, d, {pos: [[0.4, 1.7, hz + 14], [0.2, 1.6, hz + 9]], look: [[DX + 0.3, 1.0, hz], [DX + 0.3, 0.9, hz - 1]], fov: [40, 36], drift: 0.04});
      return {exp: 1.0};
    },
    // night: the threshold, the ewer, the basin, a drop falling into it
    ewer: (u, d, cam) => {
      rig(cam, u, d, {pos: [[tip.x + 0.9, 0.45, tip.z + 0.55], [tip.x + 0.7, 0.38, tip.z + 0.4]], look: [[tip.x - 0.05, 0.12, tip.z - 0.02], [tip.x - 0.05, 0.12, tip.z]], fov: [34, 30], drift: 0.01});
      return {exp: 1.0};
    },
    // night: up from the threshold to the open door and the stars over the roofs
    door: (u, d, cam) => {
      rig(cam, u, d, {pos: [[HW - 0.3, 0.9, hz + 2.5], [HW - 0.5, 1.2, hz + 1.8]], look: [[DX, 1.2, hz], [DX, 2.4, hz - 1.0]], fov: [42, 40], drift: 0.02});
      return {exp: 1.0};
    },
    // noon: the white glare of the lane, the one strip of shade
    noon: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-0.6, 1.6, hz + 12], [-0.4, 1.5, hz + 8]], look: [[HW - 0.4, 0.6, SZ - 4], [HW - 0.4, 0.5, SZ - 5]], fov: [42, 38], drift: 0.03});
      return {exp: 1.0};
    },
    // noon: low in the shade by the wall: the sandals set side by side, the closed door
    sandals: (u, d, cam) => {
      rig(cam, u, d, {pos: [[SX - 0.5, 0.35, SZ + 1.6], [SX - 0.4, 0.32, SZ + 1.3]], look: [[SX, 0.05, SZ], [SX - 0.2, 0.15, SZ - 0.4]], fov: [36, 34], drift: 0.01});
      return {exp: 1.0};
    },
    // noon: from the shade across to the shut door of the house
    wait: (u, d, cam) => {
      rig(cam, u, d, {pos: [[SX - 0.1, 0.9, SZ + 0.6], [SX - 0.15, 0.95, SZ + 0.9]], look: [[DX, 1.1, hz], [DX, 1.2, hz + 0.3]], fov: [38, 36], drift: 0.01});
      return {exp: 1.0};
    },
  };
  return {
    scene,
    shots,
    update(t, cam) {
      sky.update(t, cam);
      lamp.userData.update(t, cam);
      heat.userData.update(t);
      // rings spread from the landing point (t % 3.2 = 0) and fade at the rim
      const rk = (t % 3.2) / 3.2;
      rings.forEach((m, i) => {
        const rr = Math.max(0.001, rk * 0.26 - i * 0.03);
        m.scale.setScalar(rr);
        m.material.opacity = rr < 0.18 ? 0.55 * (1 - rk) : 0;
      });
      // the drop gathers at the spout tip, falls, and the ripple starts as it lands
      const k = (t % 3.2) / 3.2;
      const fall = Math.max(0, (k - 0.82) / 0.18);
      drop.position.set(tip.x, tip.y - 0.004 - fall * fall * (tip.y - 0.08), tip.z);
      drop.scale.setScalar(Math.min(1, k * 1.4));
    },
  };
}
