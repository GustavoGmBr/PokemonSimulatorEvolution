import type { Palette } from '../battle-fx/glyphs';
import type { Look } from './types';

const gem: Palette = { dark: '#6b2168', mid: '#e070d0', light: '#ffe3fa', glow: '#f29ae6' };
const diamond: Palette = { dark: '#3b6f9c', mid: '#a8e4ff', light: '#ffffff', glow: '#f4c8ff' };
const salt: Palette = { dark: '#8d8a84', mid: '#e8e4da', light: '#ffffff', glow: '#f6f2e8' };
const tar: Palette = { dark: '#0f0d0c', mid: '#3a3230', light: '#7a6c66', glow: '#564a46' };
const meteor: Palette = { dark: '#35195e', mid: '#9a5ce0', light: '#ffd9a8', glow: '#c08cff' };
const ancient: Palette = { dark: '#6a4a12', mid: '#d8a83c', light: '#fff0c0', glow: '#ffd566' };

export const rockLooks: Record<string, Look> = {
  'stone-axe': { style: 'blade', glyph: 'rock', impact: 'burst', shake: 0.12 },
  'mighty-cleave': { style: 'blade', glyph: 'shard', size: 0.5, impact: 'blast', shake: 0.2 },

  rollout: { style: 'wheel', glyph: 'rock', size: 0.3, impact: 'burst' },
  accelerock: { style: 'trail', glyph: 'rock', size: 0.28, impact: 'puff' },
  'head-smash': { style: 'meteor', glyph: 'rock', size: 0.5, impact: 'rockfall', shake: 0.4 },

  'rock-throw': { style: 'single', glyph: 'rock', size: 0.3, impact: 'burst' },
  'smack-down': { style: 'single', glyph: 'rock', size: 0.24, impact: 'rockfall' },
  'rock-blast': { style: 'single', glyph: 'rock', size: 0.22, impact: 'puff' },
  'salt-cure': { style: 'volley', glyph: 'shard', palette: salt, size: 0.16, count: 5, impact: 'puff' },
  'tar-shot': { style: 'single', glyph: 'blob', palette: tar, size: 0.32, impact: 'splash' },
  'ancient-power': { style: 'wisps', glyph: 'rock', palette: ancient, size: 0.2, count: 5, impact: 'burst' },
  'power-gem': { style: 'beam', glyph: 'shard', palette: gem, size: 0.28, impact: 'blast' },
  'meteor-beam': { style: 'beam', glyph: 'star', palette: meteor, size: 0.44, impact: 'blast', shake: 0.3 },
  'rock-tomb': { style: 'volley', glyph: 'rock', size: 0.26, count: 3, impact: 'rockfall' },
  'rock-wrecker': { style: 'ball', glyph: 'rock', size: 0.55, impact: 'rockfall', shake: 0.45 },

  'rock-slide': { style: 'embers', glyph: 'rock', size: 0.28, count: 18, impact: 'rockfall', shake: 0.15 },
  'diamond-storm': { style: 'embers', glyph: 'shard', palette: diamond, size: 0.2, count: 36, impact: 'burst' },

  'stone-edge': { style: 'spikes', glyph: 'rock', count: 18, impact: 'burst', shake: 0.25 },
  'stealth-rock': { style: 'trap', glyph: 'rock', count: 9, impact: 'puff' },

  'rock-polish': { style: 'halo', glyph: 'rock', extra: 'spark' },
  'wide-guard': { style: 'shield', glyph: 'rock' },
  sandstorm: { style: 'sandstorm', glyph: 'rock' },
};
