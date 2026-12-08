import type { Palette } from '../battle-fx/glyphs';
import type { Look } from './types';

const rose: Palette = { dark: '#9c1f60', mid: '#ff6fb0', light: '#ffe0ef', glow: '#ff9cca' };
const moon: Palette = { dark: '#8a6a9c', mid: '#f6dcf4', light: '#fffbe0', glow: '#ffe9fb' };
const misty: Palette = { dark: '#8c6ca8', mid: '#e6c8f4', light: '#ffffff', glow: '#f2dcff' };
const bloom: Palette = { dark: '#7a2c70', mid: '#e87ac8', light: '#d8ffc8', glow: '#ffa8e0' };
const gold: Palette = { dark: '#9c6a1c', mid: '#ffd860', light: '#fffbe0', glow: '#ffe890' };

export const fairyLooks: Record<string, Look> = {
  'draining-kiss': { style: 'impact', glyph: 'heart', palette: rose, size: 0.5, impact: 'hearts', drain: true },
  'spirit-break': { style: 'fist', glyph: 'star', impact: 'blast', shake: 0.12 },

  'play-rough': { style: 'blitz', glyph: 'star', impact: 'hearts', shake: 0.2 },

  'sweet-kiss': { style: 'wisps', glyph: 'heart', palette: rose, size: 0.26, count: 3, impact: 'hearts' },
  charm: { style: 'volley', glyph: 'heart', size: 0.24, count: 3, impact: 'hearts' },
  'baby-doll-eyes': { style: 'pulse', glyph: 'eye', palette: rose, size: 0.32, impact: 'hearts' },
  'natures-madness': { style: 'vortex', glyph: 'petal', palette: bloom, size: 0.3, count: 9, impact: 'blast' },
  moonblast: { style: 'ball', glyph: 'crescent', palette: moon, size: 0.48, impact: 'blast', shake: 0.2 },
  'fleur-cannon': { style: 'beam', glyph: 'petal', palette: rose, size: 0.44, impact: 'blast', shake: 0.3 },

  'fairy-wind': { style: 'embers', glyph: 'spark', size: 0.2, count: 28, impact: 'puff' },
  'disarming-voice': { style: 'notes', glyph: 'note', extra: 'heart', size: 0.24, count: 3, impact: 'puff' },
  'alluring-voice': { style: 'notes', glyph: 'heart', extra: 'note', palette: rose, size: 0.26, count: 4, impact: 'hearts' },
  'springtide-storm': { style: 'torrent', glyph: 'petal', palette: rose, size: 0.28, count: 55, impact: 'hearts', shake: 0.2 },

  'dazzling-gleam': { style: 'rings', glyph: 'star', palette: moon, count: 16, impact: 'burst' },
  'misty-explosion': { style: 'explosion', glyph: 'blob', palette: misty, count: 26, impact: 'blast', shake: 0.45 },
  'fairy-lock': { style: 'trap', glyph: 'ring', count: 10, impact: 'puff' },

  moonlight: { style: 'moon', glyph: 'spark', palette: moon },
  'floral-healing': { style: 'fountain', glyph: 'petal', palette: bloom },
  'crafty-shield': { style: 'shield', glyph: 'star' },
  'flower-shield': { style: 'shield', glyph: 'petal', palette: bloom },
  'aromatic-mist': { style: 'halo', glyph: 'blob', palette: misty, extra: 'petal' },
  decorate: { style: 'halo', glyph: 'star', palette: gold, extra: 'heart' },
  'misty-terrain': { style: 'garden', glyph: 'blob', palette: misty },
  geomancy: { style: 'halo', glyph: 'shard', palette: gold, extra: 'spark' },
};
