import assert from 'node:assert/strict';
import test from 'node:test';
import { ivStars, perfectIvs, starExpMultiplier } from './ivs.ts';

test('o bônus de XP do selvagem é +10% por estrela de IV, de 0★ (sem bônus) a 4★ (+40%)', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(starExpMultiplier), [1, 1.1, 1.2, 1.3, 1.4]);
  assert.equal(starExpMultiplier(9), 1.4);
  assert.equal(starExpMultiplier(-1), 1);
  assert.equal(starExpMultiplier(ivStars(perfectIvs())), 1.4);
});
