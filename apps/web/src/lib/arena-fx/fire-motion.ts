import type { Brush } from './index';
import type { Style } from './types';

const TAU = Math.PI * 2;
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const easeOut = (t: number) => 1 - (1 - t) ** 2;

/** Uma frente contínua de fogo, com línguas que se abrem na direção do golpe. */
export function drawFireCone(b: Brush, x: number, y: number, angle: number, half: number, range: number, t: number, torrent: boolean) {
  const fade = (1 - t) ** 1.6;
  const front = range * easeOut(clamp(t * (torrent ? 3.4 : 2.2)));
  for (let i = -2; i <= 2; i += 1) {
    const points = Array.from({ length: 9 }, (_, k) => {
      const q = k / 8;
      const d = front * q * (1 - Math.abs(i) * 0.09);
      const spread = half * q * (i * 0.35 + Math.sin(q * 9 - t * 17 + i) * 0.19);
      return [x + Math.cos(angle + spread) * d, y + Math.sin(angle + spread) * d] as const;
    });
    const width = (torrent ? 0.35 : 0.22) * (1 - Math.abs(i) * 0.17) * fade;
    b.line(points, width * 2.1, b.pal.dark, 0.6 * fade);
    b.line(points, width, b.pal.mid, fade);
    b.line(points.slice(0, torrent ? 8 : 6), width * 0.36, b.pal.light, 0.9 * fade);
  }
}

/** Rastro contínuo com brasas que se desprendem pelas laterais. */
export function drawFireWake(b: Brush, x: number, y: number, angle: number, size: number, time: number, traveled: number, style: Style, alpha = 1) {
  const mist = style === 'wisps' || style === 'vortex';
  const length = Math.max(0, Math.min(traveled, size * (mist ? 4 : 6)));
  if (!length) return;
  const fx = Math.cos(angle);
  const fy = Math.sin(angle);
  const width = size * (mist ? 0.45 : 1);
  for (let i = 8; i >= 1; i -= 1) {
    const q = i / 8;
    const sway = Math.sin(time * (mist ? 10 : 19) - 7 * q) * width * q;
    const px = x - fx * length * q - fy * sway;
    const py = y - fy * length * q + fx * sway - q * q * size;
    const radius = width * (1 - q * 0.72);
    b.disc(px, py, radius * 1.7, b.pal.dark, 0.34 * (1 - q * 0.7) * alpha);
    b.disc(px, py, radius, b.pal.mid, 0.76 * (1 - q) * alpha);
    if (i % 2 === 0) {
      const drift = Math.cos(time * 13 + i) * size * q;
      b.glyph(mist ? 'wisp' : 'spark', px - fy * drift, py + fx * drift, radius * 0.38, 0, (1 - q * 0.8) * alpha);
    }
  }
}

/** Centelhas rápidas e fumaça mais lenta, centradas no ponto da animação. */
export function drawFireImpact(b: Brush, x: number, y: number, t: number, size: number, heavy: boolean) {
  const flash = Math.max(0, 1 - t * 5);
  const radius = size * (0.28 + easeOut(t));
  b.disc(x, y, radius, b.pal.glow, 0.62 * flash);
  b.disc(x, y, radius * 0.48, b.pal.light, 0.86 * flash);
  const count = heavy ? 14 : 8;
  for (let i = 0; i < count; i += 1) {
    const a = i * 2.39996;
    const travel = radius * (0.55 + (i % 4) * 0.21);
    const dx = Math.cos(a) * travel;
    const dy = Math.sin(a) * travel - t * size * 0.48;
    const fade = (1 - t) ** 2;
    b.line([[x + dx * 0.72, y + dy * 0.72], [x + dx, y + dy]], size * 0.07, i % 3 ? b.pal.light : b.pal.mid, fade);
    if (heavy && i % 2 === 0) {
      const smoke = Math.sin(Math.PI * t) * t;
      b.disc(x + dx * 0.7, y + dy - t * size * 0.6, size * (0.15 + t * 0.28), b.pal.dark, smoke * 0.7);
    }
  }
}

/** A frente luminosa se espalha no chão e deixa pontos quentes que se apagam. */
export function drawFireGround(b: Brush, x: number, y: number, radius: number, t: number) {
  const front = radius * easeOut(clamp(t * 2.4));
  const fade = (1 - t) ** 2;
  b.disc(x, y, front, b.pal.dark, 0.52 * fade);
  b.ring(x, y, front, 0.17, b.pal.glow, 0.75 * fade);
  b.ring(x, y, front * 0.98, 0.04, b.pal.light, fade);
  for (let i = 0; i < 12; i += 1) {
    const a = i / 12 * TAU;
    const d = front * (0.4 + (i % 5) * 0.13);
    const heat = Math.sin(Math.PI * t) * (0.6 + Math.sin(16 * t + i) * 0.4);
    b.disc(x + Math.cos(a) * d, y + Math.sin(a) * d, 0.11, b.pal.mid, heat * 0.85, 0.52);
  }
}
