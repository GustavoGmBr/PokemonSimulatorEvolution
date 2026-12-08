// Obstáculos do cenário: árvores e pedras seguram quem anda e os projéteis; água e cercas só quem anda.
import { ARENA, type Arena } from './arena.ts';

/** Um valor por tile, linha a linha: 0 livre, `LOW` só impede de andar, `HIGH` também segura projéteis. */
export type Walls = Uint8Array;
export const LOW = 1;
export const HIGH = 2;
/** Raio dos "pés": mesmo um Pokémon grande passa por um vão de um tile. */
export const FEET = 0.45;

type Point = { x: number; y: number };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const wallAt = (walls: Walls, tx: number, ty: number) =>
  (tx < 0 || ty < 0 || tx >= ARENA.width || ty >= ARENA.height ? 0 : walls[ty * ARENA.width + tx]!);

/** Um corpo deste raio, aí, encostaria dentro de um obstáculo? */
export function solid(walls: Walls | null, x: number, y: number, radius: number): boolean {
  if (!walls) return false;
  const reach = Math.min(radius, FEET);
  for (let ty = Math.floor(y - reach); ty <= Math.floor(y + reach); ty += 1) {
    for (let tx = Math.floor(x - reach); tx <= Math.floor(x + reach); tx += 1) {
      if (wallAt(walls, tx, ty) && Math.hypot(x - clamp(x, tx, tx + 1), y - clamp(y, ty, ty + 1)) < reach - 1e-9) return true;
    }
  }
  return false;
}

/** Onde quem quer ir para (x, y) consegue chegar: dentro do campo, deslizando pelo obstáculo. */
export function step(walls: Walls | null, who: Point & { radius: number }, x: number, y: number): [number, number] {
  const nx = clamp(x, who.radius, ARENA.width - who.radius);
  const ny = clamp(y, who.radius, ARENA.height - who.radius);
  // Quem por algum motivo já está dentro de um obstáculo pode sair.
  if (!solid(walls, nx, ny, who.radius) || solid(walls, who.x, who.y, who.radius)) return [nx, ny];
  if (!solid(walls, nx, who.y, who.radius)) return [nx, who.y];
  if (!solid(walls, who.x, ny, who.radius)) return [who.x, ny];
  return [who.x, who.y];
}

export const shotStops = (walls: Walls | null, x: number, y: number) => !!walls && wallAt(walls, Math.floor(x), Math.floor(y)) === HIGH;

function along(from: Point, to: Point, blocks: (x: number, y: number) => boolean): boolean {
  const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 0.25);
  for (let i = 1; i <= steps; i += 1) {
    if (blocks(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps)) return false;
  }
  return true;
}

/** Um projétil iria de um ao outro? */
export const sight = (walls: Walls | null, from: Point, to: Point) => !walls || along(from, to, (x, y) => shotStops(walls, x, y));
/** Dá para andar em linha reta de um ao outro? */
export const openPath = (walls: Walls | null, from: Point, to: Point) => !walls || along(from, to, (x, y) => solid(walls, x, y, FEET));

const neighbours = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** Distâncias em tiles até cada destino já pedido, por cenário. */
const maps = new WeakMap<Walls, Map<number, Int16Array>>();

function distances(walls: Walls, goal: number): Int16Array {
  let byGoal = maps.get(walls);
  if (!byGoal) maps.set(walls, byGoal = new Map());
  let found = byGoal.get(goal);
  if (found) return found;
  found = new Int16Array(walls.length).fill(-1);
  found[goal] = 0;
  const queue = [goal];
  for (let i = 0; i < queue.length; i += 1) {
    const at = queue[i]!;
    const x = at % ARENA.width;
    const y = (at - x) / ARENA.width;
    for (const [dx, dy] of neighbours) {
      const next = (y + dy) * ARENA.width + x + dx;
      if (x + dx < 0 || x + dx >= ARENA.width || y + dy < 0 || y + dy >= ARENA.height || walls[next] || found[next]! >= 0) continue;
      found[next] = found[at]! + 1;
      queue.push(next);
    }
  }
  byGoal.set(goal, found);
  return found;
}

/** Direção para contornar o que há no caminho até o destino; `null` se dá para ir reto (ou não há caminho). */
export function detour(walls: Walls | null, from: Point, to: Point): readonly [number, number] | null {
  if (!walls || openPath(walls, from, to)) return null;
  const tileOf = (point: Point) => clamp(Math.floor(point.y), 0, ARENA.height - 1) * ARENA.width + clamp(Math.floor(point.x), 0, ARENA.width - 1);
  const map = distances(walls, tileOf(to));
  const here = tileOf(from);
  const x = here % ARENA.width;
  const y = (here - x) / ARENA.width;
  let best: readonly [number, number] | null = null;
  let least = map[here]! >= 0 ? map[here]! : Infinity;
  for (const [dx, dy] of neighbours) {
    const value = x + dx < 0 || x + dx >= ARENA.width ? -1 : map[(y + dy) * ARENA.width + x + dx] ?? -1;
    if (value >= 0 && value < least) { least = value; best = [x + dx, y + dy]; }
  }
  if (!best) return null;
  const gx = best[0] + 0.5 - from.x;
  const gy = best[1] + 0.5 - from.y;
  const length = Math.hypot(gx, gy);
  return length > 0.01 ? [gx / length, gy / length] : null;
}

/** Direção que o inimigo (ou o auto battle) deve seguir: contorna o obstáculo quando quer se aproximar ou não vê o alvo. */
export function around(arena: Arena, from: Point, to: Point, wanted: readonly [number, number]): readonly [number, number] | null {
  const other = detour(arena.walls, from, to);
  if (!other) return null;
  const approaching = wanted[0] * (to.x - from.x) + wanted[1] * (to.y - from.y) > 0.5;
  return approaching || !sight(arena.walls, from, to) ? other : null;
}
