import {film} from '../lessons/film.js';
import room from '../lessons/sets/room.js';

const T = [['room', 'wide'], ['room', 'bed'], ['room', 'shoes'], ['room', 'shine'], ['room', 'table']];
film({
  end: T.length * 10,
  dis: 0.01,
  shots: T.map(([s, n], i) => [i * 10, s, n, {cut: true}]),
  buildSets: async () => ({room: room()}),
  fade: () => 1,
});
