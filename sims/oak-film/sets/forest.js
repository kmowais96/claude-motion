import * as THREE from 'three';
import {grainTexture, makePerson, makeShafts, makeSky, rig} from '../lib.js';
import {canopyField, groundMat, lights, makeOak, motes} from './common.js';
import {gallField, makeGall} from './bugs.js';
import {clamp01, lerp, smooth} from '../../kit/util.js';

// Inside the oak forest on the mountaintop: huge trunks, a ceiling of leaves,
// bare clean ground strewn with green galls, shafts of light. Units: metres.
// A grove of redwoods stands apart at x = 600 for one shot.
const HERO = new THREE.Vector3(6, 0, 34);

export default function forest() {
  const scene = new THREE.Scene();
  const sky = makeSky({top: '#6f8fae', horizon: '#5f6a52', ground: '#5f6a52', sun: [0.35, 0.75, 0.55], sunColor: '#fff0cc', glow: 0.4, clouds: 0.2});
  scene.add(sky.mesh);
  scene.fog = new THREE.FogExp2('#5f6a52', 0.012);
  const L = lights(scene, {sky: '#9fb59a', ground: '#3a2a1a', hemi: 0.75, sun: '#ffe7b8', sunI: 2.2, dir: [80, 160, 110]});

  const g = new THREE.PlaneGeometry(1600, 1600, 80, 80).rotateX(-Math.PI / 2);
  const gm = groundMat({c1: '#3b2a1a', c2: '#6a4c2c', c3: '#4a4a26', scale: 0.25, fog: '#5f6a52', fogD: 0.012});
  gm.uniforms.uShade.value = 0.85;
  gm.uniforms.uAmb.value.set('#4a4636');
  gm.uniforms.uSun.value.set(0.35, 0.75, 0.55).normalize();
  // fine leaf litter for the macro shots
  gm.fragmentShader = gm.fragmentShader.replace('col *= 0.8 + 0.4*c;', 'col *= 0.8 + 0.4*c; float lf = vnoise(vW.xz*60.0) * vnoise(vW.xz*23.0 + 4.0); col *= 0.75 + 0.5*smoothstep(0.1, 0.5, lf); col = mix(col, vec3(0.42, 0.3, 0.16), smoothstep(0.55, 0.8, vnoise(vW.xz*14.0))*0.35);');
  scene.add(new THREE.Mesh(g, gm));

  // the oaks: three grown trees, cloned round the forest
  const proto = [makeOak(1906, 'Oak Large'), makeOak(77, 'Oak Large'), makeOak(4121, 'Oak Medium')];
  const scales = proto.map((tr) => {
    const b = new THREE.Box3().setFromObject(tr);
    return 52 / (b.max.y - b.min.y);
  });
  const oaks = [];
  const put = (i, x, z, k = 1, ry = 0) => {
    const tr = i === 0 && oaks.length === 0 ? proto[0] : proto[i].clone();
    tr.scale.setScalar(scales[i] * k);
    tr.position.set(x, -0.2, z);
    tr.rotation.y = ry;
    scene.add(tr);
    oaks.push(tr);
  };
  put(0, HERO.x, HERO.z, 1.15, 0.4);
  let s = 11;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let x = -110; x <= 110; x += 30) for (let z = -60; z <= 170; z += 30) {
    const px = x + (r() - 0.5) * 14, pz = z + (r() - 0.5) * 14;
    if (Math.abs(px) < 9 && pz < 60) continue;
    if (Math.hypot(px - HERO.x, pz - HERO.z) < 22) continue;
    put(Math.floor(r() * 3), px, pz, 0.85 + r() * 0.3, r() * 6);
  }
  // far trunks and canopy so the forest has no end
  const farN = 700, farT = [];
  for (let i = 0; i < farN; i++) {
    const a = r() * Math.PI * 2, d = 150 + r() * 450;
    farT.push([Math.cos(a) * d, Math.sin(a) * d + 50, r()]);
  }
  const ft = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1.4, 30, 8), new THREE.MeshStandardMaterial({color: '#3a3026', roughness: 1}), farN);
  const dd = new THREE.Object3D();
  farT.forEach(([x, z, a], i) => {
    dd.position.set(x, 14, z);
    dd.scale.set(1 + a, 1, 1 + a);
    dd.updateMatrix();
    ft.setMatrixAt(i, dd.matrix);
  });
  scene.add(ft);
  scene.add(canopyField(farN, (i) => [farT[i][0], 34 + farT[i][2] * 8, farT[i][1], 16 + farT[i][2] * 8, farT[i][2]], {c1: '#22361a', c2: '#3e5a26'}));
  const shafts = makeShafts(16, 90, {opacity: 0.045, height: 60, center: [0, 40]});
  scene.add(shafts);
  const dust = motes(900, [-12, 0, -6, 28, 14, 50], {size: 0.05, opacity: 0.6});
  scene.add(dust);

  // galls strewn under the hero oak
  const GZ = 18;
  const strewn = gallField(320, (i) => {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 9;
    const sc = 0.011 + r() * 0.006;
    return [Math.cos(a) * d + 2, sc * 0.9, Math.sin(a) * d * 1.4 + GZ, sc];
  });
  scene.add(strewn);
  // and thicker along the macro dolly's path
  scene.add(gallField(90, () => {
    const sc = 0.012 + r() * 0.006;
    return [1.4 + r() * 2.2, sc * 0.9, GZ - 3 + r() * 3.4, sc];
  }));
  const faller = makeGall();
  faller.scale.setScalar(0.014);
  scene.add(faller);
  const FALL = new THREE.Vector3(1.2, 0, GZ - 3);

  // people, always from behind or far off
  const f1 = makePerson({coat: '#3a3f46'}), f2 = makePerson({coat: '#5a4a3a', h: 1.84}), man = makePerson({coat: '#3d3a35'});
  scene.add(f1, f2, man);

  // the redwood grove
  const grove = new THREE.Group();
  grove.position.set(600, 0, 0);
  const barkMat = new THREE.MeshStandardMaterial({map: grainTexture('#4a2416', '#9a5232', 90, 5, 3, 8), roughness: 1});
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2, d = 12 + r() * 40;
    const rad = 1.6 + r() * 1.6;
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.45, rad, 110, 16), barkMat);
    tr.position.set(Math.cos(a) * d, 55, Math.sin(a) * d);
    grove.add(tr);
  }
  grove.add(canopyField(40, (i) => [(r() - 0.5) * 90, 100 + r() * 20, (r() - 0.5) * 90, 10 + r() * 6, r()], {c1: '#1e3018', c2: '#3a5428'}));
  scene.add(grove);

  const pos = (p) => [p.x, p.y, p.z];
  const walkers = (t, t0) => {
    const z = -14 + (t - t0) * 1.05;
    f1.position.set(-0.7, 0, z);
    f2.position.set(0.8, 0, z + 0.4);
    for (const m of [f1, f2]) {
      m.rotation.set(0, 0, 0);
      m.userData.walk(t, 0.85);
    }
    return z;
  };
  const stand = (m, x, z, face) => {
    m.position.set(x, 0, z);
    m.lookAt(face.x, 0, face.z);
    m.userData.walk(0, 0);
  };
  const near = (cam, n = 0.05) => {
    cam.near = n;
    cam.updateProjectionMatrix();
  };
  const shots = {
    // hook and finale: a lone man stands under the great oak at dawn
    hookPush: (u, d, cam) => {
      near(cam);
      rig(cam, u, d, {pos: [[1.5, 2.4, 10], [2.6, 1.9, 20.5]], look: [[HERO.x - 2.2, 1.6, HERO.z - 6], [HERO.x - 1.5, 5.5, HERO.z]], fov: [38, 34], drift: 0.2});
      return {exp: 0.95, tint: [1.04, 0.98, 0.9]};
    },
    alone: (u, d, cam) => {
      near(cam);
      rig(cam, u, d, {pos: [[-2.5, 3.2, 19], [-0.6, 1.7, 23.5]], look: [[HERO.x - 2.2, 2.5, HERO.z - 6], [HERO.x - 1.8, 4, HERO.z]], fov: [36, 32]});
      return {exp: 0.95, tint: [1.04, 0.98, 0.9]};
    },
    // worm's-eye in the redwoods, the trunks turning slowly overhead
    redwoods: (u, d, cam) => {
      near(cam, 0.3);
      const k = u / d;
      cam.position.set(600, 1.6, 0);
      cam.up.set(Math.cos(k * 0.6), 0, Math.sin(k * 0.6));
      cam.lookAt(600, 100, 0.01);
      cam.fov = lerp(62, 54, smooth(k));
      cam.updateProjectionMatrix();
    },
    // Steadicam behind the two men walking into the forest
    enter: (u, d, cam, t) => {
      near(cam, 0.2);
      const z = walkers(t, 204.3);
      rig(cam, u, d, {pos: [[0.6, 1.9, z - 6.5], [0.3, 2.3, z - 5.5]], look: [[0, 2.2, z + 12], [0, 6, z + 14]], fov: [40, 42]});
    },
    // a low slider across the bare ground, trunks passing close in front
    bareGround: (u, d, cam) => {
      near(cam, 0.1);
      rig(cam, u, d, {pos: [[-26, 0.45, 2], [-12, 0.5, 4]], look: [[-20, 1.0, 40], [-4, 1.4, 44]], fov: [34, 34]});
    },
    // macro dolly just above the leaf litter, over the scattered galls
    galls: (u, d, cam) => {
      near(cam, 0.01);
      rig(cam, u, d, {pos: [[1.6, 0.09, GZ - 3.2], [2.2, 0.07, GZ - 2.2]], look: [[2.2, 0.0, GZ - 1.6], [2.9, 0.01, GZ - 0.6]], fov: [36, 32]});
    },
    // from the galls, crane up to show the men standing in the vast forest
    gallsRise: (u, d, cam) => {
      near(cam, 0.02);
      rig(cam, u, d, {pos: [[2.3, 0.1, GZ - 2.0], [2.0, 2.2, GZ - 5], [0.5, 7.5, GZ - 12]], look: [[3, 0, GZ - 0.4], [3, 0.5, GZ + 2], [3, 4, GZ + 14]], fov: [32, 40]});
    },
    // two men at the foot of the great trunk, arms out; tilt up the trunk
    trunk: (u, d, cam) => {
      near(cam, 0.1);
      rig(cam, u, d, {pos: [[HERO.x - 1, 1.6, HERO.z - 9], [HERO.x - 2, 1.0, HERO.z - 7]], look: [[HERO.x, 2.2, HERO.z], [HERO.x, 28, HERO.z + 2]], fov: [44, 50]});
    },
    friends: (u, d, cam) => {
      near(cam, 0.2);
      rig(cam, u, d, {pos: [[-9, 2.2, GZ - 14], [-6, 2.6, GZ - 13]], look: [[1, 1.6, GZ + 2], [2, 2, GZ + 2]], fov: [36, 34], drift: 0.3});
    },
    // looking straight up into the roof of leaves, turning
    canopy: (u, d, cam) => {
      near(cam, 0.2);
      const k = u / d;
      cam.position.set(4, 1.6, GZ + 4);
      cam.up.set(Math.cos(1 + k * 0.5), 0, Math.sin(1 + k * 0.5));
      cam.lookAt(4.5, 60, GZ + 6);
      cam.fov = 64;
      cam.updateProjectionMatrix();
    },
    friends2: (u, d, cam) => {
      near(cam, 0.2);
      rig(cam, u, d, {pos: [[9, 1.4, GZ - 6], [6, 1.5, GZ - 3.5]], look: [[1.5, 1.7, GZ + 3], [1.2, 1.8, GZ + 3]], fov: [34, 30]});
    },
    // the new gall drops into frame and settles in the shade
    landing: (u, d, cam) => {
      near(cam, 0.01);
      rig(cam, u, d, {pos: [[FALL.x - 0.42, 0.07, FALL.z - 0.36], [FALL.x - 0.3, 0.055, FALL.z - 0.28]], look: [[FALL.x, 0.04, FALL.z], [FALL.x, 0.015, FALL.z]], fov: [34, 30]});
    },
  };
  return {scene, shots, exp: 1.05, update(t, cam, shot, u) {
    sky.update(t, cam);
    gm.uniforms.uTime.value = t;
    for (const tr of oaks) tr.update(t);
    dust.userData.update(t);
    const dawn = shot === 'hookPush' || shot === 'alone';
    L.sun.color.set(dawn ? '#ffc27a' : '#ffe7b8');
    L.sun.position.set(dawn ? -60 : 80, dawn ? 60 : 160, dawn ? 140 : 110);
    shafts.userData.mat.uniforms.uO.value = dawn ? 0.075 : 0.045;
    scene.fog.color.set(dawn ? '#6f6650' : '#5f6a52');
    scene.fog.density = shot === 'redwoods' ? 0.0035 : 0.012;
    // cast
    f1.visible = f2.visible = ['enter', 'gallsRise', 'trunk', 'friends', 'friends2'].includes(shot);
    man.visible = dawn;
    if (shot === 'enter') walkers(t, 204.3);
    if (shot === 'gallsRise' || shot === 'friends' || shot === 'friends2') {
      stand(f1, 1.2, GZ + 3.5, new THREE.Vector3(4, 0, GZ + 8));
      stand(f2, 2.6, GZ + 3.1, new THREE.Vector3(1, 0, GZ + 5));
      f1.userData.limbs.head.rotation.x = 0;
    }
    if (shot === 'trunk') {
      stand(f1, HERO.x - 1.6, HERO.z - 2.6, HERO);
      stand(f2, HERO.x + 1.4, HERO.z - 2.4, HERO);
      for (const m of [f1, f2]) {
        m.userData.limbs.armL.rotation.set(0, 0, -1.35);
        m.userData.limbs.armR.rotation.set(0, 0, 1.35);
      }
    } else for (const m of [f1, f2]) m.userData.limbs.armL.rotation.z = m.userData.limbs.armR.rotation.z = 0;
    if (dawn) {
      stand(man, HERO.x - 2.2, HERO.z - 6, HERO);
      man.userData.limbs.head.rotation.x = shot === 'alone' ? 0.35 : -0.1;
    }
    // the falling gall
    faller.visible = shot === 'landing';
    if (shot === 'landing') {
      const k = clamp01((u - 0.6) / 0.55);
      const y = k < 1 ? lerp(0.5, 0.014, k * k) : 0.014 + Math.abs(Math.sin((u - 1.15) * 9)) * 0.02 * Math.exp(-(u - 1.15) * 4);
      const roll = clamp01((u - 1.15) / 1.6);
      faller.position.set(FALL.x + smooth(roll) * 0.03, y, FALL.z);
      faller.rotation.z = -smooth(roll) * 2.2;
    }
  }};
}
