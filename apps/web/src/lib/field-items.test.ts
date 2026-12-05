import assert from 'node:assert/strict';
import test from 'node:test';
import { teamCombatants } from './battle/session';
import { fieldItemsIn, useFieldItem } from './field-items';
import type { GameState } from './game-state';
import type { OwnedPokemon } from './pokemon-collection';
import { apply, newGame } from './test-game';

function prepare(patch: Partial<OwnedPokemon>, bag: Record<string, number>) {
  const game = newGame(8);
  const lead = { ...game.collection.team[0]!, level: 50, ...patch };
  const state: GameState = { ...game, collection: { ...game.collection, team: [lead] }, progress: { ...game.progress, bag } };
  return { state, uid: lead.uid, max: teamCombatants([lead])[0]!.stats.hp };
}

test('mapa: Poção cura parte do HP, gasta o item e recusa HP cheio', () => {
  const { state, uid, max } = prepare({ hp: 1 }, { potion: 2, 'max-potion': 1, nugget: 1 });
  const once = apply(state, useFieldItem(uid, 'potion'));
  assert.equal(once.collection.team[0]!.hp, 21);
  assert.equal(once.progress.bag.potion, 1);
  const full = apply(once, useFieldItem(uid, 'max-potion'));
  assert.equal(full.collection.team[0]!.hp, undefined);
  assert.equal(full.progress.bag['max-potion'], undefined);
  assert.equal(typeof useFieldItem(uid, 'potion')(full), 'string');
  assert.equal(typeof useFieldItem(uid, 'max-potion')(full), 'string');
  assert.equal(typeof useFieldItem(uid, 'nugget')(full), 'string');
  assert.deepEqual(fieldItemsIn(full.progress.bag), ['potion']);
  assert.ok(max > 21);
});

test('mapa: só o Reviver levanta quem desmaiou', () => {
  const { state, uid, max } = prepare({ hp: 0, status: 'poison' }, { potion: 1, antidote: 1, revive: 1, 'max-revive': 1 });
  assert.equal(typeof useFieldItem(uid, 'potion')(state), 'string');
  assert.equal(typeof useFieldItem(uid, 'antidote')(state), 'string');
  const half = apply(state, useFieldItem(uid, 'revive')).collection.team[0]!;
  assert.equal(half.hp, Math.floor(max / 2));
  assert.equal(half.status, null);
  assert.equal(apply(state, useFieldItem(uid, 'max-revive')).collection.team[0]!.hp, undefined);
});

test('mapa: itens de status e Restauração Total', () => {
  const { state, uid } = prepare({ status: 'burn' }, { antidote: 1, 'burn-heal': 1, 'full-restore': 2 });
  assert.equal(typeof useFieldItem(uid, 'antidote')(state), 'string');
  assert.equal(apply(state, useFieldItem(uid, 'burn-heal')).collection.team[0]!.status, null);
  const restored = apply(state, useFieldItem(uid, 'full-restore'));
  assert.equal(restored.collection.team[0]!.status, null);
  assert.equal(typeof useFieldItem(uid, 'full-restore')(restored), 'string');
});
