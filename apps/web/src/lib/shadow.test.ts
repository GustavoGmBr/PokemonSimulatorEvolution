import assert from 'node:assert/strict';
import test from 'node:test';
import { bonusGenerations, rollsShadow, shadowChance, shadowExtraRolls, shadowProbability } from './charm-rules.ts';
import { gradeBadge, gradeOf, ivQuality, perfectIvs, rollIvs, specialMessage, specialSummary } from './ivs.ts';
import { createPokemon, newCollection, readCollection } from './pokemon-collection.ts';

test('o Shadow tem chance base de 1 em 12.288', () => {
  assert.equal(shadowChance, 1 / 12288);
});

test('o Amuleto Shadow segue a regra do Shiny Charm: 1 rolagem extra e +1 por geração da 2ª à 9ª, até 9', () => {
  assert.deepEqual([0, 1, 2, 3, 9].map((gens) => shadowExtraRolls(bonusGenerations(gens))), [1, 1, 2, 3, 9]);
  assert.ok(Math.abs(1 / shadowProbability(shadowChance, 1) - 6144.5) < 1);
  assert.ok(Math.abs(1 / shadowProbability(shadowChance, 9) - 1229.2) < 1);
});

test('as rolagens extras de Shadow contam uma a uma', () => {
  const hit = [0.9, 0.9, 0.00001];
  assert.equal(rollsShadow(() => hit.shift() ?? 0.9, shadowChance, 2), true);
  const miss = [0.9, 0.9, 0.9];
  assert.equal(rollsShadow(() => miss.shift() ?? 0.9, shadowChance, 2), false);
});

test('um Shadow sempre nasce com IVs perfeitos (100%), mesmo que outros IVs sejam pedidos', () => {
  let state = 7;
  const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  const shadow = createPokemon(25, { shadow: true, ivs: rollIvs(random) });
  assert.equal(shadow.shadow, true);
  assert.deepEqual(shadow.ivs, perfectIvs());
  assert.equal(ivQuality(shadow.ivs).percentage, 100);
  const common = createPokemon(25, { ivs: rollIvs(random) });
  assert.equal(common.shadow, undefined);
});

test('o Shadow vale mais que o brilhante no destaque e aparece nos avisos', () => {
  const ivs = perfectIvs();
  assert.equal(gradeOf({ shiny: true, shadow: true, ivs }), 'shadow');
  assert.equal(gradeOf({ shiny: true, ivs }), 'shiny');
  assert.equal(gradeOf({ shiny: false, shadow: true, ivs }), 'shadow');
  assert.equal(gradeBadge({ shiny: false, shadow: true, ivs }), '◆ ★★★★');
  assert.equal(specialMessage('Pikachu', { shiny: false, shadow: true, ivs }), '◆ Pikachu Shadow apareceu no mapa!');
  assert.equal(specialSummary({ shiny: true, shadow: true, ivs }), '◆ Shadow brilhante · ★★★★ IVs perfeitos');
});

test('o save guarda e relê o Shadow; Pokémon antigos continuam comuns', () => {
  const collection = newCollection(1);
  const shadow = createPokemon(150, { shadow: true });
  const saved = JSON.parse(JSON.stringify({ ...collection, team: [...collection.team, shadow] }));
  const loaded = readCollection(saved, 1);
  assert.equal(loaded.team[1]?.shadow, true);
  assert.deepEqual(loaded.team[1]?.ivs, perfectIvs());
  assert.equal(loaded.team[0]?.shadow, undefined);
  const legacy = readCollection({ ...saved, team: [{ uid: 'x', species: 4, nickname: null, level: 9, shiny: false, favorite: false }], boxes: saved.boxes }, 1);
  assert.equal(legacy.team[0]?.shadow, undefined);
});
