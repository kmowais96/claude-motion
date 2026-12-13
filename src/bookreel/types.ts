export type Word = {w: string; style: 'n' | 'gold' | 'red'; t?: number};
export type Chunk = {start: number; words: Word[]};
export type Arabic = {kind: 'ayah' | 'his'; text: string; ref: string; y: number; start: number; size?: number};
/** A point of light on a drawn bridge (see BridgeLights.tsx). d: metres from the camera; v: metres a second away from it. */
export type Light = {
  kind: 'sun' | 'star' | 'lamp' | 'flicker';
  d: number;
  start: number;
  v?: number;
  lat?: number;
  h?: number;
  every?: number;
  scale?: number;
  /** Caught at d = snag (metres) and held there for hold seconds, shaking, then let go. */
  snag?: number;
  hold?: number;
  /** Time it sputters out for good (from the `out` word in day.json). */
  outAt?: number;
};
export type Scene = {
  start: number;
  end: number;
  still: string;
  hook: boolean;
  turn: boolean;
  y: number;
  chunks: Chunk[];
  arabic: Arabic | null;
  lights?: Light[];
  /** Camera the bridge still was drawn with: horizon y and camera height in metres. */
  view?: {hor: number; camH: number};
};
/** Written by scripts/bookreel.py to public/bookreel/<id>/timeline.json. */
export type Reel = {
  fps: number;
  duration: number;
  id: string;
  number: number;
  total: number;
  series: string;
  book: string;
  page: number;
  handle: string;
  hook: Word[];
  action: Word[];
  next: string;
  /** The gold "?" next to the tag until the turn. Off by default; Reel 01 used it. */
  badge?: boolean;
  cover: {still: string; y: number};
  turn: number;
  endAt: number;
  scenes: Scene[];
};

export const EMPTY: Reel = {
  fps: 30,
  duration: 4,
  id: 'empty',
  number: 0,
  total: 72,
  series: 'IBN AL-QAYYIM',
  book: 'Tuhfat al-Mawdud',
  page: 0,
  handle: '@TheTazkiyyahGuide',
  hook: [{w: 'Run scripts/bookreel.py first.', style: 'n'}],
  action: [{w: 'Run scripts/bookreel.py first.', style: 'n'}],
  next: '',
  cover: {still: '', y: 1180},
  turn: 0,
  endAt: 0,
  scenes: [],
};
