import type { Palette } from '../battle-fx/glyphs';
import type { Look } from './types';

const mud: Palette = { dark: '#3a2410', mid: '#7c5428', light: '#c09860', glow: '#9c7444' };
const sand: Palette = { dark: '#9c7830', mid: '#e4c470', light: '#fff0bc', glow: '#f4d88c' };
const hot: Palette = { dark: '#8a3010', mid: '#f08830', light: '#ffe49c', glow: '#ffac4c' };
const magma: Palette = { dark: '#5c1408', mid: '#d84818', light: '#ffc060', glow: '#ff7828' };
const verdant: Palette = { dark: '#4a5c18', mid: '#98b438', light: '#e4f49c', glow: '#bcd85c' };

export const groundLooks: Record<string, Look> = {
  'bone-club': { style: 'blade', glyph: 'bone', size: 0.42, impact: 'burst', shake: 0.1 },
  'stomping-tantrum': { style: 'impact', glyph: 'rock', size: 0.5, impact: 'rockfall', shake: 0.2 },

  dig: { style: 'burrow', glyph: 'rock', impact: 'pillar', shake: 0.2 },
  'drill-run': { style: 'wheel', glyph: 'spike', size: 0.36, impact: 'burst' },
  'high-horsepower': { style: 'blitz', glyph: 'rock', impact: 'blast', shake: 0.2 },
  'headlong-rush': { style: 'meteor', glyph: 'rock', palette: mud, size: 0.45, impact: 'rockfall', shake: 0.4 },

  'mud-slap': { style: 'single', glyph: 'blob', palette: mud, size: 0.22, impact: 'splash' },
  'mud-shot': { style: 'volley', glyph: 'blob', palette: mud, size: 0.2, count: 4, impact: 'splash' },
  bonemerang: { style: 'vortex', glyph: 'bone', size: 0.3, count: 2, impact: 'puff' },
  'bone-rush': { style: 'single', glyph: 'bone', size: 0.34, impact: 'puff' },
  'mud-bomb': { style: 'ball', glyph: 'blob', palette: mud, size: 0.4, impact: 'splash' },
  'sand-tomb': { style: 'wisps', glyph: 'dot', palette: sand, size: 0.16, count: 8, impact: 'vortex' },
  'earth-power': { style: 'roots', glyph: 'rock', palette: magma, size: 0.26, impact: 'pillar', shake: 0.2 },
  fissure: { style: 'roots', glyph: 'spike', palette: mud, size: 0.4, impact: 'rockfall', shake: 0.45 },

  'sand-attack': { style: 'embers', glyph: 'dot', palette: sand, size: 0.12, count: 36, impact: 'puff' },
  'scorching-sands': { style: 'embers', glyph: 'blob', palette: hot, size: 0.18, count: 34, impact: 'burst' },

  earthquake: { style: 'quake', glyph: 'rock', count: 20, impact: 'burst', shake: 0.3 },
  bulldoze: { style: 'quake', glyph: 'blob', palette: mud, count: 14, impact: 'puff', shake: 0.15 },
  magnitude: { style: 'quake', glyph: 'rock', palette: sand, count: 16, impact: 'burst', shake: 0.25 },
  'lands-wrath': { style: 'pillars', glyph: 'rock', palette: verdant, count: 10, impact: 'pillar', shake: 0.25 },
  'precipice-blades': { style: 'spikes', glyph: 'rock', palette: magma, count: 22, impact: 'pillar', shake: 0.45 },
  spikes: { style: 'trap', glyph: 'spike', palette: sand, count: 12, impact: 'puff' },

  'mud-sport': { style: 'fountain', glyph: 'blob', palette: mud },
  rototiller: { style: 'garden', glyph: 'leaf', palette: verdant },
  'shore-up': { style: 'halo', glyph: 'dot', palette: sand, extra: 'spark' },
};
