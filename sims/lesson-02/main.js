import {film, phrases} from '../lessons/film.js';
import masjid from '../lessons/sets/masjid.js';
import horizon from '../lessons/sets/horizon.js';
import lantern from '../lessons/sets/lantern.js';
import mushaf from '../lessons/sets/mushaf.js';
import palms from '../lessons/sets/palms.js';
import paths from '../lessons/sets/paths.js';
import fieldbook from '../lessons/sets/fieldbook.js';
import WORDS from './words.json';
import AYAT from './ayat.json';
import {AUDIO_END, END, OFF, SHOTS, T0, at} from './shots.js';

// Lesson 2 of "10 Lessons From My Life" (Shaikh Mirza Yawar Baig): make the
// Sunnah of Rasulullah ﷺ your means of guidance. Times below are TALK seconds.

const AYAH = AYAT.map((a) => ({
  s: at(a.s), e: at(a.e), fi: 0.5, fo: 0.5, cls: 'ls-ayah',
  html: `<div class="ar${a.long ? ' long' : ''}">${a.ar}</div><div class="en">${a.en}</div><div class="ref">${a.ref}</div>`,
}));

// captions: the talk's words, with the recitation (shown on its card) taken out
const RECITE = [[1447.5, 1454.15]];
const words = WORDS.filter((w) => !RECITE.some(([a, b]) => w.start >= a && w.start < b));
const LINES = phrases(words, OFF - T0);

film({
  end: END,
  dis: 1.4,
  shots: SHOTS,
  fonts: ['400 1em "Instrument Serif"', 'italic 400 1em "Instrument Serif"', '700 1em Amiri', '400 1em "Amiri Quran"'],
  lines: LINES,
  cards: [
    {s: 0, e: OFF - 0.3, fi: 1.2, fo: 0.8, cls: 'ls-title', html: '<div class="k">Lesson 2 of 10</div><div class="t1">10 Lessons</div><div class="t2">From My Life</div><div class="by">Shaikh Mirza Yawar Baig</div>'},
    {s: OFF - 0.1, e: at(1418.0), fi: 1.0, fo: 1.0, cls: 'ls-lesson', html: '<div class="k">Lesson</div><div class="n">Two</div><div class="w">Make the Sunnah of Rasulullah ﷺ your means of guidance</div>'},
    ...AYAH,
    {s: at(1519.6), e: at(1522.0), fi: 0.4, fo: 0.5, cls: 'ls-ayah', html: '<div class="ar">وَأَقِيمُواْ ٱلصَّلَوٰةَ</div><div class="en">And establish prayer</div><div class="ref">Al-Qurʾān</div>'},
    {s: at(1531.3), e: at(1540.6), fi: 0.5, fo: 0.6, cls: 'ls-ayah hadith', html: '<div class="ar">صَلُّوا كَمَا رَأَيْتُمُونِي أُصَلِّي</div><div class="en">“Pray as you have seen me pray.”</div><div class="ref">Ṣaḥīḥ al-Bukhārī 631</div>'},
    {s: AUDIO_END - 0.4, e: END + 1, fi: 1.4, fo: 0.01, cls: 'ls-end', html: '<div class="k">Lesson 2</div><div class="w">Make the <em>Sunnah</em> your means of guidance.</div><div class="by">10 Lessons From My Life · Shaikh Mirza Yawar Baig</div>'},
  ],
  buildSets: async () => ({
    masjid: masjid({jamaah: true}),
    horizon: horizon(),
    lantern: lantern(),
    mushaf: mushaf(),
    palms: palms(),
    paths: paths(),
    fieldbook: fieldbook(),
  }),
});
