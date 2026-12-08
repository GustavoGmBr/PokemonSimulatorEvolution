import type { Palette } from '../battle-fx/glyphs';
import type { Look } from './types';

const breeze: Palette = { dark: '#5878a8', mid: '#c4dcf8', light: '#ffffff', glow: '#dcecff' };
const sky: Palette = { dark: '#2c5898', mid: '#68a8f0', light: '#e0f4ff', glow: '#98c8ff' };
const crimson: Palette = { dark: '#580818', mid: '#c82038', light: '#ff9c8c', glow: '#f04850' };
const ember: Palette = { dark: '#8c3008', mid: '#f88820', light: '#ffe8a0', glow: '#ffac40' };
const emerald: Palette = { dark: '#0c5848', mid: '#28c090', light: '#e8ffc0', glow: '#60e4b0' };
const holy: Palette = { dark: '#a87818', mid: '#ffe070', light: '#ffffff', glow: '#fff0a8' };

export const flyingLooks: Record<string, Look> = {
  peck: { style: 'impact', glyph: 'spike', size: 0.3, impact: 'puff' },
  pluck: { style: 'fangs', glyph: 'feather', impact: 'puff' },
  'wing-attack': { style: 'blade', glyph: 'feather', palette: breeze, impact: 'burst' },
  'dual-wingbeat': { style: 'blade', glyph: 'feather', palette: sky, impact: 'puff' },
  'drill-peck': { style: 'flurry', glyph: 'spike', impact: 'burst' },
  'beak-blast': { style: 'impact', glyph: 'flame', palette: ember, size: 0.55, impact: 'blast', shake: 0.25 },

  'aerial-ace': { style: 'trail', glyph: 'crescent', palette: breeze, impact: 'burst' },
  acrobatics: { style: 'wheel', glyph: 'feather', size: 0.28, impact: 'puff' },
  'sky-drop': { style: 'soar', glyph: 'feather', palette: breeze, size: 0.24, impact: 'icefall', shake: 0.15 },
  bounce: { style: 'soar', glyph: 'ring', palette: sky, size: 0.22, impact: 'blast', shake: 0.2 },
  fly: { style: 'soar', glyph: 'feather', palette: sky, size: 0.34, impact: 'blast', shake: 0.2 },
  'brave-bird': { style: 'soar', glyph: 'flame', palette: sky, size: 0.42, impact: 'blast', shake: 0.3 },
  'dragon-ascent': { style: 'soar', glyph: 'shard', palette: emerald, size: 0.4, impact: 'meteors', shake: 0.35 },
  'sky-attack': { style: 'soar', glyph: 'star', palette: holy, size: 0.45, impact: 'pillar', shake: 0.45 },

  gust: { style: 'vortex', glyph: 'wind', palette: breeze, size: 0.24, count: 5, impact: 'puff' },
  'air-slash': { style: 'single', glyph: 'crescent', palette: sky, size: 0.38, impact: 'burst' },
  'mirror-move': { style: 'pulse', glyph: 'feather', palette: breeze, size: 0.3, impact: 'puff' },
  'oblivion-wing': { style: 'beam', glyph: 'feather', palette: crimson, size: 0.34, impact: 'blast', drain: true },
  aeroblast: { style: 'beam', glyph: 'ring', palette: breeze, size: 0.4, impact: 'blast', shake: 0.2 },
  hurricane: { style: 'vortex', glyph: 'wind', palette: sky, size: 0.55, count: 12, impact: 'vortex', shake: 0.3 },

  'air-cutter': { style: 'waves', glyph: 'crescent', palette: breeze, size: 0.26, count: 3, impact: 'burst' },
  chatter: { style: 'notes', glyph: 'note', extra: 'feather', size: 0.26, count: 4, impact: 'puff' },
  'feather-dance': { style: 'embers', glyph: 'feather', palette: breeze, size: 0.24, count: 26, impact: 'puff' },

  defog: { style: 'rings', glyph: 'wind', palette: breeze, count: 12, impact: 'puff' },

  roost: { style: 'halo', glyph: 'feather', palette: breeze, extra: 'spark' },
  tailwind: { style: 'sandstorm', glyph: 'feather', palette: sky },
};
