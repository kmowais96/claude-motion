// Lesson 4's shot list, in TALK seconds. The picture starts OFF seconds before
// the lesson's first word, under the title.
import TL from './timeline.json' with {type: 'json'};

export const {T0, OFF, AUDIO_END, END} = TL;
export const at = (s) => s - T0 + OFF;
const PHONE = {toff: OFF - T0};
const LIT = {toff: at(1945.7) - 120}; // the lamps long since all lit

// [talk second, set, shot, opts]
const S = [
  [T0 - OFF, 'room', 'wide'],
  // two pains; learn to love discipline
  [1869.3, 'horizon', 'ridge'],
  [1882.4, 'paths', 'walker'],
  [1895.0, 'masjid', 'jamaahWide'],
  [1908.4, 'study', 'page'],
  // talent is overrated
  [1927.0, 'paths', 'oneWay'],
  [1945.7, 'lamps', 'row', LIT],
  [1961.8, 'dnight', 'stars'],
  // speeches nobody remembers; write it down
  [1966.8, 'masjid', 'rows'],
  [1979.1, 'horizon', 'sunsetHigh'],
  [1984.6, 'fieldbook', 'pages', {toff: at(1984.6) - 0.5}],
  [1999.8, 'paths', 'many'],
  [2009.3, 'masjid', 'jamaahRow'],
  // the bed, the shoes, the car, the polish
  [2021.4, 'room', 'bed'],
  [2026.2, 'room', 'shoes'],
  [2034.4, 'road', 'follow', {toff: at(2034.4) - 4}],
  [2042.4, 'room', 'shine'],
  // take one thing off
  [2051.6, 'room', 'wide'],
  [2064.3, 'study', 'room'],
  [2077.6, 'palms', 'oasis'],
  [2089.0, 'mushaf', 'over'],
  // close the loop
  [2095.3, 'study', 'flame'],
  [2118.7, 'phone', 'desk', PHONE],
  [2129.4, 'phone', 'screen', PHONE],
  [2143.6, 'phone', 'angle', PHONE],
  [2153.6, 'horizon', 'sunset'],
  // a structured life, and the keto diet
  [2166.4, 'masjid', 'approach'],
  [2176.7, 'room', 'table'],
  [2192.0, 'room', 'wide'],
  [2205.4, 'room', 'table'],
  [2218.5, 'paths', 'oneWay', {toff: at(2218.5) - 30}],
  [2226.8, 'room', 'table'],
  [2246.5, 'phone', 'desk', PHONE],
  [2253.0, 'masjid', 'jamaahWide'],
];
export const SHOTS = S.map(([s, a, b, o]) => [at(s), a, b, o]);
