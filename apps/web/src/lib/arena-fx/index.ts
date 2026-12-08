// Animações da arena em tempo real. Cada golpe tem uma receita (`Look`); o desenho segue o que o motor está fazendo:
// preparo, trajeto do projétil ou da investida, golpe solto e impacto (só se acertar).
import type { Arena, ArenaEvent, Loadout, Projectile } from '@pokesim-evolution/engine';
import { drawGlyph, palettes, type FxType, type GlyphKind, type Palette } from '../battle-fx/glyphs';
import { bugLooks } from './bug';
import { darkLooks } from './dark';
import { dragonLooks } from './dragon';
import { electricLooks } from './electric';
import { fireLooks } from './fire';
import { drawFireCone, drawFireGround, drawFireImpact, drawFireWake } from './fire-motion';
import { drawFireSignature, type FireMoveName } from './fire-signatures';
import { grassLooks } from './grass';
import { fairyLooks } from './fairy';
import { flyingLooks } from './flying';
import { fightingLooks } from './fighting';
import { ghostLooks } from './ghost';
import { groundLooks } from './ground';
import { iceLooks } from './ice';
import { normalLooks } from './normal';
import { poisonLooks } from './poison';
import { psychicLooks } from './psychic';
import { rockLooks } from './rock';
import { drawRange } from './range';
import { steelLooks } from './steel';
import { waterLooks } from './water';
import type { Impact, Look } from './types';

export type { Look } from './types';
export { styles } from './types';
export { drawRange } from './range';

export const arenaLooks: Record<string, Look> = {
  ...fireLooks,
  ...waterLooks,
  ...grassLooks,
  ...electricLooks,
  ...iceLooks,
  ...rockLooks,
  ...ghostLooks,
  ...fairyLooks,
  ...groundLooks,
  ...dragonLooks,
  ...flyingLooks,
  ...poisonLooks,
  ...bugLooks,
  ...steelLooks,
  ...darkLooks,
  ...fightingLooks,
  ...psychicLooks,
  ...normalLooks,
};

/**
 * Tamanho dos efeitos. `zoom` amplia o desenho inteiro em torno de um ponto; em cones e áreas só as partículas crescem,
 * para o desenho não passar do alcance real. Aumente aqui para efeitos maiores.
 */
const SIZE = { projectile: 1.8, melee: 1.7, impact: 1.8, dash: 1.6, self: 1.4, particles: 1.8, lines: 1.4 };

function fireName(name: string): FireMoveName | undefined {
  return Object.hasOwn(fireLooks, name) ? name as FireMoveName : undefined;
}

/** Altura em que os efeitos passam, acima dos pés. */
/** Altura em que os golpes são desenhados acima dos pés. */
export const LIFT = 0.5;
const TAU = Math.PI * 2;

/** Número estável entre 0 e 1 para a partícula `i`. */
const noise = (i: number, salt = 0) => {
  const value = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
};
const clamp = (value: number) => Math.min(1, Math.max(0, value));
const out = (t: number) => 1 - (1 - t) * (1 - t);

export type Brush = {
  g: CanvasRenderingContext2D;
  glyph: (kind: GlyphKind, x: number, y: number, size: number, rot: number, alpha?: number) => void;
  ring: (x: number, y: number, radius: number, width: number, color: string, alpha: number, flat?: number) => void;
  disc: (x: number, y: number, radius: number, color: string, alpha: number, flat?: number) => void;
  line: (points: readonly (readonly [number, number])[], width: number, color: string, alpha: number) => void;
  pal: Palette;
};

/** Pincel em unidades de tile. */
function brush(g: CanvasRenderingContext2D, tile: number, pal: Palette, particles = 1, lines = 1): Brush {
  const path = (x: number, y: number, radius: number, flat: number) => {
    g.beginPath();
    g.ellipse(x * tile, y * tile, Math.max(0, radius * tile), Math.max(0, radius * flat * tile), 0, 0, TAU);
  };
  return {
    g, pal,
    glyph: (kind, x, y, size, rot, alpha = 1) => drawGlyph(g, kind, x * tile, y * tile, size * particles * tile, rot, pal, clamp(alpha)),
    ring: (x, y, radius, width, color, alpha, flat = 1) => {
      g.save(); g.globalAlpha = clamp(alpha); g.strokeStyle = color; g.lineWidth = width * lines * tile; path(x, y, radius, flat); g.stroke(); g.restore();
    },
    disc: (x, y, radius, color, alpha, flat = 1) => {
      g.save(); g.globalAlpha = clamp(alpha); g.fillStyle = color; path(x, y, radius, flat); g.fill(); g.restore();
    },
    line: (points, width, color, alpha) => {
      g.save(); g.globalAlpha = clamp(alpha); g.strokeStyle = color; g.lineWidth = width * lines * tile; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath();
      points.forEach(([x, y], i) => (i ? g.lineTo(x * tile, y * tile) : g.moveTo(x * tile, y * tile)));
      g.stroke(); g.restore();
    },
  };
}

/** Desenha ampliado `k` vezes em torno do ponto (em tiles). */
function zoomed(g: CanvasRenderingContext2D, tile: number, x: number, y: number, k: number, draw: () => void) {
  g.save();
  g.translate(x * tile, y * tile);
  g.scale(k, k);
  g.translate(-x * tile, -y * tile);
  draw();
  g.restore();
}

/** Ângulo para as formas com ponta apontarem para onde vão. */
function heading(glyph: GlyphKind, angle: number) {
  if (glyph === 'flame' || glyph === 'drop' || glyph === 'wisp') return angle - Math.PI / 2;
  if (glyph === 'shard' || glyph === 'spike') return angle + Math.PI / 2;
  return angle;
}
/** Chamas que sobem ficam de pé; o resto pode girar. */
const upright = (glyph: GlyphKind, spin: number) => (glyph === 'flame' || glyph === 'wisp' || glyph === 'note' ? 0 : spin);

/** Relâmpago em zigue-zague entre dois pontos; `seed` muda o desenho para ele tremular. */
function jag(b: Brush, from: readonly [number, number], to: readonly [number, number], width: number, bend: number, seed: number) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const length = Math.hypot(dx, dy) || 1;
  const steps = Math.max(2, Math.ceil(length / 0.45));
  const points: [number, number][] = Array.from({ length: steps + 1 }, (_, i) => {
    const k = i / steps;
    const off = i === 0 || i === steps ? 0 : (noise(i, seed) - 0.5) * 2 * bend;
    return [from[0] + dx * k - (dy / length) * off, from[1] + dy * k + (dx / length) * off];
  });
  b.line(points, width * 2.4, b.pal.dark, 0.55);
  b.line(points, width * 1.3, b.pal.mid, 1);
  b.line(points, width * 0.5, b.pal.light, 1);
}

type Effect = {
  age: number; life: number; look: Look; pal: Palette; draw: (b: Brush, t: number) => void;
  /** ampliação em torno de um ponto; sem ela, só partículas e linhas crescem */
  zoom?: readonly [number, number, number];
  ground?: (b: Brush, t: number) => void;
};

/** Efeito de um golpe solto (corpo a corpo, cone, área ou aura). Projéteis e investidas são desenhados em voo. */
function castEffect(look: Look, shape: Arena['moves'][number]['shape'], x: number, y: number, angle: number, fire: boolean): Pick<Effect, 'life' | 'draw'> | null {
  const fx = Math.cos(angle);
  const fy = Math.sin(angle);
  const cy = y - LIFT;
  const { glyph } = look;

  if (shape.kind === 'melee') {
    const reach = shape.range;
    const hx = x + fx * reach * 0.85;
    const hy = cy + fy * reach * 0.85;
    const embers = (b: Brush, t: number) => {
      for (let i = 0; i < 6; i += 1) {
        b.glyph(glyph, hx + (noise(i) - 0.5) * 0.9, hy + (noise(i, 1) - 0.5) * 0.7 - t * 0.5, 0.14 * (1 - t), upright(glyph, i), 1 - t);
      }
    };
    switch (look.style) {
      case 'fist': return { life: 0.35, draw: (b, t) => {
        const p = out(clamp(t * 2));
        if (fire) drawFireWake(b, x + fx * reach * p, cy + fy * reach * p, angle, 0.26, t, reach * p, look.style, 1 - t);
        for (let k = 3; k >= 1; k -= 1) b.glyph(glyph, x + fx * reach * (p - k * 0.18), cy + fy * reach * (p - k * 0.18), 0.22, heading(glyph, angle), 1 - k * 0.25);
        b.glyph('fist', x + fx * reach * p, cy + fy * reach * p, 0.36, angle, 1 - t * t);
        embers(b, t);
      } };
      case 'claws': return { life: 0.35, draw: (b, t) => {
        for (const side of [-0.28, 0, 0.28]) {
          const p = clamp(t * 2.2);
          const sx = hx - fy * side - 0.45;
          const sy = hy + fx * side - 0.5;
          b.line([[sx, sy], [sx + 0.9 * p, sy + p]], 0.14, b.pal.mid, 1 - t);
          b.line([[sx, sy], [sx + 0.9 * p, sy + p]], 0.05, b.pal.light, 1 - t);
        }
        embers(b, t);
      } };
      case 'fangs': return { life: 0.4, draw: (b, t) => {
        const gap = 0.75 * (1 - out(clamp(t * 2.4))) + 0.12;
        if (fire && t >= 0.22) drawFireImpact(b, hx, hy, clamp((t - 0.22) / 0.78), 0.42, false);
        for (const dx of [-0.32, 0, 0.32]) {
          b.glyph('spike', hx + dx, hy - gap, 0.2, Math.PI, 1 - t * t);
          b.glyph('spike', hx + dx, hy + gap, 0.2, 0, 1 - t * t);
        }
        embers(b, t);
      } };
      case 'kick': return { life: 0.38, draw: (b, t) => {
        const p = out(clamp(t * 1.8));
        if (fire) {
          const arc = Array.from({ length: 14 }, (_, i) => {
            const a = angle - 1.5 + 3 * p * i / 13;
            return [x + Math.cos(a) * reach, cy + Math.sin(a) * reach] as const;
          });
          b.line(arc, 0.24, b.pal.dark, 0.7 * (1 - t));
          b.line(arc.slice(5), 0.07, b.pal.light, 1 - t);
        }
        for (let i = 0; i < 9; i += 1) {
          const a = angle - 1.5 + 3 * p * (i / 8);
          b.glyph(glyph, x + Math.cos(a) * reach, cy + Math.sin(a) * reach, 0.1 + i * 0.022, heading(glyph, a + Math.PI / 2), (1 - t) * (0.35 + i / 12));
        }
      } };
      case 'whip': return { life: 0.4, draw: (b, t) => {
        const p = out(clamp(t * 2));
        const points: [number, number][] = Array.from({ length: 14 }, (_, i) => {
          const u = (i / 13) * p;
          const bend = Math.sin(u * Math.PI * 2 + t * 8) * 0.4 * u;
          return [x + fx * reach * u - fy * bend, cy + fy * reach * u + fx * bend];
        });
        b.line(points, 0.18, b.pal.dark, 1 - t);
        b.line(points, 0.09, b.pal.mid, 1 - t);
        if (fire) b.line(points.slice(5), 0.035, b.pal.light, 1 - t);
        points.forEach(([px, py], i) => { if (i % 3 === 0) b.glyph(glyph, px, py, 0.13, 0, 1 - t); });
      } };
      case 'blade': return { life: 0.42, draw: (b, t) => {
        const p = out(clamp(t * 2));
        const arc: [number, number][] = Array.from({ length: 12 }, (_, i) => {
          const a = angle - 1.3 + 2.6 * p * (i / 11);
          return [x + Math.cos(a) * reach, cy + Math.sin(a) * reach];
        });
        b.line(arc, 0.34, b.pal.dark, 1 - t);
        b.line(arc, 0.2, b.pal.mid, 1 - t);
        b.line(arc, 0.06, b.pal.light, 1 - t);
        embers(b, t);
      } };
      case 'flurry': return { life: 0.55, draw: (b, t) => {
        for (let i = 0; i < 6; i += 1) {
          const q = clamp(t * 7 - i);
          if (q <= 0 || q >= 1) continue;
          const px = hx + (noise(i, 2) - 0.5) * 0.9;
          const py = hy + (noise(i, 3) - 0.5) * 0.8;
          b.glyph('fist', px, py, 0.3, angle, 1);
          b.ring(px, py, 0.2 + q * 0.45, 0.09, b.pal.mid, 1 - q);
        }
        embers(b, t);
      } };
      default: return { life: 0.3, draw: (b, t) => {
        const size = look.size ?? 0.3;
        b.ring(hx, hy, 0.2 + out(t) * size * 2.4, 0.12, b.pal.light, 1 - t);
        b.glyph(glyph, hx, hy, size * (1 - t * 0.5), upright(glyph, t * 4), 1 - t);
        embers(b, t);
      } };
    }
  }

  if (shape.kind === 'cone') {
    const half = (shape.angle * Math.PI) / 360;
    const count = look.count ?? 24;
    const size = look.size ?? 0.22;
    const at = (a: number, d: number): [number, number] => [x + Math.cos(a) * d, cy + Math.sin(a) * d];
    if (look.style === 'waves') {
      return { life: 0.8, draw: (b, t) => {
        for (let w = 0; w < count; w += 1) {
          const q = clamp(t * 1.7 - w * 0.18);
          if (q <= 0 || q >= 1) continue;
          const d = fire ? q * shape.range : 0.4 + q * shape.range;
          if (fire) {
            const crest = Array.from({ length: 17 }, (_, i) => at(angle - half + half * i / 8, d * (0.94 + Math.sin(i * 0.7 + q * 15) * 0.06)));
            b.line(crest, size * 1.6, b.pal.dark, 0.65 * (1 - q));
            b.line(crest, size * 0.2, b.pal.light, 1 - q);
          }
          b.line(Array.from({ length: 11 }, (_, i) => at(angle - half + (half * i) / 5, d)), 0.16, b.pal.mid, 0.8 * (1 - q));
          for (let i = 0; i < 7; i += 1) {
            const [px, py] = at(angle - half + (half * i) / 3, d);
            b.glyph(glyph, px, py, size, upright(glyph, i), 1 - q * q);
          }
        }
      } };
    }
    const notes = look.style === 'notes';
    const embers = look.style === 'embers';
    const torrent = look.style === 'torrent';
    const life = torrent ? 0.9 : notes ? 0.85 : 0.65;
    return { life, draw: (b, t) => {
      if (fire && (torrent || look.style === 'stream')) {
        drawFireCone(b, x, cy, angle, half, shape.range, t, torrent);
      } else if (torrent) {
        // Núcleo largo, como um canhão de calor.
        const d = shape.range * out(clamp(t * 3));
        b.line([at(angle, 0.5), at(angle, d)], 0.8 * (1 - t), b.pal.glow, 0.45);
        b.line([at(angle, 0.5), at(angle, d)], 0.3 * (1 - t), b.pal.light, 0.9);
      }
      for (let i = 0; i < count; i += 1) {
        const born = (i / count) * 0.55;
        const q = clamp((t - born) / 0.45);
        if (q <= 0 || q >= 1) continue;
        const wob = notes ? Math.sin(q * 9 + i) * 0.12 : (noise(i, 5) - 0.5) * 0.15;
        const spread = (noise(i) - 0.5) * 2 * half + wob;
        const a = angle + (fire ? Math.max(-half, Math.min(half, spread)) : spread);
        const d = (fire ? 0 : 0.45) + q * shape.range * (0.8 + noise(i, 1) * 0.2);
        const [px, py] = at(a, d);
        const grow = embers ? 0.6 + noise(i, 2) : 0.55 + q * 0.9;
        b.glyph(glyph, px, py - (embers ? Math.sin(q * Math.PI) * 0.35 : 0), size * grow, notes ? Math.sin(q * 8 + i) * 0.3 : heading(glyph, a), 1 - q * q * q);
        if (look.extra && i % 2 === 0) b.glyph(look.extra, px - Math.cos(a) * 0.3, py, size * 0.55, heading(look.extra, a), 0.7 * (1 - q));
      }
    } };
  }

  if (shape.kind === 'area') {
    const r = shape.radius;
    const count = look.count ?? 16;
    const wave = (b: Brush, t: number) => {
      b.ring(x, y, r * out(clamp(t * 2)), 0.18, b.pal.mid, 1 - t, 0.7);
      b.disc(x, y, r * out(clamp(t * 2)), b.pal.glow, 0.28 * (1 - t), 0.7);
    };
    const spot = (i: number, salt = 0): [number, number] => {
      const a = noise(i, salt) * TAU;
      const d = Math.sqrt(noise(i, salt + 1)) * r;
      return [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7];
    };
    switch (look.style) {
      case 'eruption': return { life: 1.1, draw: (b, t) => {
        wave(b, t);
        const column = clamp(t * 4) * (1 - clamp((t - 0.5) * 2));
        b.line([[x, y], [x, y - 4 * column]], 0.9 * column, b.pal.mid, 0.9);
        b.line([[x, y], [x, y - 4 * column]], 0.4 * column, b.pal.light, 0.9);
        for (let i = 0; i < count; i += 1) {
          const q = clamp(t * 1.5 - noise(i, 4) * 0.4);
          const [tx, ty] = spot(i);
          const px = x + (tx - x) * q;
          const py = y + (ty - y) * q - Math.sin(q * Math.PI) * (2 + noise(i, 3) * 2);
          if (q < 1) b.glyph(glyph, px, py, 0.18 + noise(i, 2) * 0.15, q * 7, 1);
          else b.glyph(glyph === 'rock' ? 'flame' : glyph, tx, ty - 0.2, 0.25 * (1 - t) + 0.08, 0, 1 - t);
        }
      } };
      case 'plume': return { life: 0.9, draw: (b, t) => {
        wave(b, t);
        for (let i = 0; i < count; i += 1) {
          const a = (i / count) * TAU;
          const d = r * out(t) * (0.55 + noise(i) * 0.45);
          const px = x + Math.cos(a) * d;
          const py = y + Math.sin(a) * d * 0.7;
          b.glyph(glyph, px, py - Math.sin(t * Math.PI) * 0.8, 0.22 * (1 - t) + 0.06, t * 3 + i, 1 - t * t);
          b.glyph('flame', px, py, 0.2, 0, 0.8 * (1 - t));
        }
      } };
      case 'rings': return { life: 0.9, draw: (b, t) => {
        for (let w = 0; w < count; w += 1) {
          const q = clamp(t * 1.8 - w * 0.3);
          if (q <= 0 || q >= 1) continue;
          b.ring(x, y, r * out(q), 0.14, b.pal.dark, 1 - q, 0.7);
          for (let i = 0; i < 14; i += 1) {
            const a = (i / 14) * TAU + w;
            b.glyph(glyph, x + Math.cos(a) * r * out(q), y + Math.sin(a) * r * out(q) * 0.7 - 0.2, 0.22, 0, 1 - q);
          }
        }
      } };
      case 'dance': return { life: 1, draw: (b, t) => {
        wave(b, t);
        for (let i = 0; i < count; i += 1) {
          const a = (i / count) * TAU + t * 5;
          const d = r * (0.35 + 0.65 * Math.sin(t * Math.PI));
          const px = x + Math.cos(a) * d;
          const py = cy + Math.sin(a) * d * 0.6;
          b.glyph(glyph, px, py, 0.3, a + Math.PI / 2, 1 - t * t);
          if (look.extra) b.glyph(look.extra, px - Math.cos(a + 0.5) * 0.35, py, 0.14, 0, 0.8 * (1 - t));
        }
      } };
      case 'spikes': return { life: 0.9, draw: (b, t) => {
        // Estacas de pedra que saem do chão em dois círculos, de dentro para fora.
        wave(b, t);
        const sink = 1 - clamp((t - 0.7) * 3.3);
        for (let i = 0; i < count; i += 1) {
          const a = (i / count) * TAU;
          const ring = i % 2 ? 0.95 : 0.55;
          const height = 0.6 * out(clamp(t * 5 - ring * 1.2)) * sink;
          if (height <= 0) continue;
          const px = x + Math.cos(a) * r * ring;
          const py = y + Math.sin(a) * r * ring * 0.7;
          b.glyph(glyph, px, py, 0.16 * sink, a);
          b.glyph('spike', px, py - height * 0.7, height, 0);
        }
      } };
      case 'room': return { life: 1.3, draw: (b, t) => {
        // Um cubo de energia que se ergue em volta, com as paredes visíveis.
        const grow = out(clamp(t * 3));
        const fade = 1 - clamp((t - 0.7) * 3.3);
        const w = r * grow;
        const h = r * 0.55 * grow;
        const tall = 2.4 * grow;
        const base = [[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h]] as const;
        const roof = base.map(([px, py]) => [px, py - tall] as const);
        b.disc(x, y, w, b.pal.mid, 0.2 * fade, 0.55);
        for (const face of [base, roof]) b.line([...face, face[0]!], 0.09, b.pal.light, 0.85 * fade);
        base.forEach((corner, i) => b.line([corner, roof[i]!], 0.09, b.pal.mid, 0.85 * fade));
        for (let i = 0; i < 12; i += 1) {
          const q = (t * 1.2 + noise(i)) % 1;
          b.glyph(glyph, x + (noise(i, 1) - 0.5) * w * 1.8, y + (noise(i, 2) - 0.5) * h * 1.6 - q * tall, 0.2, q * 5, fade * (1 - q * 0.6));
        }
      } };
      case 'trap': return { life: 0.85, draw: (b, t) => {
        b.glyph('orb', x, cy, 0.9 * (1 - clamp(t * 3)), 0, 1 - clamp(t * 3));
        wave(b, t);
        for (let i = 0; i < count; i += 1) {
          const a = (i / count) * TAU;
          const d = r * out(t);
          const px = x + Math.cos(a) * d;
          const py = cy + Math.sin(a) * d * 0.7;
          b.line([[x + Math.cos(a) * d * 0.5, cy + Math.sin(a) * d * 0.35], [px, py]], 0.07, b.pal.light, 1 - t);
          b.glyph(glyph, px, py, 0.3, a + Math.PI / 2, 1 - t * t);
        }
      } };
      case 'tide': return { life: 1.1, draw: (b, t) => {
        b.disc(x, y, r * out(clamp(t * 1.6)), b.pal.mid, 0.35 * (1 - t), 0.7);
        for (let w = 0; w < count; w += 1) {
          const q = clamp(t * 1.5 - w * 0.3);
          if (q <= 0 || q >= 1) continue;
          const d = r * out(q);
          b.ring(x, y, d, 0.4 * (1 - q) + 0.08, b.pal.mid, 1 - q * q, 0.7);
          b.ring(x, y, d + 0.15, 0.1, b.pal.light, 1 - q, 0.7);
          for (let i = 0; i < 18; i += 1) {
            const a = (i / 18) * TAU + w * 0.2;
            b.glyph(glyph, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7 - Math.sin(q * Math.PI) * 0.9, 0.2, 0, 1 - q);
          }
        }
      } };
      case 'pillars': return { life: 1.1, draw: (b, t) => {
        wave(b, t);
        for (let i = 0; i < count; i += 1) {
          const a = (i / count) * TAU;
          const d = r * (i % 2 ? 0.45 : 0.85);
          const px = x + Math.cos(a) * d;
          const py = y + Math.sin(a) * d * 0.7;
          const q = clamp(t * 2 - noise(i) * 0.6);
          const grow = Math.sin(q * Math.PI);
          b.line([[px, py], [px, py - 2.6 * grow]], 0.45 * grow, b.pal.mid, 0.85);
          b.line([[px, py], [px, py - 2.6 * grow]], 0.16 * grow, b.pal.light, 0.95);
          b.glyph(glyph, px, py - 2.8 * grow, 0.24 * grow, 0, grow);
        }
      } };
      case 'storm': return { life: 0.8, draw: (b, t) => {
        wave(b, t);
        const seed = Math.floor(t * 18);
        for (let i = 0; i < count; i += 1) {
          const a = (i / count) * TAU + noise(i, seed) * 0.4;
          const d = r * out(clamp(t * 2.5));
          const end: [number, number] = [x + Math.cos(a) * d, cy + Math.sin(a) * d * 0.7];
          if (t < 0.8) jag(b, [x, cy], end, 0.08, 0.3, seed + i);
          b.glyph(glyph, end[0], end[1], 0.22 * (1 - t), a, 1 - t);
        }
      } };
      case 'quake': return { life: 0.8, draw: (b, t) => {
        wave(b, t);
        for (let i = 0; i < 8; i += 1) {
          const a = (i / 8) * TAU + 0.3;
          b.line(Array.from({ length: 5 }, (_, k) => {
            const d = (r * out(clamp(t * 2)) * k) / 4;
            const bend = (noise(i * 7 + k) - 0.5) * 0.5;
            return [x + Math.cos(a + bend) * d, y + Math.sin(a + bend) * d * 0.7] as const;
          }), 0.09, b.pal.dark, 1 - t * t);
        }
        for (let i = 0; i < count; i += 1) {
          const [px, py] = spot(i);
          b.glyph(glyph, px, py - Math.abs(Math.sin(t * 9 + i)) * 0.5 * (1 - t), 0.14 + noise(i, 2) * 0.14, i, 1 - t * t);
        }
      } };
      default: return { life: 0.9, draw: (b, t) => {
        b.disc(x, cy, r * out(clamp(t * 3)), b.pal.light, 0.7 * (1 - clamp(t * 2.2)), 0.8);
        wave(b, t);
        for (let i = 0; i < count; i += 1) {
          const a = noise(i) * TAU;
          const d = r * out(t) * (0.4 + noise(i, 1) * 0.7);
          b.glyph(glyph, x + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, (0.18 + noise(i, 2) * 0.28) * (1 - t * 0.6), upright(glyph, t * 6 + i), 1 - t * t);
        }
      } };
    }
  }

  if (shape.kind === 'self') {
    if (look.style === 'sun') {
      return { life: 1.6, draw: (b, t) => {
        const alpha = Math.min(1, t * 5, (1 - t) * 3);
        const sy = cy - 2.2;
        b.g.save();
        b.g.globalAlpha = 0.2 * alpha;
        b.g.fillStyle = b.pal.glow;
        b.g.fillRect(0, 0, b.g.canvas.width, b.g.canvas.height);
        b.g.restore();
        for (let i = 0; i < 3; i += 1) {
          const q = (t * 1.4 + i / 3) % 1;
          b.ring(x, sy, 0.52 + q * 0.84, 0.1 * (1 - q), b.pal.light, alpha * (1 - q));
        }
        for (let i = 0; i < 10; i += 1) {
          const a = (i / 10) * TAU + t * 2;
          b.line([[x + Math.cos(a) * 0.65, sy + Math.sin(a) * 0.65], [x + Math.cos(a) * 1.1, sy + Math.sin(a) * 1.1]], 0.1, b.pal.mid, alpha);
        }
        b.glyph('orb', x, sy, 0.55, 0, alpha);
        for (let i = 0; i < 12; i += 1) {
          const q = (t * 2 + noise(i)) % 1;
          b.glyph(glyph, x + (noise(i, 1) - 0.5) * 2.5, sy + q * 2.8, 0.12, 0, alpha * (1 - q));
        }
      } };
    }
    if (look.style === 'garden') {
      return { life: 1.6, draw: (b, t) => {
        const alpha = Math.min(1, t * 5, (1 - t) * 3);
        const spread = out(clamp(t * 2));
        b.disc(x, y, 2.4 * spread, b.pal.mid, 0.3 * alpha, 0.6);
        b.ring(x, y, 2.4 * spread, 0.09, b.pal.light, alpha, 0.6);
        for (let i = 0; i < 22; i += 1) {
          const a = noise(i) * TAU;
          const d = Math.sqrt(noise(i, 1)) * 2.3 * spread;
          const rise = out(clamp(t * 3 - noise(i, 2)));
          const px = x + Math.cos(a) * d;
          const py = y + Math.sin(a) * d * 0.6;
          b.line([[px, py], [px, py - 0.35 * rise]], 0.06, b.pal.dark, alpha);
          b.glyph(glyph, px, py - 0.4 * rise, 0.15 * rise, glyph === 'leaf' ? (noise(i, 3) - 0.5) * 2 : 0, alpha);
        }
      } };
    }
    if (look.style === 'snowfall') {
      return { life: 1.8, draw: (b, t) => {
        const alpha = Math.min(1, t * 5, (1 - t) * 3);
        const { width, height } = b.g.canvas;
        b.g.save();
        b.g.globalAlpha = 0.18 * alpha;
        b.g.fillStyle = b.pal.dark;
        b.g.fillRect(0, 0, width, height);
        b.g.restore();
        for (let i = 0; i < 46; i += 1) {
          const q = (t * 2 + noise(i)) % 1;
          const px = x + (noise(i, 1) - 0.5) * 11 + Math.sin(q * 7 + i) * 0.25;
          const py = cy - 3.5 + q * 5 + (noise(i, 2) - 0.5) * 2;
          b.glyph(glyph, px, py, 0.09 + noise(i, 3) * 0.08, q * 4 + i, alpha);
        }
      } };
    }
    if (look.style === 'sandstorm') {
      return { life: 1.8, draw: (b, t) => {
        const alpha = Math.min(1, t * 5, (1 - t) * 3);
        const { width, height } = b.g.canvas;
        b.g.save();
        b.g.globalAlpha = 0.28 * alpha;
        b.g.fillStyle = b.pal.mid;
        b.g.fillRect(0, 0, width, height);
        b.g.restore();
        for (let i = 0; i < 60; i += 1) {
          const q = (t * 2.5 + noise(i)) % 1;
          const px = x - 6 + q * 12;
          const py = cy + (noise(i, 1) - 0.5) * 6 + Math.sin(q * 8 + i) * 0.2;
          b.line([[px - 0.6, py], [px, py]], 0.04, b.pal.light, alpha * 0.7);
          if (i % 2) b.glyph(glyph, px, py, 0.05 + noise(i, 3) * 0.08, q * 9 + i, alpha);
        }
      } };
    }
    if (look.style === 'moon') {
      // A lua desce sobre o usuário e derrama um facho de luz.
      return { life: 1.5, draw: (b, t) => {
        const alpha = Math.min(1, t * 4, (1 - t) * 3);
        b.line([[x, cy - 2.6], [x, y]], 1.5, b.pal.glow, 0.25 * alpha);
        b.line([[x, cy - 2.6], [x, y]], 0.7, b.pal.light, 0.25 * alpha);
        b.disc(x, y, 1.1, b.pal.light, 0.35 * alpha, 0.45);
        b.disc(x, cy - 3 + 0.5 * out(t), 0.85, b.pal.glow, 0.45 * alpha);
        b.glyph('crescent', x, cy - 3 + 0.5 * out(t), 0.6, 0, alpha);
        for (let i = 0; i < 14; i += 1) {
          const q = (t * 1.8 + noise(i)) % 1;
          b.glyph(glyph, x + (noise(i, 1) - 0.5) * 1.5, cy - 2.2 + q * 2.8, 0.1 + noise(i, 2) * 0.1, 0, alpha * (1 - q * 0.5));
        }
      } };
    }
    if (look.style === 'clones') {
      // Cópias que se abrem para os dois lados e voltam.
      return { life: 1.2, draw: (b, t) => {
        const alpha = Math.min(1, t * 5, (1 - t) * 3);
        const spread = Math.sin(clamp(t) * Math.PI) * 1.5;
        for (const side of [-1, -0.5, 0.5, 1]) {
          const px = x + side * spread;
          const near = 1 - Math.abs(side) * 0.35;
          b.disc(px, y, 0.45, b.pal.dark, 0.3 * alpha, 0.45);
          b.disc(px, cy, 0.5, b.pal.mid, 0.55 * alpha * near);
          b.ring(px, cy, 0.5, 0.07, b.pal.light, 0.8 * alpha * near);
          b.glyph(glyph, px, cy, 0.24, 0, alpha * near);
        }
      } };
    }
    if (look.style === 'rain') {
      return { life: 1.7, draw: (b, t) => {
        const alpha = Math.min(1, t * 5, (1 - t) * 3);
        const { width, height } = b.g.canvas;
        b.g.save();
        b.g.globalAlpha = 0.22 * alpha;
        b.g.fillStyle = b.pal.dark;
        b.g.fillRect(0, 0, width, height);
        b.g.restore();
        for (let i = 0; i < 70; i += 1) {
          const q = (t * 3 + noise(i)) % 1;
          const px = x + (noise(i, 1) - 0.5) * 11;
          const py = cy - 3.5 + q * 5 + (noise(i, 2) - 0.5) * 2;
          b.line([[px, py], [px - 0.08, py + 0.3]], 0.05, b.pal.light, alpha * 0.8);
        }
        for (let i = 0; i < 4; i += 1) b.glyph(glyph, x - 0.9 + i * 0.6, cy - 2, 0.16, 0, alpha);
      } };
    }
    if (look.style === 'fountain') {
      return { life: 1.4, draw: (b, t) => {
        const alpha = Math.min(1, t * 5, (1 - t) * 3);
        for (let i = 0; i < 28; i += 1) {
          const q = (t * 2.5 + noise(i)) % 1;
          const vx = (noise(i, 1) - 0.5) * 3;
          b.glyph(glyph, x + vx * q, cy - 0.3 - Math.sin(q * Math.PI) * 1.6, 0.13, vx * q, alpha * (1 - q * 0.6));
        }
        b.ring(x, y, 1.2, 0.09, b.pal.mid, alpha, 0.5);
      } };
    }
    if (look.style === 'halo') {
      return { life: 1.5, draw: (b, t) => {
        const alpha = Math.min(1, t * 5, (1 - t) * 3);
        for (let level = 0; level < 3; level += 1) {
          const q = (t * 1.6 + level / 3) % 1;
          b.ring(x, y - q * 2.2, 1.35, 0.15, b.pal.mid, alpha * (1 - q), 0.35);
        }
        for (let i = 0; i < 9; i += 1) {
          const q = (t * 1.8 + noise(i)) % 1;
          b.glyph(i % 3 ? glyph : look.extra ?? 'heart', x + (noise(i, 1) - 0.5) * 2.4, y - q * 2.6, 0.28, 0, alpha * (1 - q));
        }
      } };
    }
    return { life: 1.5, draw: (b, t) => {
      const alpha = Math.min(1, t * 5, (1 - t) * 3);
      if (fire) {
        const rise = out(clamp(t * 3));
        for (let i = 0; i < 3; i += 1) {
          const level = i / 2;
          const base = y - level * 1.5 * rise;
          const r = (0.95 + 0.22 * Math.sin(level * Math.PI)) * rise;
          b.ring(x, base, r, 0.16, b.pal.dark, alpha, 0.37);
          b.ring(x, base, r, 0.06, b.pal.light, alpha, 0.37);
          for (let k = 0; k < 7; k += 1) {
            const a = k / 7 * TAU + t * 6 * (i % 2 ? -1 : 1) + i;
            b.glyph(glyph, x + Math.cos(a) * r, base + Math.sin(a) * r * 0.37, 0.18 + Math.sin(t * 16 + k) * 0.04, 0, alpha);
          }
        }
        return;
      }
      b.disc(x, cy, 1.05, b.pal.glow, 0.25 * alpha);
      b.ring(x, cy, 1.05, 0.14, b.pal.mid, alpha);
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * TAU - t * 4;
        b.glyph(glyph, x + Math.cos(a) * 1.1, cy + Math.sin(a) * 1.1, 0.24, glyph === 'spike' ? a + Math.PI / 2 : 0, alpha);
      }
    } };
  }
  return null;
}

function impactEffect(kind: Impact, glyph: GlyphKind, x: number, y: number): Pick<Effect, 'life' | 'draw'> {
  const cy = y - LIFT;
  const burst = (b: Brush, t: number, n: number, radius: number, size: number, shape: GlyphKind) => {
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TAU + noise(i) * 0.5;
      const d = out(t) * radius * (0.6 + noise(i, 1) * 0.5);
      b.glyph(shape, x + Math.cos(a) * d, cy + Math.sin(a) * d, size * (1 - t), upright(shape, a), 1 - t * t);
    }
  };
  switch (kind) {
    case 'blast': return { life: 0.55, draw: (b, t) => {
      b.disc(x, cy, 1.1 * out(t), b.pal.light, 0.7 * (1 - clamp(t * 2)));
      b.ring(x, cy, 1.6 * out(t), 0.2, b.pal.mid, 1 - t);
      burst(b, t, 14, 1.7, 0.36, glyph);
    } };
    case 'vortex': return { life: 0.9, draw: (b, t) => {
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * TAU + t * 9;
        const level = (i % 3) * 0.4;
        b.glyph(glyph, x + Math.cos(a) * (0.85 - level * 0.35), y - level - t * 0.5 + Math.sin(a) * 0.3, 0.2, upright(glyph, a), 1 - t * t);
      }
    } };
    case 'pillar': return { life: 0.8, draw: (b, t) => {
      const grow = clamp(t * 4) * (1 - clamp((t - 0.55) * 2.2));
      b.line([[x, y], [x, y - 3 * grow]], 1.1 * grow, b.pal.mid, 0.75);
      b.line([[x, y], [x, y - 3 * grow]], 0.5 * grow, b.pal.light, 0.9);
      b.ring(x, y, 1.4 * out(t), 0.14, b.pal.dark, 1 - t, 0.5);
      for (let i = 0; i < 9; i += 1) {
        const q = (t * 2 + noise(i)) % 1;
        b.glyph(glyph, x + (noise(i, 1) - 0.5) * 1.2, y - q * 2.8, 0.22 * (1 - q), upright(glyph, i), 1 - t);
      }
    } };
    case 'strike': return { life: 0.55, draw: (b, t) => {
      const seed = Math.floor(t * 16);
      if (t < 0.65) {
        jag(b, [x + 0.5, y - 4.2], [x, y - 0.2], 0.2 * (1 - t), 0.45, seed);
        jag(b, [x - 0.9, y - 3], [x, y - 0.2], 0.07, 0.35, seed + 7);
      }
      b.disc(x, y, 1.2 * out(t), b.pal.light, 0.6 * (1 - clamp(t * 2)), 0.5);
      b.ring(x, y, 1.3 * out(t), 0.12, b.pal.mid, 1 - t, 0.5);
      burst(b, t, 8, 1.1, 0.24, glyph);
    } };
    case 'freeze': return { life: 0.75, draw: (b, t) => {
      // O alvo preso num cristal que depois estilhaça.
      const hold = clamp(t * 6) * (t < 0.6 ? 1 : 0);
      if (hold) {
        b.disc(x, cy, 0.75 * hold, b.pal.mid, 0.4);
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * TAU + 0.3;
          b.glyph('shard', x + Math.cos(a) * 0.55 * hold, cy + Math.sin(a) * 0.55 * hold, 0.3 * hold, a + Math.PI / 2, 0.9);
        }
        b.ring(x, cy, 0.75 * hold, 0.07, b.pal.light, 0.9);
      } else {
        burst(b, (t - 0.6) / 0.4, 12, 1.2, 0.28, 'shard');
      }
    } };
    case 'haunt': return { life: 0.75, draw: (b, t) => {
      // Uma sombra se fecha no alvo e um olho abre sobre ele.
      const fade = 1 - clamp((t - 0.7) * 3.3);
      b.disc(x, y, 0.9 * out(clamp(t * 3)), b.pal.dark, 0.6 * fade, 0.45);
      b.ring(x, cy, 1.5 * (1 - out(t)) + 0.2, 0.12, b.pal.mid, fade);
      b.glyph('eye', x, cy - 1, 0.42 * out(clamp(t * 4)), 0, fade);
      for (let i = 0; i < 6; i += 1) {
        const q = (t * 1.6 + noise(i)) % 1;
        b.glyph('wisp', x + (noise(i, 1) - 0.5) * 1.3, y - q * 1.6, 0.2 * (1 - q), 0, fade);
      }
    } };
    case 'hearts': return { life: 0.75, draw: (b, t) => {
      b.ring(x, cy, 1.2 * out(t), 0.14, b.pal.mid, 1 - t);
      for (let i = 0; i < 7; i += 1) {
        const q = clamp(t * 1.4 - noise(i) * 0.4);
        if (q <= 0) continue;
        b.glyph('heart', x + (noise(i, 1) - 0.5) * 1.6 + Math.sin(q * 7 + i) * 0.15, cy + 0.3 - q * 1.5, 0.14 + noise(i, 2) * 0.14, 0, 1 - q * q);
      }
    } };
    case 'meteors': return { life: 0.9, draw: (b, t) => {
      // Meteoros caem em diagonal ao redor do alvo e explodem no chão.
      for (let i = 0; i < 6; i += 1) {
        const q = clamp(t * 2.4 - i * 0.22);
        if (q <= 0) continue;
        const px = x + (noise(i) - 0.5) * 3.2;
        const py = y + (noise(i, 1) - 0.5) * 1.6;
        if (q < 1) {
          const mx = px - 2.2 * (1 - q);
          const my = py - 3.4 * (1 - q);
          b.line([[mx - 0.8, my - 1.2], [mx, my]], 0.26, b.pal.mid, 0.8);
          b.glyph('rock', mx, my, 0.34, q * 6);
        } else {
          const after = clamp((t * 2.4 - i * 0.22 - 1) * 1.6);
          b.disc(px, py, 0.9 * out(after), b.pal.glow, 0.7 * (1 - after), 0.6);
          b.ring(px, py, 1.1 * out(after), 0.12, b.pal.light, 1 - after, 0.6);
        }
      }
    } };
    case 'toxic': return { life: 0.8, draw: (b, t) => {
      // Uma poça no chão soltando bolhas.
      const fade = 1 - clamp((t - 0.65) * 3);
      b.disc(x, y, 0.95 * out(clamp(t * 3)), b.pal.dark, 0.65 * fade, 0.45);
      b.disc(x, y, 0.65 * out(clamp(t * 3)), b.pal.mid, 0.7 * fade, 0.45);
      for (let i = 0; i < 9; i += 1) {
        const q = (t * 1.7 + noise(i)) % 1;
        b.glyph('bubble', x + (noise(i, 1) - 0.5) * 1.6, y - q * 1.5, 0.08 + noise(i, 2) * 0.16, 0, fade * (1 - q * q));
      }
    } };
    case 'web': return { life: 0.9, draw: (b, t) => {
      // A teia se abre sobre o alvo e fica presa por um instante.
      const open = out(clamp(t * 4));
      const fade = 1 - clamp((t - 0.7) * 3.3);
      const radius = 1.05 * open;
      const at = (a: number, d: number) => [x + Math.cos(a) * d, cy + Math.sin(a) * d] as const;
      for (let i = 0; i < 8; i += 1) b.line([[x, cy], at((i / 8) * TAU, radius)], 0.05, b.pal.light, 0.9 * fade);
      for (const ring of [0.35, 0.65, 0.95]) {
        b.line(Array.from({ length: 9 }, (_, i) => at((i / 8) * TAU, radius * ring)), 0.045, b.pal.mid, 0.9 * fade);
      }
    } };
    case 'clang': return { life: 0.45, draw: (b, t) => {
      // O estalo de metal: riscos em cruz e faíscas.
      const reach = 1.4 * out(clamp(t * 2.5));
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * TAU + Math.PI / 4;
        const long = i % 2 ? reach : reach * 0.75;
        b.line([[x + Math.cos(a) * long * 0.25, cy + Math.sin(a) * long * 0.25], [x + Math.cos(a) * long, cy + Math.sin(a) * long]], 0.14 * (1 - t), b.pal.light, 1 - t);
      }
      b.disc(x, cy, 0.5 * (1 - t), b.pal.light, 0.9 * (1 - t));
      burst(b, t, 8, 1.3, 0.18, 'spark');
    } };
    case 'slash': return { life: 0.55, draw: (b, t) => {
      // Dois cortes em X que atravessam o alvo, um logo depois do outro.
      for (const [side, delay] of [[1, 0], [-1, 0.18]] as const) {
        const q = clamp((t - delay) * 4);
        if (q <= 0) continue;
        const fade = 1 - clamp((t - delay - 0.3) * 4);
        const line = [[x - side * 1.1, cy - 1], [x - side * 1.1 + side * 2.2 * out(q), cy - 1 + 2 * out(q)]] as const;
        b.line(line, 0.28 * fade, b.pal.dark, fade);
        b.line(line, 0.1 * fade, b.pal.light, fade);
      }
      burst(b, t, 7, 1.2, 0.2, glyph);
    } };
    case 'crater': return { life: 0.75, draw: (b, t) => {
      // O alvo é jogado no chão: cratera rachada e poeira.
      const fade = 1 - clamp((t - 0.6) * 2.5);
      const open = out(clamp(t * 3));
      b.disc(x, y, 1.2 * open, b.pal.dark, 0.5 * fade, 0.45);
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * TAU + 0.4;
        const mid = [x + Math.cos(a + 0.25) * open * 0.8, y + Math.sin(a + 0.25) * open * 0.36] as const;
        b.line([[x, y], mid, [x + Math.cos(a) * open * 1.7, y + Math.sin(a) * open * 0.77]], 0.09, b.pal.dark, fade);
      }
      b.ring(x, y, 1.7 * out(t), 0.18 * (1 - t), b.pal.light, 1 - t, 0.45);
      burst(b, t, 9, 1.4, 0.22, glyph);
    } };
    case 'psi': return { life: 0.7, draw: (b, t) => {
      // Órbitas que se fecham em volta do alvo e estouram.
      const radius = 1.5 * (1 - out(clamp(t * 1.6))) + 0.45;
      const fade = 1 - clamp((t - 0.6) * 2.5);
      for (let i = 0; i < 3; i += 1) {
        const tilt = (i / 3) * Math.PI + t * 6;
        const points = Array.from({ length: 21 }, (_, k) => {
          const a = (k / 20) * TAU;
          const px = Math.cos(a) * radius;
          const py = Math.sin(a) * radius * 0.35;
          return [x + px * Math.cos(tilt) - py * Math.sin(tilt), cy + px * Math.sin(tilt) + py * Math.cos(tilt)] as const;
        });
        b.line(points, 0.07, i % 2 ? b.pal.light : b.pal.mid, 0.9 * fade);
      }
      if (t > 0.5) b.ring(x, cy, 1.6 * out((t - 0.5) * 2), 0.14, b.pal.light, 1 - (t - 0.5) * 2);
    } };
    case 'coil': return { life: 0.8, draw: (b, t) => {
      // Voltas que se apertam em torno do alvo.
      const fade = 1 - clamp((t - 0.7) * 3.3);
      const tight = 1.15 - 0.55 * out(clamp(t * 2.2));
      for (let i = 0; i < 3; i += 1) {
        const height = cy + (i - 1) * 0.42;
        const turn = clamp(t * 4 - i * 0.4);
        if (turn <= 0) continue;
        const points = Array.from({ length: 19 }, (_, k) => {
          const a = (k / 18) * TAU * turn + i;
          return [x + Math.cos(a) * tight, height + Math.sin(a) * tight * 0.28] as const;
        });
        b.line(points, 0.17, b.pal.dark, fade);
        b.line(points, 0.09, b.pal.mid, fade);
      }
    } };
    case 'rockfall':
    case 'icefall': return { life: 0.65, draw: (b, t) => {
      for (let i = 0; i < 5; i += 1) {
        const q = clamp(t * 2.6 - i * 0.18);
        const px = x + (i - 2) * 0.4;
        const py = y - 3 * (1 - q * q) - 0.2;
        if (q > 0) b.glyph(kind === 'rockfall' ? 'rock' : 'spike', px, py, 0.36, kind === 'rockfall' ? i + q * 4 : Math.PI, 1 - clamp((t - 0.65) * 3));
      }
      b.ring(x, y, 1.3 * out(t), 0.14, b.pal.light, 1 - t, 0.5);
      if (t > 0.4) burst(b, (t - 0.4) / 0.6, 9, 1.1, 0.2, glyph);
    } };
    case 'splash': return { life: 0.45, draw: (b, t) => {
      for (let i = 0; i < 10; i += 1) {
        const vx = (noise(i) - 0.5) * 2.4;
        b.glyph(glyph, x + vx * t, cy - Math.sin(t * Math.PI) * (0.4 + noise(i, 1) * 0.6), 0.14 * (1 - t * 0.5), vx, 1 - t);
      }
      b.ring(x, y, 0.9 * out(t), 0.1, b.pal.light, 1 - t, 0.5);
    } };
    case 'puff': return { life: 0.3, draw: (b, t) => {
      b.ring(x, cy, 0.2 + out(t) * 0.5, 0.08, b.pal.light, 1 - t);
      burst(b, t, 6, 0.7, 0.18, glyph);
    } };
    default: return { life: 0.42, draw: (b, t) => {
      b.ring(x, cy, 0.2 + out(t) * 0.9, 0.12, b.pal.light, 1 - t);
      burst(b, t, 9, 1.1, 0.26, glyph);
    } };
  }
}

/** Energia sugada: sai do alvo em arco e chega no usuário. */
function drainEffect(fromX: number, fromY: number, toX: number, toY: number): Pick<Effect, 'life' | 'draw'> {
  return { life: 0.8, draw: (b, t) => {
    for (let i = 0; i < 10; i += 1) {
      const q = clamp(t * 1.5 - i * 0.05);
      if (q <= 0 || q >= 1) continue;
      const bend = (noise(i) - 0.5) * 2.2 * Math.sin(q * Math.PI);
      const px = fromX + (toX - fromX) * q;
      const py = fromY + (toY - fromY) * q - bend;
      b.disc(px, py, 0.22, b.pal.glow, 0.45);
      b.glyph('orb', px, py, 0.09, 0);
    }
    if (t > 0.6) b.ring(toX, toY, 0.9 * (1 - t) * 2, 0.08, b.pal.light, 1 - t);
  } };
}

/** Explosão em área de um projétil: o anel mostra o raio que pega. */
function splashEffect(glyph: GlyphKind, x: number, y: number, radius: number): Pick<Effect, 'life' | 'draw'> {
  return { life: 0.6, draw: (b, t) => {
    b.disc(x, y, radius * out(clamp(t * 2.5)), b.pal.glow, 0.4 * (1 - t), 0.7);
    b.ring(x, y, radius * out(clamp(t * 2.5)), 0.16, b.pal.mid, 1 - t, 0.7);
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * TAU;
      const d = radius * out(t) * (0.5 + noise(i) * 0.5);
      b.glyph(glyph, x + Math.cos(a) * d, y - LIFT * 0.6 + Math.sin(a) * d * 0.7, 0.28 * (1 - t) + 0.05, upright(glyph, a), 1 - t * t);
    }
  } };
}

/** `traveled`: quanto o projétil já andou, para o feixe e as raízes saírem de quem atacou. */
function drawProjectile(b: Brush, look: Look, shot: Projectile, time: number, traveled: number, fire: boolean) {
  const angle = Math.atan2(shot.dy, shot.dx);
  const x = shot.x;
  const y = shot.y - LIFT;
  const size = look.size ?? 0.25;
  const count = look.count ?? 3;
  const { glyph } = look;
  if (fire) drawFireWake(b, x, y, angle, size, time, traveled, look.style);
  const back = (d: number): [number, number] => [x - shot.dx * d, y - shot.dy * d];
  /** deslocamento lateral em relação ao caminho */
  const side = (px: number, py: number, d: number): [number, number] => [px - shot.dy * d, py + shot.dx * d];
  const trail = (n: number, kind: GlyphKind, s: number) => {
    for (let k = n; k >= 1; k -= 1) {
      const [px, py] = side(...back(k * s * 1.1), Math.sin(time * 18 + k) * s * 0.35);
      b.glyph(kind, px, py, s * (1 - k / (n + 2)), heading(kind, angle), 0.8 * (1 - k / (n + 1)));
    }
  };
  switch (look.style) {
    case 'ball':
      if (!fire) trail(6, glyph === 'spark' ? 'flame' : glyph, size);
      b.disc(x, y, size * 1.5, b.pal.glow, 0.35);
      if (fire && glyph === 'spark') {
        for (const tilt of [-0.6, 0.6]) {
          const orbit = Array.from({ length: 19 }, (_, i) => {
            const a = i / 18 * TAU;
            return side(...back(Math.cos(a) * size * 1.65), Math.sin(a + time * 7) * size * tilt);
          });
          b.line(orbit, size * 0.11, b.pal.light, 0.75);
        }
      }
      b.glyph('orb', x, y, size, 0);
      if (glyph === 'rock') {
        b.glyph('rock', x, y, size * 0.8, time * 14);
        if (fire) b.glyph('flame', ...back(size * 0.65), size * 0.94, heading('flame', angle), 0.85);
      }
      if (glyph === 'spark') for (let i = 0; i < 4; i += 1) b.glyph('spark', x + Math.cos(time * 10 + i * 1.57) * size * 1.4, y + Math.sin(time * 10 + i * 1.57) * size * 1.4, size * 0.35, time * 8);
      break;
    case 'volley':
      for (let i = 0; i < count; i += 1) {
        const [px, py] = side(...back(i * size * 1.7), (noise(i) - 0.5) * size * 2 + Math.sin(time * 16 + i * 2) * size * 0.4);
        b.glyph(glyph, px, py, size * (1 - i * 0.08), heading(glyph, angle));
      }
      break;
    case 'cross': {
      // O símbolo em forma de 大 que cresce enquanto voa.
      const arms = [-Math.PI / 2, Math.PI, 0, Math.PI * 0.7, Math.PI * 0.3];
      for (const arm of arms) {
        if (fire) {
          const length = size * (2.4 + Math.sin(time * 19 + arm) * 0.25);
          const branch = [[x, y], [x + Math.cos(arm) * length, y + Math.sin(arm) * length]] as const;
          b.line(branch, size * 0.8, b.pal.dark, 0.85);
          b.line(branch, size * 0.2, b.pal.light, 0.9);
        }
        for (let k = 1; k <= 3; k += 1) {
          b.glyph(glyph, x + Math.cos(arm) * k * size * 0.8, y + Math.sin(arm) * k * size * 0.8, size * (1 - k * 0.14), heading(glyph, arm), 1);
        }
      }
      b.glyph(glyph, x, y, size * 1.2, 0);
      break;
    }
    case 'vortex':
      for (let i = 0; i < count; i += 1) {
        const a = time * 12 + (i / count) * TAU;
        const [px, py] = side(...back(Math.cos(a) * 0.35), Math.sin(a) * 0.55);
        b.glyph(glyph, px, py, size, upright(glyph, a));
      }
      b.ring(x, y, 0.45, 0.06, b.pal.mid, 0.7);
      break;
    case 'wisps':
      for (let i = 0; i < count; i += 1) {
        const a = time * 6 + (i / count) * TAU;
        const px = x + Math.cos(a) * 0.4;
        const py = y + Math.sin(a) * 0.4;
        b.disc(px, py, size * 1.2, b.pal.glow, 0.3);
        b.glyph(glyph, px, py, size, upright(glyph, a * 0.3));
      }
      break;
    case 'pulse':
      for (let i = 0; i < count; i += 1) {
        const q = (time * 3 + i / count) % 1;
        b.ring(x, y, size * (0.4 + q * 1.6), 0.09, i % 2 ? b.pal.light : b.pal.mid, 1 - q);
      }
      b.glyph('orb', x, y, size * 0.8, 0);
      if (glyph === 'eye' || glyph === 'heart' || glyph === 'ring') b.glyph(glyph, x, y, size * 1.3, 0);
      if (glyph === 'bolt') b.glyph(glyph, x, y, size * 1.2, Math.sin(time * 14) * 0.4);
      break;
    case 'beam': {
      const from = back(traveled);
      b.line([from, [x, y]], size * 2, b.pal.glow, 0.4);
      b.line([from, [x, y]], size * 1.1, b.pal.mid, 0.85);
      b.line([from, [x, y]], size * 0.45, b.pal.light, 1);
      b.glyph('orb', x, y, size * 1.2, 0);
      for (let i = 0; i < 6; i += 1) {
        const [px, py] = side(...back(noise(i) * traveled), Math.sin(time * 20 + i * 2) * size * 1.4);
        b.glyph(glyph, px, py, size * 0.4, time * 6 + i);
      }
      break;
    }
    case 'zap': {
      // Raio preso em quem atacou, tremulando até a ponta.
      const seed = Math.floor(time * 22);
      jag(b, back(traveled), [x, y], size * 0.28, size * 1.1, seed);
      jag(b, back(traveled * 0.7), side(...back(0.2), size * (seed % 2 ? 1.6 : -1.6)), size * 0.1, size * 0.5, seed + 3);
      b.disc(x, y, size * 1.3, b.pal.glow, 0.45);
      b.glyph(glyph, x, y, size, time * 10);
      break;
    }
    case 'roots': {
      // Raiz que corre pelo chão, soltando brotos pelo caminho.
      const steps = Math.max(2, Math.ceil(traveled / 0.35));
      const path: [number, number][] = Array.from({ length: steps + 1 }, (_, i) => {
        const d = traveled * (1 - i / steps);
        const [px, py] = side(...back(d), Math.sin(d * 4) * size * 0.9);
        return [px, py + (LIFT / SIZE.projectile) * Math.min(1, d)];
      });
      b.line(path, size * 0.75, b.pal.dark, 0.95);
      b.line(path, size * 0.35, b.pal.mid, 1);
      path.forEach(([px, py], i) => { if (i % 3 === 1) b.glyph(glyph, px, py - size, size * 0.7, (i % 2 ? 1 : -1) * 0.5); });
      b.glyph(glyph, x, y, size * 1.2, heading(glyph, angle));
      break;
    }
    case 'lance':
      if (glyph === 'drop') for (let k = 1; k <= 5; k += 1) b.glyph(glyph, ...side(...back(k * 0.35), Math.sin(time * 30 + k * 2) * size * 0.5), size * 0.4, heading(glyph, angle), 0.9);
      b.line([back(1.6), [x, y]], size * 1.1, b.pal.glow, 0.5);
      b.line([back(1.2), [x, y]], size * 0.45, b.pal.light, 0.9);
      b.glyph(glyph, x, y, size, heading(glyph, angle));
      break;
    default:
      trail(4, glyph, size);
      b.glyph(glyph, x, y, size, heading(glyph, angle));
  }
}

function drawDash(b: Brush, look: Look, x: number, y: number, angle: number, time: number, fire: boolean) {
  const fx = Math.cos(angle);
  const fy = Math.sin(angle);
  const cy = y - LIFT;
  const size = look.size ?? 0.32;
  const { glyph } = look;
  if (fire) drawFireWake(b, x, cy, angle, size, time, 2.1, look.style);
  for (let k = 1; k <= 6; k += 1) {
    const sway = fire ? Math.sin(k * 2 + time * 20) : noise(k, time) - 0.5;
    const lift = fire ? -k * 0.08 : (noise(k, time + 1) - 0.5) * 0.3;
    b.glyph(look.style === 'meteor' && glyph === 'rock' && fire ? 'flame' : glyph, x - fx * k * 0.35 + sway * 0.3, cy - fy * k * 0.35 + lift, size * (1 - k * 0.12), heading('flame', angle), 1 - k / 7);
  }
  if (look.style === 'wheel') {
    if (fire) {
      b.ring(x, cy, 0.83, 0.19, b.pal.dark, 0.8);
      b.ring(x, cy, 0.83, 0.065, b.pal.light, 0.9);
    }
    for (let i = 0; i < 8; i += 1) {
      const a = time * 18 + (i / 8) * TAU;
      b.glyph(glyph, x + Math.cos(a) * 0.8, cy + Math.sin(a) * 0.8, size * 0.8, heading(glyph, a + Math.PI / 2));
    }
  } else if (look.style === 'shadow') {
    // Quem investe vira um vulto: o corpo some dentro da sombra.
    b.disc(x, y, 1, b.pal.dark, 0.7, 0.45);
    b.disc(x, cy, 0.8, b.pal.dark, 0.92);
    b.disc(x, cy, 1.05, b.pal.mid, 0.35);
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * TAU - time * 7;
      b.glyph(glyph, x + Math.cos(a) * 0.85, cy + Math.sin(a) * 0.7, size * 0.7, upright(glyph, a));
    }
    for (const eye of [-1, 1]) b.disc(x + fx * 0.3 + eye * 0.22, cy - 0.1 + fy * 0.2, 0.1, b.pal.light, 1);
  } else if (look.style === 'burrow') {
    // Quem investe vai por baixo da terra: só se vê o monte avançando.
    b.disc(x, y, 1.1, b.pal.dark, 0.8, 0.45);
    b.disc(x, y - 0.35, 0.9, b.pal.dark, 1, 0.75);
    b.disc(x, y - 0.42, 0.76, b.pal.mid, 1, 0.72);
    b.disc(x - 0.2, y - 0.65, 0.28, b.pal.light, 0.8, 0.7);
    for (let i = 0; i < 7; i += 1) {
      const q = (time * 4 + noise(i)) % 1;
      b.glyph(glyph, x + (noise(i, 1) - 0.5) * 2 - fx * q, y - 0.5 - Math.sin(q * Math.PI) * 0.9, 0.17 * (1 - q * 0.5), q * 8 + i);
    }
  } else if (look.style === 'soar') {
    // Duas asas batendo ao lado de quem investe, com a sombra no chão.
    b.disc(x, y, 0.6, b.pal.dark, 0.45, 0.45);
    b.disc(x, cy, 0.85, b.pal.glow, 0.4);
    const flap = Math.sin(time * 22) * 0.35;
    for (const wing of [-1, 1]) {
      const points = Array.from({ length: 5 }, (_, k) => [
        x + wing * (0.3 + k * 0.36) - fx * k * 0.12,
        cy - Math.sin((k / 4) * Math.PI * 0.8) * 0.5 - flap * (k / 4) - fy * k * 0.12,
      ] as const);
      b.line(points, 0.22, b.pal.mid, 0.9);
      b.line(points, 0.07, b.pal.light, 1);
      points.slice(1).forEach(([px, py], k) => b.glyph(glyph, px, py + 0.16, size * (0.7 + k * 0.1), wing * (0.5 + k * 0.3)));
    }
  } else if (look.style === 'vee') {
    // O V de fogo à frente de quem investe.
    b.disc(x, cy, 1.1, b.pal.glow, 0.45);
    const tipX = x + fx * 0.7;
    const tipY = cy + fy * 0.7 + 0.3;
    for (const sideways of [-1, 1]) {
      for (let k = 0; k <= 4; k += 1) b.glyph(glyph, tipX + sideways * k * 0.22, tipY - k * 0.34, size * (0.75 + k * 0.07), 0);
    }
  } else if (look.style === 'blitz') {
    b.disc(x, cy, 1.1, b.pal.glow, 0.5);
    for (let i = -2; i <= 2; i += 1) b.glyph(glyph, x + fx * 0.6 - fy * i * 0.3, cy + fy * 0.6 + fx * i * 0.3, 0.45 - Math.abs(i) * 0.08, heading(glyph, angle));
  } else if (look.style === 'meteor') {
    b.disc(x, cy, 0.9, b.pal.glow, 0.4);
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * TAU + time * 5;
      b.glyph(glyph, x + Math.cos(a) * 0.6, cy + Math.sin(a) * 0.6, 0.2, a);
    }
  }
}

export type ArenaFx = {
  react: (arena: Arena, event: ArenaEvent) => void;
  update: (dt: number) => void;
  /** desenhos no chão, antes dos Pokémon */
  drawGround: (g: CanvasRenderingContext2D, tile: number, arena: Arena) => void;
  /** desenhos por cima dos Pokémon */
  drawOver: (g: CanvasRenderingContext2D, tile: number, arena: Arena) => void;
  shake: () => readonly [number, number];
};

export function lookOf(move: Loadout): { look: Look; pal: Palette } {
  const type = move.data.type as FxType;
  const look = arenaLooks[move.name] ?? { style: 'single', glyph: 'orb' };
  return { look, pal: look.palette ?? palettes[type] ?? palettes.normal };
}

export function createArenaFx(): ArenaFx {
  let effects: Effect[] = [];
  let time = 0;
  let quake = 0;
  let strength = 0;

  const paint = (g: CanvasRenderingContext2D, tile: number, effect: Effect) => {
    const t = clamp(effect.age / effect.life);
    if (!effect.zoom) effect.draw(brush(g, tile, effect.pal, SIZE.particles, SIZE.lines), t);
    else zoomed(g, tile, ...effect.zoom, () => effect.draw(brush(g, tile, effect.pal), t));
  };

  return {
    react(arena, event) {
      if (event.kind === 'note' || event.kind === 'strike') return;
      const { look, pal } = lookOf(event.move);
      const { name, shape } = event.move;
      const fire = fireName(name);
      if (event.kind === 'cast') {
        const built = castEffect(look, shape, event.x, event.y, event.angle, !!fire);
        const reach = shape.kind === 'melee' ? shape.range * 0.85 : 0;
        const zoom: Effect['zoom'] = shape.kind === 'melee'
          ? [event.x + Math.cos(event.angle) * reach, event.y - LIFT + Math.sin(event.angle) * reach, SIZE.melee]
          : shape.kind === 'self' ? [event.x, event.y - LIFT, SIZE.self] : undefined;
        if (built) {
          const ground = fire && shape.kind === 'area'
            ? (b: Brush, t: number) => drawFireGround(b, event.x, event.y, shape.radius, t)
            : undefined;
          const extent = shape.kind === 'area' ? shape.radius
            : shape.kind === 'melee' || shape.kind === 'cone' ? shape.range : 0;
          const originY = shape.kind === 'area' ? event.y : event.y - LIFT;
          const redraw = fire === 'inferno' || fire === 'lava-plume' || fire === 'burn-up';
          const draw = fire ? (b: Brush, t: number) => {
            if (!redraw) built.draw(b, t);
            drawFireSignature(fire, b, event.x, originY, event.angle, extent, t, time);
          } : built.draw;
          effects.push({ ...built, draw, age: 0, look, pal, zoom, ground });
        }
        if (look.shake) { quake = 0.35; strength = look.shake; }
      } else if (event.kind === 'burst') {
        const ground = fire ? (b: Brush, t: number) => drawFireGround(b, event.x, event.y, event.radius, t) : undefined;
        effects.push({ ...splashEffect(look.glyph, event.x, event.y, event.radius), age: 0, look, pal, ground });
      } else {
        if (look.drain) {
          const { x, y } = arena[event.by];
          effects.push({ ...drainEffect(event.x, event.y - LIFT, x, y - LIFT), age: 0, look, pal });
        }
        if (!look.impact) return;
        const grounded = look.impact === 'pillar' || look.impact === 'vortex' || look.impact === 'strike' || look.impact === 'icefall' || look.impact === 'rockfall' || look.impact === 'meteors' || look.impact === 'crater';
        const zoom = [event.x, grounded ? event.y : event.y - LIFT, look.impact === 'strike' ? 1.3 : SIZE.impact] as const;
        const impact = impactEffect(look.impact, look.glyph, event.x, event.y);
        const heavy = look.impact === 'pillar' || look.impact === 'blast';
        const draw = fire ? (b: Brush, t: number) => {
          impact.draw(b, t);
          drawFireImpact(b, event.x, event.y - LIFT, t, heavy ? 0.95 : 0.52, heavy);
        } : impact.draw;
        effects.push({ ...impact, draw, age: 0, look, pal, zoom });
      }
    },
    update(dt) {
      time += dt;
      quake = Math.max(0, quake - dt);
      for (const effect of effects) effect.age += dt;
      effects = effects.filter((effect) => effect.age < effect.life);
    },
    drawGround(g, tile, arena) {
      for (const effect of effects) {
        if (effect.ground) effect.ground(brush(g, tile, effect.pal), clamp(effect.age / effect.life));
      }
      // Enquanto prepara o golpe, o chão mostra onde ele vai pegar.
      if (arena.casting) drawRange(g, tile, arena, arena.casting.slot);
    },
    drawOver(g, tile, arena) {
      if (arena.casting) {
        const { look, pal } = lookOf(arena.moves[arena.casting.slot]!);
        const b = brush(g, tile, pal, SIZE.particles);
        // Energia se juntando no Pokémon durante o preparo.
        for (let i = 0; i < 10; i += 1) {
          const q = (time * 2.2 + noise(i)) % 1;
          const a = noise(i, 1) * TAU;
          const d = (1 - q) * 1.5;
          b.glyph(look.glyph, arena.player.x + Math.cos(a) * d, arena.player.y - LIFT + Math.sin(a) * d, 0.08 + q * 0.1, upright(look.glyph, a), q);
        }
      }
      for (const [dashing, who] of [[arena.dash, arena.player] as const, ...arena.foes.map((foe) => [foe.mind.dash, foe.body] as const)]) {
        if (!dashing) continue;
        const { move, dx, dy, left } = dashing;
        const { look, pal } = lookOf(move);
        const { name, shape } = move;
        const fire = fireName(name);
        const { x, y } = who;
        const angle = Math.atan2(dy, dx);
        const traveled = shape.kind === 'dash' ? (shape.distance - left) / SIZE.dash : 0;
        zoomed(g, tile, x, y - LIFT, SIZE.dash, () => {
          const b = brush(g, tile, pal);
          drawDash(b, look, x, y, angle, time, !!fire);
          if (fire) drawFireSignature(fire, b, x, y - LIFT, angle, traveled, 0, time);
        });
      }
      for (const effect of effects) paint(g, tile, effect);
      for (const shot of arena.projectiles) {
        if (shot.delay > 1e-9) continue;
        const { look, pal } = lookOf(shot.move);
        const { shape, name } = shot.move;
        const fire = fireName(name);
        // Dividido pela ampliação, o comprimento desenhado volta a terminar em quem atacou.
        const traveled = shape.kind === 'projectile' ? (shape.range - shot.left) / SIZE.projectile : 0;
        zoomed(g, tile, shot.x, shot.y - LIFT, SIZE.projectile, () => {
          const b = brush(g, tile, pal);
          const angle = Math.atan2(shot.dy, shot.dx);
          if (fire === 'blue-flare' || fire === 'fire-pledge') {
            drawFireWake(b, shot.x, shot.y - LIFT, angle, look.size ?? 0.25, time, traveled, look.style);
          } else {
            drawProjectile(b, look, shot, time, traveled, !!fire);
          }
          if (fire) drawFireSignature(fire, b, shot.x, shot.y - LIFT, angle, traveled, 0, time);
        });
      }
    },
    shake() {
      if (!quake) return [0, 0];
      const k = (quake / 0.35) * strength;
      return [Math.sin(time * 90) * k, Math.cos(time * 71) * k];
    },
  };
}
