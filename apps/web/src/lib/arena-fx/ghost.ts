import type { Palette } from '../battle-fx/glyphs';
import type { Look } from './types';

const shadow: Palette = { dark: '#0b0618', mid: '#3b2470', light: '#a884ee', glow: '#5a3aa8' };
const tongue: Palette = { dark: '#7a1f55', mid: '#e0609c', light: '#ffc0dc', glow: '#f088b8' };
const eerie: Palette = { dark: '#5a4a10', mid: '#e8d84c', light: '#fffbd0', glow: '#fff07a' };
const moon: Palette = { dark: '#3a2c86', mid: '#9c8cf0', light: '#fff8d8', glow: '#c8baff' };
const spirit: Palette = { dark: '#146058', mid: '#4cd0bc', light: '#d8fff6', glow: '#80f0dc' };
const rage: Palette = { dark: '#4a0c3c', mid: '#b03078', light: '#ffa0c8', glow: '#e0508c' };

export const ghostLooks: Record<string, Look> = {
  lick: { style: 'whip', glyph: 'blob', palette: tongue, impact: 'puff' },
  astonish: { style: 'impact', glyph: 'eye', size: 0.45, impact: 'puff' },
  'shadow-punch': { style: 'fist', glyph: 'wisp', palette: shadow, impact: 'haunt' },
  'shadow-claw': { style: 'claws', glyph: 'wisp', palette: shadow, impact: 'burst' },
  'rage-fist': { style: 'fist', glyph: 'spark', palette: rage, size: 0.5, impact: 'blast', shake: 0.12 },

  'shadow-sneak': { style: 'shadow', glyph: 'wisp', palette: shadow, impact: 'puff' },
  'spectral-thief': { style: 'trail', glyph: 'wisp', palette: spirit, impact: 'haunt', drain: true },
  'phantom-force': { style: 'shadow', glyph: 'eye', palette: shadow, size: 0.3, impact: 'haunt', shake: 0.2 },
  'shadow-force': { style: 'shadow', glyph: 'spike', palette: shadow, size: 0.4, impact: 'blast', shake: 0.4 },

  'confuse-ray': { style: 'wisps', glyph: 'orb', palette: eerie, size: 0.22, count: 3, impact: 'puff' },
  nightmare: { style: 'wisps', glyph: 'eye', palette: shadow, size: 0.22, count: 3, impact: 'haunt' },
  spite: { style: 'pulse', glyph: 'ring', palette: rage, size: 0.3, impact: 'haunt' },
  'trick-or-treat': { style: 'volley', glyph: 'star', palette: eerie, size: 0.2, count: 4, impact: 'haunt' },
  hex: { style: 'pulse', glyph: 'eye', size: 0.34, impact: 'haunt' },
  'last-respects': { style: 'wisps', glyph: 'wisp', palette: spirit, size: 0.24, count: 6, impact: 'burst' },
  'spirit-shackle': { style: 'lance', glyph: 'spike', palette: spirit, size: 0.36, impact: 'haunt' },
  'shadow-ball': { style: 'ball', glyph: 'wisp', palette: shadow, size: 0.45, impact: 'blast', shake: 0.12 },
  poltergeist: { style: 'volley', glyph: 'bone', size: 0.3, count: 5, impact: 'rockfall', shake: 0.2 },
  'moongeist-beam': { style: 'beam', glyph: 'crescent', palette: moon, size: 0.4, impact: 'blast', shake: 0.2 },

  'night-shade': { style: 'waves', glyph: 'wisp', palette: shadow, count: 3, impact: 'haunt' },
  'ominous-wind': { style: 'embers', glyph: 'wind', size: 0.22, count: 24, impact: 'puff' },

  curse: { style: 'halo', glyph: 'spike', palette: rage, extra: 'wisp' },
  'destiny-bond': { style: 'halo', glyph: 'wisp', palette: spirit, extra: 'heart' },
  grudge: { style: 'shield', glyph: 'eye', palette: shadow },
};
