import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  afflict, newArena, requestSwitch, STEP, stepArena, useItem, type Arena, type Input, type Loadout,
} from './index.ts';

const stats = { hp: 100, atk: 80, def: 80, spa: 80, spd: 80, spe: 80 };
const fighter = { level: 50, types: ['normal'], stats, radius: 0.5, baseSpeed: 80 };
const move = (name: string, category: 'physical' | 'special' | 'status', shape: Loadout['shape']): Loadout => ({
  name, cooldown: 1, windup: 0, shape, data: { name, displayName: name, type: 'normal', category, power: category === 'status' ? 0 : 60 },
});
const moves = [
  move('perish-song', 'status', { kind: 'area', radius: 5 }),
  move('rapid-spin', 'physical', { kind: 'dash', distance: 3, speed: 12 }),
  move('dream-eater', 'special', { kind: 'melee', range: 5 }),
];
const game = (boss = false) => {
  const arena = newArena({
  mode: 'trainer', effectiveness: () => 1, random: () => 0.5, fights: false,
  team: [{ setup: fighter, moves }, { setup: fighter, moves }],
  foes: [{ setup: { ...fighter, unyielding: boss } }],
  });
  // Perto o bastante para os golpes curtos alcançarem.
  Object.assign(arena.foes[0]!.body, { x: arena.player.x + 3, y: arena.player.y });
  return arena;
};
const idle: Input = { dx: 0, dy: 0, slot: null };
const run = (arena: Arena, seconds: number) => { for (let i = 0; i < seconds / STEP; i += 1) stepArena(arena, idle, STEP); };
const use = (arena: Arena, slot: number) => { stepArena(arena, { ...idle, slot }, STEP); run(arena, 0.5); };

test('Perish Song derruba quem ouviu, e trocar de Pokémon livra', () => {
  const arena = game();
  use(arena, 0);
  const singer = arena.player;
  const heard = arena.foes[0]!.body;
  requestSwitch(arena, 1);
  run(arena, 12);
  assert.equal(heard.hp, 0);
  assert.equal(singer.hp, singer.maxHp);
});

test('sem trocar, quem cantou também cai; o chefe só perde parte do HP', () => {
  const arena = game(true);
  const singer = arena.player;
  use(arena, 0);
  run(arena, 10);
  const boss = arena.foes[0]!.body;
  assert.equal(singer.hp, 0);
  assert.equal(boss.hp, boss.maxHp - Math.floor(boss.maxHp * 0.25));
});

test('Rapid Spin limpa só as armadilhas do outro lado e solta quem usa', () => {
  const arena = game();
  for (const by of ['player', 'target'] as const) arena.hazards.push({ kind: 'spikes', x: 1, y: 1, radius: 1, by, left: 10, wait: 0 });
  arena.player.effects.timers.trap = 5;
  stepArena(arena, { ...idle, slot: 1 }, STEP);
  assert.deepEqual(arena.hazards.map((hazard) => hazard.by), ['player']);
  assert.equal(arena.player.effects.timers.trap, undefined);
});

test('Dream Eater só funciona em quem está dormindo', () => {
  const arena = game();
  const foe = arena.foes[0]!.body;
  use(arena, 2);
  assert.equal(foe.hp, foe.maxHp);
  run(arena, 2);
  afflict(foe, 'sleep', 'hypnosis', arena.random);
  use(arena, 2);
  assert.ok(foe.hp < foe.maxHp);
});

test('Reviver levanta o caído do banco com metade do HP', () => {
  const arena = game();
  useItem(arena, 'revive');
  assert.equal(arena.bag.revive, 2);
  const benched = arena.team[1]!.body;
  benched.hp = 0;
  useItem(arena, 'revive');
  assert.equal(benched.hp, Math.floor(benched.maxHp / 2));
  assert.equal(arena.bag.revive, 1);
  benched.hp = 0;
  useItem(arena, 'revive');
  assert.equal(benched.hp, 0);
});
