import * as THREE from 'three';
import {fbm, makeSky, rig} from '../../oak-film/lib.js';
import {groundMat, lights, motes} from '../../oak-film/sets/common.js';
import {worshipper} from './masjid.js';
import {glow} from './glow.js';

// "Imam Ghazali was going in a caravan and they got waylaid ... he had his saddle
// bags. 'What is in this?' 'My books.'" A caravan crossing a ridge at sunset,
// seen only from far away; the same camels halted at dusk, one saddlebag open
// with bound books in it; and a scholar alone by a small fire, from behind,
// committing the pages to memory. No robbers, no swords: the point is the books.

const H = (x, z) => 12 * Math.exp(-(((z + 70) / 22) ** 2)) + (fbm(x * 0.01, z * 0.01) - 0.5) * 3 + (fbm(x * 0.002 + 4, z * 0.003) - 0.5) * 6;

function leather(base) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const x = cv.getContext('2d');
  x.fillStyle = base;
  x.fillRect(0, 0, 128, 128);
  let s = 5;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 900; i++) {
    x.fillStyle = r() > 0.5 ? 'rgba(255,230,190,0.06)' : 'rgba(30,15,5,0.1)';
    x.fillRect(r() * 128, r() * 128, 1 + r() * 3, 1 + r() * 2);
  }
  x.strokeStyle = 'rgba(240,210,150,0.5)';
  x.setLineDash([3, 3]);
  x.strokeRect(6, 6, 116, 116);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A dromedary from primitives, facing +x, with a walk cycle. */
function camel({coat = '#a8794a', bags = true, books = false} = {}) {
  const g = new THREE.Group();
  const M = new THREE.MeshStandardMaterial({color: coat, roughness: 1});
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), M);
  body.scale.set(1.05, 0.5, 0.42);
  body.position.y = 1.95;
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 10), M);
  hump.scale.set(1.05, 0.75, 0.75);
  hump.position.set(-0.05, 2.35, 0);
  const neckC = new THREE.CatmullRomCurve3([new THREE.Vector3(0.85, 2.05, 0), new THREE.Vector3(1.3, 1.95, 0), new THREE.Vector3(1.55, 2.4, 0), new THREE.Vector3(1.6, 2.75, 0)]);
  const neck = new THREE.Mesh(new THREE.TubeGeometry(neckC, 16, 0.14, 8, false), M);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), M);
  head.scale.set(1.7, 0.75, 0.75);
  head.position.set(1.78, 2.78, 0);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.6, 6), M);
  tail.position.set(-1.05, 1.75, 0);
  tail.rotation.z = -0.3;
  g.add(body, hump, neck, head, tail);
  const legs = [];
  for (const [x, z] of [[0.62, 0.22], [0.62, -0.22], [-0.62, 0.22], [-0.62, -0.22]]) {
    const p = new THREE.Group();
    p.position.set(x, 1.8, z);
    const up = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.9, 8).translate(0, -0.45, 0), M);
    const lo = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.9, 8).translate(0, -0.45, 0), M);
    lo.position.y = -0.9;
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6).scale(1.3, 0.4, 1), M);
    pad.position.y = -0.9;
    lo.add(pad);
    p.add(up);
    up.add(lo);
    g.add(p);
    legs.push([p, lo]);
  }
  // saddle blanket over the hump
  const blanket = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), new THREE.MeshStandardMaterial({color: '#7a2a22', roughness: 1}));
  blanket.scale.set(1.1, 0.85, 0.85);
  blanket.position.set(-0.05, 2.33, 0);
  g.add(blanket);
  const bagsG = [];
  if (bags) {
    const lm = new THREE.MeshStandardMaterial({map: leather('#6a4426'), roughness: 0.8});
    for (const sgn of [1, -1]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.55, 0.22), lm);
      b.position.set(-0.05, 1.95, sgn * 0.55);
      b.rotation.x = sgn * 0.12;
      g.add(b);
      bagsG.push(b);
    }
    if (books) {
      // the near bag (+z) stands open: its flap folded down, the books showing
      const b = bagsG[0];
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.3, 0.02), lm);
      flap.position.set(0, -0.05, 0.12);
      b.add(flap);
      const cols = ['#5a2a1e', '#2e3a4a', '#6a5030', '#3a2a22', '#4a3a1e', '#5e3424'];
      const pageM = new THREE.MeshStandardMaterial({color: '#e8dcc0', roughness: 0.9});
      for (let i = 0; i < 6; i++) {
        const w = 0.07 + (i % 3) * 0.015, h = 0.26 + ((i * 7) % 4) * 0.025;
        const bk = new THREE.Group();
        const cover = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.17), new THREE.MeshStandardMaterial({color: cols[i], roughness: 0.7}));
        const pages = new THREE.Mesh(new THREE.BoxGeometry(w * 1.004, h * 0.9, 0.15), pageM);
        pages.position.z = -0.012;
        const band = new THREE.Mesh(new THREE.BoxGeometry(w * 1.01, 0.012, 0.172), new THREE.MeshStandardMaterial({color: '#c8a050', metalness: 0.6, roughness: 0.4}));
        band.position.y = h * 0.3;
        const band2 = band.clone();
        band2.position.y = -h * 0.3;
        bk.add(band, band2);
        bk.add(cover, pages);
        bk.position.set(-0.24 + i * 0.09, 0.22 + h / 2 - 0.12, 0.0);
        bk.rotation.z = (i % 2 ? 1 : -1) * 0.05;
        b.add(bk);
      }
    }
  }
  g.userData.walk = (t, ph = 0) => {
    // a pace: legs on one side move together
    for (let i = 0; i < 4; i++) {
      const side = i % 2;
      const a = Math.sin(t * 3.4 + ph + side * Math.PI);
      legs[i][0].rotation.z = a * 0.32;
      legs[i][1].rotation.z = Math.max(0, -a) * 0.6 * (i < 2 ? -1 : 1);
    }
    neck.rotation.z = head.rotation.z = 0;
    g.position.y += Math.abs(Math.sin(t * 3.4 + ph)) * 0.04;
  };
  g.userData.stand = () => {
    for (const [p, lo] of legs) {
      p.rotation.z = 0;
      lo.rotation.z = 0;
    }
  };
  return g;
}

/** A rider sitting on the hump, seen far away. */
function rider(coat) {
  const p = worshipper({thobe: coat, pose: 'sit'});
  p.scale.setScalar(1.1);
  p.position.set(-0.05, 2.1, 0);
  p.rotation.y = Math.PI / 2; // face +x with the camel
  return p;
}

export default function caravan() {
  const scene = new THREE.Scene();
  const SUNV = [0.15, 0.06, -1];
  const FOG = '#e4ad7a', FD = 0.0024;
  const sky = makeSky({top: '#3e5a8a', horizon: '#f6b46e', sun: SUNV, sunColor: '#ffe0a0', sunSize: 0.9995, glow: 0.6, clouds: 0.2, cloudColor: '#e09a7a', ground: '#b07a4a'});
  scene.add(sky.mesh);
  scene.fog = new THREE.FogExp2(FOG, FD);
  const N = 220, S = 1400;
  const gg = new THREE.PlaneGeometry(S, S, N, N).rotateX(-Math.PI / 2);
  const gp = gg.attributes.position;
  for (let i = 0; i < gp.count; i++) gp.setY(i, H(gp.getX(i), gp.getZ(i)));
  gg.computeVertexNormals();
  const sand = groundMat({c1: '#b8834e', c2: '#dcac72', c3: '#9a6a3e', scale: 0.08, fog: FOG, fogD: FD});
  sand.uniforms.uSun.value.set(...SUNV).normalize();
  sand.uniforms.uSunC.value.set('#ffcf98');
  sand.uniforms.uAmb.value.set('#7a6070');
  const ground = new THREE.Mesh(gg, sand);
  scene.add(ground);
  const ray = new THREE.Raycaster(), dn = new THREE.Vector3(0, -1, 0), ov = new THREE.Vector3();
  const meshH = (x, z) => {
    ray.set(ov.set(x, 500, z), dn);
    const h = ray.intersectObject(ground)[0];
    return h ? h.point.y : H(x, z);
  };

  // the travelling caravan: seven camels in a line along the ridge, riders on most
  const RZ = -70;
  const line = [];
  for (let i = 0; i < 7; i++) {
    const c = camel({coat: ['#a8794a', '#9a6a3e', '#b88a58'][i % 3]});
    if (i % 3 !== 2) c.add(rider(['#efe8da', '#8a6a4a', '#c8b89a'][i % 3]));
    scene.add(c);
    line.push(c);
  }
  // the halted caravan near the camera, at dusk, one bag open
  const HX = 0, HZ = -14;
  const halt = [];
  for (let i = 0; i < 4; i++) {
    const c = camel({coat: ['#a8794a', '#9a6a3e', '#b88a58', '#a07048'][i], books: i === 0});
    c.userData.stand();
    const x = HX - i * 4.2, z = HZ - i * 1.4;
    c.position.set(x, meshH(x, z), z);
    c.rotation.y = 0.15;
    scene.add(c);
    halt.push(c);
  }
  const lantern = glow('#ffb560', 2.2, 0.55);
  const lp = halt[0].position;
  lantern.position.set(lp.x + 0.4, lp.y + 1.1, lp.z + 1.6);
  const lamp = new THREE.PointLight('#ffae5e', 6, 9, 2);
  lamp.position.copy(lantern.position);
  scene.add(lantern, lamp);

  // the scholar by his fire, a short way off: books on a cloth beside him
  const FXp = 14, FZp = -4;
  const fy = meshH(FXp, FZp);
  const scholar = worshipper({thobe: '#e8e0d0', pose: 'sit'});
  scholar.position.set(FXp, fy, FZp);
  scholar.rotation.y = Math.PI; // facing -z: we see his back
  scene.add(scholar);
  const fireG = new THREE.Group();
  fireG.position.set(FXp + 0.2, fy, FZp - 1.3);
  const logM = new THREE.MeshStandardMaterial({color: '#3a2618', roughness: 1});
  for (let i = 0; i < 4; i++) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.6, 6), logM);
    l.rotation.set(Math.PI / 2 - 0.35, i * 0.8, 0);
    l.position.y = 0.1;
    fireG.add(l);
  }
  const flames = [];
  for (let i = 0; i < 3; i++) {
    const f = glow(i ? '#ff8a3a' : '#ffd080', 1.1 - i * 0.2, 0.9);
    f.position.y = 0.25 + i * 0.12;
    fireG.add(f);
    flames.push(f);
  }
  const fireHalo = glow('#ff9a4a', 4.5, 0.35);
  fireHalo.position.y = 0.4;
  const fireL = new THREE.PointLight('#ff9850', 9, 12, 2);
  fireL.position.y = 0.6;
  fireG.add(fireHalo, fireL);
  scene.add(fireG);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.8).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: '#8a3a2a', roughness: 1}));
  cloth.position.set(FXp - 0.9, fy + 0.02, FZp - 0.5);
  scene.add(cloth);
  const book = new THREE.Group();
  const pageM = new THREE.MeshStandardMaterial({color: '#efe4c8', roughness: 0.9, side: THREE.DoubleSide});
  const leftP = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.3).translate(-0.11, 0, 0).rotateX(-Math.PI / 2), pageM);
  const rightP = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.3).translate(0.11, 0, 0).rotateX(-Math.PI / 2), pageM);
  leftP.rotation.z = 0.12;
  rightP.rotation.z = -0.12;
  const turning = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.3).translate(0.11, 0, 0).rotateX(-Math.PI / 2), pageM);
  turning.position.y = 0.004;
  book.add(leftP, rightP, turning);
  book.position.set(FXp - 0.7, fy + 0.06, FZp - 0.5);
  scene.add(book);
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.32), new THREE.MeshStandardMaterial({color: ['#5a2a1e', '#2e3a4a', '#6a5030', '#3a2a22'][i], roughness: 0.7}));
    b.position.set(FXp - 1.2, fy + 0.03 + i * 0.05, FZp - 0.4);
    b.rotation.y = i * 0.2;
    scene.add(b);
  }

  const dust = motes(220, [-40, 0, -90, 80, 6, 90], {size: 0.08, color: '#ffd8a0', opacity: 0.35});
  scene.add(dust);
  const L = lights(scene, {sky: '#c0a8b0', ground: '#8a5a3a', hemi: 0.8, sun: '#ffc890', sunI: 1.8, dir: [15, 8, -100]});

  const shots = {
    // far off: the caravan in silhouette crossing the ridge against the low sun
    line: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-30, H(-30, 10) + 0.9, 10], [-18, H(-18, 10) + 0.8, 12]], look: [[-6, H(-6, RZ) + 3, RZ], [4, H(4, RZ) + 3, RZ]], fov: [30, 27], drift: 0.05});
      cam.position.y = Math.max(cam.position.y, meshH(cam.position.x, cam.position.z) + 0.7);
      return {exp: 1.0, dusk: 0};
    },
    // high and wide: the long line of camels small in the empty desert
    wide: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-80, 40, 60], [-60, 34, 50]], look: [[0, 0, RZ], [12, 0, RZ]], fov: [36, 33], drift: 0.2});
      return {exp: 1.0, dusk: 0};
    },
    // dusk: the caravan halted, a lantern by the lead camel's open saddlebag
    halt: (u, d, cam) => {
      rig(cam, u, d, {pos: [[HX + 7, lp.y + 1.8, HZ + 9], [HX + 5.5, lp.y + 1.7, HZ + 7.5]], look: [[HX - 4, lp.y + 1.6, HZ - 2], [HX - 3, lp.y + 1.7, HZ - 2]], fov: [40, 36], drift: 0.04});
      return {exp: 1.0, dusk: 1};
    },
    // close on the open bag: the books, the only thing he asked to keep
    bags: (u, d, cam) => {
      rig(cam, u, d, {pos: [[lp.x + 0.6, lp.y + 2.25, lp.z + 1.9], [lp.x + 0.2, lp.y + 2.15, lp.z + 1.6]], look: [[lp.x - 0.05, lp.y + 2.05, lp.z + 0.5], [lp.x - 0.05, lp.y + 2.1, lp.z + 0.5]], fov: [34, 30], drift: 0.01});
      return {exp: 1.0, dusk: 1};
    },
    // the scholar alone by his fire, from behind: the book open, a page turning
    fire: (u, d, cam) => {
      rig(cam, u, d, {pos: [[FXp + 2.2, fy + 1.1, FZp + 3.4], [FXp + 1.6, fy + 1.0, FZp + 2.8]], look: [[FXp - 0.2, fy + 0.6, FZp - 1.0], [FXp - 0.3, fy + 0.55, FZp - 1.0]], fov: [38, 34], drift: 0.02});
      return {exp: 1.0, dusk: 2};
    },
  };
  const night = new THREE.Color('#1a1830'), duskFog = new THREE.Color('#5a4a5a'), dayFog = new THREE.Color(FOG);
  return {
    scene,
    shots,
    update(t, cam, shot, u, look) {
      sky.update(t, cam);
      dust.userData.update(t);
      const dk = look?.dusk ?? (shot === 'line' || shot === 'wide' ? 0 : shot === 'fire' ? 2 : 1);
      // the light falls from sunset (0) to dusk (1) to night by the fire (2)
      const k = Math.min(1, dk / 2);
      sky.u.uTop.value.set('#3e5a8a').lerp(night, k * 0.9);
      sky.u.uHor.value.set('#f6b46e').lerp(new THREE.Color('#6a4a5a'), Math.min(1, dk) * 0.8).lerp(night, Math.max(0, dk - 1) * 0.6);
      scene.fog.color.copy(dayFog).lerp(duskFog, Math.min(1, dk)).lerp(night, Math.max(0, dk - 1) * 0.7);
      sand.uniforms.uFog.value.copy(scene.fog.color);
      sand.uniforms.uSunC.value.set('#ffcf98').multiplyScalar(1 - k * 0.85);
      sand.uniforms.uAmb.value.set('#7a6070').multiplyScalar(1 - k * 0.6);
      L.sun.intensity = 1.8 * (1 - k * 0.9);
      L.hemi.intensity = 0.8 * (1 - k * 0.6);
      lantern.visible = lamp.visible = dk >= 1;
      for (const c of line) c.visible = dk < 1;
      for (const c of halt) c.visible = dk >= 1;
      fireG.visible = scholar.visible = dk >= 1;
      // the walking line moves along the ridge
      line.forEach((c, i) => {
        const x = 12 + (u ?? 0) * 1.1 - i * 5.5; // keyed to the shot's own clock so the line is always in frame
        const z = RZ + Math.sin(x * 0.05) * 1.5;
        c.position.set(x, 0, z);
        c.position.y = meshH(x, z);
        c.rotation.y = -Math.atan2(Math.cos(x * 0.05) * 0.075, 1);
        c.userData.walk(t, i * 0.9);
      });
      const f = 1 + 0.15 * Math.sin(t * 9) + 0.1 * Math.sin(t * 15 + 1);
      flames.forEach((fl, i) => fl.scale.setScalar((1.1 - i * 0.2) * (f + 0.08 * Math.sin(t * 11 + i))));
      fireL.intensity = 9 * f;
      // a page lifts and turns every few seconds
      const pk = (t % 6) / 1.6;
      turning.rotation.z = pk < 1 ? -Math.PI * (pk * pk * (3 - 2 * pk)) : -Math.PI;
      turning.visible = pk < 1;
    },
  };
}
