import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARENA, damageOf, FAINT_TIME, newArena, prototypeMoves, STEP, stepArena, type Arena, type Input } from './index.ts';

const stats = { hp: 100, atk: 80, def: 80, spa: 80, spd: 80, spe: 80 };
const fighter = { level: 50, types: ['normal'], stats, radius: 0.5, baseSpeed: 80 };
const data = (name: string) => ({
  name, displayName: name, type: 'normal', category: name === 'tackle' ? 'physical' as const : 'special' as const, power: 60,
});
const moves = prototypeMoves.map((move) => ({ ...move, data: data(move.name) }));
const arena = (effectiveness = 1) => newArena({ player: fighter, target: fighter, moves, effectiveness: () => effectiveness, random: () => 0.5 });
const idle: Input = { dx: 0, dy: 0, slot: null };
const run = (game: Arena, seconds: number, input: Input = idle) => {
  for (let i = 0; i < Math.round(seconds / STEP); i += 1) stepArena(game, input, STEP);
};
const place = (game: Arena, distance: number) => { game.player.x = game.target.x - distance; };

test('corpo a corpo só acerta perto; o forte precisa estar de frente', () => {
  const far = arena();
  stepArena(far, { ...idle, slot: 0 }, STEP);
  assert.equal(far.target.hp, far.target.maxHp);

  const near = arena();
  place(near, 1.3);
  stepArena(near, { ...idle, slot: 0 }, STEP);
  assert.ok(near.target.hp < near.target.maxHp);

  const back = arena();
  Object.assign(back, { moves: [{ ...moves[0]!, data: { ...moves[0]!.data, power: 100 } }] });
  place(back, 1.3);
  back.player.facing = 1;
  stepArena(back, { ...idle, slot: 0 }, STEP);
  assert.equal(back.target.hp, back.target.maxHp);
});

test('o projétil viaja até o alvo e some ao acertar', () => {
  const game = arena();
  place(game, 5);
  stepArena(game, { ...idle, slot: 1 }, STEP);
  assert.equal(game.target.hp, game.target.maxHp);
  run(game, 1);
  assert.ok(game.target.hp < game.target.maxHp);
  assert.equal(game.projectiles.length, 0);
});

test('o golpe em área tem preparo, durante o qual se anda devagar', () => {
  const walked = (slot: number | null) => {
    const game = arena();
    place(game, 2);
    const x = game.player.x;
    stepArena(game, { ...idle, slot }, STEP);
    run(game, 0.3, { dx: -1, dy: 0, slot: null });
    return x - game.player.x;
  };
  assert.ok(walked(3) > 0 && walked(3) < walked(null) * 0.6);
  const game = arena();
  place(game, 2);
  stepArena(game, { ...idle, slot: 3 }, STEP);
  run(game, 0.3);
  assert.equal(game.target.hp, game.target.maxHp);
  run(game, 0.4);
  assert.ok(game.target.hp < game.target.maxHp);
});

test('com o mouse no campo, o golpe vai na direção dele, mesmo o fraco', () => {
  const away = arena();
  place(away, 5);
  away.pointer = [away.player.x - 3, away.player.y];
  stepArena(away, { ...idle, slot: 1 }, STEP);
  run(away, 1);
  assert.equal(away.target.hp, away.target.maxHp);
  assert.equal(away.player.facing, 1);

  const at = arena();
  place(at, 5);
  at.player.y -= 2;
  at.pointer = [at.target.x, at.target.y];
  stepArena(at, { ...idle, slot: 1 }, STEP);
  run(at, 1);
  assert.ok(at.target.hp < at.target.maxHp);
});

test('segurar o botão respeita a recarga', () => {
  const game = arena();
  place(game, 1.3);
  let hits = 0;
  for (let i = 0; i < 120; i += 1) {
    stepArena(game, { ...idle, slot: 0 }, STEP);
    hits += game.events.filter((event) => event.kind === 'hit').length;
    game.events = [];
  }
  assert.equal(hits, 3);
});

test('o jogador não sai da arena nem atravessa o alvo', () => {
  const game = arena();
  run(game, 10, { dx: -1, dy: 0, slot: null });
  assert.equal(game.player.x, game.player.radius);
  run(game, 10, { dx: 1, dy: 0, slot: null });
  assert.ok(game.target.x - game.player.x >= 1 - 1e-9);
  assert.ok(game.player.y <= ARENA.height);
});

test('o alvo fica inconsciente e levanta depois', () => {
  const game = arena();
  place(game, 1.3);
  game.target.hp = 1;
  stepArena(game, { ...idle, slot: 0 }, STEP);
  assert.equal(game.target.hp, 0);
  run(game, FAINT_TIME + 0.1);
  assert.equal(game.target.hp, game.target.maxHp);
});

test('imunidade não causa dano; STAB e tipo multiplicam', () => {
  const game = arena(0);
  place(game, 1.3);
  stepArena(game, { ...idle, slot: 0 }, STEP);
  assert.equal(game.target.hp, game.target.maxHp);
  const neutral = damageOf(fighter, fighter, { ...data('x'), type: 'fire' }, 1, 100, false);
  assert.ok(damageOf(fighter, fighter, data('x'), 1, 100, false) > neutral);
  assert.equal(damageOf(fighter, fighter, { ...data('x'), type: 'fire' }, 2, 100, false), neutral * 2);
});
