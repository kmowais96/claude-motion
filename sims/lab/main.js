import {film} from '../lessons/film.js';
import house from '../lessons/sets/house.js';
import desert from '../lessons/sets/desert.js';
import deep from '../lessons/sets/deep.js';
import cosmos from '../lessons/sets/cosmos.js';
import palms from '../lessons/sets/palms.js';

const T = [['cosmos', 'earth'], ['cosmos', 'heavens'], ['cosmos', 'sunMoon'], ['cosmos', 'sunrise'], ['palms', 'grove'], ['palms', 'dates'], ['palms', 'oasis'], ['house', 'mother'], ['dawn', 'dawn'], ['deep', 'descend']];
film({
  end: T.length * 6,
  dis: 0.01,
  shots: T.map(([s, n], i) => [i * 6, s, n, {cut: true}]),
  buildSets: async () => ({house: house(), dawn: desert({mode: 'dawn'}), deep: deep(), cosmos: cosmos(), palms: palms()}),
  fade: () => 1,
});
