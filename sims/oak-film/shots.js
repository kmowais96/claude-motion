// The film's shot list, in video seconds (public/oak.wav). Each shot runs to
// the next one's start; `cut: true` is a straight cut, otherwise a dissolve of
// DIS seconds centred on the boundary. Every shot is one motivated camera move
// (named in sets/*.js): crane, dolly, truck, arc, drone rise, follow.
export const DIS = 1.4;
export const MAIN = 15.45; // clip second 0 → video second
export const END = 446.85;
export const SHOTS = [
  // hook (clip 391.1–403.95): "...this is my Rabb."
  [0.0, 'forest', 'hookPush'],
  [12.85, 'black', 'title'],
  // 1 · the glory of Allah
  [15.45, 'night', 'tiltDown'],
  [28.5, 'dew', 'macro'],
  // the forest in Maine
  [33.6, 'land', 'hikers'],
  [43.8, 'land', 'flyover'],
  [52.5, 'land', 'summit'],
  [59.2, 'land', 'drive'],
  [66.2, 'oak', 'craneUp'],
  [73.8, 'forest', 'redwoods'],
  // 2 · the ships
  [79.9, 'sea', 'fleet'],
  [86.0, 'sea', 'dhowsLow'],
  [90.4, 'sea', 'dhowsWide'],
  [95.6, 'sea', 'vikings'],
  [102.0, 'sea', 'galleons'],
  [110.0, 'yard', 'ribs'],
  [116.7, 'sea', 'crossing'],
  [123.8, 'sea', 'coastDhow'],
  [130.0, 'sea', 'coastViking'],
  [136.2, 'sea', 'tallArc'],
  [144.5, 'sea', 'tallLow'],
  [152.5, 'storm', 'mastClimb'],
  [161.1, 'rough', 'smallBoat'],
  [168.9, 'storm', 'toNest'],
  [176.6, 'storm', 'nestPOV'],
  [183.9, 'storm', 'nestWide'],
  [190.2, 'storm', 'lookout'],
  [196.0, 'ice', 'icy'],
  // 3 · the berries
  [204.3, 'forest', 'enter'],
  [214.4, 'forest', 'bareGround'],
  [220.6, 'forest', 'galls'],
  [229.2, 'forest', 'gallsRise'],
  [239.0, 'forest', 'trunk'],
  [249.0, 'gall', 'turn'],
  [256.9, 'forest', 'friends'],
  [266.2, 'forest', 'canopy'],
  [275.0, 'forest', 'friends2'],
  [284.6, 'gall', 'open'],
  // 4 · the fly
  [295.8, 'bud', 'waspBeam'],
  [304.2, 'bud', 'waspRise'],
  [312.3, 'bud', 'bud'],
  [320.1, 'oak', 'crown'],
  [329.3, 'bud', 'land'],
  [338.2, 'bud', 'wrap'],
  [348.8, 'bud', 'wrap2'],
  [356.2, 'bud', 'drop'],
  [365.8, 'forest', 'landing'],
  [372.9, 'gall', 'inside'],
  [381.1, 'gall', 'eat'],
  [388.6, 'gall', 'emerge'],
  // 5 · my Rabb
  [396.8, 'forest', 'alone'],
  [409.4, 'oak', 'waspScale'],
  [416.2, 'oak', 'pullBack'],
  [423.2, 'oak', 'dayArc'],
  [434.1, 'land', 'sunrise'],
];
