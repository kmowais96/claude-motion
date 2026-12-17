// Lesson 8's shot list, in TALK seconds. The picture starts OFF seconds before
// the lesson's first word, under the title.
import TL from './timeline.json' with {type: 'json'};

export const {T0, OFF, AUDIO_END, END} = TL;
export const at = (s) => s - T0 + OFF;
const WHEEL = {toff: at(T0) - 30}; // one clock for the potter's wheel
const GOLF = {toff: at(3222.1) - 2}; // the first ball sets off as golf is named
const SHOP = {toff: at(3262.9) - 40};
const LAMPS = {toff: at(3332.9) - 30};

// [talk second, set, shot, opts]
const S = [
  [T0 - OFF, 'potter', 'wheel', WHEEL],
  [3161.8, 'potter', 'room', WHEEL],
  // the famous coach: winning is not everything, winning is the only thing
  [3166.0, 'field', 'wide'],
  [3172.6, 'field', 'lights'],
  [3177.7, 'field', 'tee'],
  [3188.6, 'field', 'lights'],
  [3193.4, 'field', 'tee'],
  [3202.5, 'field', 'wide'],
  // and I say that about quality
  [3206.3, 'potter', 'wheel', WHEEL],
  [3214.5, 'potter', 'shelf', WHEEL],
  // a hole in one, once in a blue moon; every single time is expertise
  [3222.1, 'golf', 'wide', GOLF],
  [3228.2, 'golf', 'putt', GOLF],
  [3233.6, 'golf', 'cup', GOLF],
  [3236.6, 'golf', 'putt', GOLF],
  [3242.6, 'golf', 'cup', GOLF],
  [3248.2, 'potter', 'board', WHEEL],
  [3253.6, 'potter', 'shelf', WHEEL],
  // you give a quality product every single time; they stop worrying about the price
  [3262.9, 'shop', 'desk', SHOP],
  [3271.1, 'potter', 'wheel', WHEEL],
  [3276.2, 'shop', 'scale', SHOP],
  [3282.2, 'shop', 'ledger', SHOP],
  [3286.0, 'shop', 'tea', SHOP],
  [3295.9, 'shop', 'desk', SHOP],
  [3305.1, 'shop', 'scale', SHOP],
  [3309.8, 'potter', 'shelf', WHEEL],
  [3313.9, 'potter', 'wheel', WHEEL],
  [3323.5, 'golf', 'putt', GOLF],
  // the most influential people give quality every single time
  [3332.9, 'lamps', 'row', LAMPS],
  [3343.3, 'masjid', 'approach'],
  [3348.3, 'masjid', 'jamaahRow'],
  // being late, the "sixth pillar"
  [3351.7, 'river', 'bank'],
  [3358.8, 'laned', 'wait'],
  [3364.8, 'laned', 'sandals'],
  [3370.4, 'masjid', 'rows'],
  // keep your promises
  [3373.6, 'mushaf', 'approach'],
  [3377.0, 'mushaf', 'over'],
  [3390.3, 'study', 'page'],
  [3398.2, 'laned', 'noon'],
  [3402.7, 'horizon', 'sunsetHigh'],
  // once in my life
  [3408.7, 'horizon', 'ridge'],
  [3418.2, 'study', 'flame'],
  [3426.2, 'study', 'page'],
  [3430.9, 'house', 'garden', {toff: at(3430.9) - 30}],
  [3436.4, 'caravan', 'line'],
  // Sri Lanka, Wilpattu, no signal
  [3443.5, 'villu', 'wide'],
  [3452.1, 'villu', 'lake'],
  [3459.6, 'villu', 'track'],
  [3466.8, 'villu', 'wide'],
  [3472.6, 'villu', 'lake'],
  [3477.8, 'horizon', 'sunset'],
  [3488.3, 'house', 'garden', {toff: at(3488.3) - 60}],
  [3497.6, 'river', 'flow'],
  [3503.6, 'villu', 'rock'],
  [3510.7, 'villu', 'lake'],
  // keeping your word is our izzah
  [3513.6, 'lamps', 'row', LAMPS],
  [3521.0, 'palms', 'oasis'],
  [3526.8, 'potter', 'wheel', WHEEL],
  [3529.6, 'horizon', 'ridge'],
  [3536.0, 'masjid', 'jamaahWide'],
  [3545.2, 'caravan', 'wide'],
  [3554.7, 'caravan', 'halt'],
  [3561.8, 'laned', 'noon'],
  [3568.9, 'larks', 'field'],
  [3578.6, 'horizon', 'ridgeWide'],
  [3587.2, 'dnight', 'stars'],
  // look in the mirror
  [3597.8, 'study', 'flame'],
  [3604.6, 'study', 'room'],
  [3610.9, 'paths', 'oneWay'],
  [3616.8, 'horizon', 'sunset'],
  [3623.0, 'potter', 'wheel', WHEEL],
];
export const SHOTS = S.map(([s, a, b, o]) => [at(s), a, b, o]);
