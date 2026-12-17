import {film, phrases} from '../lessons/film.js';
import masjid from '../lessons/sets/masjid.js';
import horizon from '../lessons/sets/horizon.js';
import study from '../lessons/sets/study.js';
import palms from '../lessons/sets/palms.js';
import lamps from '../lessons/sets/lamps.js';
import lane from '../lessons/sets/lane.js';
import river from '../lessons/sets/river.js';
import paths from '../lessons/sets/paths.js';
import desert from '../lessons/sets/desert.js';
import cosmos from '../lessons/sets/cosmos.js';
import caravan from '../lessons/sets/caravan.js';
import hourglass from '../lessons/sets/hourglass.js';
import WORDS from './words.json';
import {AUDIO_END, END, OFF, SHOTS, T0, at} from './shots.js';

// Lesson 10 of "10 Lessons From My Life" (Shaikh Mirza Yawar Baig): one day we
// will meet Allah. The talk's closing du'a ends the film. Times are TALK seconds.

const LINES = phrases(WORDS, OFF - T0);

film({
  end: END,
  dis: 1.4,
  shots: SHOTS,
  fonts: ['400 1em "Instrument Serif"', 'italic 400 1em "Instrument Serif"', '700 1em Amiri', '400 1em "Amiri Quran"'],
  lines: LINES,
  cards: [
    {s: 0, e: OFF - 0.3, fi: 1.2, fo: 0.8, cls: 'ls-title', html: '<div class="k">Lesson 10 of 10</div><div class="t1">10 Lessons</div><div class="t2">From My Life</div><div class="by">Shaikh Mirza Yawar Baig</div>'},
    {s: OFF - 0.1, e: at(3858.6), fi: 1.0, fo: 0.8, cls: 'ls-lesson', html: '<div class="k">Lesson</div><div class="n">Ten</div><div class="w">One day we will meet Allah ﷻ</div>'},
    {s: at(3859.2), e: at(3871.0), fi: 0.6, fo: 0.6, cls: 'ls-quote', html: '<div>We will not be asked what happened.<br><em>We will be asked: what did you do?</em></div>'},
    {s: at(3919.4), e: at(3924.2), fi: 0.6, fo: 0.6, cls: 'ls-quote', html: '<div>Social media gives you<br><em>an illusion of having achieved something.</em></div>'},
    {s: at(3962.3), e: at(3973.4), fi: 0.6, fo: 0.6, cls: 'ls-quote', html: '<div>Let every action of ours be such that<br>on the Day of Judgment<br><em>we will not be ashamed to stand before Allah ﷻ.</em></div>'},
    {s: AUDIO_END - 0.4, e: END + 1, fi: 1.6, fo: 0.01, cls: 'ls-end', html: '<div class="k">Lesson 10</div><div class="w">One day we will meet Allah.<br><em>What did you do?</em></div><div class="by">10 Lessons From My Life · Shaikh Mirza Yawar Baig</div>'},
  ],
  buildSets: async () => ({
    masjid: masjid({jamaah: true}),
    horizon: horizon(),
    study: study(),
    palms: palms(),
    lamps: lamps(),
    lanen: lane({mode: 'night'}),
    river: river(),
    paths: paths(),
    dnight: desert({mode: 'night'}),
    ddawn: desert({mode: 'dawn'}),
    cosmos: cosmos(),
    caravan: caravan(),
    hourglass: hourglass(),
  }),
});
