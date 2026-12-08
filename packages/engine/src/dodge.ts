// Esquiva: um impulso curto em que nada acerta o jogador.
import { has, helpless, walkFactor } from './effects.ts';
import { note, type Arena, type Input } from './arena.ts';
import { step as stepTo } from './walls.ts';

export const DODGE_COOLDOWN = 5;
export const DODGE_TIME = 0.22;
/** Tiles percorridos; paralisia e lentidão encurtam. */
export const DODGE_DISTANCE = 3.5;

export type Dodge = { left: number; dx: number; dy: number; speed: number };

/** Para onde o jogador está andando; parado, para longe do inimigo em foco. */
function direction(arena: Arena, input: Input): readonly [number, number] {
  const { player, target } = arena;
  const length = Math.hypot(input.dx, input.dy);
  if (length) return [input.dx / length, input.dy / length];
  const gap = Math.hypot(player.x - target.x, player.y - target.y);
  return gap > 0.001 ? [(player.x - target.x) / gap, (player.y - target.y) / gap] : [-1, 0];
}

export function requestDodge(arena: Arena, input: Input) {
  const { player } = arena;
  if (arena.dodge || arena.dash || player.hp <= 0 || has(player, 'flee')) return;
  if (arena.dodgeWait > 0) return;
  const pace = Math.min(1, walkFactor(player));
  if (helpless(player) || !pace) { note(arena, player, 'Não dá para esquivar', 'info'); return; }
  const [dx, dy] = direction(arena, input);
  arena.dodge = { left: DODGE_TIME, dx, dy, speed: (DODGE_DISTANCE * pace) / DODGE_TIME };
  arena.dodgeWait = DODGE_COOLDOWN;
}

/** Anda o impulso, passando por cima dos inimigos. */
export function dodgeTurn(arena: Arena, dt: number) {
  const { player, dodge } = arena;
  if (!dodge) return;
  const step = Math.min(dodge.left, dt) * dodge.speed;
  [player.x, player.y] = stepTo(arena.walls, player, player.x + dodge.dx * step, player.y + dodge.dy * step);
  player.moving = true;
  player.clock += dt * 16;
  dodge.left -= dt;
  if (dodge.left <= 1e-9) arena.dodge = null;
}
