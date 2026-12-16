import * as THREE from 'three';
import night from './night.js';
import dew from './dew.js';
import land from './land.js';
import oak from './oak.js';
import forest from './forest.js';
import sea from './sea.js';
import yard from './yard.js';
import storm from './storm.js';
import gall from './gall.js';
import bud from './bud.js';

export async function buildSets(renderer) {
  const black = {scene: new THREE.Scene(), shots: {title: () => ({exp: 0})}, update() {}};
  black.scene.background = new THREE.Color('#000');
  const st = storm({mode: 'storm'});
  return {
    black,
    night: night(),
    dew: dew(),
    land: land(),
    oak: oak(),
    forest: forest(),
    sea: sea(),
    yard: yard(),
    storm: st,
    rough: storm({mode: 'rough'}),
    ice: storm({mode: 'ice'}),
    gall: gall(),
    bud: bud(),
  };
}
