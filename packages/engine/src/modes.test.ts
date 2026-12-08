import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  afflict, CAPTURE_ATTEMPTS, cooldownFor, cooldownOf, DODGE_COOLDOWN, HEAL_FACTOR, ITEM_COOLDOWN, DODGE_DISTANCE, DODGE_TIME, FAINT_SWITCH, newArena, NEXT_TIME, prototypeMoves, spawnPattern, standing, STEP, stepArena, SWITCH_COOLDOWN,
  SWITCH_TIME, WARNING_TIME, type Arena, type CaptureRoll, type Input, type Mode,
} from './index.ts';

const stats = { hp: 100, atk: 80, def: 80, spa: 80, spd: 80, spe: 80 };
const fighter = (name: string) => ({ level: 50, types: ['normal'], stats, radius: 0.5, baseSpeed: 80, name });
const moves = prototypeMoves.map((move) => ({
  ...move, data: { name: move.name, displayName: move.name, type: 'normal', category: move.name === 'tackle' ? 'physical' as const : 'special' as const, power: 60 },
}));
const member = (name: string) => ({ setup: fighter(name), moves });
const game = (options: { mode?: Mode; team?: string[]; foes?: number; capture?: CaptureRoll; boss?: boolean; leader?: boolean; fights?: boolean } = {}) => newArena({
  mode: options.mode, effectiveness: () => 1, random: () => 0.5, capture: options.capture, fights: options.fights,
  team: (options.team ?? ['a', 'b']).map(member),
  foes: Array.from({ length: options.foes ?? 1 }, (_, i) => ({ setup: fighter(`f${i}`), moves, leader: options.leader && i === 0 })),
  boss: options.boss ? { type: 'rock' } : undefined,
});
const idle: Input = { dx: 0, dy: 0, slot: null };
const run = (arena: Arena, seconds: number, input: Input = idle) => {
  for (let i = 0; i < Math.round(seconds / STEP); i += 1) stepArena(arena, input, STEP);
};
const faint = (arena: Arena, index = 0) => {
  const foe = arena.foes[index]!;
  foe.body.hp = 1;
  Object.assign(arena.player, { x: foe.body.x - 1.2, y: foe.body.y, facing: 2 });
  arena.cooldowns.moves = {};
  arena.cooldowns.global = 0;
  stepArena(arena, { ...idle, slot: 0 }, STEP);
  assert.equal(foe.body.hp, 0);
};

test('a troca demora, guarda HP e recargas de cada um e tem recarga própria', () => {
  const arena = game();
  arena.player.hp = 50;
  stepArena(arena, { ...idle, slot: 1 }, STEP);
  const spent = arena.cooldowns.moves[moves[1]!.name]!;
  assert.ok(spent > 0);
  stepArena(arena, { ...idle, swap: 1 }, STEP);
  assert.equal(arena.current, 0);
  run(arena, SWITCH_TIME);
  assert.equal(arena.current, 1);
  assert.equal(arena.player.name, 'b');
  assert.equal(arena.player.hp, arena.player.maxHp);
  assert.equal(arena.cooldowns.moves[moves[1]!.name] ?? 0, 0);
  assert.equal(arena.team[0]!.body.hp, 50);
  // recarga entre trocas
  stepArena(arena, { ...idle, swap: 0 }, STEP);
  assert.equal(arena.switching, null);
  run(arena, SWITCH_COOLDOWN);
  stepArena(arena, { ...idle, swap: 0 }, STEP);
  run(arena, SWITCH_TIME);
  assert.equal(arena.player.hp, 50);
  assert.ok((arena.cooldowns.moves[moves[1]!.name] ?? 0) < spent);
});

test('quando o Pokémon cai o próximo entra; sem ninguém, é derrota', () => {
  const arena = game({ mode: 'wild' });
  arena.player.hp = 0;
  run(arena, FAINT_SWITCH + 0.1);
  assert.equal(arena.current, 1);
  assert.equal(arena.outcome, null);
  arena.player.hp = 0;
  run(arena, 0.1);
  assert.equal(arena.outcome, 'loss');
});

test('selvagem desmaiado fica no chão e aceita três bolas antes de fugir', () => {
  const arena = game({ mode: 'wild', capture: () => ({ shakes: 1, caught: false }) });
  faint(arena);
  run(arena, 4);
  const foe = arena.foes[0]!;
  assert.equal(foe.state, 'down');
  assert.equal(foe.body.hp, 0);
  for (let i = 1; i <= CAPTURE_ATTEMPTS; i += 1) {
    stepArena(arena, { ...idle, ball: 'poke-ball' }, STEP);
    assert.equal(foe.attempts, CAPTURE_ATTEMPTS - i);
    run(arena, 3);
  }
  assert.equal(foe.state, 'gone');
  assert.equal(arena.outcome, 'done');
});

test('bola que pega captura; sem bola o desmaiado continua no chão', () => {
  const caught = game({ mode: 'wild', capture: () => ({ shakes: 3, caught: true }) });
  faint(caught);
  stepArena(caught, { ...idle, ball: 'ultra-ball' }, STEP);
  run(caught, 4);
  assert.equal(caught.foes[0]!.state, 'caught');

  const left = game({ mode: 'wild' });
  faint(left);
  run(left, 120);
  assert.equal(left.foes[0]!.state, 'down');
  assert.equal(left.foes[0]!.attempts, CAPTURE_ATTEMPTS);
});

test('na horda os golpes em área pegam vários e a queda do líder espanta os outros', () => {
  const arena = game({ mode: 'wild', foes: 3, leader: true });
  const area = moves.findIndex((move) => move.shape.kind === 'area');
  for (const foe of arena.foes) Object.assign(foe.body, { x: 14, y: 8 + arena.foes.indexOf(foe) * 0.9 });
  Object.assign(arena.player, { x: 13, y: 9 });
  stepArena(arena, { ...idle, slot: area }, STEP);
  run(arena, 1);
  assert.ok(arena.foes.filter((foe) => foe.body.hp < foe.body.maxHp).length >= 2);
  faint(arena, 0);
  assert.ok(standing(arena).every((foe) => (foe.body.effects.timers.flee ?? 0) > 0));
});

test('no ginásio o líder manda um de cada vez até a vitória', () => {
  const arena = game({ mode: 'trainer', foes: 2 });
  assert.deepEqual(arena.foes.map((foe) => foe.state), ['active', 'waiting']);
  faint(arena, 0);
  run(arena, NEXT_TIME + 0.1);
  assert.deepEqual(arena.foes.map((foe) => foe.state), ['gone', 'active']);
  faint(arena, 1);
  run(arena, NEXT_TIME + 0.1);
  assert.equal(arena.outcome, 'win');
});

test('os círculos do chefe avisam antes, machucam quem fica e erram quem sai', () => {
  for (const dodge of [false, true]) {
    const arena = game({ mode: 'trainer', boss: true });
    spawnPattern(arena, 'rain', 1);
    arena.strikes.length = 1;
    run(arena, WARNING_TIME - 0.1);
    assert.equal(arena.player.hp, arena.player.maxHp);
    if (dodge) arena.player.x -= 4;
    run(arena, 0.2);
    assert.equal(arena.player.hp < arena.player.maxHp, !dodge);
  }
});

test('o chefe muda de fase com o HP e solta padrões', () => {
  const arena = game({ mode: 'trainer', boss: true, fights: true });
  arena.foes[0]!.body.hp = arena.foes[0]!.body.maxHp * 0.2;
  stepArena(arena, idle, STEP);
  assert.equal(arena.boss!.phase, 3);
  run(arena, 1.2);
  assert.ok(arena.strikes.length > 0);
});

test('a esquiva anda rápido na direção das teclas e só volta depois de 5 s', () => {
  const arena = game();
  const x = arena.player.x;
  stepArena(arena, { ...idle, dx: -1, dodge: true }, STEP);
  run(arena, DODGE_TIME);
  assert.ok(Math.abs(x - arena.player.x - DODGE_DISTANCE) < 0.15);
  assert.equal(arena.dodge, null);
  stepArena(arena, { ...idle, dodge: true }, STEP);
  assert.equal(arena.dodge, null);
  run(arena, DODGE_COOLDOWN);
  stepArena(arena, { ...idle, dodge: true }, STEP);
  assert.ok(arena.dodge);
});

test('parado, a esquiva recua do inimigo', () => {
  const arena = game();
  const x = arena.player.x;
  stepArena(arena, { ...idle, dodge: true }, STEP);
  run(arena, DODGE_TIME);
  assert.ok(arena.player.x < x);
});

test('esquivando, nem círculo do chefe nem projétil acertam', () => {
  const boss = game({ mode: 'trainer', boss: true });
  spawnPattern(boss, 'rain', 1);
  boss.strikes.length = 1;
  Object.assign(boss.strikes[0]!, { left: STEP * 3, radius: 9 });
  stepArena(boss, { ...idle, dodge: true }, STEP);
  run(boss, 0.1);
  assert.equal(boss.player.hp, boss.player.maxHp);

  const shot = game();
  shot.projectiles.push({
    x: shot.player.x + 0.8, y: shot.player.y, dx: -1, dy: 0, speed: 12, left: 5, splash: 0, delay: 0, move: moves[1]!, by: 'target', foe: shot.foes[0],
  });
  stepArena(shot, { ...idle, dx: -1, dodge: true }, STEP);
  run(shot, DODGE_TIME);
  assert.equal(shot.player.hp, shot.player.maxHp);
});

test('golpe de cura recarrega mais devagar e cura menos', () => {
  const recover = { name: 'recover', cooldown: 10, windup: 0, shape: { kind: 'self' as const }, data: { name: 'recover', displayName: 'Recover', type: 'normal', category: 'status' as const, power: 0, healing: 50, target: 'user' } };
  assert.ok(cooldownFor(recover, 80) > cooldownOf(recover.cooldown, 80));
  assert.equal(cooldownFor(moves[0]!, 80), cooldownOf(moves[0]!.cooldown, 80));
  const arena = game();
  Object.assign(arena, { moves: [recover] });
  arena.player.hp = 10;
  stepArena(arena, { ...idle, slot: 0 }, STEP);
  assert.equal(arena.player.hp, 10 + Math.floor(arena.player.maxHp * 0.5 * HEAL_FACTOR));
});

test('a poção cura, gasta o estoque e tem recarga; com HP cheio não gasta', () => {
  const arena = game();
  stepArena(arena, { ...idle, item: 'potion' }, STEP);
  assert.equal(arena.bag.potion, 5);
  arena.player.hp = 1;
  stepArena(arena, { ...idle, item: 'potion' }, STEP);
  assert.equal(arena.player.hp, 1 + Math.floor(arena.player.maxHp * 0.25));
  assert.equal(arena.bag.potion, 4);
  stepArena(arena, { ...idle, item: 'potion' }, STEP);
  assert.equal(arena.bag.potion, 4);
  run(arena, ITEM_COOLDOWN.potion);
  // o atalho pega a que enche o que falta
  arena.player.hp = Math.floor(arena.player.maxHp * 0.4);
  stepArena(arena, { ...idle, item: 'auto-potion' }, STEP);
  assert.equal(arena.bag['hyper-potion'], 1);
});

test('o remédio tira o efeito e protege por um tempo, mesmo dormindo', () => {
  const arena = game();
  assert.ok(afflict(arena.player, 'sleep', 'spore', arena.random));
  stepArena(arena, { ...idle, item: 'auto-cure' }, STEP);
  assert.equal(arena.player.effects.ailment, null);
  assert.equal(arena.bag.awakening, 2);
  assert.equal(afflict(arena.player, 'sleep', 'spore', arena.random), null);
  assert.ok(afflict(arena.player, 'poison', 'toxic', arena.random));
  run(arena, 6.1);
  arena.player.effects.ailment = null;
  assert.ok(afflict(arena.player, 'sleep', 'spore', arena.random));
});

test('Explosion e Self-Destruct machucam quem usa, mesmo sem acertar', () => {
  for (const name of ['explosion', 'self-destruct']) {
    const arena = game();
    Object.assign(arena, { moves: [{ name, cooldown: 1, windup: 0, shape: { kind: 'area' as const, radius: 1 }, data: { name, displayName: name, type: 'normal', category: 'physical' as const, power: 200 } }] });
    stepArena(arena, { ...idle, slot: 0 }, STEP);
    assert.equal(arena.player.hp, arena.player.maxHp - Math.floor(arena.player.maxHp * 0.5));
  }
});
