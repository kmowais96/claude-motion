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
import room from '../lessons/sets/room.js';
import WORDS from './words.json';
import ev from './phone.json';
import {AUDIO_END, END, OFF, SHOTS, T0, at} from './shots.js';

// Lesson 4 of "10 Lessons From My Life" (Shaikh Mirza Yawar Baig): discipline
// and structure. Times below are TALK seconds.

const LINES = phrases(WORDS, OFF - T0);

film({
  end: END,
  dis: 1.4,
  shots: SHOTS,
  fonts: ['400 1em "Instrument Serif"', 'italic 400 1em "Instrument Serif"', '700 1em Amiri', '400 1em "Amiri Quran"'],
  lines: LINES,
  cards: [
    {s: 0, e: OFF - 0.3, fi: 1.2, fo: 0.8, cls: 'ls-title', html: '<div class="k">Lesson 4 of 10</div><div class="t1">10 Lessons</div><div class="t2">From My Life</div><div class="by">Shaikh Mirza Yawar Baig</div>'},
    {s: OFF - 0.1, e: at(1869.0), fi: 1.0, fo: 0.8, cls: 'ls-lesson', html: '<div class="k">Lesson</div><div class="n">Four</div><div class="w">Discipline and structure</div>'},
    {s: at(1875.6), e: at(1882.3), fi: 0.6, fo: 0.6, cls: 'ls-quote', html: '<div>We must all suffer from one of two pains:<br>the pain of <em>discipline</em>, or the pain of <em>regret.</em></div>'},
    {s: at(1945.7), e: at(1952.9), fi: 0.6, fo: 0.6, cls: 'ls-quote', html: '<div>Talent is highly overrated.<br>Structure and discipline are <em>highly underrated.</em></div>'},
    {s: at(2071.6), e: at(2077.4), fi: 0.6, fo: 0.6, cls: 'ls-quote', html: '<div>Turn around, look in the mirror,<br>and <em>take one thing off.</em></div><div class="src">Coco Chanel</div>'},
    {s: at(2192.1), e: at(2205.2), cls: 'of-urdu', html: '<span>( speaking in Urdu )</span>', quiet: true},
    {s: AUDIO_END - 0.4, e: END + 1, fi: 1.4, fo: 0.01, cls: 'ls-end', html: '<div class="k">Lesson 4</div><div class="w">Learn to <em>love</em> discipline.</div><div class="by">10 Lessons From My Life · Shaikh Mirza Yawar Baig</div>'},
  ],
  buildSets: async () => ({
    masjid: masjid({jamaah: true}),
    horizon: horizon(),
    study: study(),
    dnight: desert({mode: 'night'}),
    mushaf: mushaf(),
    palms: palms(),
    road: road(),
    paths: paths(),
    fieldbook: fieldbook(),
    lamps: lamps(),
    phone: phone({ev}),
    room: room(),
  }),
});
