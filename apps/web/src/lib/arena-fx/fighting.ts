import type { Palette } from '../battle-fx/glyphs';
import type { Look } from './types';

const ki: Palette = { dark: '#8c3000', mid: '#ff8c1c', light: '#fff0a8', glow: '#ffb040' };
const aura: Palette = { dark: '#0c2c8c', mid: '#3c90ff', light: '#d8f4ff', glow: '#70c0ff' };
const blade: Palette = { dark: '#0c5454', mid: '#34c4b4', light: '#e8fffa', glow: '#70ead8' };
const crimson: Palette = { dark: '#580810', mid: '#d4242c', light: '#ffa090', glow: '#f45050' };
const steel: Palette = { dark: '#40302c', mid: '#a08c84', light: '#f4ece8', glow: '#c4b0a8' };
const vital: Palette = { dark: '#14541c', mid: '#44c454', light: '#dcffc4', glow: '#7ce880' };

export const fightingLooks: Record<string, Look> = {
  'rock-smash': { style: 'fist', glyph: 'rock', palette: steel, impact: 'puff' },
  'power-up-punch': { style: 'fist', glyph: 'spark', palette: ki, impact: 'puff' },
  'karate-chop': { style: 'blade', glyph: 'fist', impact: 'puff' },
  'double-kick': { style: 'kick', glyph: 'star', impact: 'puff' },
  'arm-thrust': { style: 'flurry', glyph: 'fist', impact: 'puff' },
  'triple-kick': { style: 'kick', glyph: 'star', palette: ki, impact: 'burst' },
  'rolling-kick': { style: 'kick', glyph: 'crescent', impact: 'burst' },
  'force-palm': { style: 'impact', glyph: 'ring', size: 0.45, impact: 'burst' },
  revenge: { style: 'fist', glyph: 'wisp', palette: crimson, impact: 'burst' },
  'storm-throw': { style: 'whip', glyph: 'wind', impact: 'crater' },
  'circle-throw': { style: 'whip', glyph: 'ring', impact: 'crater' },
  'vital-throw': { style: 'impact', glyph: 'star', palette: vital, size: 0.45, impact: 'crater' },
  'upper-hand': { style: 'fist', glyph: 'arrow', impact: 'burst' },
  'wake-up-slap': { style: 'claws', glyph: 'note', impact: 'burst' },
  'brick-break': { style: 'blade', glyph: 'rock', impact: 'blast' },
  'drain-punch': { style: 'fist', glyph: 'orb', palette: vital, impact: 'burst', drain: true },
  submission: { style: 'impact', glyph: 'spark', size: 0.5, impact: 'crater', shake: 0.15 },
  'low-kick': { style: 'kick', glyph: 'rock', palette: steel, impact: 'puff' },
  'seismic-toss': { style: 'impact', glyph: 'rock', size: 0.55, impact: 'crater', shake: 0.3 },
  counter: { style: 'fist', glyph: 'shard', palette: crimson, size: 0.5, impact: 'blast', shake: 0.2 },
  'sacred-sword': { style: 'blade', glyph: 'spark', palette: blade, size: 0.5, impact: 'slash' },
  'cross-chop': { style: 'claws', glyph: 'spark', palette: crimson, size: 0.45, impact: 'slash', shake: 0.15 },
  'dynamic-punch': { style: 'fist', glyph: 'star', palette: ki, size: 0.65, impact: 'blast', shake: 0.3 },
  'hammer-arm': { style: 'impact', glyph: 'fist', size: 0.6, impact: 'crater', shake: 0.25 },
  'axe-kick': { style: 'kick', glyph: 'spike', palette: crimson, size: 0.6, impact: 'crater', shake: 0.3 },
  'close-combat': { style: 'flurry', glyph: 'fist', palette: ki, size: 0.5, impact: 'blast', shake: 0.25 },
  superpower: { style: 'impact', glyph: 'flame', palette: ki, size: 0.65, impact: 'crater', shake: 0.35 },
  'focus-punch': { style: 'fist', glyph: 'spark', palette: crimson, size: 0.75, impact: 'pillar', shake: 0.45 },

  'mach-punch': { style: 'blitz', glyph: 'fist', impact: 'puff' },
  'low-sweep': { style: 'trail', glyph: 'wind', impact: 'crater' },
  'sky-uppercut': { style: 'blitz', glyph: 'fist', palette: aura, impact: 'pillar', shake: 0.2 },
  'jump-kick': { style: 'soar', glyph: 'spark', size: 0.28, impact: 'blast', shake: 0.2 },
  'body-press': { style: 'meteor', glyph: 'rock', palette: steel, size: 0.5, impact: 'crater', shake: 0.25 },
  reversal: { style: 'blitz', glyph: 'flame', palette: crimson, impact: 'blast', shake: 0.2 },
  'flying-press': { style: 'soar', glyph: 'star', palette: crimson, size: 0.34, impact: 'crater', shake: 0.3 },
  'collision-course': { style: 'meteor', glyph: 'flame', palette: crimson, size: 0.55, impact: 'meteors', shake: 0.35 },
  'high-jump-kick': { style: 'soar', glyph: 'flame', palette: ki, size: 0.42, impact: 'blast', shake: 0.35 },

  'vacuum-wave': { style: 'pulse', glyph: 'wind', palette: steel, size: 0.3, impact: 'puff' },
  'aura-sphere': { style: 'ball', glyph: 'spark', palette: aura, size: 0.45, impact: 'blast', shake: 0.12 },
  'secret-sword': { style: 'lance', glyph: 'spike', palette: blade, size: 0.45, impact: 'slash' },
  octolock: { style: 'roots', glyph: 'ring', size: 0.34, impact: 'web' },
  'focus-blast': { style: 'ball', glyph: 'spark', palette: ki, size: 0.55, impact: 'pillar', shake: 0.35 },
  'final-gambit': { style: 'ball', glyph: 'flame', palette: crimson, size: 0.6, impact: 'meteors', shake: 0.45 },

  'meteor-assault': { style: 'torrent', glyph: 'star', palette: ki, size: 0.34, count: 45, impact: 'meteors', shake: 0.4 },

  detect: { style: 'halo', glyph: 'eye', palette: aura, extra: 'spark' },
  'quick-guard': { style: 'shield', glyph: 'fist' },
  'mat-block': { style: 'shield', glyph: 'rock', palette: vital },
  'bulk-up': { style: 'halo', glyph: 'flame', palette: crimson, extra: 'fist' },
  coaching: { style: 'halo', glyph: 'note', palette: ki, extra: 'fist' },
  'no-retreat': { style: 'fountain', glyph: 'flame', palette: ki },
};
