import type { Palette } from '../battle-fx/glyphs';
import type { Look } from './types';

const glacier: Palette = { dark: '#123a6e', mid: '#3d8fd6', light: '#d8f2ff', glow: '#74bdf0' };
const frost: Palette = { dark: '#5c8ea8', mid: '#cdefff', light: '#ffffff', glow: '#e6f8ff' };
const aurora: Palette = { dark: '#2d3a8c', mid: '#6fe8b8', light: '#ffd6f6', glow: '#a98cff' };
const murk: Palette = { dark: '#3a4150', mid: '#8b93a6', light: '#cfd6e4', glow: '#a4adc0' };

export const iceLooks: Record<string, Look> = {
  'ice-fang': { style: 'fangs', glyph: 'shard', impact: 'freeze' },
  'ice-punch': { style: 'fist', glyph: 'snow', impact: 'freeze' },
  'triple-axel': { style: 'kick', glyph: 'snow', impact: 'burst' },
  'ice-hammer': { style: 'impact', glyph: 'shard', palette: glacier, size: 0.65, impact: 'icefall', shake: 0.25 },

  'ice-ball': { style: 'wheel', glyph: 'snow', size: 0.3, impact: 'burst' },
  avalanche: { style: 'meteor', glyph: 'shard', palette: frost, impact: 'icefall', shake: 0.2 },
  'ice-spinner': { style: 'wheel', glyph: 'shard', palette: glacier, size: 0.34, impact: 'blast' },

  'ice-shard': { style: 'single', glyph: 'shard', size: 0.24, impact: 'puff' },
  'icicle-spear': { style: 'single', glyph: 'spike', size: 0.22, impact: 'puff' },
  'freeze-dry': { style: 'wisps', glyph: 'snow', palette: glacier, size: 0.22, count: 4, impact: 'freeze' },
  'aurora-beam': { style: 'beam', glyph: 'ring', palette: aurora, size: 0.26, impact: 'burst' },
  'ice-beam': { style: 'beam', glyph: 'snow', size: 0.36, impact: 'freeze', shake: 0.12 },
  'icicle-crash': { style: 'volley', glyph: 'spike', palette: glacier, size: 0.3, count: 3, impact: 'icefall' },
  'sheer-cold': { style: 'vortex', glyph: 'snow', palette: frost, size: 0.4, count: 10, impact: 'freeze', shake: 0.35 },

  'powder-snow': { style: 'embers', glyph: 'snow', size: 0.15, count: 28, impact: 'puff' },
  'frost-breath': { style: 'stream', glyph: 'blob', palette: frost, size: 0.2, count: 26, impact: 'freeze' },
  'icy-wind': { style: 'waves', glyph: 'snow', size: 0.2, count: 3, impact: 'puff' },
  blizzard: { style: 'torrent', glyph: 'snow', palette: frost, size: 0.32, count: 60, impact: 'freeze', shake: 0.25 },

  glaciate: { style: 'trap', glyph: 'shard', palette: glacier, count: 18, impact: 'freeze', shake: 0.15 },

  mist: { style: 'halo', glyph: 'blob', palette: frost, extra: 'snow' },
  haze: { style: 'snowfall', glyph: 'blob', palette: murk },
  'aurora-veil': { style: 'shield', glyph: 'snow', palette: aurora },
  hail: { style: 'snowfall', glyph: 'shard', palette: glacier },
  snowscape: { style: 'snowfall', glyph: 'snow' },
};
