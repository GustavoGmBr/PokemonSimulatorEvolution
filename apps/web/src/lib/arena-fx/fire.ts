import type { Palette } from '../battle-fx/glyphs';
import type { FireMoveName } from './fire-signatures';
import type { Look } from './types';

const blue: Palette = { dark: '#10338f', mid: '#2f8bff', light: '#d6f4ff', glow: '#6ac8ff' };
const gold: Palette = { dark: '#b0560a', mid: '#ffb52e', light: '#fffbe0', glow: '#ffe27a' };
const crimson: Palette = { dark: '#3d0618', mid: '#b3173f', light: '#ff9db0', glow: '#e0365f' };
const magma: Palette = { dark: '#3a1208', mid: '#d8420c', light: '#ffc23a', glow: '#ff6a1a' };
const mystic: Palette = { dark: '#6a1670', mid: '#e0559c', light: '#ffe0a8', glow: '#ff8ad0' };
const envy: Palette = { dark: '#14502a', mid: '#45c46a', light: '#e4ffb0', glow: '#8af08a' };
const white: Palette = { dark: '#c2540c', mid: '#ffd27a', light: '#ffffff', glow: '#fff0c0' };

export const fireLooks: Record<FireMoveName, Look> = {
  'fire-punch': { style: 'fist', glyph: 'flame', impact: 'burst' },
  'fire-fang': { style: 'fangs', glyph: 'flame', impact: 'puff' },
  'blaze-kick': { style: 'kick', glyph: 'flame', impact: 'blast', shake: 0.08 },
  'fire-lash': { style: 'whip', glyph: 'flame', impact: 'burst' },
  'bitter-blade': { style: 'blade', glyph: 'wisp', palette: crimson, impact: 'vortex' },
  'sacred-fire': { style: 'impact', glyph: 'flame', palette: gold, impact: 'pillar', size: 0.5 },
  'temper-flare': { style: 'claws', glyph: 'spark', impact: 'burst' },
  'raging-fury': { style: 'flurry', glyph: 'flame', palette: crimson, impact: 'blast', shake: 0.15 },

  'flame-wheel': { style: 'wheel', glyph: 'flame', impact: 'burst' },
  'flame-charge': { style: 'trail', glyph: 'flame', impact: 'puff', size: 0.25 },
  'flare-blitz': { style: 'blitz', glyph: 'flame', palette: white, impact: 'blast', shake: 0.25 },
  'heat-crash': { style: 'meteor', glyph: 'rock', palette: magma, impact: 'blast', shake: 0.2 },

  'v-create': { style: 'vee', glyph: 'flame', palette: gold, size: 0.4, impact: 'pillar', shake: 0.4 },

  ember: { style: 'volley', glyph: 'flame', size: 0.16, count: 3, impact: 'puff' },
  'flame-burst': { style: 'ball', glyph: 'flame', size: 0.3, impact: 'blast' },
  'fire-spin': { style: 'vortex', glyph: 'flame', size: 0.18, count: 6, impact: 'vortex' },
  'fire-blast': { style: 'cross', glyph: 'flame', size: 0.3, impact: 'blast', shake: 0.2 },
  'blast-burn': { style: 'ball', glyph: 'flame', size: 0.75, palette: magma, impact: 'pillar', shake: 0.3 },
  'will-o-wisp': { style: 'wisps', glyph: 'wisp', palette: blue, size: 0.22, count: 3, impact: 'vortex' },
  'magma-storm': { style: 'vortex', glyph: 'rock', palette: magma, size: 0.22, count: 8, impact: 'pillar', shake: 0.12 },
  'pyro-ball': { style: 'ball', glyph: 'rock', size: 0.34, impact: 'blast', shake: 0.12 },
  'blue-flare': { style: 'cross', glyph: 'flame', palette: blue, size: 0.42, impact: 'pillar', shake: 0.25 },
  'fusion-flare': { style: 'ball', glyph: 'spark', palette: white, size: 0.55, impact: 'blast', shake: 0.15 },
  'mystical-fire': { style: 'wisps', glyph: 'star', palette: mystic, size: 0.2, count: 5, impact: 'burst' },
  'fire-pledge': { style: 'single', glyph: 'flame', size: 0.4, impact: 'pillar' },
  'armor-cannon': { style: 'lance', glyph: 'shard', palette: gold, size: 0.4, impact: 'blast', shake: 0.15 },

  flamethrower: { style: 'stream', glyph: 'flame', size: 0.26, count: 34, impact: 'burst' },
  'heat-wave': { style: 'waves', glyph: 'flame', size: 0.22, count: 4, impact: 'puff' },
  incinerate: { style: 'embers', glyph: 'dot', size: 0.12, count: 40, impact: 'puff' },
  overheat: { style: 'torrent', glyph: 'flame', palette: white, size: 0.38, count: 46, impact: 'blast', shake: 0.2 },
  'burning-jealousy': { style: 'waves', glyph: 'wisp', palette: envy, size: 0.24, count: 3, impact: 'vortex' },
  inferno: { style: 'torrent', glyph: 'flame', palette: magma, size: 0.3, count: 36, impact: 'pillar' },
  'torch-song': { style: 'notes', glyph: 'note', size: 0.24, count: 10, impact: 'burst', extra: 'flame' },

  eruption: { style: 'eruption', glyph: 'rock', palette: magma, count: 22, impact: 'blast', shake: 0.35 },
  'lava-plume': { style: 'plume', glyph: 'blob', palette: magma, count: 14, impact: 'burst', shake: 0.1 },
  'searing-shot': { style: 'rings', glyph: 'flame', count: 3, impact: 'blast', shake: 0.15 },
  'fiery-dance': { style: 'dance', glyph: 'feather', count: 12, impact: 'puff', extra: 'flame' },
  'shell-trap': { style: 'trap', glyph: 'shard', palette: magma, count: 16, impact: 'blast', shake: 0.3 },
  'mind-blown': { style: 'explosion', glyph: 'star', palette: mystic, count: 26, impact: 'blast', shake: 0.4 },
  'burn-up': { style: 'explosion', glyph: 'flame', palette: white, count: 20, impact: 'pillar', shake: 0.2 },

  'sunny-day': { style: 'sun', glyph: 'spark', palette: gold },
  'burning-bulwark': { style: 'shield', glyph: 'flame', palette: magma },
};
