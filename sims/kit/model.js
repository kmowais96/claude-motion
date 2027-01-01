import * as THREE from 'three';

/**
 * A generate-3d model exported with sims/kit/model-export.mjs, as a three.js group.
 *
 *   import LAMP from './lamp.json';
 *   const lamp = modelMesh(LAMP, {scale: 0.01});   // cm → scene units
 *   scene.add(lamp);
 *   lamp.userData.pose(o);                          // 0 closed … 1 open, if exported with --poses
 *
 * Solid, glowing and glass faces get their own material so bloom only catches
 * what shines. Materials stay matte (roughness 0.6) so they read in video.
 */
export function modelMesh(data, {scale = 0.01, roughness = 0.6, metalness = 0, glow = 1.4} = {}) {
  const group = new THREE.Group();
  const kinds = [
    new THREE.MeshStandardMaterial({vertexColors: true, roughness, metalness, side: THREE.DoubleSide}),
    new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1, emissive: 0xffffff, emissiveIntensity: glow, side: THREE.DoubleSide}),
    new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.3, transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide}),
    new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.1, transparent: true, opacity: 0.17, depthWrite: false, side: THREE.DoubleSide}),
  ];
  kinds[1].onBeforeCompile = (s) => {  // emissive takes the face color, not white
    s.fragmentShader = s.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive * vColor;');
  };
  const parts = [];
  for (let k = 0; k < 4; k++) {
    const idx = [];
    for (let i = 0; i < data.kind.length; i++) if (data.kind[i] === k) idx.push(i);
    if (!idx.length) continue;
    const pick = (arr) => { const a = new Float32Array(idx.length * 3); idx.forEach((i, n) => a.set(arr.slice(i * 3, i * 3 + 3), n * 3)); return a; };
    const geo = new THREE.BufferGeometry();
    const frames = data.frames.map(pick);
    geo.setAttribute('position', new THREE.BufferAttribute(frames.at(-1).slice(), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(pick(data.color), 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, kinds[k]);
    mesh.renderOrder = k >= 2 ? 1 : 0;
    group.add(mesh);
    parts.push({geo, frames});
  }
  group.scale.setScalar(scale);
  // Pose is a pure function of o: lerp between the two nearest exported frames.
  group.userData.pose = (o) => {
    for (const {geo, frames} of parts) {
      if (frames.length < 2) continue;
      const x = Math.min(1, Math.max(0, o)) * (frames.length - 1), i = Math.min(frames.length - 2, Math.floor(x)), t = x - i;
      const a = frames[i], b = frames[i + 1], p = geo.attributes.position.array;
      for (let n = 0; n < p.length; n++) p[n] = a[n] + (b[n] - a[n]) * t;
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();
    }
  };
  return group;
}
