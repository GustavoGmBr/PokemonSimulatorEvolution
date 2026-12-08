import type { Palette } from '../battle-fx/glyphs';
import type { Look } from './types';

const wood: Palette = { dark: '#3b2410', mid: '#9a6a34', light: '#e6c58c', glow: '#b88a4e' };
const solar: Palette = { dark: '#7a8a10', mid: '#d8f03c', light: '#ffffe6', glow: '#f4ff8a' };
const petal: Palette = { dark: '#9c2560', mid: '#ff7eb6', light: '#ffe3f0', glow: '#ffabd2' };
const cotton: Palette = { dark: '#9fa8a0', mid: '#eef2ec', light: '#ffffff', glow: '#f6faf4' };
const stun: Palette = { dark: '#8a6408', mid: '#f2c521', light: '#fff3a8', glow: '#ffe14d' };
const slumber: Palette = { dark: '#1d5a66', mid: '#53c7c0', light: '#d4fff6', glow: '#8ae8dc' };
const apple: Palette = { dark: '#6d0f14', mid: '#e0353c', light: '#ffc2b0', glow: '#ff6a5e' };
const acid: Palette = { dark: '#33600a', mid: '#9be01c', light: '#efffb0', glow: '#c4ff4a' };
const syrup: Palette = { dark: '#6b3606', mid: '#e08a14', light: '#ffd98a', glow: '#ffb02e' };
const matcha: Palette = { dark: '#3c5a1e', mid: '#97b95a', light: '#eef5d0', glow: '#bcd884' };
const curse: Palette = { dark: '#26143a', mid: '#6b3f8f', light: '#c8a8ec', glow: '#9560c4' };
const spicy: Palette = { dark: '#6a1205', mid: '#e8531c', light: '#ffcc8a', glow: '#ff8438' };
const bloom: Palette = { dark: '#8c1d3c', mid: '#e84a6f', light: '#ffd0da', glow: '#ff809c' };

export const grassLooks: Record<string, Look> = {
  'vine-whip': { style: 'whip', glyph: 'leaf', impact: 'puff' },
  'branch-poke': { style: 'impact', glyph: 'spike', palette: wood, impact: 'puff' },
  'needle-arm': { style: 'fist', glyph: 'spike', impact: 'burst' },
  'trop-kick': { style: 'kick', glyph: 'petal', palette: petal, impact: 'burst' },
  'horn-leech': { style: 'impact', glyph: 'spike', impact: 'burst', size: 0.4, drain: true },
  'leaf-blade': { style: 'blade', glyph: 'leaf', impact: 'burst' },
  'ivy-cudgel': { style: 'kick', glyph: 'rock', palette: wood, impact: 'blast', shake: 0.12 },
  'power-whip': { style: 'whip', glyph: 'spike', palette: wood, impact: 'blast', shake: 0.2 },
  'wood-hammer': { style: 'impact', glyph: 'rock', palette: wood, size: 0.6, impact: 'pillar', shake: 0.3 },
  'solar-blade': { style: 'blade', glyph: 'spark', palette: solar, impact: 'pillar', shake: 0.2 },

  trailblaze: { style: 'wheel', glyph: 'leaf', size: 0.26, impact: 'puff' },
  'grassy-glide': { style: 'trail', glyph: 'leaf', size: 0.3, impact: 'burst' },

  absorb: { style: 'wisps', glyph: 'orb', size: 0.12, count: 2, impact: 'puff', drain: true },
  'mega-drain': { style: 'wisps', glyph: 'orb', size: 0.15, count: 4, impact: 'burst', drain: true },
  'giga-drain': { style: 'vortex', glyph: 'orb', size: 0.16, count: 7, impact: 'vortex', drain: true },
  'strength-sap': { style: 'pulse', glyph: 'orb', palette: acid, size: 0.3, count: 3, impact: 'vortex', drain: true },
  'leech-seed': { style: 'volley', glyph: 'dot', palette: wood, size: 0.14, count: 3, impact: 'vortex', drain: true },
  'worry-seed': { style: 'single', glyph: 'dot', palette: curse, size: 0.22, impact: 'puff' },
  'forests-curse': { style: 'wisps', glyph: 'leaf', palette: curse, size: 0.2, count: 4, impact: 'vortex' },
  leafage: { style: 'volley', glyph: 'leaf', size: 0.16, count: 2, impact: 'puff' },
  'bullet-seed': { style: 'single', glyph: 'dot', palette: solar, size: 0.15, impact: 'puff' },
  'grass-knot': { style: 'roots', glyph: 'leaf', size: 0.2, impact: 'vortex' },
  'magical-leaf': { style: 'volley', glyph: 'leaf', palette: slumber, size: 0.22, count: 4, impact: 'burst' },
  'flower-trick': { style: 'single', glyph: 'petal', palette: bloom, size: 0.32, impact: 'blast' },
  'leaf-tornado': { style: 'vortex', glyph: 'leaf', size: 0.2, count: 9, impact: 'vortex' },
  'apple-acid': { style: 'ball', glyph: 'drop', palette: acid, size: 0.32, impact: 'splash' },
  'grav-apple': { style: 'ball', glyph: 'leaf', palette: apple, size: 0.36, impact: 'blast', shake: 0.15 },
  'drum-beating': { style: 'roots', glyph: 'note', palette: wood, size: 0.22, impact: 'burst', shake: 0.15 },
  'grass-pledge': { style: 'single', glyph: 'leaf', size: 0.4, impact: 'pillar' },
  'syrup-bomb': { style: 'ball', glyph: 'blob', palette: syrup, size: 0.3, impact: 'splash' },
  'matcha-gotcha': { style: 'volley', glyph: 'blob', palette: matcha, size: 0.22, count: 6, impact: 'splash', drain: true },
  'seed-bomb': { style: 'ball', glyph: 'rock', palette: wood, size: 0.3, impact: 'blast', shake: 0.12 },
  'energy-ball': { style: 'ball', glyph: 'spark', palette: acid, size: 0.42, impact: 'blast' },
  'frenzy-plant': { style: 'roots', glyph: 'spike', size: 0.4, impact: 'pillar', shake: 0.4 },
  'solar-beam': { style: 'beam', glyph: 'spark', palette: solar, size: 0.4, impact: 'blast', shake: 0.25 },

  'razor-leaf': { style: 'stream', glyph: 'leaf', size: 0.22, count: 18, impact: 'burst' },
  'stun-spore': { style: 'embers', glyph: 'dot', palette: stun, size: 0.13, count: 34, impact: 'vortex' },
  'sleep-powder': { style: 'embers', glyph: 'dot', palette: slumber, size: 0.13, count: 34, impact: 'puff' },
  spore: { style: 'embers', glyph: 'bubble', palette: matcha, size: 0.16, count: 26, impact: 'puff' },
  'cotton-spore': { style: 'embers', glyph: 'blob', palette: cotton, size: 0.2, count: 22, impact: 'puff' },
  'grass-whistle': { style: 'notes', glyph: 'note', palette: slumber, size: 0.24, count: 9, impact: 'puff', extra: 'leaf' },
  'spicy-extract': { style: 'stream', glyph: 'drop', palette: spicy, size: 0.18, count: 22, impact: 'splash' },
  'leaf-storm': { style: 'torrent', glyph: 'leaf', size: 0.34, count: 48, impact: 'vortex', shake: 0.2 },

  'petal-blizzard': { style: 'rings', glyph: 'petal', palette: petal, count: 3, impact: 'burst', shake: 0.1 },
  'petal-dance': { style: 'dance', glyph: 'petal', palette: bloom, count: 18, impact: 'vortex', extra: 'petal' },
  'seed-flare': { style: 'explosion', glyph: 'leaf', palette: solar, count: 30, impact: 'blast', shake: 0.3 },

  synthesis: { style: 'sun', glyph: 'leaf', palette: solar },
  'jungle-healing': { style: 'halo', glyph: 'leaf' },
  aromatherapy: { style: 'halo', glyph: 'petal', palette: petal },
  ingrain: { style: 'garden', glyph: 'spike', palette: wood },
  'cotton-guard': { style: 'shield', glyph: 'blob', palette: cotton },
  'spiky-shield': { style: 'shield', glyph: 'spike' },
  'grassy-terrain': { style: 'garden', glyph: 'leaf' },
};
