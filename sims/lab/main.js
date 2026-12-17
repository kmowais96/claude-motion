import {film} from '../lessons/film.js';
import hourglass from '../lessons/sets/hourglass.js';

const T = [['h', 'neck'], ['a', 'neck'], ['b', 'neck']];
film({
  end: T.length * 10,
  dis: 0.01,
  shots: T.map(([s, n], i) => [i * 10, s, n, {cut: true, toff: i * 10 - 100}]),
  buildSets: async () => {
    const a = hourglass(), b = hourglass();
    a.scene.traverse((o) => { if (o.geometry && o.geometry.type === 'LatheGeometry') o.visible = false; });
    b.scene.traverse((o) => { if (o.material && o.material.isShaderMaterial) o.visible = false; });
    return {h: hourglass(), a, b};
  },
  fade: () => 1,
});
