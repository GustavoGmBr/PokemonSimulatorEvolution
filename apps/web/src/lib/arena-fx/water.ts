import type { Palette } from '../battle-fx/glyphs';
import type { Look } from './types';

const deep: Palette = { dark: '#071a52', mid: '#1c4fc4', light: '#9fd0ff', glow: '#3f7fe8' };
const foam: Palette = { dark: '#2d6f9e', mid: '#7fd4f5', light: '#ffffff', glow: '#c6f1ff' };
const steam: Palette = { dark: '#7d8f9c', mid: '#d5e2ea', light: '#ffffff', glow: '#eef6fa' };
const mud: Palette = { dark: '#3d2c16', mid: '#93714a', light: '#d9c098', glow: '#a98c64' };
const ink: Palette = { dark: '#120d24', mid: '#3d3466', light: '#a99ee0', glow: '#5b4e94' };
const lagoon: Palette = { dark: '#06594f', mid: '#17b8a4', light: '#c8fff2', glow: '#58ead2' };
const frost: Palette = { dark: '#24708a', mid: '#9ae6f0', light: '#f2ffff', glow: '#b8f4ff' };
const pearl: Palette = { dark: '#7a3a86', mid: '#7ec8ff', light: '#ffe8fb', glow: '#ffb8ec' };

export const waterLooks: Record<string, Look> = {
  clamp: { style: 'fangs', glyph: 'bubble', impact: 'puff' },
  'jet-punch': { style: 'fist', glyph: 'drop', impact: 'splash' },
  'razor-shell': { style: 'blade', glyph: 'shard', palette: lagoon, impact: 'splash' },
  waterfall: { style: 'whip', glyph: 'drop', palette: foam, impact: 'pillar' },
  liquidation: { style: 'claws', glyph: 'drop', palette: deep, impact: 'splash' },
  'fishious-rend': { style: 'fangs', glyph: 'drop', palette: deep, impact: 'burst', shake: 0.1 },
  'aqua-tail': { style: 'kick', glyph: 'drop', impact: 'splash', shake: 0.08 },
  crabhammer: { style: 'impact', glyph: 'fist', size: 0.55, impact: 'blast', shake: 0.2 },

  'aqua-jet': { style: 'trail', glyph: 'drop', size: 0.28, impact: 'splash' },
  'flip-turn': { style: 'wheel', glyph: 'drop', size: 0.26, impact: 'splash' },
  'aqua-step': { style: 'trail', glyph: 'note', palette: lagoon, size: 0.3, impact: 'puff' },
  dive: { style: 'meteor', glyph: 'bubble', palette: deep, impact: 'pillar', shake: 0.1 },
  'triple-dive': { style: 'wheel', glyph: 'bubble', size: 0.34, impact: 'vortex' },
  'wave-crash': { style: 'blitz', glyph: 'drop', palette: foam, impact: 'blast', shake: 0.25 },

  'water-gun': { style: 'volley', glyph: 'drop', size: 0.17, count: 5, impact: 'splash' },
  'water-shuriken': { style: 'single', glyph: 'star', size: 0.24, impact: 'puff' },
  soak: { style: 'ball', glyph: 'drop', palette: foam, size: 0.3, impact: 'splash' },
  'bubble-beam': { style: 'volley', glyph: 'bubble', size: 0.2, count: 8, impact: 'puff' },
  octazooka: { style: 'ball', glyph: 'blob', palette: ink, size: 0.3, impact: 'burst' },
  whirlpool: { style: 'vortex', glyph: 'drop', size: 0.18, count: 8, impact: 'vortex' },
  'water-pulse': { style: 'pulse', glyph: 'drop', size: 0.3, count: 3, impact: 'splash' },
  brine: { style: 'ball', glyph: 'bubble', palette: lagoon, size: 0.34, impact: 'splash' },
  'aqua-cutter': { style: 'single', glyph: 'crescent', palette: foam, size: 0.42, impact: 'burst' },
  'water-pledge': { style: 'single', glyph: 'drop', size: 0.4, impact: 'pillar' },
  'snipe-shot': { style: 'lance', glyph: 'drop', palette: deep, size: 0.22, impact: 'splash' },
  'hydro-pump': { style: 'lance', glyph: 'drop', size: 0.6, impact: 'blast', shake: 0.15 },
  'hydro-cannon': { style: 'ball', glyph: 'drop', palette: deep, size: 0.75, impact: 'pillar', shake: 0.3 },

  bubble: { style: 'embers', glyph: 'bubble', size: 0.17, count: 24, impact: 'puff' },
  'chilling-water': { style: 'stream', glyph: 'drop', palette: frost, size: 0.18, count: 26, impact: 'splash' },
  scald: { style: 'stream', glyph: 'drop', palette: steam, size: 0.24, count: 32, impact: 'splash' },
  'hydro-steam': { style: 'torrent', glyph: 'blob', palette: steam, size: 0.24, count: 34, impact: 'burst' },
  'muddy-water': { style: 'waves', glyph: 'blob', palette: mud, size: 0.24, count: 4, impact: 'splash' },
  'steam-eruption': { style: 'torrent', glyph: 'bubble', palette: steam, size: 0.4, count: 48, impact: 'pillar', shake: 0.2 },

  surf: { style: 'tide', glyph: 'drop', count: 2, impact: 'splash', shake: 0.15 },
  'sparkling-aria': { style: 'rings', glyph: 'note', palette: pearl, count: 3, impact: 'puff' },
  'origin-pulse': { style: 'pillars', glyph: 'drop', palette: deep, count: 9, impact: 'blast', shake: 0.25 },
  'water-spout': { style: 'eruption', glyph: 'drop', count: 30, impact: 'splash', shake: 0.3 },

  withdraw: { style: 'shield', glyph: 'bubble' },
  'water-sport': { style: 'fountain', glyph: 'drop', palette: foam },
  'aqua-ring': { style: 'halo', glyph: 'bubble', palette: lagoon },
  'life-dew': { style: 'halo', glyph: 'drop', palette: pearl },
  'rain-dance': { style: 'rain', glyph: 'drop', palette: deep },
};
