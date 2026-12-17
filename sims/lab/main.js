import {film} from '../lessons/film.js';
import green from '../lessons/sets/green.js';
import {rig} from '../oak-film/lib.js';

const T = [['g', 'top'], ['g', 'putt'], ['g', 'cup'], ['g', 'wide']];
film({
  end: T.length * 10,
  dis: 0.01,
  shots: T.map(([s, n], i) => [i * 10, s, n, {cut: true, toff: i * 10}]),
  buildSets: async () => {
    const g = green();
    g.shots.top = (u, d, cam) => rig(cam, u, d, {pos: [[0, 30, 0.01], [0, 30, 0.01]], look: [[0, 0, 0], [0, 0, 0]], fov: [50, 50]});
    g.shots.side = (u, d, cam) => rig(cam, u, d, {pos: [[0, 3, 25], [0, 3, 25]], look: [[0, 1, 0], [0, 1, 0]], fov: [50, 50]});
    return {g};
  },
  fade: () => 1,
});
