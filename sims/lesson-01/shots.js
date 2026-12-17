// Lesson 1's shot list. Everything is written in TALK seconds; the picture runs
// OFF seconds ahead (a silent title before the talk begins).
import {SHOTS as OAK} from '../oak-film/shots.js';
import TL from './timeline.json' with {type: 'json'};

export const {OFF, AUDIO_END, END} = TL;
export const at = (s) => s + OFF;

// talk second where the oak film's main section starts, and its clip → talk map
export const OAK_IN = 581.6, OAK_MAIN = 15.45;
export const oakToTalk = (v) => v - OAK_MAIN + OAK_IN;
export const OAK_OUT = 1007.9;

// [talk second, set, shot, opts]
const S = [
  // opening: niyyah and the "last lecture"
  [-OFF, 'masjid', 'approach'],
  [13.2, 'masjid', 'hall'],
  [26.4, 'masjid', 'rows'],
  [41.2, 'masjid', 'behind'],
  [50.0, 'horizon', 'sunset'],
  [60.9, 'horizon', 'sunsetHigh'],
  [72.4, 'horizon', 'ridgeWide'],
  [84.1, 'horizon', 'ridge'],
  [96.4, 'dawn', 'dawn'],
  [103.8, 'study', 'shelves'],
  [117.2, 'study', 'page'],
  [134.2, 'study', 'flame'],
  [150.6, 'study', 'room'],
  [162.7, 'lantern', 'follow'],
  [183.4, 'lantern', 'above'],
  [198.3, 'lantern', 'low'],
  [211.2, 'masjid', 'dusk'],
  [228.9, 'horizon', 'ridge'],
  [238.9, 'lantern', 'follow'],
  [258.6, 'black', 'title'],
  // Lesson 1
  [268.2, 'dnight', 'stars', {cut: true}],
  [289.2, 'dnight', 'witness'],
  [303.6, 'cosmos', 'earth'],
  [315.9, 'deep', 'descend'],
  [327.2, 'deep', 'lookUp'],
  [334.2, 'mushaf', 'approach'],
  [348.4, 'mushaf', 'over'],
  [362.4, 'mushaf', 'wide'],
  [367.3, 'cosmos', 'heavens'],
  [382.0, 'study', 'shelves'],
  [399.1, 'palms', 'oasis'],
  [415.4, 'palms', 'grove'],
  [434.9, 'horizon', 'sunset'],
  [454.6, 'house', 'garden'],
  [473.5, 'house', 'cot'],
  [480.7, 'house', 'mother'],
  [501.8, 'palms', 'dates'],
  [512.7, 'cosmos', 'earth'],
  [520.2, 'larks', 'field'],
  [532.7, 'larks', 'nest'],
  [545.7, 'larks', 'snake'],
  [559.3, 'larks', 'blade'],
  [567.6, 'larks', 'bladeDown'],
  // the oak (the oak film's main section, each shot on the oak film's clock)
  ...OAK.filter(([v, s]) => v >= OAK_MAIN && s !== 'black').map(([v, s, n]) => [oakToTalk(v), s, n, {toff: at(OAK_IN - OAK_MAIN)}]),
  // Allah introduces Himself: through His creation and His Book
  [OAK_OUT, 'cosmos', 'sunrise'],
  [1022.9, 'mushaf', 'over'],
  [1034.0, 'horizon', 'sunsetHigh'],
  [1038.7, 'palms', 'dates'],
  // Ayat al-Kursi
  [1048.9, 'dnight', 'stars'],
  [1066.0, 'cosmos', 'earth'],
  [1076.0, 'dnight', 'witness'],
  [1088.0, 'cosmos', 'heavens'],
  // takbir, then al-Hashr 59:22–24
  [1101.5, 'masjid', 'dusk'],
  [1115.1, 'cosmos', 'sunrise'],
  [1126.1, 'horizon', 'ridgeWide'],
  [1144.6, 'palms', 'oasis'],
  // al-Ikhlas
  [1161.1, 'dawn', 'dawn'],
  // ar-Rahman 55:1–13
  [1172.4, 'mushaf', 'wide'],
  [1188.8, 'cosmos', 'sunMoon'],
  [1193.5, 'night', 'tiltDown', {toff: at(1193.5) - 15.45}],
  [1197.3, 'horizon', 'sunsetHigh'],
  [1203.6, 'horizon', 'sunset'],
  [1213.6, 'land', 'flyover', {toff: at(1213.6) - 43.8}],
  [1218.6, 'palms', 'dates'],
  [1225.1, 'larks', 'field'],
  [1231.0, 'cosmos', 'earth'],
  [1238.6, 'cosmos', 'heavens'],
  // make dua: turn to Allah first
  [1257.1, 'dawn', 'duaClose'],
  [1278.4, 'study', 'room'],
  [1289.3, 'study', 'flame'],
  [1310.8, 'palms', 'grove'],
  // life and death are in the hands of Allah
  [1317.8, 'road', 'pass', {toff: at(1317.8) + 3.5}],
  [1328.7, 'road', 'follow', {toff: at(1328.7) - 4}],
  [1343.4, 'road', 'empty'],
  [1355.8, 'road', 'follow', {toff: at(1355.8) - 30}],
  [1378.0, 'horizon', 'sunset'],
  [1392.7, 'masjid', 'rows'],
];
export const SHOTS = S.map(([s, a, b, o]) => [at(s), a, b, o]);
// the oak's title card sits on 'black' in the oak film; here the series title does
export const TITLE = [258.6, 268.2];

