import {film, phrases} from '../lessons/film.js';
import masjid from '../lessons/sets/masjid.js';
import horizon from '../lessons/sets/horizon.js';
import study from '../lessons/sets/study.js';
import lantern from '../lessons/sets/lantern.js';
import desert from '../lessons/sets/desert.js';
import house from '../lessons/sets/house.js';
import palms from '../lessons/sets/palms.js';
import lamps from '../lessons/sets/lamps.js';
import phone from '../lessons/sets/phone.js';
import WORDS from './words.json';
import AYAT from './ayat.json';
// what is typed on the phone, in talk seconds (from the talk's word timings)
import ev from './phone.json';
import {AUDIO_END, END, OFF, SHOTS, T0, at} from './shots.js';

// Lesson 3 of "10 Lessons From My Life" (Shaikh Mirza Yawar Baig): gratitude.
// Times below are TALK seconds.

const AYAH = AYAT.map((a) => ({
  s: at(a.s), e: at(a.e), fi: 0.5, fo: 0.5, cls: 'ls-ayah',
  html: `<div class="ar${a.long ? ' long' : ''}">${a.ar}</div><div class="en">${a.en}</div><div class="ref">${a.ref}</div>`,
}));

const RECITE = [[1679.35, 1685.7]];
const words = WORDS.filter((w) => !RECITE.some(([a, b]) => w.start >= a && w.start < b));
const LINES = phrases(words, OFF - T0);

film({
  end: END,
  dis: 1.4,
  shots: SHOTS,
  fonts: ['400 1em "Instrument Serif"', 'italic 400 1em "Instrument Serif"', '700 1em Amiri', '400 1em "Amiri Quran"'],
  lines: LINES,
  cards: [
    {s: 0, e: OFF - 0.3, fi: 1.2, fo: 0.8, cls: 'ls-title', html: '<div class="k">Lesson 3 of 10</div><div class="t1">10 Lessons</div><div class="t2">From My Life</div><div class="by">Shaikh Mirza Yawar Baig</div>'},
    {s: OFF - 0.1, e: at(1556.4), fi: 1.0, fo: 1.0, cls: 'ls-lesson', html: '<div class="k">Lesson</div><div class="n">Three</div><div class="w">Gratitude</div>'},
    {s: at(1609.2), e: at(1612.8), fi: 0.6, fo: 0.6, cls: 'ls-quote', html: '<div>You cannot pay back.<br>You can <em>pay forward.</em></div>'},
    ...AYAH,
    {s: at(1748.5), e: at(1762.0), fi: 0.6, fo: 0.6, cls: 'ls-ayah hadith', html: '<div class="ar">مَنْ لَمْ يَشْكُرِ النَّاسَ لَمْ يَشْكُرِ اللَّهَ</div><div class="en">“Whoever does not thank people has not thanked Allah.”</div><div class="ref">Jāmiʿ at-Tirmidhī 1954</div>'},
    {s: AUDIO_END - 0.4, e: END + 1, fi: 1.4, fo: 0.01, cls: 'ls-end', html: '<div class="k">Lesson 3</div><div class="w">Always, always, always <em>thank.</em></div><div class="by">10 Lessons From My Life · Shaikh Mirza Yawar Baig</div>'},
  ],
  buildSets: async () => ({
    masjid: masjid({jamaah: true}),
    horizon: horizon(),
    study: study(),
    lantern: lantern(),
    dnight: desert({mode: 'night'}),
    dawn: desert({mode: 'dawn'}),
    house: house(),
    palms: palms(),
    lamps: lamps(),
    phone: phone({ev}),
  }),
});
