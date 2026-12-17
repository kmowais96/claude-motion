import * as THREE from 'three';
import {fbm, makeSky, rig} from '../../oak-film/lib.js';
import {canopyField, motes} from '../../oak-film/sets/common.js';
import {worshipper} from './masjid.js';
import {glow} from './glow.js';
import {starfield} from './stars.js';

// A man walking a dark woodland path at night, a lantern in his hand lighting a
// small circle around him: awareness of the intention, "the greatest safety from sin".

function earthTex() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const x = cv.getContext('2d');
  x.fillStyle = '#4a3c2a';
  x.fillRect(0, 0, 256, 256);
  let s = 3;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 900; i++) {
    x.fillStyle = ['#3a2e20', '#5a4a34', '#2e3a22', '#6a5a3e'][i % 4];
    x.globalAlpha = 0.5;
    x.fillRect(r() * 256, r() * 256, 2 + r() * 9, 1 + r() * 4);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(16, 44);
  return t;
}

export default function lantern() {
  const scene = new THREE.Scene();
  const sky = makeSky({top: '#03050c', horizon: '#141a2a', sun: [0, -0.2, 1], sunColor: '#000', glow: 0, clouds: 0, stars: 0.9, ground: '#05060a'});
  scene.add(sky.mesh);
  const sf = starfield(3000, {band: 0.3, size: 2.2});
  scene.add(sf);
  scene.fog = new THREE.FogExp2('#0a0d16', 0.045);
  // the path runs along +z, winding gently
  const px = (z) => Math.sin(z * 0.05) * 3;
  const g = new THREE.PlaneGeometry(80, 220, 80, 220).rotateX(-Math.PI / 2);
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i) + 100;
    P.setZ(i, z);
    P.setY(i, (fbm(x * 0.08, z * 0.08) - 0.5) * 0.8 * Math.min(1, Math.abs(x - px(z)) / 2));
  }
  g.computeVertexNormals();
  // lit by the lantern, so a standard material with a painted earth texture
  const ground = new THREE.Mesh(g, new THREE.MeshStandardMaterial({map: earthTex(), roughness: 1}));
  scene.add(ground);
  // trunks and dark crowns on both sides of the path
  const trunkM = new THREE.MeshStandardMaterial({color: '#2a2018', roughness: 1});
  let s = 11;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const crowns = [];
  for (let i = 0; i < 120; i++) {
    const z = r() * 200 - 10, side = r() > 0.5 ? 1 : -1;
    const x = px(z) + side * (2.4 + r() * 18);
    const h = 7 + r() * 8;
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16 + r() * 0.2, 0.3 + r() * 0.25, h, 8), trunkM);
    tr.position.set(x, h / 2, z);
    tr.rotation.z = (r() - 0.5) * 0.08;
    scene.add(tr);
    crowns.push([x, h + 1, z, 2.5 + r() * 2.5, r()]);
  }
  scene.add(canopyField(crowns.length, (i) => crowns[i], {c1: '#0e140c', c2: '#1a2414', detail: 1}));
  // the walker and his lantern
  const man = worshipper({thobe: '#cfc6b4', pose: 'stand'});
  const {armL, armR} = man.userData.limbs;
  const lantern = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.2, 6, 1, true), new THREE.MeshStandardMaterial({color: '#2a2018', metalness: 0.5, wireframe: true}));
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.18, 12), new THREE.MeshBasicMaterial({color: '#ffcf80'}));
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.08, 6), new THREE.MeshStandardMaterial({color: '#2a2018'}));
  top.position.y = 0.14;
  const halo = glow('#ffb35a', 1.6, 0.55);
  const light = new THREE.PointLight('#ffb35a', 14, 16, 1.4);
  lantern.add(frame, glass, top, halo, light);
  scene.add(man, lantern);
  const moths = motes(60, [-3, 0.3, -3, 6, 2.5, 6], {size: 0.03, color: '#ffd9a0', opacity: 0.6});
  scene.add(moths);
  scene.add(new THREE.HemisphereLight('#2a3a60', '#050505', 0.5));
  const moon = new THREE.DirectionalLight('#6a80b8', 0.45);
  moon.position.set(-30, 60, 40);
  scene.add(moon);

  const SPEED = 0.85;
  const place = (t) => {
    const z = 10 + t * SPEED * 0.2; // slow, unhurried steps
    const x = px(z);
    const ahead = px(z + 1) - x;
    man.position.set(x, 0, z);
    man.rotation.y = Math.atan2(ahead, 1);
    man.userData.walk(t, SPEED * 0.55);
    armL.rotation.set(-0.15, 0, -0.08);
    armR.rotation.z = -0.3;
    armR.rotation.x = -0.25;
    const hand = new THREE.Vector3(0.36, 0.62, 0.22).applyAxisAngle(new THREE.Vector3(0, 1, 0), man.rotation.y).add(man.position);
    lantern.position.copy(hand);
    lantern.position.y += Math.sin(t * 2.86) * 0.02;
    moths.position.set(hand.x, 0, hand.z);
    return man.position.clone();
  };

  const shots = {
    // a Steadicam follow behind the walker, holding distance, lantern swinging softly
    follow: (u, d, cam, t) => {
      const p = place(t);
      rig(cam, u, d, {pos: [[p.x - 1.2, 1.9, p.z - 5.2], [p.x - 0.6, 1.6, p.z - 4.2]], look: [[p.x, 1.1, p.z + 6], [p.x, 1.0, p.z + 6]], fov: [40, 38], drift: 0.12});
      return {exp: 1.25};
    },
    // high and wide: the small warm circle moving through the black wood, a slow crane up
    above: (u, d, cam, t) => {
      const p = place(t);
      rig(cam, u, d, {pos: [[p.x + 6, 6, p.z - 12], [p.x + 8, 13, p.z - 14]], look: [[p.x, 0.5, p.z + 2], [p.x, 0, p.z + 3]], fov: [40, 42], drift: 0.2});
      return {exp: 1.3};
    },
    // low behind, at ground level: the lit path ahead of his steps, a slow rise
    low: (u, d, cam, t) => {
      const p = place(t);
      rig(cam, u, d, {pos: [[p.x + 1.4, 0.35, p.z - 6.5], [p.x + 1.0, 0.8, p.z - 7.0]], look: [[p.x + 0.2, 0.7, p.z + 5], [p.x, 0.9, p.z + 5]], fov: [36, 36], drift: 0.03});
      return {exp: 1.3};
    },
  };
  return {
    scene,
    shots,
    update(t, cam) {
      sky.update(t, cam);
      sf.userData.update(t, cam);
      place(t);
      moths.userData.update(t);
    },
  };
}
