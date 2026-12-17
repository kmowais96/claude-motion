import * as THREE from 'three';
import {makeOcean, makeSky, rig} from '../../oak-film/lib.js';
import {motes} from '../../oak-film/sets/common.js';

// "Nothing is hidden from Him, whether within ourselves or in the world":
// a descent from the bright surface of the sea into its depths, sun rays
// fading, a slow school of fish, then darkness with drifting particles.

export default function deep() {
  const scene = new THREE.Scene();
  const sky = makeSky({top: '#3a6a9a', horizon: '#bcd2de', sun: [0.2, 0.7, -0.4], sunColor: '#fff4d8', glow: 0.4, clouds: 0.3, cloudColor: '#e0e6ea'});
  scene.add(sky.mesh);
  const ocean = makeOcean({waves: [[1, 0.2, 30, 0.35, 0.5], [0.3, 1, 14, 0.15, 0.6]], chop: 0.2, deep: '#0a3a52', crest: '#2a6a7e', skyC: '#a8c8d8', foam: 0.1, fog: '#bcd2de', fogD: 0.003, sun: [0.2, 0.7, -0.4], spec: 1});
  scene.add(ocean.mesh);
  // the underside of the surface, seen from below: a bright shimmering ceiling
  const under = new THREE.Mesh(new THREE.PlaneGeometry(800, 800, 1, 1).rotateX(Math.PI / 2), new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: {uT: {value: 0}},
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uT; varying vec3 vW;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
void main(){ vec2 p = vW.xz*0.25; float c = abs(n(p + uT*0.3) - n(p*1.7 - uT*0.25));
  float caust = smoothstep(0.12, 0.0, c); float d = length(vW.xz - cameraPosition.xz);
  vec3 col = mix(vec3(0.35, 0.66, 0.78), vec3(0.06, 0.3, 0.42), smoothstep(5.0, 90.0, d)) + caust*0.22*exp(-d*0.02);
  gl_FragColor = vec4(col, 1.0); }`,
  }));
  under.position.y = -0.6;
  scene.add(under);
  // water volume: fog whose colour and density follow depth (set in update)
  scene.fog = new THREE.FogExp2('#0e4a62', 0.03);
  // rays: long thin additive beams slanting down from the surface
  const rayM = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: {uO: {value: 0.15}, uT: {value: 0}},
    vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
    fragmentShader: `uniform float uO, uT; varying vec2 vU; void main(){ float e = smoothstep(0.0, 0.5, vU.x)*smoothstep(1.0, 0.5, vU.x);
      float f = pow(vU.y, 1.6); gl_FragColor = vec4(vec3(0.6, 0.85, 0.9)*e*f*uO*(0.7 + 0.3*sin(uT*0.7 + vU.x*3.0)), 1.0); }`,
  });
  const rays = new THREE.Group();
  let s = 21;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1 + r() * 3, 70), rayM);
    m.position.set((r() - 0.5) * 26, -36, (r() - 0.5) * 26 - 6);
    m.rotation.set(0.2, r() * Math.PI, 0.25);
    rays.add(m);
  }
  scene.add(rays);
  // a school of small fish: instanced slivers circling slowly
  const fishG = new THREE.ConeGeometry(0.13, 0.7, 5).rotateX(Math.PI / 2);
  const fishM = new THREE.MeshStandardMaterial({color: '#c8dde2', emissive: '#2a4a55', metalness: 0.3, roughness: 0.4});
  const NF = 220;
  const fish = new THREE.InstancedMesh(fishG, fishM, NF);
  fish.frustumCulled = false;
  scene.add(fish);
  const fp = Array.from({length: NF}, () => [r(), r(), r()]);
  const dummy = new THREE.Object3D();
  const plank = motes(500, [-20, -120, -30, 40, 118, 40], {size: 0.05, color: '#cfe6e8', opacity: 0.45});
  scene.add(plank);
  scene.add(new THREE.HemisphereLight('#8ad0e0', '#03141c', 1.1));
  const sunL = new THREE.DirectionalLight('#e8f6ff', 1.2);
  sunL.position.set(10, 50, -10);
  scene.add(sunL);
  // the far sea floor: barely seen rocks in the dark
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400, 60, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: '#1a2a2a', roughness: 1}));
  const fpos = floor.geometry.attributes.position;
  for (let i = 0; i < fpos.count; i++) fpos.setY(i, Math.sin(fpos.getX(i) * 0.15) * Math.cos(fpos.getZ(i) * 0.12) * 3);
  floor.geometry.computeVertexNormals();
  floor.position.y = -130;
  scene.add(floor);

  const shots = {
    // the camera sinks through the surface and keeps going down, tilting to look below
    descend: (u, d, cam) => {
      rig(cam, u, d, {pos: [[-16, -4, 14], [-14, -16, 10], [-11, -28, 7]], look: [[0, -12, -8], [0, -28, -8], [0, -37, -8]], fov: [42, 46], drift: 0.4});
      return {exp: 1.1};
    },
    // looking up from the depths at the bright surface far above, the school passing
    lookUp: (u, d, cam) => {
      rig(cam, u, d, {pos: [[2, -40, 4], [-2, -46, 6]], look: [[0, 0, -6], [4, 0, -10]], fov: [48, 44], drift: 0.3});
      return {exp: 1.15};
    },
  };
  return {
    scene,
    shots,
    update(t, cam) {
      sky.update(t, cam);
      ocean.update(t, cam);
      const y = cam.position.y;
      const below = y < -0.4;
      sky.mesh.visible = ocean.mesh.visible = !below;
      under.visible = rays.visible = fish.visible = plank.visible = below;
      // deeper: darker and denser water, like light running out
      const k = Math.min(1, Math.max(0, -y / 110));
      scene.fog.color.setRGB(0.05 * (1 - k) + 0.005, 0.29 * (1 - k) + 0.02, 0.38 * (1 - k) + 0.035);
      scene.fog.density = below ? 0.012 + k * 0.022 : 0.0;
      if (below) scene.background = scene.fog.color.clone();
      else scene.background = null;
      rayM.uniforms.uO.value = 0.18 * (1 - k * 0.8);
      rayM.uniforms.uT.value = t;
      under.material.uniforms.uT.value = t;
      plank.userData.update(t);
      for (let i = 0; i < NF; i++) {
        const [a, b, c] = fp[i];
        const ang = t * 0.12 + a * Math.PI * 2;
        const rad = 7 + b * 5;
        dummy.position.set(Math.cos(ang) * rad, -36 + (c - 0.5) * 5 + Math.sin(t * 0.5 + a * 9) * 0.4, Math.sin(ang) * rad - 8);
        dummy.lookAt(Math.cos(ang + 0.1) * rad, dummy.position.y, Math.sin(ang + 0.1) * rad - 8);
        dummy.updateMatrix();
        fish.setMatrixAt(i, dummy.matrix);
      }
      fish.instanceMatrix.needsUpdate = true;
    },
  };
}
