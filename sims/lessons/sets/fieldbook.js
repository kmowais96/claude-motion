import * as THREE from 'three';
import {makeSky, rig} from '../../oak-film/lib.js';
import {canopyField, groundMat, lights, motes} from '../../oak-film/sets/common.js';

// "The Sunnah is the field book of the Qur'an": the book of theory, closed and
// heavy, and beside it a field notebook lying open on a rock by a stream, full of
// sketches and notes of the thing applied, in morning light. Its page turns.

function pageTex(seed, kind) {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 700;
  const x = cv.getContext('2d');
  x.fillStyle = '#efe4c8';
  x.fillRect(0, 0, 512, 700);
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 1600; i++) {
    x.fillStyle = `rgba(150,120,80,${r() * 0.06})`;
    x.fillRect(r() * 512, r() * 700, 3, 3);
  }
  x.strokeStyle = 'rgba(60,50,40,0.75)';
  x.fillStyle = 'rgba(60,50,40,0.55)';
  x.lineWidth = 2;
  // handwriting: wavy strokes in lines (not readable, only suggested)
  const writing = (y0, y1, x0 = 40, x1 = 472) => {
    for (let y = y0; y < y1; y += 22) {
      let xx = x0 + r() * 10;
      const end = x1 - r() * 80;
      x.beginPath();
      x.moveTo(xx, y);
      while (xx < end) {
        const w = 8 + r() * 26;
        for (let k = 0; k < w; k += 3) x.lineTo(xx + k, y + Math.sin((xx + k) * 0.9 + r()) * 3 - r() * 2);
        xx += w + 6 + r() * 6;
        x.moveTo(xx, y);
      }
      x.stroke();
    }
  };
  if (kind === 'leaf') {
    // a leaf sketch with its veins, an arrow and notes
    x.lineWidth = 2.4;
    x.beginPath();
    x.moveTo(256, 90);
    x.bezierCurveTo(390, 160, 380, 330, 256, 400);
    x.bezierCurveTo(132, 330, 122, 160, 256, 90);
    x.stroke();
    x.beginPath();
    x.moveTo(256, 90);
    x.lineTo(256, 450);
    x.stroke();
    for (let k = 0; k < 6; k++) {
      const y = 140 + k * 42;
      x.beginPath();
      x.moveTo(256, y);
      x.quadraticCurveTo(300, y - 10, 330 - k * 6, y - 30);
      x.moveTo(256, y);
      x.quadraticCurveTo(212, y - 10, 182 + k * 6, y - 30);
      x.stroke();
    }
    x.lineWidth = 2;
    writing(490, 660);
  } else if (kind === 'bird') {
    x.lineWidth = 2.4;
    x.beginPath();
    x.ellipse(250, 220, 90, 55, -0.2, 0, Math.PI * 2);
    x.moveTo(320, 180);
    x.arc(345, 165, 30, Math.PI, Math.PI * 3);
    x.moveTo(372, 165);
    x.lineTo(400, 172);
    x.lineTo(372, 175);
    x.moveTo(170, 240);
    x.lineTo(110, 270);
    x.lineTo(150, 230);
    x.moveTo(250, 275);
    x.lineTo(240, 330);
    x.moveTo(270, 272);
    x.lineTo(268, 330);
    x.stroke();
    x.beginPath();
    x.moveTo(100, 340);
    x.lineTo(420, 330);
    x.stroke();
    x.lineWidth = 2;
    writing(390, 660);
  } else {
    writing(60, 660);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default function fieldbook() {
  const scene = new THREE.Scene();
  const SUN = [0.5, 0.35, -0.7];
  const sky = makeSky({top: '#6a90c0', horizon: '#e8e0c8', sun: SUN, sunColor: '#fff4d8', glow: 0.4, clouds: 0.3, cloudColor: '#f4f0e8'});
  scene.add(sky.mesh);
  scene.fog = new THREE.FogExp2('#d8e0d0', 0.012);
  const gm = groundMat({c1: '#4a5a2a', c2: '#6a7a38', c3: '#7a6a44', scale: 0.8, fog: '#d8e0d0', fogD: 0.012, grass: 0.8});
  gm.uniforms.uSun.value.set(...SUN).normalize();
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), gm));
  // the stream: a bright strip of moving water beyond the rock
  const water = new THREE.Mesh(new THREE.PlaneGeometry(4, 120, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: {uT: {value: 0}},
    vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
    fragmentShader: `uniform float uT; varying vec2 vU; void main(){ float r = sin(vU.y*300.0 - uT*4.0 + sin(vU.x*20.0)*2.0)*0.5 + 0.5;
      vec3 c = mix(vec3(0.28, 0.42, 0.44), vec3(0.82, 0.88, 0.86), pow(r, 6.0)*0.6 + 0.2*vU.x);
      float e = smoothstep(0.0, 0.12, vU.x)*smoothstep(1.0, 0.88, vU.x); gl_FragColor = vec4(mix(vec3(0.35, 0.4, 0.3), c, e), 1.0); }`,
  }));
  water.rotation.y = 0.5;
  water.position.set(2.5, 0.02, -2);
  scene.add(water);
  scene.add(canopyField(30, (i) => [-40 + (i % 10) * 9 + (i * 5.3) % 4, 5 + (i % 3), -60 - Math.floor(i / 10) * 12 - (i % 2) * 5, 4 + (i % 4), (i * 0.29) % 1], {c1: '#2f4a22', c2: '#5a7a30', detail: 1}));
  // the rock: a lumpy flat-topped boulder
  const rg = new THREE.IcosahedronGeometry(1, 3);
  const rp = rg.attributes.position;
  for (let i = 0; i < rp.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(rp, i);
    const n = 1 + 0.12 * Math.sin(v.x * 5 + v.z * 3) + 0.06 * Math.sin(v.y * 9);
    rp.setXYZ(i, v.x * 1.4 * n, Math.min(v.y, 0.55) * 0.9 * n, v.z * 1.1 * n);
  }
  rg.computeVertexNormals();
  const rock = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({color: '#8a8478', roughness: 1, flatShading: true}));
  rock.position.y = 0.15;
  rock.scale.setScalar(0.5);
  scene.add(rock);
  const top = 0.15 + 0.5 * 0.55 * 0.9 * 1.12 + 0.01;
  // the field notebook, open, with a page that turns
  const bk = new THREE.Group();
  bk.position.set(0.1, top, 0.1);
  bk.rotation.y = -0.2;
  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.012, 0.3), new THREE.MeshStandardMaterial({color: '#5a3a22', roughness: 0.7}));
  bk.add(cover);
  const pages = [pageTex(3, 'leaf'), pageTex(9, 'text'), pageTex(13, 'bird'), pageTex(21, 'text')];
  const pg = (tex, x) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.28).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map: tex, roughness: 0.95, side: THREE.DoubleSide}));
    m.position.set(x, 0.012, 0);
    return m;
  };
  bk.add(pg(pages[0], -0.105), pg(pages[3], 0.105));
  // the turning leaf: front shows a text page, back the bird sketch
  const turn = new THREE.Group();
  turn.position.set(0, 0.014, 0);
  const tf = pg(pages[1], 0.1);
  tf.position.y = 0;
  const tb = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.28).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({map: pages[2], roughness: 0.95}));
  tb.position.set(0.1, -0.001, 0);
  tb.rotation.z = Math.PI;
  turn.add(tf, tb);
  bk.add(turn);
  // a pencil and a small brass compass beside it
  const pencil = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.18, 6).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({color: '#c8a030'}));
  pencil.position.set(0.05, 0.02, 0.17);
  pencil.rotation.y = 0.3;
  bk.add(pencil);
  const compass = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 20), new THREE.MeshStandardMaterial({color: '#b08a40', metalness: 0.6, roughness: 0.35}));
  compass.position.set(0.3, 0.008, -0.05);
  bk.add(compass);
  scene.add(bk);
  // the book of theory: thick, closed, on the rock's far side
  const tome = new THREE.Group();
  const tc = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.09, 0.4), new THREE.MeshStandardMaterial({color: '#2a3a4a', roughness: 0.6}));
  const tp = new THREE.Mesh(new THREE.BoxGeometry(0.285, 0.08, 0.39), new THREE.MeshStandardMaterial({color: '#e8dcc0', roughness: 1}));
  tp.position.x = 0.01;
  tome.add(tc, tp);
  tome.position.set(-0.36, top - 0.035, -0.08);
  tome.rotation.y = 0.35;
  scene.add(tome);
  const dust = motes(160, [-2, 0.6, -2, 4, 2, 4], {size: 0.012, color: '#fff4d8', opacity: 0.5});
  scene.add(dust);
  lights(scene, {sky: '#c8d8f0', ground: '#5a5a3a', hemi: 0.9, sun: '#fff0d8', sunI: 2.4, dir: [SUN[0] * 100, SUN[1] * 100, SUN[2] * 100]});

  const B = new THREE.Vector3(0.1, top, 0.1);
  const shots = {
    // the two books on the rock by the stream, a slow push in
    rock: (u, d, cam) => {
      rig(cam, u, d, {pos: [[1.3, top + 0.7, 1.5], [0.75, top + 0.5, 0.95]], look: [[-0.1, top, 0], [-0.05, top, 0]], fov: [38, 34], drift: 0.02});
      cam.near = 0.02;
      return {exp: 1.0};
    },
    // over the open notebook: the sketches, a page turning
    pages: (u, d, cam) => {
      rig(cam, u, d, {pos: [[B.x + 0.12, B.y + 0.55, B.z + 0.32], [B.x + 0.04, B.y + 0.48, B.z + 0.26]], look: [[B.x, B.y, B.z], [B.x - 0.02, B.y, B.z]], fov: [36, 34], drift: 0.004});
      cam.near = 0.01;
      return {exp: 1.0};
    },
    // the closed book of theory, then a slow rack across to the field book
    theory: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-0.2, top + 0.3, 0.75], [0.35, top + 0.35, 0.75]], look: [[-0.36, top, -0.08], [0.1, top, 0.1]], fov: [32, 30], drift: 0.004});
      cam.near = 0.01;
      return {exp: 1.0};
    },
  };
  return {
    scene,
    shots,
    update(t, cam, shot, u) {
      sky.update(t, cam);
      dust.userData.update(t);
      water.material.uniforms.uT.value = t;
      // in the pages shot the leaf turns once, a third of the way in
      const k = shot === 'pages' ? Math.min(1, Math.max(0, ((u ?? 0) - 2.5) / 1.8)) : 0;
      const e = k * k * (3 - 2 * k);
      turn.rotation.z = Math.PI * e;
      turn.position.y = 0.014 + Math.sin(Math.PI * e) * 0.02;
    },
  };
}
