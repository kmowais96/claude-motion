import timeline from '../../timelines/oak.json';
import words from '../../public/oak-words.json';

export const OTL = timeline;
export const OFPS = OTL.fps;
export const OW = 1920;
export const OH = 1080;
export const OWORDS = (words as {words: {text: string; start: number; end: number}[]}).words;

export const OC = {
  ink: '#120D08',
  bark: '#2B1D12',
  cream: '#F6EEDC',
  creamDim: 'rgba(246,238,220,0.72)',
  leaf: '#B9D37A',
  amber: '#F2C46D',
  shade: 'rgba(12,8,4,0.62)',
};

export const OF = {
  serif: '"Instrument Serif", Georgia, serif',
  sans: '"Inter Variable", Inter, system-ui, sans-serif',
  mono: '"JetBrains Mono", ui-monospace, monospace',
  arabic: '"Amiri", "Noto Naskh Arabic", serif',
};
