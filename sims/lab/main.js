import {film} from '../lessons/film.js';
import river from '../lessons/sets/river.js';

const T = [['r', 'bridge', 0], ['r', 'bridge', 0], ['r', 'bridgeWide', 0]];
film({
  end: T.length * 12,
  dis: 0.01,
  shots: T.map(([s, n, k], i) => [i * 12, s, n, {cut: true, toff: i === 1 ? 0 : i * 12 - 6}]),
  buildSets: async () => ({r: river()}),
  fade: () => 1,
});
