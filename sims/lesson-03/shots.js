// Lesson 3's shot list, in TALK seconds. The picture starts OFF seconds before
// the lesson's first word, under the title.
import TL from './timeline.json' with {type: 'json'};

export const {T0, OFF, AUDIO_END, END} = TL;
export const at = (s) => s - T0 + OFF;
// the lamps catch one from the next on one clock, from "you can pay forward"
const LAMPS = {toff: at(1608.8)};
// the phone's screen runs on the talk clock
const PHONE = {toff: OFF - T0};

// [talk second, set, shot, opts]
const S = [
  [T0 - OFF, 'masjid', 'dusk'],
  // good teachers; you can never repay anyone
  [1556.6, 'study', 'shelves'],
  [1565.0, 'house', 'garden'],
  [1578.1, 'house', 'mother'],
  [1591.4, 'house', 'cot'],
  // you cannot pay back; you can pay forward
  [1606.0, 'lamps', 'first', LAMPS],
  [1617.7, 'lamps', 'run', LAMPS],
  [1623.6, 'study', 'page'],
  [1633.2, 'lamps', 'row', LAMPS],
  [1640.6, 'study', 'room'],
  [1652.7, 'horizon', 'sunset'],
  // "doesn't she know?" — doesn't Allah know?
  [1661.3, 'house', 'garden', {toff: at(1661.3) - 20}],
  [1675.2, 'dnight', 'stars'],
  [1679.3, 'palms', 'dates'],
  [1690.1, 'lantern', 'follow'],
  [1700.9, 'masjid', 'behind'],
  [1715.5, 'masjid', 'jamaahRow'],
  [1732.0, 'palms', 'grove'],
  // whoever does not thank people has not thanked Allah
  [1743.2, 'lamps', 'row', LAMPS],
  [1763.4, 'horizon', 'ridgeWide'],
  [1777.1, 'study', 'flame'],
  // the phone and its statistics
  [1785.3, 'phone', 'desk', PHONE],
  [1804.6, 'phone', 'angle', PHONE],
  [1823.9, 'phone', 'screen', PHONE],
  [1841.0, 'phone', 'desk', PHONE],
  [1845.6, 'phone', 'screen', PHONE],
  [1856.9, 'dawn', 'dawn'],
];
export const SHOTS = S.map(([s, a, b, o]) => [at(s), a, b, o]);
