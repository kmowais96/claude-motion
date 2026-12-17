import {film, phrases} from '../lessons/film.js';
import masjid from '../lessons/sets/masjid.js';
import river from '../lessons/sets/river.js';
import house from '../lessons/sets/house.js';
import paths from '../lessons/sets/paths.js';
import lamps from '../lessons/sets/lamps.js';
import potter from '../lessons/sets/potter.js';
import WORDS from './words.json';
import {AUDIO_END, END, OFF, SHOTS, T0, at} from './shots.js';

// Lesson 7 of "10 Lessons From My Life" (Shaikh Mirza Yawar Baig): relationships
// are more important than arguments, but not more important than principles.
// Times below are TALK seconds.

const LINES = phrases(WORDS, OFF - T0);

film({
  end: END,
  dis: 1.4,
  shots: SHOTS,
  fonts: ['400 1em "Instrument Serif"', 'italic 400 1em "Instrument Serif"', '700 1em Amiri', '400 1em "Amiri Quran"'],
  lines: LINES,
  cards: [
    {s: 0, e: OFF - 0.3, fi: 1.2, fo: 0.8, cls: 'ls-title', html: '<div class="k">Lesson 7 of 10</div><div class="t1">10 Lessons</div><div class="t2">From My Life</div><div class="by">Shaikh Mirza Yawar Baig</div>'},
    {s: OFF - 0.1, e: at(3060.6), fi: 1.0, fo: 0.8, cls: 'ls-lesson', html: '<div class="k">Lesson</div><div class="n">Seven</div><div class="w">Relationships are more important<br>than arguments, but not<br>more important than principles</div>'},
    {s: at(3098.1), e: at(3104.8), fi: 0.6, fo: 0.6, cls: 'ls-quote', html: '<div>Show respect, <em>you gain respect.</em></div>'},
    {s: at(3105.6), e: at(3111.3), fi: 0.6, fo: 0.6, cls: 'ls-quote', html: '<div>Value <em>people,</em> not things.</div>'},
    {s: AUDIO_END - 0.4, e: END + 1, fi: 1.4, fo: 0.01, cls: 'ls-end', html: '<div class="k">Lesson 7</div><div class="w">Lose the argument. <em>Keep the relationship.</em><br>Never the principle.</div><div class="by">10 Lessons From My Life · Shaikh Mirza Yawar Baig</div>'},
  ],
  buildSets: async () => ({
    masjid: masjid({jamaah: true}),
    river: river(),
    house: house(),
    paths: paths(),
    lamps: lamps(),
    potter: potter(),
  }),
});
