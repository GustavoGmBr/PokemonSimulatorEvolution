import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { advance, canUse, newClock, newCooldowns, prototypeMoves, STEP, tick, use } from './index.ts';

test('o laço roda 60 passos por segundo, qualquer que seja a taxa de quadros', () => {
  for (const fps of [30, 60, 144]) {
    const clock = newClock();
    let steps = 0;
    for (let frame = 0; frame < fps; frame += 1) steps += advance(clock, 1 / fps, () => {});
    assert.ok(Math.abs(steps - 60) <= 1, `${fps} fps: ${steps}`);
  }
});

test('um engasgo longo não dispara centenas de passos', () => {
  assert.equal(advance(newClock(), 10, () => {}), 15);
});

test('recarga própria e recarga global', () => {
  const state = newCooldowns();
  assert.equal(use(state, 'ember', 1.5), true);
  assert.equal(canUse(state, 'tackle'), false);
  for (let i = 0; i < 30; i += 1) tick(state, STEP);
  assert.equal(canUse(state, 'tackle'), true);
  assert.equal(canUse(state, 'ember'), false);
  tick(state, 1);
  assert.equal(canUse(state, 'ember'), true);
});

test('os golpes do protótipo existem no catálogo', () => {
  const url = new URL('../../data/catalog/battle-moves.json', import.meta.url);
  const names = new Set((JSON.parse(readFileSync(url, 'utf8')) as { name: string }[]).map((move) => move.name));
  assert.equal(prototypeMoves.length, 4);
  for (const move of prototypeMoves) assert.ok(names.has(move.name), move.name);
});
