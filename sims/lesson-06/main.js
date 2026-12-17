import {film, phrases} from '../lessons/film.js';
import masjid from '../lessons/sets/masjid.js';
import horizon from '../lessons/sets/horizon.js';
import study from '../lessons/sets/study.js';
import palms from '../lessons/sets/palms.js';
import road from '../lessons/sets/road.js';
import lamps from '../lessons/sets/lamps.js';
import house from '../lessons/sets/house.js';
import shop from '../lessons/sets/shop.js';
import WORDS from './words.json';
import {AUDIO_END, END, OFF, SHOTS, T0, at} from './shots.js';

// Lesson 6 of "10 Lessons From My Life" (Shaikh Mirza Yawar Baig): focus on
// contribution, not on consumption. Times below are TALK seconds.

const LINES = phrases(WORDS, OFF - T0);

film({
  end: END,
  dis: 1.4,
  shots: SHOTS,
  fonts: ['400 1em "Instrument Serif"', 'italic 400 1em "Instrument Serif"', '700 1em Amiri', '400 1em "Amiri Quran"'],
  lines: LINES,
  cards: [
    {s: 0, e: OFF - 0.3, fi: 1.2, fo: 0.8, cls: 'ls-title', html: '<div class="k">Lesson 6 of 10</div><div class="t1">10 Lessons</div><div class="t2">From My Life</div><div class="by">Shaikh Mirza Yawar Baig</div>'},
    {s: OFF - 0.1, e: at(2907.4), fi: 1.0, fo: 0.8, cls: 'ls-lesson', html: '<div class="k">Lesson</div><div class="n">Six</div><div class="w">Contribution,<br>not consumption</div>'},
    {s: at(2922.5), e: at(2928.6), fi: 0.6, fo: 0.6, cls: 'ls-quote', html: '<div>You want to see how powerful you are?<br>See the <em>number of people you have benefited.</em></div>'},
    {s: at(3015.2), e: at(3020.3), fi: 0.6, fo: 0.6, cls: 'ls-quote', html: '<div>What you measure exists.<br>What you measure, <em>you can control.</em></div>'},
    {s: at(3029.9), e: at(3037.0), fi: 0.6, fo: 0.6, cls: 'ls-quote', html: '<div>I will not allow what is not in my control<br>to prevent me from doing <em>what is in my control.</em></div>'},
    {s: AUDIO_END - 0.4, e: END + 1, fi: 1.4, fo: 0.01, cls: 'ls-end', html: '<div class="k">Lesson 6</div><div class="w">Focus on <em>contribution,</em><br>not on consumption.</div><div class="by">10 Lessons From My Life · Shaikh Mirza Yawar Baig</div>'},
  ],
  buildSets: async () => ({
    masjid: masjid({jamaah: true}),
    horizon: horizon(),
    study: study(),
    palms: palms(),
    road: road(),
    lamps: lamps(),
    house: house(),
    shop: shop(),
  }),
});
