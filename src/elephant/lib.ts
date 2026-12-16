import timeline from '../../timelines/elephant.json';
import words from '../../public/elephant-words.json';

export const ETL = timeline;
export const EFPS = ETL.fps;
export const EW = 1080;
export const EH = 1920;
export const WORDS = (words as {words: {text: string; type: string; start: number; end: number}[]}).words.filter(
  (w) => w.type === 'word',
);

export const EC = {
  sky1: '#2F7FC4',
  sky2: '#A9D6F0',
  ground: '#D9B25B',
  groundLo: '#B98C3A',
  line: '#4A2E1E',
  lineDim: 'rgba(74,46,30,0.38)',
  hide: '#C9C2B9',
  paper: '#F1DDB0',
  paperLo: '#DDB872',
  bg: '#2F7FC4',
  bgHi: '#A9D6F0',
  gold: '#4A2E1E',
  goldHi: '#FFD23F',
  goldDim: 'rgba(255,255,255,0.55)',
  goldFaint: 'rgba(255,255,255,0.16)',
  cream: '#FFFFFF',
  creamDim: 'rgba(255,255,255,0.7)',
  bone: '#FFF7E6',
  water: '#1E9BD7',
  heat: '#E2453A',
  ink: '#2A1A10',
};

export const EF = {
  serif: '"Instrument Serif", Georgia, serif',
  sans: '"Inter Variable", Inter, system-ui, sans-serif',
  mono: '"JetBrains Mono", ui-monospace, monospace',
  arabic: '"Amiri", "Noto Naskh Arabic", serif',
};

/** Seconds -> 0..1 window that rises at a and falls at b (each over `r` s). */
export const win = (t: number, a: number, b: number, r = 0.4) =>
  Math.min(1, Math.max(0, (t - a) / r)) * Math.min(1, Math.max(0, (b - t) / (r * 0.6)));
