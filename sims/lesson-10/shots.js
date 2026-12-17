// Lesson 10's shot list, in TALK seconds. The picture starts OFF seconds before
// the lesson's first word, under the title. The talk's closing du'a ends it.
import TL from './timeline.json' with {type: 'json'};

export const {T0, OFF, AUDIO_END, END} = TL;
export const at = (s) => s - T0 + OFF;
const LAMPS = {toff: at(3991.7) - 20};

// [talk second, set, shot, opts]
const S = [
  [T0 - OFF, 'cosmos', 'heavens'],
  // one day we will meet Allah; we will be asked what did you do
  [3858.9, 'dnight', 'stars'],
  [3866.4, 'dnight', 'witness'],
  [3873.4, 'paths', 'many'],
  // social media: the illusion of having done something
  [3875.9, 'lanen', 'lane'],
  [3883.9, 'study', 'room'],
  [3890.0, 'lanen', 'door'],
  [3898.3, 'study', 'page'],
  [3906.2, 'horizon', 'ridgeWide'],
  [3911.1, 'river', 'valley'],
  [3918.6, 'lamps', 'first', {toff: at(3918.6)}],
  // get out of your comfort zone and go and create that change
  [3924.4, 'paths', 'oneWay'],
  [3931.9, 'caravan', 'line'],
  [3936.1, 'masjid', 'hall'],
  // do not waste your time; one day we have to meet Allah
  [3949.4, 'hourglass', 'desk', {toff: at(3949.4) - 200}],
  [3958.2, 'cosmos', 'heavens'],
  [3964.4, 'ddawn', 'dawn'],
  // the du'a
  [3973.6, 'masjid', 'jamaahWide'],
  [3978.8, 'masjid', 'dusk'],
  [3991.7, 'lamps', 'run', LAMPS],
  [3996.9, 'palms', 'dates'],
  [3999.5, 'ddawn', 'duaClose'],
  [4010.7, 'ddawn', 'dawn'],
  [4019.9, 'masjid', 'jamaahRow'],
  [4027.0, 'dnight', 'stars'],
  [4032.5, 'lanen', 'door'],
  [4037.8, 'masjid', 'rows'],
  [4042.0, 'caravan', 'line'],
  [4047.0, 'horizon', 'sunsetHigh'],
  [4053.9, 'masjid', 'approach'],
];
export const SHOTS = S.map(([s, a, b, o]) => [at(s), a, b, o]);
