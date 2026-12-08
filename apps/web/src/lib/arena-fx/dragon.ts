import type { Palette } from '../battle-fx/glyphs';
import type { Look } from './types';

const breath: Palette = { dark: '#12586c', mid: '#30c0c8', light: '#d8fff4', glow: '#6ce4e0' };
const wrath: Palette = { dark: '#6c0c30', mid: '#e02858', light: '#ffc4a0', glow: '#ff5c70' };
const time: Palette = { dark: '#102070', mid: '#3870f0', light: '#d4ecff', glow: '#68a8ff' };
const space: Palette = { dark: '#701478', mid: '#e458d8', light: '#ffe0fc', glow: '#f890ec' };
const meteor: Palette = { dark: '#6c2408', mid: '#e87020', light: '#ffe090', glow: '#ffa040' };
const eternal: Palette = { dark: '#580850', mid: '#d01c78', light: '#ffd0f0', glow: '#ff48a8' };
const scale: Palette = { dark: '#3c3478', mid: '#9488e0', light: '#ece8ff', glow: '#b4a8f8' };

export const dragonLooks: Record<string, Look> = {
  'dual-chop': { style: 'blade', glyph: 'spark', impact: 'puff' },
  'dragon-claw': { style: 'claws', glyph: 'spark', impact: 'burst', shake: 0.1 },
  'dragon-tail': { style: 'whip', glyph: 'shard', impact: 'blast' },
  'dragon-hammer': { style: 'impact', glyph: 'star', size: 0.6, impact: 'blast', shake: 0.25 },
  'order-up': { style: 'fist', glyph: 'star', palette: meteor, impact: 'burst' },

  'dragon-rush': { style: 'meteor', glyph: 'spark', size: 0.42, impact: 'blast', shake: 0.25 },
  'glaive-rush': { style: 'blitz', glyph: 'spike', palette: breath, impact: 'blast', shake: 0.3 },

  'dragon-rage': { style: 'wisps', glyph: 'flame', size: 0.22, count: 4, impact: 'burst' },
  twister: { style: 'vortex', glyph: 'wind', palette: breath, size: 0.3, count: 7, impact: 'vortex' },
  'dragon-darts': { style: 'single', glyph: 'spike', palette: breath, size: 0.28, impact: 'puff' },
  'scale-shot': { style: 'single', glyph: 'shard', palette: scale, size: 0.24, impact: 'puff' },
  'dragon-pulse': { style: 'pulse', glyph: 'ring', size: 0.46, impact: 'blast', shake: 0.12 },
  'spacial-rend': { style: 'single', glyph: 'crescent', palette: space, size: 0.6, impact: 'blast', shake: 0.25 },
  'fickle-beam': { style: 'beam', glyph: 'star', palette: space, size: 0.28, impact: 'burst' },
  'dynamax-cannon': { style: 'beam', glyph: 'ring', palette: wrath, size: 0.42, impact: 'blast', shake: 0.25 },
  eternabeam: { style: 'beam', glyph: 'spark', palette: eternal, size: 0.62, impact: 'pillar', shake: 0.45 },
  'draco-meteor': { style: 'ball', glyph: 'rock', palette: meteor, size: 0.5, impact: 'meteors', shake: 0.45 },

  'dragon-breath': { style: 'stream', glyph: 'flame', palette: breath, size: 0.22, count: 26, impact: 'burst' },
  'breaking-swipe': { style: 'waves', glyph: 'crescent', size: 0.3, count: 2, impact: 'burst', shake: 0.1 },
  'clanging-scales': { style: 'notes', glyph: 'shard', extra: 'note', palette: scale, size: 0.28, count: 4, impact: 'blast', shake: 0.2 },
  'roar-of-time': { style: 'waves', glyph: 'ring', palette: time, size: 0.4, count: 6, impact: 'blast', shake: 0.45 },
  'dragon-energy': { style: 'torrent', glyph: 'flame', palette: wrath, size: 0.34, count: 55, impact: 'blast', shake: 0.35 },

  outrage: { style: 'dance', glyph: 'flame', extra: 'spark', palette: wrath, count: 14, impact: 'blast', shake: 0.25 },

  'dragon-dance': { style: 'halo', glyph: 'flame', extra: 'spark' },
  'dragon-cheer': { style: 'shield', glyph: 'star', palette: meteor },
};
