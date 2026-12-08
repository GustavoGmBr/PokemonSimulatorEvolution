// Captura: bola no Pokémon desmaiado. Quem sorteia o resultado é a tela, com a fórmula do jogo.
import { note, type Arena } from './arena.ts';
import type { Foe } from './foes.ts';

/** Até onde dá para arremessar. */
export const BALL_RANGE = 9;
export const BALL_FLIGHT = 0.45;
export const BALL_SHAKE = 0.5;
/** Pausa depois do último balanço. */
export const BALL_SETTLE = 0.45;

export type CaptureResult = { shakes: number; caught: boolean };
/** `left`: tentativas que ainda sobram depois desta. */
export type CaptureRoll = (foe: Foe, ball: string, left: number) => CaptureResult;

export type Throw = CaptureResult & { foe: Foe; ball: string; from: readonly [number, number]; time: number; total: number };

/** O desmaiado que a bola pegaria: o mais perto do mouse (ou do jogador) ao alcance. */
export function ballTarget(arena: Arena): Foe | null {
  const { player, pointer } = arena;
  const [x, y] = pointer ?? [player.x, player.y];
  const near = (foe: Foe) => Math.hypot(foe.body.x - x, foe.body.y - y);
  return arena.foes
    .filter((foe) => foe.state === 'down' && foe.attempts > 0 && Math.hypot(foe.body.x - player.x, foe.body.y - player.y) <= BALL_RANGE)
    .sort((a, b) => near(a) - near(b))[0] ?? null;
}

export function throwBall(arena: Arena, ball: string) {
  const { player } = arena;
  if (arena.mode !== 'wild' || arena.ball || player.hp <= 0) return;
  const foe = ballTarget(arena);
  if (!foe) { note(arena, player, 'Nenhum desmaiado ao alcance', 'info'); return; }
  foe.attempts -= 1;
  const result = arena.capture(foe, ball, foe.attempts);
  arena.ball = {
    ...result, foe, ball, from: [player.x, player.y], time: 0,
    total: BALL_FLIGHT + (result.shakes + 1) * BALL_SHAKE + BALL_SETTLE,
  };
}

export function ballTurn(arena: Arena, dt: number) {
  const thrown = arena.ball;
  if (!thrown) return;
  thrown.time += dt;
  if (thrown.time < thrown.total) return;
  arena.ball = null;
  const { foe } = thrown;
  if (thrown.caught) {
    foe.state = 'caught';
    note(arena, foe.body, 'Capturado!', 'good');
  } else if (foe.attempts <= 0) {
    foe.state = 'gone';
    note(arena, foe.body, 'Escapou e fugiu!', 'bad');
  } else note(arena, foe.body, `Escapou! Restam ${foe.attempts}`, 'bad');
}
