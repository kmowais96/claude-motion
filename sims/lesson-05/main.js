import {film, phrases} from '../lessons/film.js';
import masjid from '../lessons/sets/masjid.js';
import horizon from '../lessons/sets/horizon.js';
import study from '../lessons/sets/study.js';
import desert from '../lessons/sets/desert.js';
import mushaf from '../lessons/sets/mushaf.js';
import palms from '../lessons/sets/palms.js';
import road from '../lessons/sets/road.js';
import paths from '../lessons/sets/paths.js';
import fieldbook from '../lessons/sets/fieldbook.js';
import lamps from '../lessons/sets/lamps.js';
import phone from '../lessons/sets/phone.js';
import larks from '../lessons/sets/larks.js';
import house from '../lessons/sets/house.js';
import river from '../lessons/sets/river.js';
import caravan from '../lessons/sets/caravan.js';
import lane from '../lessons/sets/lane.js';
import WORDS from './words.json';
import {AUDIO_END, END, OFF, SHOTS, T0, at} from './shots.js';

// Lesson 5 of "10 Lessons From My Life" (Shaikh Mirza Yawar Baig): learning.
// Times below are TALK seconds.

const LINES = phrases(WORDS, OFF - T0);

film({
  end: END,
  dis: 1.4,
  shots: SHOTS,
  fonts: ['400 1em "Instrument Serif"', 'italic 400 1em "Instrument Serif"', '700 1em Amiri', '400 1em "Amiri Quran"'],
  lines: LINES,
  cards: [
    {s: 0, e: OFF - 0.3, fi: 1.2, fo: 0.8, cls: 'ls-title', html: '<div class="k">Lesson 5 of 10</div><div class="t1">10 Lessons</div><div class="t2">From My Life</div><div class="by">Shaikh Mirza Yawar Baig</div>'},
    {s: OFF - 0.1, e: at(2259.0), fi: 1.0, fo: 0.8, cls: 'ls-lesson', html: '<div class="k">Lesson</div><div class="n">Five</div><div class="w">Learning</div>'},
    {s: at(2356.5), e: at(2361.2), fi: 0.6, fo: 0.6, cls: 'ls-quote', html: '<div>Experience is not what happens to you.<br>It is <em>what you do</em> with what happens to you.</div>'},
    {s: at(2367.2), e: at(2373.8), fi: 0.6, fo: 0.6, cls: 'ls-quote', html: '<div>Knowledge is free. It can\'t be stolen.<br>It <em>increases with sharing.</em></div>'},
    {s: at(2603.4), e: at(2610.4), fi: 0.6, fo: 0.6, cls: 'ls-ayah hadith', html: '<div class="ar">اللَّهُمَّ فَقِّهْهُ فِي الدِّينِ</div><div class="en">“O Allah, give him understanding of the religion.”</div><div class="ref">Ṣaḥīḥ al-Bukhārī 143</div>'},
    {s: at(2644.9), e: at(2652.5), fi: 0.6, fo: 0.6, cls: 'ls-quote', html: '<div>The day you discount the ustadh,<br><em>you have destroyed yourself.</em></div>'},
    {s: AUDIO_END - 0.4, e: END + 1, fi: 1.4, fo: 0.01, cls: 'ls-end', html: '<div class="k">Lesson 5</div><div class="w">Learn consciously.<br>Begin with <em>adab.</em></div><div class="by">10 Lessons From My Life · Shaikh Mirza Yawar Baig</div>'},
  ],
  buildSets: async () => ({
    masjid: masjid({jamaah: true}),
    horizon: horizon(),
    study: study(),
    dnight: desert({mode: 'night'}),
    dawn: desert({mode: 'dawn'}),
    mushaf: mushaf(),
    palms: palms(),
    road: road(),
    paths: paths(),
    fieldbook: fieldbook(),
    lamps: lamps(),
    phone: phone({ev: {msgs: [], toasts: []}}),
    larks: larks(),
    house: house(),
    river: river(),
    caravan: caravan(),
    lanen: lane({mode: 'night'}),
    laned: lane({mode: 'noon'}),
  }),
});
