import * as THREE from 'three';

/**
 * A starfield on a far sphere that follows the camera. Points are drawn at a
 * fixed pixel size (2–3.5 px) so the painterly filter keeps them; a few twinkle.
 * band: how strongly stars gather along a Milky Way great circle.
 */
export function starfield(n = 5000, {seed = 7, band = 0.55, radius = 2800, size = 2.6, minY = -0.05} = {}) {
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const pos = [], col = [], ph = [];
  const axis = new THREE.Vector3(0.35, 0.8, -0.48).normalize(); // the band's pole
  const v = new THREE.Vector3();
  while (pos.length < n * 3) {
    v.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1);
    if (v.lengthSq() > 1 || v.lengthSq() < 0.01) continue;
    v.normalize();
    if (v.y < minY) continue;
    const inBand = Math.exp(-(v.dot(axis) ** 2) / 0.02);
    if (r() > (1 - band) + band * inBand) continue;
    pos.push(v.x * radius, v.y * radius, v.z * radius);
    const b = 0.35 + r() ** 3 * 1.4;
    const warm = r();
    col.push(b * (0.85 + 0.15 * warm), b * 0.9, b * (1.05 - 0.2 * warm));
    ph.push(r() * 100);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('ph', new THREE.Float32BufferAttribute(ph, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: {uT: {value: 0}, uSize: {value: size}, uO: {value: 1}},
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `attribute vec3 color; attribute float ph; uniform float uT, uSize; varying vec3 vC;
void main(){ vC = color*(0.8 + 0.2*sin(uT*1.7 + ph)); gl_PointSize = uSize*(0.7 + 0.6*fract(ph*7.31)); vec4 p = projectionMatrix*modelViewMatrix*vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `uniform float uO; varying vec3 vC; void main(){ vec2 q = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.1, length(q)); gl_FragColor = vec4(vC*a*uO, 1.0); }`,
  });
  const p = new THREE.Points(g, mat);
  p.frustumCulled = false;
  p.renderOrder = -0.5;
  p.userData.update = (t, cam) => {
    mat.uniforms.uT.value = t;
    p.position.copy(cam.position);
  };
  return p;
}
