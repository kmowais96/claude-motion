import * as THREE from 'three';
import {fbm, makeSky, rig} from '../lib.js';

// Beat 1: the night sky over layered mountain ridges, a faint dawn on the rim.
export default function night() {
  const scene = new THREE.Scene();
  const sky = makeSky({top: '#04070f', horizon: '#2a2a3a', sun: [0.2, -0.08, -1], sunColor: '#c98a5a', glow: 0.9, sunSize: 2, clouds: 0, stars: 1.1, ground: '#05070b'});
  scene.add(sky.mesh);
  scene.fog = new THREE.FogExp2('#1d2130', 0.0009);
  // ridges: strips of terrain, each further and paler (aerial perspective)
  const ridges = [
    {z: -400, h: 120, c: '#0d1019', f: 0.004, o: 0},
    {z: -900, h: 260, c: '#141826', f: 0.0025, o: 4},
    {z: -1700, h: 420, c: '#1b1f30', f: 0.0016, o: 9},
    {z: -2600, h: 560, c: '#22263a', f: 0.0011, o: 13},
  ];
  for (const r of ridges) {
    const W = 6000, n = 300;
    const g = new THREE.PlaneGeometry(W, 1, n, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const top = p.getY(i) > 0;
      const y = top ? r.h * (0.25 + fbm(x * r.f + r.o, r.o) * 1.1) - 40 : -400;
      p.setXYZ(i, x, y, 0);
    }
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: r.c, fog: false}));
    m.position.z = r.z;
    scene.add(m);
  }
  const shots = {
    // a slow tilt from the stars down to the ridges, booming down as it goes
    tiltDown: (u, d, cam) =>
      rig(cam, u, d, {pos: [[0, 60, 0], [30, 30, -20]], look: [[40, 700, -900], [60, 120, -1000]], fov: [42, 36], drift: 2}),
  };
  return {scene, shots, exp: 1.25, update(t, cam) {
    sky.update(t, cam);
  }};
}
