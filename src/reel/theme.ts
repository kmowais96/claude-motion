import {SpringConfig} from 'remotion';
import {clamp01, sp} from '../lib';

export const RW = 1080;
export const RH = 1920;

/** Palette for evidence reels: warm black, one ember accent, four grade colours. */
export const R = {
  bg: '#090605',
  bgWarm: '#1A0C06',
  ash: '#EFE6D8',
  ashDim: 'rgba(239,230,216,0.66)',
  muted: 'rgba(239,230,216,0.40)',
  faint: 'rgba(239,230,216,0.14)',
  ember: '#FF6A1F',
  emberHi: '#FFB35C',
  emberDeep: '#8A2A08',
  card: '#1C1917',
  dawnTop: '#14203A',
  dawnLow: '#E9A06B',
  quran: '#3FC58A',
  sahih: '#5B9BFF',
  weak: '#E8B23A',
  fabricated: '#EF4B4F',
};

export const RF = {
  display: '"Cormorant Garamond", Georgia, serif',
  sans: '"Inter Variable", Inter, system-ui, sans-serif',
  mono: '"JetBrains Mono", ui-monospace, monospace',
  arabic: '"Amiri", "Noto Naskh Arabic", serif',
};

export type Grade = 'quran' | 'sahih' | 'weak' | 'fabricated';
export const GRADES: {id: Grade; label: string}[] = [
  {id: 'quran', label: "QUR'AN"},
  {id: 'sahih', label: 'SAHIH'},
  {id: 'weak', label: 'WEAK'},
  {id: 'fabricated', label: 'FABRICATED'},
];

export type Scene = {
  id: string;
  visual: string;
  grade: Grade;
  src: string;
  arabic?: string;
  arabic2?: string;
  start: number;
  end: number;
  captions: {t: number; text: string}[];
  marks: Record<string, number>;
};

export type Timeline = {
  fps: number;
  duration: number;
  title: string;
  brand: string;
  handle: string;
  cta: string;
  outro: number;
  scenes: Scene[];
};

/** 0→1 ramp between a and b, linear (wrap in an ease where needed). */
export const lin = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));

/** Spring at the reel's 30 fps (lib's `sp` defaults to the example video's 60). */
export const rsp = (frame: number, startSec: number, config: Partial<SpringConfig> = {}) => sp(frame, startSec, config, 30);
