import * as THREE from 'three';
import {film, phrases} from '../lessons/film.js';
import {buildSets as oakSets} from '../oak-film/sets/index.js';
import masjid from '../lessons/sets/masjid.js';
import horizon from '../lessons/sets/horizon.js';
import study from '../lessons/sets/study.js';
import lantern from '../lessons/sets/lantern.js';
import desert from '../lessons/sets/desert.js';
import deep from '../lessons/sets/deep.js';
import mushaf from '../lessons/sets/mushaf.js';
import house from '../lessons/sets/house.js';
import larks from '../lessons/sets/larks.js';
import cosmos from '../lessons/sets/cosmos.js';
import palms from '../lessons/sets/palms.js';
import road from '../lessons/sets/road.js';
import WORDS from './words.json';
import AYAT from './ayat.json';
import {AUDIO_END, END, OFF, OAK_IN, SHOTS, TITLE, at, oakToTalk} from './shots.js';

// Lesson 1 of "10 Lessons From My Life" (Shaikh Mirza Yawar Baig): the opening
// talk on niyyah, then "Make Allah number one in your life", with the story of
// the oak (the oak film's shots, on their own clock) and the recitation.
// Everything below is in TALK seconds; the picture runs OFF seconds ahead.

const AYAH = AYAT.map((a) => ({
  s: at(a.s), e: at(a.e), fi: 0.5, fo: 0.5, cls: 'ls-ayah',
  html: `<div class="ar${a.long ? ' long' : ''}">${a.ar}</div><div class="en">${a.en}</div><div class="ref">${a.ref}</div>`,
}));

// captions: the talk's words, with the recitation (shown on its cards) taken out
const RECITE = [[1049.3, 1101.5], [1101.5, 1115.1], [1115.1, 1172.4], [1177.0, 1238.6]];
const words = WORDS.filter((w) => !RECITE.some(([a, b]) => w.start >= a - 0.05 && w.start < b));
const LINES = phrases(words, OFF);

film({
  end: END,
  dis: 1.4,
  shots: SHOTS,
  fonts: ['400 1em "Instrument Serif"', 'italic 400 1em "Instrument Serif"', '700 1em Amiri', '400 1em "Amiri Quran"'],
  lines: LINES,
  cards: [
    {s: 0, e: at(8.0), fi: 1.6, fo: 1.4, cls: 'ls-title', html: '<div class="k">Lesson 1 of 10</div><div class="t1">10 Lessons</div><div class="t2">From My Life</div><div class="by">Shaikh Mirza Yawar Baig</div>'},
    {s: at(239.0), e: at(245.4), fi: 0.8, fo: 0.8, cls: 'ls-quote', html: '<div>The greatest safety from sin is <em>the awareness of the niyyah.</em></div>'},
    {s: at(TITLE[0]), e: at(TITLE[1] - 0.2), fi: 0.8, fo: 0.4, cls: 'ls-title', html: '<div class="k">Shaikh Mirza Yawar Baig</div><div class="t1">10 Fundamental Lessons</div><div class="t2">I Learned From My Life</div>'},
    {s: at(268.5), e: at(281.0), fi: 1.2, fo: 1.2, cls: 'ls-lesson', html: '<div class="k">Lesson</div><div class="n">One</div><div class="w">Make Allah number one in your life</div>'},
    {s: at(oakToTalk(254.3)), e: at(oakToTalk(263.1)), cls: 'of-urdu', html: '<span>( speaking in Urdu )</span>', quiet: true},
    {s: at(oakToTalk(401.07)), e: at(oakToTalk(403.35)), fi: 0.3, fo: 0.5, cls: 'of-rabb', html: '<div>This is my <em>Rabb.</em></div>'},
    {s: at(1101.6), e: at(1115.0), fi: 0.6, fo: 0.6, cls: 'ls-quote', html: '<div>Allāhu akbar, Allāhu akbar, lā ilāha illā-llāh,<br>wa-llāhu akbar, Allāhu akbar, wa lillāhi-l-ḥamd.</div><div class="src">Allah is the Greatest · there is no god but Allah · to Allah belongs all praise</div>'},
    ...AYAH,
    {s: AUDIO_END - 0.4, e: END + 1, fi: 1.4, fo: 0.01, cls: 'ls-end', html: '<div class="k">Lesson 1</div><div class="w">Make <em>Allah</em> number one in your life.</div><div class="by">10 Lessons From My Life · Shaikh Mirza Yawar Baig</div>'},
  ],
  buildSets: async (renderer) => {
    const oak = await oakSets(renderer);
    const black = {scene: new THREE.Scene(), shots: {title: () => ({exp: 0})}, update() {}};
    black.scene.background = new THREE.Color('#000');
    return {
      ...oak,
      black,
      masjid: masjid(),
      horizon: horizon(),
      study: study(),
      lantern: lantern(),
      dnight: desert({mode: 'night'}),
      dawn: desert({mode: 'dawn'}),
      deep: deep(),
      mushaf: mushaf(),
      house: house(),
      larks: larks(),
      cosmos: cosmos(),
      palms: palms(),
      road: road(),
    };
  },
});
