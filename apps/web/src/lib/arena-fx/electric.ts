import type { Palette } from '../battle-fx/glyphs';
import type { Look } from './types';

const plasma: Palette = { dark: '#35127a', mid: '#8f5cff', light: '#eadcff', glow: '#b48cff' };
const ion: Palette = { dark: '#0d4a8c', mid: '#38b6ff', light: '#e6faff', glow: '#7fd4ff' };
const white: Palette = { dark: '#9a8a20', mid: '#fff27a', light: '#ffffff', glow: '#fffbc8' };
const amber: Palette = { dark: '#6b3800', mid: '#ffa012', light: '#ffe9a0', glow: '#ffc24a' };
const magenta: Palette = { dark: '#6a0f52', mid: '#ff4fc4', light: '#ffd9f2', glow: '#ff8cdc' };
const night: Palette = { dark: '#10102e', mid: '#4a4ac0', light: '#fff27a', glow: '#7070e0' };

export const electricLooks: Record<string, Look> = {
  nuzzle: { style: 'impact', glyph: 'bolt', size: 0.2, impact: 'puff' },
  'thunder-fang': { style: 'fangs', glyph: 'bolt', impact: 'puff' },
  'thunder-punch': { style: 'fist', glyph: 'bolt', impact: 'burst' },
  'zing-zap': { style: 'claws', glyph: 'bolt', impact: 'burst' },
  'bolt-beak': { style: 'impact', glyph: 'spike', size: 0.45, impact: 'strike' },
  'plasma-fists': { style: 'flurry', glyph: 'bolt', palette: plasma, impact: 'blast', shake: 0.15 },
  'double-shock': { style: 'blade', glyph: 'bolt', palette: white, impact: 'strike', shake: 0.25 },

  spark: { style: 'trail', glyph: 'bolt', size: 0.24, impact: 'puff' },
  'wild-charge': { style: 'blitz', glyph: 'bolt', impact: 'burst', shake: 0.15 },
  'aura-wheel': { style: 'wheel', glyph: 'bolt', palette: magenta, size: 0.34, impact: 'burst' },
  'electro-drift': { style: 'trail', glyph: 'spark', palette: ion, size: 0.4, impact: 'blast' },
  'supercell-slam': { style: 'meteor', glyph: 'bolt', palette: night, impact: 'strike', shake: 0.25 },
  'fusion-bolt': { style: 'wheel', glyph: 'spark', palette: ion, size: 0.4, impact: 'blast', shake: 0.15 },
  'volt-tackle': { style: 'blitz', glyph: 'bolt', palette: white, impact: 'blast', shake: 0.3 },
  'bolt-strike': { style: 'blitz', glyph: 'bolt', palette: ion, size: 0.5, impact: 'strike', shake: 0.35 },

  'thunder-shock': { style: 'zap', glyph: 'bolt', size: 0.16, impact: 'puff' },
  'thunder-wave': { style: 'pulse', glyph: 'bolt', size: 0.34, count: 3, impact: 'vortex' },
  electrify: { style: 'wisps', glyph: 'bolt', size: 0.2, count: 3, impact: 'vortex' },
  'eerie-impulse': { style: 'pulse', glyph: 'ring', palette: plasma, size: 0.3, count: 4, impact: 'puff' },
  'charge-beam': { style: 'beam', glyph: 'spark', size: 0.2, impact: 'burst' },
  'shock-wave': { style: 'pulse', glyph: 'bolt', palette: ion, size: 0.4, count: 2, impact: 'burst' },
  thunderclap: { style: 'zap', glyph: 'bolt', palette: night, size: 0.24, impact: 'burst' },
  'volt-switch': { style: 'ball', glyph: 'spark', size: 0.26, impact: 'burst' },
  'rising-voltage': { style: 'roots', glyph: 'bolt', size: 0.22, impact: 'strike' },
  'electro-ball': { style: 'ball', glyph: 'spark', palette: ion, size: 0.4, impact: 'burst' },
  thunderbolt: { style: 'zap', glyph: 'bolt', size: 0.36, impact: 'blast', shake: 0.12 },
  'thunder-cage': { style: 'vortex', glyph: 'bolt', size: 0.2, count: 9, impact: 'vortex' },
  thunder: { style: 'zap', glyph: 'bolt', palette: white, size: 0.5, impact: 'strike', shake: 0.35 },
  'zap-cannon': { style: 'ball', glyph: 'spark', palette: amber, size: 0.65, impact: 'strike', shake: 0.3 },
  'electro-shot': { style: 'beam', glyph: 'bolt', palette: ion, size: 0.45, impact: 'blast', shake: 0.3 },

  electroweb: { style: 'embers', glyph: 'web', size: 0.26, count: 14, impact: 'vortex' },
  overdrive: { style: 'notes', glyph: 'note', size: 0.28, count: 16, impact: 'burst', shake: 0.2, extra: 'bolt' },

  'parabolic-charge': { style: 'storm', glyph: 'spark', palette: amber, count: 6, impact: 'puff', drain: true },
  discharge: { style: 'storm', glyph: 'bolt', count: 10, impact: 'burst', shake: 0.2 },

  charge: { style: 'halo', glyph: 'bolt', extra: 'spark' },
  'magnet-rise': { style: 'halo', glyph: 'ring', palette: plasma, extra: 'ring' },
  'magnetic-flux': { style: 'shield', glyph: 'ring', palette: ion },
  'ion-deluge': { style: 'rain', glyph: 'spark', palette: plasma },
  'electric-terrain': { style: 'garden', glyph: 'bolt' },
};
