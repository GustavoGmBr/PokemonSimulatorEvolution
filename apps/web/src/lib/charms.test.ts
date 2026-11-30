import assert from 'node:assert/strict';
import test from 'node:test';
import {
  amuletCoinMultiplier, bonusGenerations, catchingBonus, catchingCap, completedDexRegions, luckyEggMultiplier, rollsShiny, shinyExtraRolls, shinyProbability, withAmuletCoin,
} from './charm-rules.ts';
import { captureChance, captureValue } from './battle/capture.ts';

test('as gerações que contam para os bônus começam na 2ª concluída', () => {
  assert.deepEqual([0, 1, 2, 9].map(bonusGenerations), [0, 0, 1, 8]);
});

test('Lucky Egg: 2× de XP, +25% por geração da 2ª à 9ª, até 4×', () => {
  assert.equal(luckyEggMultiplier(bonusGenerations(0)), 2);
  assert.equal(luckyEggMultiplier(bonusGenerations(1)), 2);
  assert.equal(luckyEggMultiplier(bonusGenerations(2)), 2.25);
  assert.equal(luckyEggMultiplier(bonusGenerations(9)), 4);
  assert.equal(luckyEggMultiplier(50), 4);
});

test('Amulet Coin: 2× de dinheiro, +50% por geração a partir da 2ª, até 5×', () => {
  assert.equal(amuletCoinMultiplier(bonusGenerations(1)), 2);
  assert.equal(amuletCoinMultiplier(bonusGenerations(2)), 2.5);
  assert.equal(amuletCoinMultiplier(bonusGenerations(7)), 5);
  assert.equal(amuletCoinMultiplier(bonusGenerations(9)), 5);
  assert.equal(withAmuletCoin(1000, 2.5), 2500);
  assert.equal(withAmuletCoin(33, 2.5), 82);
  assert.equal(withAmuletCoin(500, 1), 500);
  assert.equal(withAmuletCoin(0, 5), 0);
});

test('Shiny Charm: rolagens extras aumentam a chance, cada uma com a chance base', () => {
  const chance = 1 / 4096;
  assert.equal(shinyProbability(chance, 0), chance);
  assert.ok(Math.abs(1 / shinyProbability(chance, 2) - 1365.67) < 0.1);
  // Sequência fixa: só a 3ª rolagem acerta.
  const sequence = [0.9, 0.9, 0];
  const draw = () => sequence.shift() ?? 0.9;
  assert.equal(rollsShiny(draw, chance, 0), false);
  const again = [0.9, 0.9, 0];
  assert.equal(rollsShiny(() => again.shift() ?? 0.9, chance, 2), true);
  const none = [0.9, 0.9, 0.9];
  assert.equal(rollsShiny(() => none.shift() ?? 0.9, chance, 2), false);
});

test('Shiny Charm na prática: ~3× mais brilhantes com 2 rolagens extras (conta do rollsShiny)', () => {
  let state = 12345;
  const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  const trials = 300_000, chance = 1 / 256; // chance maior só para o teste ser estável
  let base = 0, boosted = 0;
  for (let i = 0; i < trials; i += 1) { if (rollsShiny(random, chance, 0)) base += 1; if (rollsShiny(random, chance, 2)) boosted += 1; }
  assert.ok(boosted / base > 2.7 && boosted / base < 3.3, `${boosted / base}`);
});

test('a Pokédex de uma região só conta como completa com todas as espécies dela', () => {
  const regions = new Map([[1, [1, 2, 3]], [2, [152, 153]], [3, []]]);
  assert.deepEqual(completedDexRegions([], regions), []);
  assert.deepEqual(completedDexRegions([1, 2, 152], regions), []);
  assert.deepEqual(completedDexRegions([1, 2, 3, 152], regions), [1]);
  assert.deepEqual(completedDexRegions([1, 2, 3, 152, 153, 999], regions), [1, 2]);
});

test('Amuleto de Captura: até 30%, proporcional aos desafios vencidos na região', () => {
  assert.equal(catchingBonus(0, 13), 0);
  assert.ok(Math.abs(catchingBonus(13, 13) - 0.3) < 1e-12);
  assert.ok(Math.abs(catchingBonus(8, 13) - 0.3 * 8 / 13) < 1e-12);
  assert.equal(catchingBonus(20, 13), 0.3);
  assert.equal(catchingBonus(-2, 13), 0);
  assert.equal(catchingBonus(3, 0), 0);
});

test('o bônus de captura entra na fórmula: +30% no valor de captura e na chance', () => {
  const input = { maxHp: 100, currentHp: 50, captureRate: 100, ball: 'poke-ball',
    context: { types: [], weight: 1, height: 1, firstTurn: false, leadTypes: [] } } as const;
  const base = captureValue(input);
  const boosted = captureValue({ ...input, catchingBonus: 0.3 });
  assert.equal(boosted, Math.floor(((3 * 100 - 2 * 50) * 100 * 1.3) / 300));
  assert.ok(boosted > base);
  assert.equal(captureValue({ ...input, catchingBonus: 0 }), base);
  const ratio = captureChance({ ...input, catchingBonus: 0.3 }) / captureChance(input);
  assert.ok(ratio > 1.2 && ratio < 1.4, `${ratio}`);
  assert.equal(captureValue({ ...input, ball: 'master-ball', catchingBonus: 0.3 }), 255);
});

test('o teto do Amuleto de Captura cresce 5% por geração da 2ª à 9ª, de 30% a 70%', () => {
  assert.equal(catchingCap(bonusGenerations(0)), 0.3);
  assert.equal(catchingCap(bonusGenerations(1)), 0.3);
  assert.ok(Math.abs(catchingCap(bonusGenerations(2)) - 0.35) < 1e-12);
  assert.ok(Math.abs(catchingCap(bonusGenerations(9)) - 0.7) < 1e-12);
  assert.equal(catchingCap(99), 0.7);
  assert.ok(Math.abs(catchingBonus(13, 13, catchingCap(8)) - 0.7) < 1e-12);
  assert.ok(Math.abs(catchingBonus(6, 12, catchingCap(8)) - 0.35) < 1e-12);
});

test('o Shiny Charm começa com 1 rolagem extra (1 em 2.048) e ganha 1 por geração da 2ª à 9ª, até 9', () => {
  assert.deepEqual([0, 1, 2, 3, 9].map((gens) => shinyExtraRolls(bonusGenerations(gens))), [1, 1, 2, 3, 9]);
  assert.equal(shinyExtraRolls(50), 9);
  assert.ok(Math.abs(1 / shinyProbability(1 / 4096, 1) - 2048.5) < 1);
  assert.ok(Math.abs(1 / shinyProbability(1 / 4096, 9) - 409.7) < 1);
});
