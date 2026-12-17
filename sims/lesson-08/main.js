import {film, phrases} from '../lessons/film.js';
import masjid from '../lessons/sets/masjid.js';
import horizon from '../lessons/sets/horizon.js';
import study from '../lessons/sets/study.js';
import palms from '../lessons/sets/palms.js';
import river from '../lessons/sets/river.js';
import lamps from '../lessons/sets/lamps.js';
import house from '../lessons/sets/house.js';
import shop from '../lessons/sets/shop.js';
import potter from '../lessons/sets/potter.js';
import green from '../lessons/sets/green.js';
import villu from '../lessons/sets/villu.js';
import mushaf from '../lessons/sets/mushaf.js';
import lane from '../lessons/sets/lane.js';
import caravan from '../lessons/sets/caravan.js';
import larks from '../lessons/sets/larks.js';
import desert from '../lessons/sets/desert.js';
import paths from '../lessons/sets/paths.js';
import WORDS from './words.json';
import {AUDIO_END, END, OFF, SHOTS, T0, at} from './shots.js';

// Lesson 8 of "10 Lessons From My Life" (Shaikh Mirza Yawar Baig): quality, and
// keeping your word. Times below are TALK seconds.

// captions: the talk's words, with the recitation (shown on its card) taken out
const RECITE = [[3377.0, 3381.3]];
const LINES = phrases(WORDS.filter((w) => !RECITE.some(([a, b]) => w.start >= a && w.start < b)), OFF - T0);

// Al-Mā'idah 5:1, opening words, text from the quran-json package (verse 1 up to its first pause)
const AYAH = {ar: 'يَـٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوٓاْ أَوۡفُواْ بِٱلۡعُقُودِۚ', en: 'O you who have believed, fulfill [all] contracts.', ref: "Al-Mā'idah 5:1"};

film({
  end: END,
  dis: 1.4,
  shots: SHOTS,
  fonts: ['400 1em "Instrument Serif"', 'italic 400 1em "Instrument Serif"', '700 1em Amiri', '400 1em "Amiri Quran"'],
  lines: LINES,
  cards: [
    {s: 0, e: OFF - 0.3, fi: 1.2, fo: 0.8, cls: 'ls-title', html: '<div class="k">Lesson 8 of 10</div><div class="t1">10 Lessons</div><div class="t2">From My Life</div><div class="by">Shaikh Mirza Yawar Baig</div>'},
    {s: OFF - 0.1, e: at(3165.4), fi: 1.0, fo: 0.8, cls: 'ls-lesson', html: '<div class="k">Lesson</div><div class="n">Eight</div><div class="w">Quality</div>'},
    {s: at(3198.0), e: at(3202.4), fi: 0.6, fo: 0.6, cls: 'ls-quote', html: '<div>Winning is not everything.<br><em>Winning is the only thing.</em></div><div class="by">Vince Lombardi</div>'},
    {s: at(3208.1), e: at(3213.8), fi: 0.6, fo: 0.6, cls: 'ls-quote', html: '<div>Quality is not everything.<br><em>Quality is the only thing.</em></div>'},
    {s: at(3240.6), e: at(3246.4), fi: 0.6, fo: 0.6, cls: 'ls-quote', html: '<div>Expertise is <em>repeatability.</em></div>'},
    {s: at(3286.6), e: at(3293.2), fi: 0.6, fo: 0.6, cls: 'ls-quote', html: '<div>Quality is remembered<br><em>long after the price is forgotten.</em></div><div class="by">The Gucci family slogan</div>'},
    {s: at(3314.2), e: at(3332.2), fi: 0.8, fo: 0.8, cls: 'ls-quote', html: '<div class="chain">Quality · consistency · repeatability · expertise<br>· reliability · trust · <em>respect · influence</em></div>'},
    {s: at(3377.0), e: at(3389.3), fi: 0.5, fo: 0.6, cls: 'ls-ayah', html: `<div class="ar">${AYAH.ar}</div><div class="en">${AYAH.en}</div><div class="ref">${AYAH.ref}</div>`},
    {s: at(3513.6), e: at(3519.4), fi: 0.6, fo: 0.6, cls: 'ls-quote', html: '<div>Keeping your word:<br><em>this is our izzah.</em></div>'},
    {s: AUDIO_END - 0.4, e: END + 1, fi: 1.4, fo: 0.01, cls: 'ls-end', html: '<div class="k">Lesson 8</div><div class="w">Quality is <em>the only thing.</em><br>Keep your word.</div><div class="by">10 Lessons From My Life · Shaikh Mirza Yawar Baig</div>'},
  ],
  buildSets: async () => ({
    masjid: masjid({jamaah: true}),
    horizon: horizon(),
    study: study(),
    palms: palms(),
    river: river(),
    lamps: lamps(),
    house: house(),
    shop: shop(),
    potter: potter(),
    golf: green(),
    field: green({mode: 'field'}),
    villu: villu(),
    mushaf: mushaf(),
    laned: lane({mode: 'noon'}),
    caravan: caravan(),
    larks: larks(),
    dnight: desert({mode: 'night'}),
    paths: paths(),
  }),
});
