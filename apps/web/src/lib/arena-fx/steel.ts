import type { Palette } from '../battle-fx/glyphs';
import type { Look } from './types';

const chrome: Palette = { dark: '#30404c', mid: '#8ca4b8', light: '#ffffff', glow: '#c4dcf0' };
const iron: Palette = { dark: '#24282e', mid: '#646c78', light: '#c4ccd8', glow: '#8c96a4' };
const gold: Palette = { dark: '#7c5408', mid: '#f4c424', light: '#fff8b4', glow: '#ffdc50' };
const sunsteel: Palette = { dark: '#94480c', mid: '#ffa834', light: '#ffffe0', glow: '#ffd070' };
const doom: Palette = { dark: '#1c2058', mid: '#6874d8', light: '#f0f0ff', glow: '#a0a8ff' };
const pink: Palette = { dark: '#8c2060', mid: '#f46cb4', light: '#ffe4f4', glow: '#ff9cd0' };

export const steelLooks: Record<string, Look> = {
  'bullet-punch': { style: 'fist', glyph: 'spark', impact: 'clang' },
  'metal-claw': { style: 'claws', glyph: 'shard', impact: 'puff' },
  'steel-wing': { style: 'blade', glyph: 'feather', palette: chrome, impact: 'clang' },
  'smart-strike': { style: 'impact', glyph: 'spike', size: 0.45, impact: 'clang' },
  'double-iron-bash': { style: 'fist', glyph: 'gear', palette: iron, impact: 'clang', shake: 0.1 },
  'meteor-mash': { style: 'fist', glyph: 'star', size: 0.55, impact: 'meteors', shake: 0.2 },
  'iron-tail': { style: 'whip', glyph: 'gear', impact: 'clang', shake: 0.15 },
  'hard-press': { style: 'impact', glyph: 'gear', palette: iron, size: 0.55, impact: 'clang', shake: 0.2 },
  'gigaton-hammer': { style: 'impact', glyph: 'rock', palette: pink, size: 0.8, impact: 'blast', shake: 0.45 },

  'iron-head': { style: 'blitz', glyph: 'shard', palette: chrome, impact: 'clang', shake: 0.15 },
  'gyro-ball': { style: 'wheel', glyph: 'gear', size: 0.3, impact: 'clang' },
  'heavy-slam': { style: 'meteor', glyph: 'rock', palette: iron, size: 0.55, impact: 'blast', shake: 0.35 },
  'spin-out': { style: 'wheel', glyph: 'spark', palette: pink, size: 0.34, impact: 'clang', shake: 0.2 },
  'sunsteel-strike': { style: 'meteor', glyph: 'star', palette: sunsteel, size: 0.5, impact: 'pillar', shake: 0.35 },
  'steel-roller': { style: 'wheel', glyph: 'rock', palette: chrome, size: 0.42, impact: 'blast', shake: 0.35 },

  'magnet-bomb': { style: 'ball', glyph: 'ring', size: 0.3, impact: 'clang' },
  'mirror-shot': { style: 'single', glyph: 'shard', palette: chrome, size: 0.34, impact: 'clang' },
  'gear-grind': { style: 'single', glyph: 'gear', size: 0.36, impact: 'clang' },
  'tachyon-cutter': { style: 'single', glyph: 'crescent', palette: doom, size: 0.4, impact: 'puff' },
  'flash-cannon': { style: 'beam', glyph: 'spark', palette: chrome, size: 0.34, impact: 'clang' },
  'anchor-shot': { style: 'roots', glyph: 'gear', palette: iron, size: 0.32, impact: 'clang' },
  'steel-beam': { style: 'beam', glyph: 'gear', size: 0.58, impact: 'blast', shake: 0.45 },
  'doom-desire': { style: 'ball', glyph: 'star', palette: doom, size: 0.5, impact: 'pillar', shake: 0.45 },

  'metal-sound': { style: 'waves', glyph: 'ring', palette: iron, size: 0.26, count: 5, impact: 'puff' },
  'make-it-rain': { style: 'embers', glyph: 'ring', palette: gold, size: 0.24, count: 44, impact: 'clang', shake: 0.25 },

  'metal-burst': { style: 'explosion', glyph: 'shard', palette: chrome, count: 22, impact: 'clang', shake: 0.2 },

  'iron-defense': { style: 'shield', glyph: 'shard', palette: iron },
  autotomize: { style: 'halo', glyph: 'shard', palette: chrome, extra: 'spark' },
  'shift-gear': { style: 'halo', glyph: 'gear', extra: 'gear' },
  'gear-up': { style: 'fountain', glyph: 'gear', palette: gold },
  'kings-shield': { style: 'shield', glyph: 'gear', palette: gold },
};
