import {film} from '../lessons/film.js';
import lamps from '../lessons/sets/lamps.js';
import phone from '../lessons/sets/phone.js';

const ev = {
  msgs: [
    {keys: [['j', 41], ['z', 41.5], ['k', 41.9]], expand: 42.6, send: 43.5, text: 'Jazakallahu khayran'},
    {keys: [['a', 44.5], ['s', 44.8], ['a', 45]], expand: 45.5, send: 47, text: 'As-salamu alaykum wa rahmatullahi wa barakatuh'},
  ],
  stats: 52, reveal: 55,
};
const T = [['lamps', 'first', 0], ['lamps', 'run', 6], ['lamps', 'row', 40], ['ph', 'desk'], ['ph', 'screen'], ['ph', 'screen']];
film({
  end: T.length * 10,
  dis: 0.01,
  shots: T.map(([s, n, o], i) => [i * 10, s, n, {cut: true, toff: o === undefined ? 0 : i * 10 - o}]),
  buildSets: async () => ({lamps: lamps(), ph: phone({ev})}),
  fade: () => 1,
});
