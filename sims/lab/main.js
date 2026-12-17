import {film} from '../lessons/film.js';
import lane from '../lessons/sets/lane.js';

const T = [['n', 'lane'], ['n', 'ewer'], ['n', 'door'], ['d', 'noon'], ['d', 'sandals'], ['d', 'wait']];
film({
  end: T.length * 10,
  dis: 0.01,
  shots: T.map(([s, n], i) => [i * 10, s, n, {cut: true}]),
  buildSets: async () => ({n: lane({mode: 'night'}), d: lane({mode: 'noon'})}),
  fade: () => 1,
});
