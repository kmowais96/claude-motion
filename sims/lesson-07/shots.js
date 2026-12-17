// Lesson 7's shot list, in TALK seconds. The picture starts OFF seconds before
// the lesson's first word, under the title.
import TL from './timeline.json' with {type: 'json'};

export const {T0, OFF, AUDIO_END, END} = TL;
export const at = (s) => s - T0 + OFF;
// one clock for the river: the two walkers are on the bridge as the lesson is repeated
const RIVER = {toff: at(3061.0) - 12};
// one clock for the wheel: bowl after bowl after bowl
const WHEEL = {toff: at(3111.7) - 2};

// [talk second, set, shot, opts]
const S = [
  [T0 - OFF, 'river', 'flow', RIVER],
  // relationships are more important than arguments
  [3049.2, 'river', 'bank', RIVER],
  [3061.0, 'river', 'bridge', RIVER],
  // lose the argument, maintain the relationship
  [3067.3, 'river', 'bridgeWide', RIVER],
  [3073.1, 'house', 'garden', {toff: at(3073.1) - 30}],
  // but a matter of principle: obedience of Allah, the Sunnah
  [3078.8, 'masjid', 'jamaahRow'],
  [3086.4, 'paths', 'oneWay'],
  [3091.6, 'river', 'valley', RIVER],
  // show respect, you gain respect
  [3098.1, 'masjid', 'jamaahWide'],
  // value people, not things
  [3105.4, 'lamps', 'row', {toff: at(3105.4) - 30}],
  // insist on quality
  [3111.7, 'potter', 'wheel', WHEEL],
  [3118.9, 'potter', 'room', WHEEL],
  [3124.1, 'potter', 'shelf', WHEEL],
  [3131.0, 'potter', 'wheel', WHEEL],
  [3136.9, 'potter', 'board', WHEEL],
  [3144.9, 'potter', 'shelf', WHEEL],
  [3150.0, 'potter', 'wheel', WHEEL],
];
export const SHOTS = S.map(([s, a, b, o]) => [at(s), a, b, o]);
