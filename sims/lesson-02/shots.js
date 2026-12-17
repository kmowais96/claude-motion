// Lesson 2's shot list, in TALK seconds (the lecture's own clock). The picture
// starts OFF seconds before the lesson's first word, under the title.
import TL from './timeline.json' with {type: 'json'};

export const {T0, OFF, AUDIO_END, END} = TL;
export const at = (s) => s - T0 + OFF;

// [talk second, set, shot, opts]
const S = [
  // title, then "make the Sunnah your means of guidance": a light carried through the dark
  [T0 - OFF, 'horizon', 'sunsetHigh'],
  [T0 + 0.2, 'lantern', 'follow'],
  // many good ways; only one with a guarantee
  [1418.4, 'paths', 'many'],
  [1427.0, 'paths', 'oneWay'],
  [1437.3, 'paths', 'walker'],
  [1447.4, 'mushaf', 'over'],
  // follow me, emulate me, imitate me
  [1454.3, 'paths', 'walker', {toff: at(1454.3) - 24}],
  [1466.7, 'horizon', 'ridgeWide'],
  [1477.0, 'horizon', 'sunset'],
  [1488.0, 'palms', 'oasis'],
  // the field book of the Qur'an
  [1496.2, 'fieldbook', 'rock'],
  [1502.8, 'fieldbook', 'theory'],
  [1509.8, 'fieldbook', 'pages', {toff: at(1509.8) - 0.5}],
  // aqimu-s-salah; pray as you have seen me pray
  [1518.9, 'masjid', 'jamaahWide'],
  [1530.5, 'masjid', 'jamaahRow'],
  [1541.0, 'paths', 'oneWay', {toff: at(1541.0) - 18}],
];
export const SHOTS = S.map(([s, a, b, o]) => [at(s), a, b, o]);
