import type { Palette } from '../battle-fx/glyphs';
import type { Look } from './types';

const acid: Palette = { dark: '#3c5c08', mid: '#98d820', light: '#eaff9c', glow: '#bcf048' };
const sludge: Palette = { dark: '#2c0c34', mid: '#7c2c80', light: '#c878c0', glow: '#9c48a0' };
const smoke: Palette = { dark: '#48305c', mid: '#8c6c9c', light: '#c8b0d0', glow: '#a488b4' };
const clear: Palette = { dark: '#706c84', mid: '#c0bcd4', light: '#f4f2ff', glow: '#d8d4ec' };
const grime: Palette = { dark: '#303018', mid: '#6c6830', light: '#b4ac60', glow: '#8c8444' };
const malign: Palette = { dark: '#1c0420', mid: '#c01c90', light: '#ff90e0', glow: '#e040b0' };

export const poisonLooks: Record<string, Look> = {
  'poison-fang': { style: 'fangs', glyph: 'drop', impact: 'toxic' },
  'poison-tail': { style: 'whip', glyph: 'drop', impact: 'toxic' },
  'poison-jab': { style: 'fist', glyph: 'spike', impact: 'toxic' },
  'cross-poison': { style: 'claws', glyph: 'bubble', impact: 'burst' },
  'dire-claw': { style: 'claws', glyph: 'drop', palette: malign, impact: 'toxic', shake: 0.1 },

  'mortal-spin': { style: 'wheel', glyph: 'blob', palette: sludge, size: 0.3, impact: 'toxic' },

  'poison-sting': { style: 'single', glyph: 'spike', size: 0.2, impact: 'puff' },
  acid: { style: 'volley', glyph: 'drop', palette: acid, size: 0.2, count: 3, impact: 'splash' },
  'acid-spray': { style: 'volley', glyph: 'bubble', palette: acid, size: 0.16, count: 6, impact: 'splash' },
  sludge: { style: 'single', glyph: 'blob', palette: sludge, size: 0.36, impact: 'toxic' },
  venoshock: { style: 'zap', glyph: 'bubble', size: 0.26, impact: 'toxic' },
  'barb-barrage': { style: 'volley', glyph: 'spike', size: 0.22, count: 5, impact: 'burst' },
  toxic: { style: 'wisps', glyph: 'bubble', palette: sludge, size: 0.22, count: 4, impact: 'toxic' },
  'gastro-acid': { style: 'ball', glyph: 'drop', palette: acid, size: 0.3, impact: 'splash' },
  'sludge-bomb': { style: 'ball', glyph: 'blob', palette: sludge, size: 0.46, impact: 'toxic', shake: 0.15 },
  'malignant-chain': { style: 'roots', glyph: 'ring', palette: malign, size: 0.3, impact: 'toxic', shake: 0.15 },
  'gunk-shot': { style: 'ball', glyph: 'rock', palette: grime, size: 0.52, impact: 'splash', shake: 0.3 },

  smog: { style: 'embers', glyph: 'blob', palette: smoke, size: 0.22, count: 20, impact: 'puff' },
  'poison-powder': { style: 'embers', glyph: 'dot', size: 0.13, count: 36, impact: 'toxic' },
  'poison-gas': { style: 'waves', glyph: 'blob', palette: smoke, size: 0.3, count: 3, impact: 'toxic' },
  'clear-smog': { style: 'stream', glyph: 'blob', palette: clear, size: 0.24, count: 22, impact: 'puff' },
  'venom-drench': { style: 'embers', glyph: 'drop', size: 0.2, count: 30, impact: 'splash' },
  belch: { style: 'torrent', glyph: 'bubble', palette: grime, size: 0.3, count: 40, impact: 'blast', shake: 0.3 },

  'sludge-wave': { style: 'tide', glyph: 'blob', palette: sludge, count: 3, impact: 'toxic', shake: 0.2 },
  'toxic-spikes': { style: 'trap', glyph: 'spike', count: 12, impact: 'puff' },

  'acid-armor': { style: 'fountain', glyph: 'blob', palette: sludge },
  coil: { style: 'halo', glyph: 'ring', extra: 'spark' },
  'baneful-bunker': { style: 'shield', glyph: 'spike', palette: sludge },
  purify: { style: 'halo', glyph: 'bubble', palette: clear, extra: 'spark' },
};
