import * as THREE from 'three';
import {makeCar, makeSky, rig} from '../../oak-film/lib.js';
import {groundMat, lights} from '../../oak-film/sets/common.js';
import {starfield} from './stars.js';
import {glow} from './glow.js';

// "Life and death are not in the hands of a car maker": a long straight road
// across open country at night, one car with its lights on. Nothing happens to it;
// the road simply goes on into the dark.

const CAR_V = 22; // m/s along -z

export default function road() {
  const scene = new THREE.Scene();
  const sky = makeSky({top: '#04070f', horizon: '#1c2232', sun: [0.2, -0.2, -1], sunColor: '#000', glow: 0, clouds: 0.1, cloudColor: '#141a26', stars: 0, ground: '#05070a'});
  const sf = starfield(4000, {band: 0.5, size: 2.4, seed: 3});
  scene.add(sky.mesh, sf);
  scene.fog = new THREE.FogExp2('#0c111c', 0.006);
  const land = groundMat({c1: '#141812', c2: '#1c2018', c3: '#101410', scale: 0.08, fog: '#0c111c', fogD: 0.006});
  land.uniforms.uAmb.value.set('#1a2236');
  land.uniforms.uSunC.value.set('#2a3450');
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), land));
  // the road: asphalt with a dashed centre line, lit by the headlights (standard material)
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 256;
  const x = cv.getContext('2d');
  x.fillStyle = '#202224';
  x.fillRect(0, 0, 64, 256);
  x.fillStyle = '#d8d0b0';
  x.fillRect(30, 0, 4, 128);
  x.fillStyle = '#9a9488';
  x.fillRect(2, 0, 2, 256);
  x.fillRect(60, 0, 2, 256);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3000 / 12);
  tex.colorSpace = THREE.SRGBColorSpace;
  const roadM = new THREE.Mesh(new THREE.PlaneGeometry(8, 3000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map: tex, roughness: 0.85}));
  roadM.position.set(0, 0.02, -1200);
  scene.add(roadM);
  // far hills, a dark line on the horizon
  const hills = new THREE.Mesh(new THREE.PlaneGeometry(6000, 300, 200, 1), new THREE.MeshBasicMaterial({color: '#070a10', fog: false}));
  const hp = hills.geometry.attributes.position;
  for (let i = 0; i < hp.count; i++) if (hp.getY(i) > 0) hp.setY(i, 150 - 120 + 40 * Math.abs(Math.sin(hp.getX(i) * 0.0021) + 0.5 * Math.sin(hp.getX(i) * 0.0067)));
  hills.position.set(0, 0, -2600);
  scene.add(hills);
  // roadside posts with small reflectors
  const postM = new THREE.MeshStandardMaterial({color: '#cfc8b8', roughness: 0.8});
  const refl = new THREE.MeshBasicMaterial({color: '#ff9a4a'});
  for (let i = 0; i < 120; i++) {
    for (const sx of [-5.2, 5.2]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), postM);
      p.position.set(sx, 0.45, 40 - i * 25);
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.02), refl);
      r.position.set(sx, 0.78, 40 - i * 25 + 0.06);
      scene.add(p, r);
    }
  }
  // the car with headlights (two spots and soft glows) and tail lights
  const car = makeCar('#3a4452');
  car.rotation.y = Math.PI; // nose toward -z
  const heads = [];
  for (const sx of [-0.6, 0.6]) {
    const sp = new THREE.SpotLight('#fff1d6', 60, 80, 0.42, 0.6, 1.4);
    sp.position.set(sx, 0.7, 2.2);
    sp.target.position.set(sx * 2, 0, 30);
    car.add(sp, sp.target);
    const g = glow('#fff4dc', 0.7, 0.85);
    g.position.set(sx, 0.7, 2.75);
    car.add(g);
    heads.push(sp);
  }
  for (const sx of [-0.68, 0.68]) {
    const g = glow('#ff3a2a', 0.45, 0.6);
    g.position.set(sx, 0.75, -2.7);
    car.add(g);
  }
  scene.add(car);
  const moon = lights(scene, {sky: '#2a3450', ground: '#080a0c', hemi: 0.5, sun: '#8a9ad0', sunI: 0.4, dir: [-60, 80, -40]});
  const carZ = (t) => 30 - t * CAR_V;

  const shots = {
    // low at the roadside: the car comes out of the dark and passes, the camera pans with it
    pass: (u, d, cam, t) => {
      const z = carZ(t);
      cam.position.set(7.5, 0.9, 0);
      cam.lookAt(0, 0.8, Math.max(z, -60) * 0.7 + Math.min(z, 60) * 0.3);
      cam.fov = 34;
      return {exp: 1.3};
    },
    // behind the car at a distance: tail lights going on into the night
    follow: (u, d, cam, t) => {
      const z = carZ(t);
      rig(cam, u, d, {pos: [[1.2, 3.2, z + 20], [0.4, 4.2, z + 26]], look: [[0, 1, z - 30], [0, 1.2, z - 40]], fov: [38, 34], drift: 0.15});
      return {exp: 1.3};
    },
    // the empty road toward the horizon under the stars, a slow rise
    empty: (u, d, cam) => {
      rig(cam, u, d, {pos: [[0.8, 1.2, 60], [0.6, 3.5, 58]], look: [[0, 2, -400], [0, 40, -600]], fov: [44, 50], drift: 0.1});
      return {exp: 1.4};
    },
  };
  return {
    scene,
    shots,
    update(t, cam, shot) {
      sky.update(t, cam);
      sf.userData.update(t, cam);
      // the car only exists in its own shots; on the empty road it has gone on far ahead
      car.visible = shot !== 'empty';
      car.position.set(-1.9, 0, carZ(t));
      void moon;
    },
  };
}
