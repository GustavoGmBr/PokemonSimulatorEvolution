import type { GlyphKind } from '../battle-fx/glyphs';
import type { Brush } from './index';

type Point = readonly [number, number];
type Frame = {
  b: Brush;
  point: (ahead: number, side?: number, lift?: number) => Point;
  angle: number;
  extent: number;
  t: number;
  time: number;
};
type Signature = (frame: Frame) => void;

const TAU = Math.PI * 2;
const progress = (t: number) => Math.max(0, Math.min(t, 1));
const release = (t: number) => 1 - (1 - progress(t)) ** 2;
const pulse = (t: number) => Math.sin(Math.PI * progress(t));

function trace(b: Brush, path: readonly Point[], width: number, alpha: number) {
  if (alpha <= 0 || width <= 0) return;
  b.line(path, width, b.pal.dark, alpha * 0.75);
  b.line(path, width * 0.56, b.pal.mid, alpha);
  b.line(path, width * 0.17, b.pal.light, alpha);
}

function arc(b: Brush, [x, y]: Point, radius: number, angle: number, sweep: number, width: number, alpha: number, flat = 1) {
  if (radius <= 0 || sweep <= 0) return;
  trace(b, Array.from({ length: 15 }, (_, i): Point => {
    const a = angle + sweep * i / 14;
    return [x + Math.cos(a) * radius, y + Math.sin(a) * radius * flat];
  }), width, alpha);
}

function jets(b: Brush, [x, y]: Point, height: number, width: number, alpha: number, phase: number) {
  if (height <= 0 || alpha <= 0) return;
  for (let i = -1; i <= 1; i += 1) {
    const bend = Math.sin(phase + i * 2) * width;
    const top = y - height * (1 - Math.abs(i) * 0.26);
    trace(b, [[x + i * width, y], [x + i * width * 1.3 + bend * 0.35, (top + y) / 2], [x + i * width * 0.8 + bend, top]], width, alpha);
    b.glyph('flame', x + i * width * 0.8 + bend, top, width * 0.65, bend * 0.4, alpha);
  }
}

function spray(b: Brush, [x, y]: Point, t: number, radius: number, count: number, glyph: GlyphKind, rise = 0) {
  for (let i = 0; i < count; i += 1) {
    const q = progress(t * 1.3 - (i % 4) * 0.09);
    if (q <= 0 || q >= 1) continue;
    const a = i * 2.39996;
    const d = radius * release(q) * (0.45 + (i % 5) * 0.13);
    b.glyph(glyph, x + Math.cos(a) * d, y + Math.sin(a) * d - pulse(q) * rise, 0.18 * (1 - q * 0.65), a + q * 4, 1 - q);
  }
}

/** Cada golpe de Fogo tem um desenho próprio nesta fase da animação. */
export const fireSignatures = {
  'fire-punch': ({ b, point, extent, t, angle }) => {
    const q = release(t * 2.5);
    const tip = point(extent * q);
    arc(b, tip, 0.26 + q * 0.12, angle - 1.35, 2.7, 0.22, 1 - t);
  },
  'fire-fang': ({ b, point, extent, t, angle }) => {
    const tip = point(extent * 0.85);
    const gap = 0.62 - 0.51 * release(t * 2.8);
    for (const side of [-1, 1]) {
      const [x, y] = tip;
      arc(b, [x, y + side * gap], 0.43, side > 0 ? 0.15 : Math.PI + 0.15, Math.PI - 0.3, 0.16, 1 - t);
    }
    spray(b, tip, progress((t - 0.25) * 1.35), 0.68, 8, 'spark');
  },
  'blaze-kick': ({ b, point, extent, t, angle }) => {
    const sweep = 2.2 * release(t * 2.4);
    arc(b, point(0), extent * 0.82, angle - 1.1, sweep, 0.24, 1 - t);
    arc(b, point(0), extent, angle - 1.1 + sweep * 0.55, sweep * 0.45, 0.17, 1 - t);
  },
  'fire-lash': ({ b, point, extent, t }) => {
    const q = release(t * 2.8);
    const tip = point(extent * q, Math.sin(q * TAU + t * 8) * q * 0.4);
    spray(b, tip, t, 0.58, 7, 'spark');
  },
  'bitter-blade': ({ b, point, extent, angle, t }) => {
    const q = release(t * 2);
    arc(b, point(0), extent * 0.82, angle + 0.95 - q * 2, q * 2, 0.32, pulse(t));
    spray(b, point(extent * 0.9), t, 0.8, 7, 'wisp', 0.55);
  },
  'sacred-fire': ({ b, point, extent, t }) => {
    const tip = point(extent * 0.82);
    jets(b, tip, pulse(t) * 1.18, 0.18, 1 - t, t * 12);
    arc(b, tip, 0.24 + t * 0.65, t * 4, TAU, 0.1, 1 - t, 0.47);
  },
  'temper-flare': ({ b, point, extent, t }) => {
    for (let i = -1; i <= 1; i += 1) {
      const q = release(t * 3 - (i + 1) * 0.14);
      const a = point(extent * (0.38 + q * 0.56), i * 0.2, 0.46 - q * 0.7);
      trace(b, [point(extent * 0.38, i * 0.2, 0.46), a], 0.19, q * (1 - t));
      b.glyph('spark', ...a, 0.15, i, q * (1 - t));
    }
  },
  'raging-fury': ({ b, point, extent, t, angle }) => {
    for (let i = 0; i < 4; i += 1) {
      const q = progress(t * 5 - i);
      const tip = point(extent * (0.55 + release(q) * 0.36), (i % 2 ? 1 : -1) * 0.22);
      arc(b, tip, 0.3 + q * 0.28, angle - 1.2, 2.4, 0.24, pulse(q));
    }
  },

  'flame-wheel': ({ b, point, time }) => {
    for (let i = 0; i < 3; i += 1) arc(b, point(0), 0.91, time * 19 + i * TAU / 3, 0.95, 0.22, 0.96);
  },
  'flame-charge': ({ b, point, extent, time }) => {
    for (const side of [-0.38, 0.38]) {
      const d = Math.min(extent, 1.7);
      trace(b, Array.from({ length: 6 }, (_, i) => {
        const q = i / 5;
        return point(-d * q, side * (0.6 + q * 0.4), -0.25 + Math.sin(q * 6 + time * 24) * 0.09);
      }), 0.11, 0.82);
    }
  },
  'flare-blitz': ({ b, point, angle, extent, time }) => {
    const d = Math.min(extent, 1.45);
    arc(b, point(0.22), 0.66, angle - 1.48, 2.96, 0.32, 0.92);
    for (const side of [-1, 1]) {
      trace(b, [point(-d, side * 0.5), point(-d * 0.4, side * (0.6 + Math.sin(time * 22) * 0.06)), point(0.46, side * 0.18)], 0.24, 0.86);
    }
  },
  'heat-crash': ({ b, point, time }) => {
    const base = point(0, 0, -0.32);
    arc(b, base, 0.78, time * 4, TAU, 0.23, 0.85, 0.48);
    jets(b, point(-0.3), 0.65 + Math.sin(time * 18) * 0.19, 0.16, 0.74, time * 18);
  },
  'v-create': ({ b, point, time }) => {
    const tip = point(0.72, 0, -0.16);
    const [x, y] = tip;
    for (const side of [-1, 1]) {
      trace(b, [tip, [x + side * 0.48, y - 0.48], [x + side * 0.75, y - 1.36]], 0.26 + Math.sin(time * 19) * 0.05, 1);
    }
  },

  ember: ({ b, point, extent, time, angle }) => {
    for (let i = 0; i < 3; i += 1) {
      const d = Math.min(extent, i * 0.24);
      const p = point(-d, (i - 1) * 0.15 + Math.sin(time * 28 + i) * 0.08);
      b.glyph('spark', ...p, 0.09 + i * 0.015, angle, 0.92);
    }
  },
  'flame-burst': ({ b, point, time }) => {
    const center = point(0);
    for (let i = 0; i < 5; i += 1) arc(b, center, 0.4 + Math.sin(time * 23 + i) * 0.06, time * 8 + i * TAU / 5, 0.52, 0.12, 0.95);
  },
  'fire-spin': ({ b, point, time }) => {
    for (let i = 0; i < 3; i += 1) arc(b, point(0, 0, i * 0.29), 0.45 - i * 0.075, time * 15 + i * 2, 3.8, 0.11, 0.88, 0.55);
  },
  'fire-blast': ({ b, point, time }) => {
    for (const a of [-Math.PI / 2, Math.PI, 0, Math.PI * 0.7, Math.PI * 0.3]) {
      arc(b, point(0), 0.71 + Math.sin(time * 19 + a) * 0.08, a - 0.18, 0.36, 0.14, 0.95);
    }
  },
  'blast-burn': ({ b, point, time }) => {
    const center = point(0);
    arc(b, center, 0.72, time * 5, 4.2, 0.26, 0.95, 0.65);
    arc(b, center, 0.85 + Math.sin(time * 14) * 0.07, -time * 7, 2.6, 0.17, 0.82);
  },
  'will-o-wisp': ({ b, point, time, extent }) => {
    const d = Math.min(extent, 0.86);
    for (const phase of [0, Math.PI]) {
      trace(b, Array.from({ length: 8 }, (_, i) => point(-d * i / 7, Math.sin(time * 9 + phase - i * 0.54) * 0.34)), 0.08, 0.72);
    }
  },
  'magma-storm': ({ b, point, time }) => {
    for (let i = 0; i < 3; i += 1) arc(b, point(0, 0, i * 0.23), 0.34 + i * 0.15, -time * 11 + i * 2, 4.4, 0.19, 0.92, 0.48);
  },
  'pyro-ball': ({ b, point, time }) => {
    arc(b, point(0), 0.36, time * 15, 2.6, 0.17, 0.95);
    arc(b, point(0), 0.39, time * 15 + Math.PI, 1.4, 0.13, 0.86, 0.65);
  },
  'blue-flare': ({ b, point, time }) => {
    const center = point(0);
    for (let i = 0; i < 3; i += 1) {
      arc(b, center, 0.51 + i * 0.14, -time * (7 - i) + i * 2.1, 1.9, 0.17 - i * 0.035, 0.9);
    }
    b.glyph('orb', ...center, 0.33, 0, 1);
  },
  'fusion-flare': ({ b, point, time }) => {
    const center = point(0);
    for (let i = 0; i < 4; i += 1) {
      const a = time * 10 + i * TAU / 4;
      arc(b, center, 0.83, a, 0.6, 0.14, 0.9, 0.68);
      b.glyph('spark', center[0] + Math.cos(a) * 0.83, center[1] + Math.sin(a) * 0.56, 0.13, a, 1);
    }
  },
  'mystical-fire': ({ b, point, time }) => {
    const path = Array.from({ length: 6 }, (_, i) => {
      const a = time * 5 + i * TAU / 5;
      return point(Math.cos(a) * 0.47, Math.sin(a) * 0.47);
    });
    trace(b, path, 0.08, 0.64);
    path.slice(0, 5).forEach((p, i) => b.glyph('star', ...p, 0.13, -time * 4 + i, 0.96));
  },
  'fire-pledge': ({ b, point, extent, time }) => {
    const length = Math.min(extent, 1.65);
    for (let i = 0; i < 5; i += 1) {
      const d = i / 4;
      const h = (0.75 - d * 0.52) * (0.84 + Math.sin(time * 17 + i) * 0.16);
      const base = point(-d * length, 0, -0.28);
      if (i === 0 || d * length > 0.12) jets(b, base, h, 0.12, 1 - d * 0.65, time * 16 + i);
    }
  },
  'armor-cannon': ({ b, point, extent, angle, time }) => {
    const length = Math.min(extent, 2);
    for (let i = 0; i < 3; i += 1) {
      const q = (time * 5 + i / 3) % 1;
      arc(b, point(-length * q), 0.15 + q * 0.27, angle + 0.7, 4.9, 0.12, (1 - q) * 0.87);
    }
  },

  flamethrower: ({ b, point, extent, angle, t }) => {
    for (let i = 0; i < 5; i += 1) {
      const q = progress(t * 2.7 - i * 0.16);
      const d = extent * q * 0.92;
      arc(b, point(d), 0.11 + d * 0.105, angle - 1.08, 2.16, 0.13, pulse(q) * (1 - t));
    }
  },
  'heat-wave': ({ b, point, extent, angle, t }) => {
    for (let i = 0; i < 3; i += 1) {
      const q = progress(t * 1.8 - i * 0.22);
      arc(b, point(0), extent * release(q), angle - 0.64, 1.28, 0.23, pulse(q));
    }
  },
  incinerate: ({ b, point, extent, t }) => {
    for (let i = 0; i < 12; i += 1) {
      const q = progress(t * 1.65 - (i % 5) * 0.14);
      const d = extent * release(q) * 0.78;
      const p = point(d, d * ((i % 7) - 3) * 0.13, pulse(q) * 0.42);
      b.glyph(i % 3 ? 'spark' : 'blob', ...p, 0.12 + q * 0.08, i + q * 4, pulse(q));
    }
  },
  overheat: ({ b, point, extent, angle, t }) => {
    const q = release(t * 4);
    const length = extent * q;
    trace(b, [point(0), point(length * 0.55), point(length)], 0.58 * (1 - t), (1 - t) ** 2);
    arc(b, point(length * 0.86), 0.18 + q * 0.48, angle - 1.15, 2.3, 0.23, 1 - t);
  },
  'burning-jealousy': ({ b, point, extent, angle, t }) => {
    for (let i = 0; i < 4; i += 1) {
      const q = progress(t * 1.7 - i * 0.2);
      const a = angle + (i % 2 ? -0.48 : 0.12);
      arc(b, point(0), extent * q, a, 0.43, 0.31, pulse(q));
    }
  },
  inferno: ({ b, point, extent, t }) => {
    for (let i = 0; i < 5; i += 1) {
      const q = progress(t * 2.2 - i * 0.17);
      const d = extent * (i + 1) / 6;
      jets(b, point(d, Math.sin(i * 2.2) * 0.27, -0.32), pulse(q) * (0.9 + i * 0.24), 0.19, pulse(q), t * 17 + i);
    }
  },
  'torch-song': ({ b, point, extent, angle, t }) => {
    for (let i = 0; i < 4; i += 1) {
      const q = progress(t * 2 - i * 0.24);
      const p = point(extent * q * 0.95, Math.sin(q * 9 + i) * 0.22);
      arc(b, p, 0.16 + q * 0.37, angle - 1, 2, 0.10, pulse(q));
      b.glyph('note', ...p, 0.19, Math.sin(q * TAU) * 0.3, pulse(q));
    }
  },

  eruption: ({ b, point, extent, t }) => {
    jets(b, point(0), pulse(t) * 3.1, 0.34, 1 - t, t * 22);
    spray(b, point(0), t, extent * 0.89, 16, 'spark', 2.05);
  },
  'lava-plume': ({ b, point, extent, t }) => {
    const [x, y] = point(0);
    for (let i = 0; i < 7; i += 1) {
      const a = i * TAU / 7;
      const r = extent * release(t * 1.55) * (0.48 + i % 3 * 0.15);
      const p: Point = [x + Math.cos(a) * r, y + Math.sin(a) * r];
      b.disc(...p, 0.34 + pulse(t) * 0.18, b.pal.dark, 0.7 * (1 - t), 0.55);
      jets(b, p, pulse(t) * (0.45 + i % 3 * 0.2), 0.14, 1 - t, t * 16 + i);
    }
  },
  'searing-shot': ({ b, point, extent, t }) => {
    for (let i = 0; i < 3; i += 1) {
      const q = progress(t * 2 - i * 0.24);
      arc(b, point(0), extent * release(q), i, TAU, 0.24 - i * 0.045, pulse(q), 0.86);
    }
  },
  'fiery-dance': ({ b, point, extent, t }) => {
    const r = extent * (0.26 + pulse(t) * 0.45);
    for (const side of [-1, 1]) {
      const a = t * 8 + (side === 1 ? 0 : Math.PI);
      arc(b, point(0, 0, t * 0.68), r, a, 2.25, 0.18, 1 - t, 0.68);
      const [x, y] = point(0, 0, t * 0.68);
      b.glyph('feather', x + Math.cos(a + 2.25) * r, y + Math.sin(a + 2.25) * r * 0.68, 0.28, a, 1 - t);
    }
  },
  'shell-trap': ({ b, point, extent, t }) => {
    const [x, y] = point(0);
    for (let i = 0; i < 8; i += 1) {
      const a = i * TAU / 8;
      const q = progress(t * 2 - (i % 2) * 0.12);
      const d = extent * release(q);
      const p: Point = [x + Math.cos(a) * d, y + Math.sin(a) * d];
      trace(b, [[x, y], [x + Math.cos(a + 0.13) * d * 0.54, y + Math.sin(a + 0.13) * d * 0.54], p], 0.16, pulse(q));
      b.glyph('shard', ...p, 0.24, a + Math.PI / 2, pulse(q));
    }
  },
  'mind-blown': ({ b, point, extent, t }) => {
    for (let i = 0; i < 4; i += 1) {
      const q = progress(t * 1.8 - i * 0.18);
      arc(b, point(0, 0, i * 0.16), extent * release(q), i * 1.35 + t * 4, 3.8, 0.19, pulse(q), 0.76);
    }
    spray(b, point(0), t, extent, 15, 'star', 1.45);
  },
  'burn-up': ({ b, point, extent, t }) => {
    const [x, y] = point(0);
    for (let i = 0; i < 9; i += 1) {
      const a = i * TAU / 9;
      const q = progress(t * 1.7 - i % 3 * 0.12);
      const d = extent * 0.78 * (1 - release(q));
      jets(b, [x + Math.cos(a) * d, y + Math.sin(a) * d], pulse(q) * 1.6, 0.14, pulse(q), t * 16 + i);
    }
  },

  'sunny-day': ({ b, point, t }) => {
    const p = point(0, 0, 2.2);
    for (let i = 0; i < 4; i += 1) arc(b, p, 0.72 + i * 0.14, t * (i % 2 ? -5 : 5) + i, 2, 0.14, pulse(t) * 0.85);
  },
  'burning-bulwark': ({ b, point, t }) => {
    const p = point(0, 0, -0.27);
    arc(b, p, release(t * 2.6) * 1.11, t * 7, TAU, 0.19, pulse(t), 0.46);
    for (let i = 0; i < 5; i += 1) {
      const a = i * TAU / 5;
      const q = pulse(progress(t * 1.35 - i * 0.065));
      jets(b, [p[0] + Math.cos(a) * 0.95, p[1] + Math.sin(a) * 0.44], q * 0.99, 0.12, q * 0.8, t * 14 + i);
    }
  },
} satisfies Record<string, Signature>;

export type FireMoveName = keyof typeof fireSignatures;

/** Eixos locais do golpe. A altura é vertical na tela, independente da mira. */
export function drawFireSignature(name: FireMoveName, b: Brush, x: number, y: number, angle: number, extent: number, t: number, time: number) {
  const fx = Math.cos(angle);
  const fy = Math.sin(angle);
  const point = (ahead: number, side = 0, lift = 0): Point => [x + fx * ahead - fy * side, y + fy * ahead + fx * side - lift];
  fireSignatures[name]({ b, point, angle, extent, t, time });
}
