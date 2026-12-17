import {film, phrases} from '../lessons/film.js';
import horizon from '../lessons/sets/horizon.js';
import study from '../lessons/sets/study.js';
import lamps from '../lessons/sets/lamps.js';
import house from '../lessons/sets/house.js';
import shop from '../lessons/sets/shop.js';
import lane from '../lessons/sets/lane.js';
import river from '../lessons/sets/river.js';
import paths from '../lessons/sets/paths.js';
import desert from '../lessons/sets/desert.js';
import hourglass from '../lessons/sets/hourglass.js';
import WORDS from './words.json';
import {AUDIO_END, END, OFF, SHOTS, T0, at} from './shots.js';

// Lesson 9 of "10 Lessons From My Life" (Shaikh Mirza Yawar Baig): life is
// finite. Times below are TALK seconds.

const LINES = phrases(WORDS, OFF - T0);

film({
  end: END,
  dis: 1.4,
  shots: SHOTS,
  fonts: ['400 1em "Instrument Serif"', 'italic 400 1em "Instrument Serif"', '700 1em Amiri', '400 1em "Amiri Quran"'],
  lines: LINES,
  cards: [
    {s: 0, e: OFF - 0.3, fi: 1.2, fo: 0.8, cls: 'ls-title', html: '<div class="k">Lesson 9 of 10</div><div class="t1">10 Lessons</div><div class="t2">From My Life</div><div class="by">Shaikh Mirza Yawar Baig</div>'},
    {s: OFF - 0.1, e: at(3649.0), fi: 1.0, fo: 0.8, cls: 'ls-lesson', html: '<div class="k">Lesson</div><div class="n">Nine</div><div class="w">Life is finite</div>'},
    {s: at(3689.2), e: at(3695.9), fi: 0.6, fo: 0.6, cls: 'ls-quote', html: '<div>The day we were born,<br><em>the clock started ticking backwards.</em></div>'},
    {s: at(3722.6), e: at(3728.0), fi: 0.6, fo: 0.6, cls: 'ls-quote', html: '<div>Everything has a payoff,<br><em>and everything has a price.</em></div>'},
    {s: at(3797.6), e: at(3804.3), fi: 0.6, fo: 0.6, cls: 'ls-quote', html: '<div>Use every single moment of your life.<br><em>It is the only moment we have.</em></div>'},
    {s: AUDIO_END - 0.4, e: END + 1, fi: 1.4, fo: 0.01, cls: 'ls-end', html: '<div class="k">Lesson 9</div><div class="w">Life is finite.<br><em>Don\'t waste it.</em></div><div class="by">10 Lessons From My Life · Shaikh Mirza Yawar Baig</div>'},
  ],
  buildSets: async () => ({
    horizon: horizon(),
    study: study(),
    lamps: lamps(),
    house: house(),
    shop: shop(),
    lanen: lane({mode: 'night'}),
    river: river(),
    paths: paths(),
    dnight: desert({mode: 'night'}),
    hourglass: hourglass(),
  }),
});
