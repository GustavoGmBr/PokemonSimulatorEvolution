import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  afflict, autoCommand, newArena, newPilot, prototypeMoves, spawnPattern, STEP, stepArena, type Arena, type Mode,
} from './index.ts';

const stats = { hp: 100, atk: 80, def: 80, spa: 80, spd: 80, spe: 80 };
const fighter = { level: 50, types: ['normal'], stats, radius: 0.5, baseSpeed: 80 };
const moves = prototypeMoves.map((move) => ({
  ...move, data: { name: move.name, displayName: move.name, type: 'normal', category: move.name === 'tackle' ? 'physical' as const : 'special' as const, power: 60 },
}));
const game = (options: { mode?: Mode; fights?: boolean; foes?: number; team?: number; boss?: boolean } = {}) => {
  let seed = 1;
  return newArena({
    mode: options.mode ?? 'wild', fights: options.fights, effectiveness: () => 1, random: () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    team: Array.from({ length: options.team ?? 1 }, () => ({ setup: fighter, moves })),
    foes: Array.from({ length: options.foes ?? 1 }, () => ({ setup: fighter, moves })),
    boss: options.boss ? { type: 'rock' } : undefined,
  });
};
/** Roda só com o auto battle até `done` ou o tempo acabar. */
const play = (arena: Arena, seconds: number, done: () => boolean = () => false) => {
  const pilot = newPilot();
  for (let i = 0; i < seconds / STEP && !done(); i += 1) {
    const command = autoCommand(arena, pilot, STEP);
    arena.pointer = command.pointer;
    stepArena(arena, command, STEP);
    arena.events = [];
  }
};

test('o auto battle se aproxima e derruba um alvo parado', () => {
  const arena = game();
  play(arena, 60, () => arena.foes[0]!.state === 'down');
  assert.equal(arena.foes[0]!.state, 'down');
  assert.equal(arena.player.hp, arena.player.maxHp);
});

test('com a equipe, o auto battle vence um grupo que revida', () => {
  const arena = game({ mode: 'trainer', fights: true, foes: 3, team: 6 });
  play(arena, 240, () => arena.outcome !== null);
  assert.equal(arena.outcome, 'win');
});

test('o auto battle sai de dentro do círculo do chefe', () => {
  const arena = game({ mode: 'trainer', boss: true });
  spawnPattern(arena, 'rain', 1);
  arena.strikes.length = 1;
  play(arena, 1.5);
  assert.equal(arena.player.hp, arena.player.maxHp);
});

test('o auto battle usa remédio e poção quando precisa, e nunca lança bola', () => {
  const arena = game();
  arena.player.hp = 30;
  afflict(arena.player, 'poison', 'toxic', arena.random);
  play(arena, 0.5);
  assert.equal(arena.player.effects.ailment, null);
  assert.ok(arena.player.hp > 30);
  const down = game();
  play(down, 60, () => down.foes[0]!.state === 'down');
  play(down, 5);
  assert.equal(down.foes[0]!.attempts, 3);
});
