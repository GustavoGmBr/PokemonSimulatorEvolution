import type { Palette } from '../battle-fx/glyphs';
import type { Look } from './types';

const silk: Palette = { dark: '#8c94a4', mid: '#e4e8f0', light: '#ffffff', glow: '#f0f4fc' };
const silver: Palette = { dark: '#5c7080', mid: '#b4ccd8', light: '#f4ffff', glow: '#d4eaf4' };
const honey: Palette = { dark: '#7c5400', mid: '#f0b020', light: '#fff098', glow: '#ffcc40' };
const signal: Palette = { dark: '#641c7c', mid: '#f060b0', light: '#c8fff4', glow: '#80e8f0' };
const pollen: Palette = { dark: '#8c7410', mid: '#fcdc3c', light: '#fffcc4', glow: '#ffec6c' };
const swarm: Palette = { dark: '#20240c', mid: '#566018', light: '#a8b840', glow: '#788828' };

export const bugLooks: Record<string, Look> = {
  'fury-cutter': { style: 'blade', glyph: 'leaf', impact: 'puff' },
  twineedle: { style: 'flurry', glyph: 'spike', impact: 'puff' },
  'bug-bite': { style: 'fangs', glyph: 'leaf', impact: 'puff' },
  'fell-stinger': { style: 'impact', glyph: 'spike', size: 0.45, impact: 'toxic' },
  'skitter-smack': { style: 'whip', glyph: 'leaf', impact: 'burst' },
  'leech-life': { style: 'fangs', glyph: 'drop', impact: 'burst', drain: true },
  'x-scissor': { style: 'claws', glyph: 'crescent', impact: 'burst', shake: 0.1 },

  pounce: { style: 'trail', glyph: 'web', palette: silk, impact: 'burst' },
  steamroller: { style: 'wheel', glyph: 'rock', palette: swarm, size: 0.34, impact: 'blast', shake: 0.15 },
  'u-turn': { style: 'trail', glyph: 'crescent', impact: 'burst' },
  lunge: { style: 'blitz', glyph: 'leaf', impact: 'burst', shake: 0.1 },
  'first-impression': { style: 'blitz', glyph: 'star', impact: 'blast', shake: 0.25 },
  megahorn: { style: 'meteor', glyph: 'spike', size: 0.55, impact: 'blast', shake: 0.35 },

  'pin-missile': { style: 'single', glyph: 'spike', size: 0.24, impact: 'puff' },
  infestation: { style: 'wisps', glyph: 'dot', palette: swarm, size: 0.14, count: 10, impact: 'vortex' },
  'string-shot': { style: 'roots', glyph: 'web', palette: silk, size: 0.24, impact: 'web' },
  'spider-web': { style: 'single', glyph: 'web', palette: silk, size: 0.45, impact: 'web' },
  'signal-beam': { style: 'beam', glyph: 'ring', palette: signal, size: 0.28, impact: 'burst' },
  'attack-order': { style: 'volley', glyph: 'spike', palette: honey, size: 0.22, count: 9, impact: 'burst' },
  'pollen-puff': { style: 'ball', glyph: 'blob', palette: pollen, size: 0.45, impact: 'blast' },

  'struggle-bug': { style: 'embers', glyph: 'leaf', size: 0.18, count: 20, impact: 'puff' },
  'silver-wind': { style: 'embers', glyph: 'spark', palette: silver, size: 0.2, count: 32, impact: 'burst' },
  'bug-buzz': { style: 'waves', glyph: 'ring', size: 0.3, count: 5, impact: 'blast', shake: 0.2 },
  powder: { style: 'embers', glyph: 'dot', palette: swarm, size: 0.13, count: 34, impact: 'puff' },
  'rage-powder': { style: 'embers', glyph: 'dot', palette: pollen, size: 0.14, count: 36, impact: 'puff' },

  'sticky-web': { style: 'trap', glyph: 'web', palette: silk, count: 8, impact: 'web' },

  'tail-glow': { style: 'sun', glyph: 'spark', palette: signal },
  'quiver-dance': { style: 'halo', glyph: 'leaf', extra: 'spark' },
  'defend-order': { style: 'shield', glyph: 'spike', palette: honey },
  'heal-order': { style: 'fountain', glyph: 'drop', palette: honey },
  'silk-trap': { style: 'shield', glyph: 'web', palette: silk },
};
