import type { Palette } from '../battle-fx/glyphs';
import type { Look } from './types';

const violet: Palette = { dark: '#40147c', mid: '#9c50e8', light: '#ecd4ff', glow: '#bc80ff' };
const cyan: Palette = { dark: '#0c4c78', mid: '#38bcf0', light: '#defcff', glow: '#78dcff' };
const gold: Palette = { dark: '#8c5c08', mid: '#ffd034', light: '#fffcd0', glow: '#ffe474' };
const white: Palette = { dark: '#8878a8', mid: '#e8e0fc', light: '#ffffff', glow: '#f4eeff' };
const dream: Palette = { dark: '#14083c', mid: '#4c2c9c', light: '#c0a0ff', glow: '#6c48c4' };
const jade: Palette = { dark: '#0c5c40', mid: '#34d498', light: '#dcfff0', glow: '#70f0bc' };
const rose: Palette = { dark: '#8c1450', mid: '#ff4c9c', light: '#ffd4e8', glow: '#ff84bc' };
const ember: Palette = { dark: '#84240c', mid: '#f8682c', light: '#ffd8a0', glow: '#ff9450' };

export const psychicLooks: Record<string, Look> = {
  'heart-stamp': { style: 'impact', glyph: 'heart', size: 0.5, impact: 'hearts' },
  psyblade: { style: 'blade', glyph: 'spark', palette: jade, impact: 'slash' },
  'psychic-fangs': { style: 'fangs', glyph: 'shard', size: 0.45, impact: 'psi' },

  'psyshield-bash': { style: 'blitz', glyph: 'ring', palette: cyan, impact: 'psi' },
  'zen-headbutt': { style: 'blitz', glyph: 'spark', palette: violet, impact: 'psi', shake: 0.15 },

  confusion: { style: 'wisps', glyph: 'ring', size: 0.2, count: 3, impact: 'psi' },
  psybeam: { style: 'beam', glyph: 'ring', size: 0.28, impact: 'psi' },
  'psycho-cut': { style: 'single', glyph: 'crescent', size: 0.42, impact: 'slash' },
  'twin-beam': { style: 'beam', glyph: 'spark', palette: gold, size: 0.24, impact: 'puff' },
  'stored-power': { style: 'volley', glyph: 'star', size: 0.2, count: 3, impact: 'puff' },
  psywave: { style: 'vortex', glyph: 'ring', palette: violet, size: 0.26, count: 5, impact: 'psi' },
  psyshock: { style: 'volley', glyph: 'orb', palette: violet, size: 0.22, count: 6, impact: 'psi' },
  extrasensory: { style: 'pulse', glyph: 'eye', size: 0.4, impact: 'psi' },
  psychic: { style: 'pulse', glyph: 'ring', size: 0.48, impact: 'psi', shake: 0.15 },
  'dream-eater': { style: 'wisps', glyph: 'wisp', palette: dream, size: 0.3, count: 5, impact: 'psi', drain: true },
  'hyperspace-hole': { style: 'single', glyph: 'ring', palette: dream, size: 0.6, impact: 'haunt', shake: 0.15 },
  'mist-ball': { style: 'ball', glyph: 'feather', palette: white, size: 0.42, impact: 'blast' },
  'luster-purge': { style: 'ball', glyph: 'spark', palette: cyan, size: 0.42, impact: 'blast', shake: 0.15 },
  'lumina-crash': { style: 'ball', glyph: 'star', palette: gold, size: 0.4, impact: 'pillar' },
  'photon-geyser': { style: 'ball', glyph: 'shard', palette: white, size: 0.48, impact: 'pillar', shake: 0.3 },
  'future-sight': { style: 'ball', glyph: 'eye', palette: dream, size: 0.45, impact: 'meteors', shake: 0.35 },
  'psycho-boost': { style: 'ball', glyph: 'spark', palette: rose, size: 0.58, impact: 'pillar', shake: 0.4 },
  'prismatic-laser': { style: 'beam', glyph: 'shard', palette: white, size: 0.65, impact: 'pillar', shake: 0.45 },

  hypnosis: { style: 'pulse', glyph: 'ring', palette: dream, size: 0.34, impact: 'psi' },
  kinesis: { style: 'single', glyph: 'spike', palette: gold, size: 0.32, impact: 'puff' },
  telekinesis: { style: 'wisps', glyph: 'rock', palette: violet, size: 0.18, count: 5, impact: 'psi' },
  'miracle-eye': { style: 'single', glyph: 'eye', palette: gold, size: 0.45, impact: 'psi' },
  'heal-block': { style: 'single', glyph: 'ring', palette: rose, size: 0.42, impact: 'web' },
  'psycho-shift': { style: 'volley', glyph: 'wisp', palette: violet, size: 0.2, count: 4, impact: 'puff' },
  trick: { style: 'vortex', glyph: 'star', palette: gold, size: 0.24, count: 2, impact: 'puff' },
  'role-play': { style: 'vortex', glyph: 'note', palette: rose, size: 0.24, count: 3, impact: 'puff' },
  'skill-swap': { style: 'vortex', glyph: 'orb', palette: cyan, size: 0.26, count: 2, impact: 'puff' },
  'power-swap': { style: 'vortex', glyph: 'orb', palette: ember, size: 0.26, count: 2, impact: 'puff' },
  'guard-swap': { style: 'vortex', glyph: 'orb', palette: jade, size: 0.26, count: 2, impact: 'puff' },
  'heart-swap': { style: 'vortex', glyph: 'heart', palette: rose, size: 0.3, count: 2, impact: 'hearts' },
  'speed-swap': { style: 'vortex', glyph: 'arrow', palette: cyan, size: 0.28, count: 2, impact: 'puff' },
  'power-split': { style: 'vortex', glyph: 'shard', palette: ember, size: 0.22, count: 6, impact: 'psi' },
  'guard-split': { style: 'vortex', glyph: 'shard', palette: jade, size: 0.22, count: 6, impact: 'psi' },
  instruct: { style: 'volley', glyph: 'arrow', palette: gold, size: 0.22, count: 3, impact: 'puff' },

  'psychic-noise': { style: 'notes', glyph: 'note', extra: 'ring', palette: violet, size: 0.26, count: 4, impact: 'psi' },
  'magic-powder': { style: 'embers', glyph: 'star', size: 0.14, count: 34, impact: 'puff' },

  'expanding-force': { style: 'rings', glyph: 'orb', count: 14, impact: 'psi', shake: 0.15 },
  synchronoise: { style: 'rings', glyph: 'note', palette: violet, count: 18, impact: 'psi', shake: 0.3 },
  'mirror-coat': { style: 'explosion', glyph: 'shard', palette: rose, count: 20, impact: 'psi' },
  imprison: { style: 'trap', glyph: 'ring', palette: dream, count: 10, impact: 'web' },
  gravity: { style: 'room', glyph: 'arrow', palette: dream, impact: 'crater', shake: 0.2 },
  'trick-room': { style: 'room', glyph: 'ring', palette: rose, impact: 'puff' },
  'wonder-room': { style: 'room', glyph: 'star', palette: jade, impact: 'puff' },
  'magic-room': { style: 'room', glyph: 'spark', palette: violet, impact: 'puff' },

  teleport: { style: 'fountain', glyph: 'spark', palette: cyan },
  agility: { style: 'halo', glyph: 'wind', palette: white, extra: 'arrow' },
  meditate: { style: 'halo', glyph: 'ring', palette: jade, extra: 'spark' },
  'calm-mind': { style: 'halo', glyph: 'orb', palette: cyan, extra: 'ring' },
  amnesia: { style: 'halo', glyph: 'bubble', palette: white, extra: 'note' },
  'cosmic-power': { style: 'halo', glyph: 'star', palette: dream, extra: 'spark' },
  barrier: { style: 'shield', glyph: 'shard', palette: cyan },
  'light-screen': { style: 'shield', glyph: 'spark', palette: gold },
  reflect: { style: 'shield', glyph: 'shard', palette: rose },
  'magic-coat': { style: 'shield', glyph: 'star', palette: violet },
  'ally-switch': { style: 'shield', glyph: 'arrow', palette: jade },
  'power-trick': { style: 'halo', glyph: 'arrow', palette: ember, extra: 'spark' },
  rest: { style: 'halo', glyph: 'bubble', palette: dream, extra: 'note' },
  'heal-pulse': { style: 'fountain', glyph: 'heart', palette: jade },
  'healing-wish': { style: 'moon', glyph: 'heart', palette: rose },
  'lunar-dance': { style: 'moon', glyph: 'star', palette: violet },
  'psychic-terrain': { style: 'garden', glyph: 'orb', palette: violet },
};
