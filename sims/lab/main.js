import {film} from '../lessons/film.js';
import masjid from '../lessons/sets/masjid.js';
import paths from '../lessons/sets/paths.js';
import fieldbook from '../lessons/sets/fieldbook.js';

const T = [['jm', 'jamaahWide'], ['jm', 'jamaahRow'], ['paths', 'many'], ['paths', 'oneWay'], ['paths', 'walker'], ['paths', 'prints'], ['fb', 'rock'], ['fb', 'pages'], ['fb', 'theory']];
film({
  end: T.length * 10,
  dis: 0.01,
  shots: T.map(([s, n], i) => [i * 10, s, n, {cut: true}]),
  buildSets: async () => ({jm: masjid({jamaah: true}), paths: paths(), fb: fieldbook()}),
  fade: () => 1,
});
