import type { Palette } from '../battle-fx/glyphs';
import type { Look } from './types';

const night: Palette = { dark: '#08060e', mid: '#34284c', light: '#9c84c8', glow: '#54407c' };
const blood: Palette = { dark: '#28040c', mid: '#8c1830', light: '#f46070', glow: '#c02c48' };
const bone: Palette = { dark: '#241c30', mid: '#cfc4dc', light: '#ffffff', glow: '#9c8cb4' };
const abyss: Palette = { dark: '#04020a', mid: '#1c1038', light: '#6c4cb0', glow: '#2c1c58' };
const mischief: Palette = { dark: '#401050', mid: '#a038b0', light: '#ffa8f0', glow: '#d060d8' };
const tears: Palette = { dark: '#1c3c6c', mid: '#5c9ce0', light: '#e0f4ff', glow: '#8cc4f8' };
const gilded: Palette = { dark: '#241404', mid: '#8c6818', light: '#ffd860', glow: '#bc9030' };

export const darkLooks: Record<string, Look> = {
  'power-trip': { style: 'fist', glyph: 'spark', palette: mischief, impact: 'puff' },
  bite: { style: 'fangs', glyph: 'shard', palette: bone, impact: 'puff' },
  thief: { style: 'claws', glyph: 'ring', palette: gilded, impact: 'puff' },
  payback: { style: 'fist', glyph: 'wisp', palette: blood, impact: 'burst' },
  assurance: { style: 'kick', glyph: 'spark', palette: night, impact: 'burst' },
  'night-slash': { style: 'blade', glyph: 'crescent', palette: night, impact: 'slash' },
  'knock-off': { style: 'whip', glyph: 'spark', palette: night, impact: 'burst' },
  crunch: { style: 'fangs', glyph: 'spike', palette: night, size: 0.5, impact: 'slash', shake: 0.15 },
  'lash-out': { style: 'whip', glyph: 'spike', palette: blood, impact: 'slash' },
  'throat-chop': { style: 'blade', glyph: 'wisp', palette: blood, impact: 'burst' },
  'jaw-lock': { style: 'fangs', glyph: 'ring', palette: bone, impact: 'haunt' },
  punishment: { style: 'impact', glyph: 'spike', palette: blood, size: 0.5, impact: 'slash' },
  'beat-up': { style: 'flurry', glyph: 'fist', palette: night, impact: 'puff' },
  'foul-play': { style: 'kick', glyph: 'wisp', palette: mischief, impact: 'slash', shake: 0.15 },
  'wicked-blow': { style: 'fist', glyph: 'spike', palette: blood, size: 0.6, impact: 'blast', shake: 0.25 },
  'kowtow-cleave': { style: 'blade', glyph: 'shard', palette: blood, size: 0.5, impact: 'slash', shake: 0.2 },

  pursuit: { style: 'trail', glyph: 'wisp', palette: night, impact: 'burst' },
  'feint-attack': { style: 'shadow', glyph: 'crescent', palette: night, size: 0.28, impact: 'slash' },
  'sucker-punch': { style: 'blitz', glyph: 'fist', palette: night, impact: 'burst' },
  'false-surrender': { style: 'blitz', glyph: 'spike', palette: mischief, impact: 'slash' },
  'darkest-lariat': { style: 'wheel', glyph: 'fist', palette: night, size: 0.32, impact: 'blast', shake: 0.2 },

  fling: { style: 'single', glyph: 'rock', palette: night, size: 0.3, impact: 'burst' },
  'dark-pulse': { style: 'pulse', glyph: 'ring', palette: night, size: 0.48, impact: 'blast', shake: 0.15 },
  taunt: { style: 'volley', glyph: 'fist', palette: blood, size: 0.2, count: 3, impact: 'puff' },
  torment: { style: 'wisps', glyph: 'spike', palette: blood, size: 0.18, count: 5, impact: 'haunt' },
  flatter: { style: 'wisps', glyph: 'star', palette: mischief, size: 0.22, count: 4, impact: 'hearts' },
  'fake-tears': { style: 'volley', glyph: 'drop', palette: tears, size: 0.2, count: 4, impact: 'splash' },
  embargo: { style: 'single', glyph: 'ring', palette: blood, size: 0.45, impact: 'haunt' },
  switcheroo: { style: 'vortex', glyph: 'orb', palette: mischief, size: 0.28, count: 2, impact: 'puff' },
  quash: { style: 'pulse', glyph: 'arrow', palette: abyss, size: 0.3, impact: 'haunt' },
  'topsy-turvy': { style: 'vortex', glyph: 'arrow', palette: mischief, size: 0.3, count: 4, impact: 'puff' },
  'parting-shot': { style: 'volley', glyph: 'note', palette: night, size: 0.26, count: 3, impact: 'haunt' },
  ruination: { style: 'vortex', glyph: 'shard', palette: abyss, size: 0.36, count: 10, impact: 'pillar', shake: 0.3 },
  comeuppance: { style: 'ball', glyph: 'spark', palette: blood, size: 0.45, impact: 'slash', shake: 0.2 },

  snarl: { style: 'waves', glyph: 'crescent', palette: night, size: 0.28, count: 4, impact: 'puff' },

  'brutal-swing': { style: 'rings', glyph: 'crescent', palette: night, count: 10, impact: 'slash', shake: 0.15 },
  'night-daze': { style: 'explosion', glyph: 'wisp', palette: abyss, count: 24, impact: 'haunt', shake: 0.3 },
  'dark-void': { style: 'trap', glyph: 'wisp', palette: abyss, count: 14, impact: 'haunt', shake: 0.2 },

  'nasty-plot': { style: 'halo', glyph: 'eye', palette: mischief, extra: 'spark' },
  'hone-claws': { style: 'halo', glyph: 'shard', palette: bone, extra: 'spark' },
  snatch: { style: 'shield', glyph: 'wisp', palette: gilded },
  obstruct: { style: 'shield', glyph: 'spike', palette: night },
  memento: { style: 'fountain', glyph: 'wisp', palette: abyss },
};
