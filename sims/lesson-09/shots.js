// Lesson 9's shot list, in TALK seconds. The picture starts OFF seconds before
// the lesson's first word, under the title.
import TL from './timeline.json' with {type: 'json'};

export const {T0, OFF, AUDIO_END, END} = TL;
export const at = (s) => s - T0 + OFF;
const GLASS = {toff: -4}; // the hourglass runs once, over the whole lesson
const SHOP = {toff: at(3702.1) - 50};
const LAMPS = {toff: at(3654.6) - 30};

// [talk second, set, shot, opts]
const S = [
  [T0 - OFF, 'hourglass', 'desk', GLASS],
  [3643.5, 'paths', 'many'],
  [3652.2, 'hourglass', 'low', GLASS],
  // forget social media, forget these unending marriages
  [3654.6, 'lamps', 'run', LAMPS],
  [3660.7, 'study', 'room'],
  [3667.9, 'house', 'garden', {toff: at(3667.9) - 30}],
  [3675.2, 'lamps', 'row', LAMPS],
  // the day we were born the clock started ticking backwards
  [3689.0, 'hourglass', 'desk', GLASS],
  [3695.7, 'hourglass', 'low', GLASS],
  // resources: everything has a payoff and a price
  [3702.1, 'shop', 'scale', SHOP],
  [3714.2, 'shop', 'ledger', SHOP],
  [3722.4, 'shop', 'tea', SHOP],
  [3728.3, 'shop', 'desk', SHOP],
  [3735.7, 'shop', 'scale', SHOP],
  // say no politely; do not go
  [3740.2, 'lanen', 'door'],
  [3747.5, 'lanen', 'lane'],
  [3753.0, 'lanen', 'door'],
  [3758.5, 'study', 'flame'],
  // every single second accounted for
  [3764.1, 'shop', 'ledger', SHOP],
  // the final days, regrets
  [3773.6, 'horizon', 'sunset'],
  [3780.4, 'horizon', 'sunsetHigh'],
  [3788.3, 'river', 'flow'],
  [3793.7, 'river', 'valley'],
  // use every single moment
  [3797.3, 'hourglass', 'desk', GLASS],
  [3804.3, 'paths', 'many'],
  [3812.3, 'dnight', 'stars'],
  // politics, politics, politics
  [3815.9, 'study', 'shelves'],
  [3826.9, 'lanen', 'lane'],
  [3834.6, 'hourglass', 'low', GLASS],
  [3838.1, 'study', 'room'],
  [3846.1, 'hourglass', 'desk', GLASS],
];
export const SHOTS = S.map(([s, a, b, o]) => [at(s), a, b, o]);
