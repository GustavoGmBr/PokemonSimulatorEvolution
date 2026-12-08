import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARENA, newArena, stepArena, type Loadout } from './arena.ts';
import { detour, HIGH, LOW, sight, solid, step } from './walls.ts';
import { takeForm } from './forms.ts';

const stats = { hp: 100, atk: 80, def: 80, spa: 80, spd: 80, spe: 80 };
const body = { level: 50, types: ['normal'], stats, radius: 0.6, baseSpeed: 80 };
const tackle: Loadout = { name: 'tackle', cooldown: 1, windup: 0, shape: { kind: 'melee', range: 1.3 }, data: { name: 'tackle', displayName: 'Tackle', type: 'normal', category: 'physical', power: 40 } };
const STEP = 1 / 60;

/** Um muro na coluna 14, com uma passagem embaixo. */
const wall = (kind = HIGH) => {
  const walls = new Uint8Array(ARENA.width * ARENA.height);
  for (let y = 0; y < ARENA.height - 2; y += 1) walls[y * ARENA.width + 14] = kind;
  return walls;
};

test('obstáculo segura quem anda; só árvore e pedra seguram projétil', () => {
  const walls = wall();
  assert.ok(solid(walls, 14.5, 8, 0.6));
  assert.deepEqual(step(walls, { x: 13.5, y: 8, radius: 0.6 }, 13.7, 8.1), [13.5, 8.1]);
  assert.equal(sight(walls, { x: 11, y: 8 }, { x: 17, y: 8 }), false);
  assert.equal(sight(wall(LOW), { x: 11, y: 8 }, { x: 17, y: 8 }), true);
});

test('o inimigo dá a volta no muro até alcançar o jogador', () => {
  const arena = newArena({ player: body, target: body, moves: [tackle], targetMoves: [tackle], effectiveness: () => 1, fights: true, walls: wall(), mode: 'wild' });
  const start = arena.player.hp;
  assert.ok(detour(arena.walls, arena.target, arena.player));
  for (let i = 0; i < 30 / STEP && arena.player.hp === start; i += 1) stepArena(arena, { dx: 0, dy: 0, slot: null }, STEP);
  assert.ok(arena.player.hp < start);
});

test('transformar acontece uma vez, mantém a fração de HP e muda os atributos', () => {
  const mega = { name: 'x-mega', label: 'Mega X', kind: 'mega' as const, setup: { ...body, stats: { ...stats, hp: 100, atk: 130 }, name: 'Mega X' } };
  const arena = newArena({ team: [{ setup: { ...body, name: 'X' }, moves: [tackle], forms: [mega] }], target: body, effectiveness: () => 1 });
  arena.player.hp = Math.round(arena.player.maxHp / 2);
  takeForm(arena, 'x-mega');
  assert.equal(arena.player.name, 'Mega X');
  assert.equal(arena.player.stats.atk, 130);
  assert.ok(Math.abs(arena.player.hp / arena.player.maxHp - 0.5) < 0.01);
  assert.equal(arena.team[0]!.transformed, true);
});

test('queimadura fica marcada depois de passar e some com o remédio', () => {
  const arena = newArena({ player: body, target: body, moves: [tackle], effectiveness: () => 1 });
  arena.player.effects.ailment = { kind: 'burn', left: 0.1, bad: false, ticks: 0 };
  arena.player.effects.lasting = 'burn';
  for (let i = 0; i < 1 / STEP; i += 1) stepArena(arena, { dx: 0, dy: 0, slot: null }, STEP);
  assert.equal(arena.player.effects.ailment, null);
  assert.equal(arena.player.effects.lasting, 'burn');
  stepArena(arena, { dx: 0, dy: 0, slot: null, item: 'burn-heal' }, STEP);
  assert.equal(arena.player.effects.lasting, null);
});
