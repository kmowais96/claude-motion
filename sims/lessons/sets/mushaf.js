import * as THREE from 'three';
import {grainTexture, rig} from '../../oak-film/lib.js';
import {motes} from '../../oak-film/sets/common.js';
import {stoneTex} from './masjid.js';

// The Qur'an open on a wooden rehal, on a prayer rug, in a beam of morning light
// from a high window. The script is only suggested, never written: these are
// pages of the Mushaf, and no line of it is drawn by us.

function pageTex(side) {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 360;
  const x = cv.getContext('2d');
  x.fillStyle = '#f1e6c8';
  x.fillRect(0, 0, 256, 360);
  // an illuminated frame: gold rule, a blue-and-gold border band
  x.fillStyle = '#c69a3e';
  x.fillRect(14, 14, 228, 332);
  x.fillStyle = '#25466a';
  x.fillRect(19, 19, 218, 322);
  x.fillStyle = '#c69a3e';
  x.fillRect(23, 23, 210, 314);
  x.fillStyle = '#f4ead0';
  x.fillRect(27, 27, 202, 306);
  // soft grey bands where lines of script sit: unreadable at any distance
  x.fillStyle = 'rgba(60,45,30,0.22)';
  for (let i = 0; i < 15; i++) x.fillRect(40, 44 + i * 19.5, 176, 5);
  // a small gold verse-roundel motif in the margin
  x.fillStyle = '#c69a3e';
  x.beginPath();
  x.arc(side > 0 ? 6 + 2 : 248, 180, 5, 0, Math.PI * 2);
  x.fill();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default function mushaf() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1a120c');
  const wood = new THREE.MeshStandardMaterial({map: grainTexture('#4a2a14', '#7a4a24', 60, 12, 1, 2), roughness: 0.55});
  // floor rug
  const rugCv = document.createElement('canvas');
  rugCv.width = rugCv.height = 256;
  const rx = rugCv.getContext('2d');
  rx.fillStyle = '#6a1c22';
  rx.fillRect(0, 0, 256, 256);
  rx.strokeStyle = '#c8964a';
  rx.lineWidth = 6;
  rx.strokeRect(18, 18, 220, 220);
  rx.strokeStyle = '#2a3a5a';
  rx.lineWidth = 10;
  rx.strokeRect(34, 34, 188, 188);
  rx.fillStyle = '#8a2a2a';
  rx.beginPath();
  rx.moveTo(128, 60);
  rx.lineTo(196, 128);
  rx.lineTo(128, 196);
  rx.lineTo(60, 128);
  rx.fill();
  const rugT = new THREE.CanvasTexture(rugCv);
  rugT.colorSpace = THREE.SRGBColorSpace;
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map: rugT, roughness: 1}));
  scene.add(rug);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map: stoneTex('#8a7a62', '#b8a888', 5, 8, 8), roughness: 1}));
  floor.position.y = -0.005;
  scene.add(floor);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(20, 8), new THREE.MeshStandardMaterial({map: stoneTex('#b8a486', '#dccab0', 9, 10, 4), roughness: 1}));
  wall.position.set(0, 4, -2.5);
  scene.add(wall);
  // rehal: two boards crossed in an X (seen from the reader), the Mushaf open on the upper arms
  const ANG = 0.78, C = [0, 0.19, 0];
  const rehal = new THREE.Group();
  for (const sd of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.014, 0.3), wood);
    b.position.set(...C);
    b.rotation.z = sd * ANG;
    b.position.z += sd * 0.008;
    rehal.add(b);
  }
  scene.add(rehal);
  const book = new THREE.Group();
  for (const sd of [-1, 1]) {
    // each half lies on an upper arm: from the spine at the crossing outward
    const half = new THREE.Group();
    const cov = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.008, 0.29), new THREE.MeshStandardMaterial({color: '#1c3a2a', roughness: 0.5}));
    cov.position.set(sd * 0.105, 0, 0);
    const pg = new THREE.PlaneGeometry(0.2, 0.28, 14, 1).rotateX(-Math.PI / 2);
    const pp = pg.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      const x = pp.getX(i) + 0.1;
      pp.setXYZ(i, sd * x, 0.012 + Math.sin((x / 0.2) * Math.PI) * 0.01 + (0.2 - x) * 0.04, pp.getZ(i));
    }
    pg.computeVertexNormals();
    const page = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({map: pageTex(sd), roughness: 0.9, side: THREE.DoubleSide}));
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.016, 0.28), new THREE.MeshStandardMaterial({color: '#e8dcbc', roughness: 1}));
    block.position.set(sd * 0.1, 0.006, 0);
    half.add(cov, block, page);
    // lie along the upper arm (angle ANG up from horizontal), a little flatter
    half.rotation.z = sd * (ANG - 0.18);
    half.position.set(C[0], C[1] + 0.012, C[2]);
    book.add(half);
  }
  scene.add(book);
  const bookC = new THREE.Object3D();
  bookC.position.set(0, 0.3, 0);
  scene.add(bookC);
  // morning beam from a high window on the left
  const sun = new THREE.SpotLight('#ffe6b8', 60, 14, 0.32, 0.6, 1.2);
  sun.position.set(-3.5, 5.5, 1.5);
  sun.target = bookC;
  scene.add(sun);
  scene.add(new THREE.HemisphereLight('#9a8a7a', '#2a1a10', 0.35));
  const beamM = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 vU; void main(){ float e = smoothstep(0.0, 0.5, vU.x)*smoothstep(1.0, 0.5, vU.x); gl_FragColor = vec4(vec3(1.0, 0.9, 0.7)*e*0.12*smoothstep(0.0, 0.3, vU.y), 1.0); }`,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.9, 6.6, 20, 1, true), beamM);
  beam.position.set(-1.75, 2.9, 0.75);
  beam.lookAt(-3.5, 5.5, 1.5);
  beam.rotateX(Math.PI / 2);
  scene.add(beam);
  const dust = motes(300, [-2, 0.1, -0.8, 2.6, 3.5, 1.8], {size: 0.012, opacity: 0.7});
  scene.add(dust);

  const shots = {
    // a slow dolly in, low, toward the open Mushaf in the light
    approach: (u, d, cam) => {
      rig(cam, u, d, {pos: [[0.7, 0.7, 2.3], [0.15, 0.62, 1.05]], look: [[0, 0.3, 0], [0, 0.32, 0]], fov: [34, 30], drift: 0.02});
      return {exp: 1.1};
    },
    // from above and behind the rehal: a slow crane over the pages
    over: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-0.25, 0.95, 0.75], [0.05, 0.8, 0.55]], look: [[0, 0.3, -0.02], [0, 0.32, 0]], fov: [36, 32], drift: 0.01});
      return {exp: 1.1};
    },
    // wide: the beam of light, the dust, the book small in the middle of the room
    wide: (u, d, cam) => {
      rig(cam, u, d, {pos: [[2.6, 1.6, 4.2], [2.0, 1.2, 3.6]], look: [[-0.3, 0.8, -0.2], [0, 0.4, 0]], fov: [40, 38], drift: 0.04});
      return {exp: 1.15};
    },
  };
  return {
    scene,
    shots,
    update(t) {
      dust.userData.update(t);
    },
  };
}
