import * as THREE from 'three';

let tex = null;
/** A soft round glow (radial falloff) for sprites: halos around flames and lamps. */
export function glowTex() {
  if (tex) return tex;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const x = cv.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.2, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.15)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  tex = new THREE.CanvasTexture(cv);
  return tex;
}

/** An additive glow sprite. */
export function glow(color, size, opacity = 0.5) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
  s.scale.setScalar(size);
  return s;
}
