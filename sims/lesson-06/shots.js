// Lesson 6's shot list, in TALK seconds. The picture starts OFF seconds before
// the lesson's first word, under the title.
import TL from './timeline.json' with {type: 'json'};

export const {T0, OFF, AUDIO_END, END} = TL;
export const at = (s) => s - T0 + OFF;
const SHOP = {toff: at(2907.7) - 2}; // one clock for the counter: the tally keeps growing
// "see the number of people you have benefited": one flame lights the next
const LAMPS = {toff: at(2921.0)};

// [talk second, set, shot, opts]
const S = [
  [T0 - OFF, 'shop', 'desk', SHOP],
  // consumption: buying and buying
  [2907.7, 'road', 'follow', {toff: at(2907.7) - 4}],
  [2915.2, 'shop', 'scale', SHOP],
  // contribution: the number of people you have benefited
  [2920.4, 'lamps', 'first', LAMPS],
  [2925.0, 'lamps', 'run', LAMPS],
  [2932.5, 'shop', 'desk', SHOP],
  // the son and his "share"
  [2943.3, 'house', 'garden', {toff: at(2943.3) - 20}],
  [2955.9, 'shop', 'scale', SHOP],
  [2965.1, 'shop', 'ledger', SHOP],
  [2976.5, 'shop', 'scale', SHOP],
  [2985.8, 'shop', 'ledger', SHOP],
  // dress up, perfume, the Mercedes, the tea
  [2991.1, 'shop', 'tea', SHOP],
  [2996.2, 'road', 'follow', {toff: at(2996.2) - 10}],
  [3001.8, 'shop', 'tea', SHOP],
  [3006.0, 'palms', 'oasis'],
  // what you measure exists
  [3011.1, 'shop', 'ledger', SHOP],
  [3020.4, 'shop', 'scale', SHOP],
  // what is in my control
  [3026.8, 'study', 'flame'],
  [3032.2, 'horizon', 'ridgeWide'],
  [3038.9, 'masjid', 'jamaahRow'],
  [3044.1, 'lamps', 'row', LAMPS],
];
export const SHOTS = S.map(([s, a, b, o]) => [at(s), a, b, o]);
