// Lesson 5's shot list, in TALK seconds. The picture starts OFF seconds before
// the lesson's first word, under the title.
import TL from './timeline.json' with {type: 'json'};

export const {T0, OFF, AUDIO_END, END} = TL;
export const at = (s) => s - T0 + OFF;
// "knowledge increases with sharing": the lamps catch one from the next on one clock
const LAMPS = {toff: at(2367.2)};
const LIT = {toff: at(2860) - 120}; // the lamps long since all lit

// [talk second, set, shot, opts]
const S = [
  [T0 - OFF, 'study', 'shelves'],
  // learning is like breathing
  [2259.0, 'horizon', 'ridge'],
  [2268.5, 'study', 'flame'],
  [2274.1, 'fieldbook', 'pages', {toff: at(2274.1) - 0.5}],
  // pranayama, the gym: breathing to a pattern
  [2281.6, 'larks', 'field'],
  [2294.6, 'paths', 'walker'],
  [2307.5, 'horizon', 'sunsetHigh'],
  [2324.1, 'study', 'flame'],
  // everybody learns; experience
  [2337.1, 'paths', 'many'],
  [2352.8, 'palms', 'dates'],
  [2361.3, 'palms', 'grove'],
  // knowledge increases with sharing
  [2366.2, 'lamps', 'first', LAMPS],
  // Imam Ghazali and the robbers
  [2374.1, 'caravan', 'wide'],
  [2381.2, 'caravan', 'line'],
  [2388.5, 'caravan', 'halt'],
  [2393.7, 'caravan', 'bags'],
  [2405.0, 'caravan', 'halt'],
  [2411.2, 'caravan', 'bags'],
  [2417.4, 'caravan', 'fire'],
  // adab; the books of Imam ash-Shafi'i
  [2432.9, 'mushaf', 'over'],
  [2445.6, 'study', 'room'],
  [2456.5, 'study', 'page'],
  // Imam Malik's thousands of students, and only one ash-Shafi'i
  [2461.8, 'masjid', 'jamaahWide'],
  [2477.3, 'masjid', 'behind'],
  [2489.7, 'masjid', 'hall'],
  // the teacher is like a river
  [2506.7, 'river', 'valley'],
  [2513.5, 'river', 'flow'],
  [2522.2, 'river', 'bank'],
  [2537.4, 'house', 'garden', {toff: at(2537.4) - 20}],
  [2545.9, 'river', 'across'],
  // Abdullah ibn Abbas, the night of tahajjud
  [2560.8, 'dnight', 'stars'],
  [2569.8, 'lanen', 'lane'],
  [2582.1, 'lanen', 'door'],
  [2592.1, 'lanen', 'ewer'],
  [2610.6, 'lanen', 'lane'],
  [2622.3, 'lanen', 'door'],
  [2632.8, 'masjid', 'rows'],
  // the day you discount the ustadh
  [2644.9, 'horizon', 'sunset'],
  // seena ba seena; the dua of the ustadh
  [2653.8, 'masjid', 'jamaahRow'],
  [2663.2, 'phone', 'desk', {toff: OFF - T0}],
  [2670.4, 'dawn', 'dawn'],
  [2682.6, 'mushaf', 'over'],
  // the same Abdullah ibn Abbas, years later, at a door at noon
  [2688.1, 'palms', 'oasis'],
  [2700.4, 'study', 'page'],
  [2710.2, 'laned', 'noon'],
  [2721.4, 'laned', 'sandals'],
  [2732.6, 'laned', 'wait'],
  [2743.3, 'laned', 'noon'],
  [2763.8, 'laned', 'sandals'],
  [2779.0, 'laned', 'wait'],
  // till today I have teachers
  [2797.5, 'masjid', 'rows'],
  [2804.7, 'dnight', 'witness'],
  [2817.0, 'masjid', 'behind'],
  [2828.1, 'study', 'room'],
  [2843.5, 'paths', 'oneWay'],
  [2855.7, 'horizon', 'ridgeWide'],
  [2869.5, 'masjid', 'jamaahWide'],
  [2883.0, 'lamps', 'row', LIT],
  [2894.7, 'study', 'flame'],
];
export const SHOTS = S.map(([s, a, b, o]) => [at(s), a, b, o]);
