import * as THREE from 'three';
import {makeSky, rig} from '../../oak-film/lib.js';
import {groundMat, lights, motes} from '../../oak-film/sets/common.js';

// "In it are fruits, and palm trees with sheathed clusters": an oasis of date
// palms in late-afternoon light, heavy clusters of dates under the fronds, a
// still pool between the trunks.

function frondTex() {
  // a pinnate frond: a midrib with many narrow leaflets, on transparent ground
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 512;
  const x = cv.getContext('2d');
  x.strokeStyle = '#d8e0b0';
  x.lineWidth = 3;
  x.beginPath();
  x.moveTo(32, 0);
  x.lineTo(32, 512);
  x.stroke();
  for (let i = 0; i < 80; i++) {
    const y = 6 + i * 6.3;
    const len = 30 * Math.sin(Math.min(1, (512 - y) / 512) * Math.PI * 0.9 + 0.15);
    const g = 140 + ((i * 37) % 60);
    x.strokeStyle = `rgb(${g - 40},${g + 20},${g - 70})`;
    x.lineWidth = 2.2;
    for (const sgn of [-1, 1]) {
      x.beginPath();
      x.moveTo(32, y);
      x.quadraticCurveTo(32 + sgn * len * 0.5, y + 4, 32 + sgn * len, y + 14);
      x.stroke();
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default function palms() {
  const scene = new THREE.Scene();
  const SUNV = [0.6, 0.22, -0.75];
  const sky = makeSky({top: '#5a86b8', horizon: '#f0d6a4', sun: SUNV, sunColor: '#fff0c8', glow: 0.5, clouds: 0.25, cloudColor: '#f6e8d0'});
  scene.add(sky.mesh);
  scene.fog = new THREE.FogExp2('#e6cfa0', 0.006);
  const sand = groundMat({c1: '#b8915a', c2: '#d2ad74', c3: '#8a8a4a', scale: 0.6, fog: '#e6cfa0', fogD: 0.006});
  sand.uniforms.uSun.value.set(...SUNV).normalize();
  sand.uniforms.uSunC.value.set('#ffe2b0');
  sand.uniforms.uAmb.value.set('#8a7a6a');
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200).rotateX(-Math.PI / 2), sand);
  scene.add(ground);

  // the pool: a still sheet reflecting the sky
  const pool = new THREE.Mesh(new THREE.CircleGeometry(6, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: '#4a7a8a', roughness: 0.08, metalness: 0.6, emissive: '#2a5060', emissiveIntensity: 0.4}));
  pool.scale.set(1.6, 1, 1);
  pool.position.set(2, 0.03, -4);
  scene.add(pool);

  let s = 31;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const trunkM = new THREE.MeshStandardMaterial({color: '#7a5a3a', roughness: 1});
  const fM = new THREE.MeshStandardMaterial({map: frondTex(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9, color: '#8aa050'});
  const dateG = new THREE.SphereGeometry(0.05, 8, 6).scale(1, 1.5, 1);
  const dateM = new THREE.MeshStandardMaterial({color: '#b5501e', roughness: 0.45});
  const dates = [];
  const palmsG = new THREE.Group();
  const P = [];
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2, d = 6 + r() * 40;
    P.push([2 + Math.cos(a) * d * 1.3, -4 + Math.sin(a) * d, 7 + r() * 6, r()]);
  }
  P.push([-4.5, 2, 8.5, 0.3]); // the hero palm, near the camera paths
  for (const [px, pz, h, ph] of P) {
    const p = new THREE.Group();
    p.position.set(px, 0, pz);
    // trunk: a gently curved, ringed column
    const lean = (ph - 0.5) * 0.5;
    const path = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(lean * 0.4, h * 0.5, 0), new THREE.Vector3(lean, h, lean * 0.3)]);
    const tg = new THREE.TubeGeometry(path, 24, 0.24, 8, false);
    const tp = tg.attributes.position;
    for (let k = 0; k < tp.count; k++) {
      const y = tp.getY(k);
      const c = path.getPointAt(Math.min(1, Math.max(0, y / h)));
      const ring = 1 + 0.08 * Math.abs(Math.sin(y * 7));
      const taper = 1.15 - 0.35 * Math.max(0, y / h);
      tp.setX(k, c.x + (tp.getX(k) - c.x) * ring * taper);
      tp.setZ(k, c.z + (tp.getZ(k) - c.z) * ring * taper);
    }
    tg.computeVertexNormals();
    p.add(new THREE.Mesh(tg, trunkM));
    const top = path.getPointAt(1);
    // crown: arching fronds
    const NF = 16;
    for (let f = 0; f < NF; f++) {
      const len = 3.4 + r() * 1.2;
      const g = new THREE.PlaneGeometry(0.9, len, 1, 10);
      g.translate(0, len / 2, 0);
      const gp = g.attributes.position;
      const droop = 0.5 + (f % 3) * 0.35;
      for (let k = 0; k < gp.count; k++) {
        const y = gp.getY(k) / len;
        gp.setZ(k, -droop * len * y * y * 0.6);
        gp.setX(k, gp.getX(k) * (1 - y * 0.6));
      }
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, fM);
      m.position.copy(top);
      m.rotation.order = 'YXZ';
      m.rotation.y = (f / NF) * Math.PI * 2 + ph;
      m.rotation.x = -0.35 - (f % 2) * 0.35 - 0.6;
      p.add(m);
    }
    // date clusters hanging under the crown
    for (let c = 0; c < 4; c++) {
      const ang = c * 1.6 + ph * 5;
      const base = top.clone().add(new THREE.Vector3(Math.cos(ang) * 0.35, -0.3, Math.sin(ang) * 0.35));
      for (let k = 0; k < 70; k++) {
        const sp = k / 70;
        dates.push([px + base.x + Math.cos(ang) * (0.1 + sp * 0.25) + (r() - 0.5) * 0.25, base.y - sp * 0.9 + (r() - 0.5) * 0.15, pz + base.z + Math.sin(ang) * (0.1 + sp * 0.25) + (r() - 0.5) * 0.25, r()]);
      }
    }
    palmsG.add(p);
  }
  scene.add(palmsG);
  const dm = new THREE.InstancedMesh(dateG, dateM, dates.length);
  const o = new THREE.Object3D();
  const col = new THREE.Color();
  dates.forEach(([x, y, z, k], i) => {
    o.position.set(x, y, z);
    o.rotation.set(k * 3, k * 7, 0);
    o.updateMatrix();
    dm.setMatrixAt(i, o.matrix);
    dm.setColorAt(i, col.set('#b5501e').lerp(new THREE.Color('#e0a030'), k * 0.6));
  });
  scene.add(dm);

  const dust = motes(260, [-14, 0.2, -20, 30, 8, 30], {size: 0.05, color: '#fff0c8', opacity: 0.5});
  scene.add(dust);
  lights(scene, {sky: '#b8d0f0', ground: '#a0804a', hemi: 0.9, sun: '#ffe2b0', sunI: 2.6, dir: [SUNV[0] * 100, SUNV[1] * 100, SUNV[2] * 100]});
  const hero = P[P.length - 1];

  const shots = {
    // a slow glide between the trunks toward the pool, the sun low through the fronds
    grove: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-12, 1.8, 18], [-6, 2.0, 10]], look: [[2, 2.5, -4], [4, 2.8, -8]], fov: [40, 36], drift: 0.08});
      return {exp: 1.0};
    },
    // under the hero palm looking up: the clusters of dates against the backlit fronds
    dates: (u, d, cam) => {
      rig(cam, u, d, {pos: [[hero[0] + 2.6, 4.2, hero[1] + 3.2], [hero[0] + 1.8, 4.8, hero[1] + 2.4]], look: [[hero[0] + 0.2, 7.6, hero[1]], [hero[0] + 0.2, 7.9, hero[1]]], fov: [40, 34], drift: 0.03});
      return {exp: 1.05};
    },
    // high and wide: the oasis in the desert, a slow drift
    oasis: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-30, 14, 34], [-20, 12, 38]], look: [[2, 2, -4], [4, 3, -6]], fov: [42, 38], drift: 0.2});
      return {exp: 1.0};
    },
  };
  return {
    scene,
    shots,
    update(t, cam) {
      sky.update(t, cam);
      dust.userData.update(t);
    },
  };
}
