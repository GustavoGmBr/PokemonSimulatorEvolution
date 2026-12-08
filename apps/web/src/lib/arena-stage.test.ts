import assert from 'node:assert/strict';
import test from 'node:test';
import { battleMoves } from '@pokesim-evolution/data/battle-data';
import { arenaScene, hasArenaAnimation } from './arena-stage';

const player = { x: 73, y: 89 };
const enemy = { x: 229, y: 90 };
const all = [...battleMoves.keys()];

test('todos os golpes do catálogo têm animação nova', () => {
  assert.ok(all.length > 700);
  assert.deepEqual(all.filter((name) => !hasArenaAnimation(name)), []);
  assert.equal(hasArenaAnimation('golpe-que-nao-existe'), false);
});

test('todo golpe é desenhado e termina rápido, dos dois lados', () => {
  const silent: string[] = [];
  const missed: string[] = [];
  for (const name of all) {
    for (const [from, to] of [[player, enemy], [enemy, player]] as const) {
      const scene = arenaScene(name, from, to);
      let seconds = 0;
      let touched = false;
      for (let frame = scene.frame(1 / 60, null, 1); frame; frame = scene.frame(1 / 60, null, 1)) {
        if (frame.hurt > 0) touched = true;
        seconds += 1 / 60;
        assert.ok(seconds < 5, `${name} não terminou`);
      }
      if (!scene.cast()) silent.push(name);
      if (!touched && battleMoves.get(name)!.category !== 'status') missed.push(name);
    }
  }
  assert.deepEqual([...new Set(silent)], []);
  // Todo golpe de dano chega no alvo.
  assert.deepEqual([...new Set(missed)], []);
});
