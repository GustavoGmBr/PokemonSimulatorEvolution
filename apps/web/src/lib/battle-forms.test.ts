import { test } from 'node:test';
import assert from 'node:assert/strict';
import data from '@pokesim-evolution/data/training';
import { isBattleFormName } from './battle-form-names';
import { readPokemon, type OwnedPokemon } from './pokemon-collection';
import type { GameState } from './game-state';
import { battleFormsOf, formChoices, usePokemonItem } from './training';
import { act, autoRequest, normalForms, settleBattle, startOpponentBattle, teamCombatants } from './battle/session';
import { availableForms } from './battle/transform';
import { apply, newGame } from './test-game';

const forms = Object.values(data.forms as Record<string, { name: string; kind: string }[]>).flat();
const trainer = { name: 'Ana', title: 'Treinadora', skill: 1 as const, lastSwitch: -3, bag: [] };
const rival = (species: number, level: number) => ({ id: `t:${species}`, species, level, shiny: false, ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 } });

function gameWith(species: number, level: number, extra: Partial<OwnedPokemon> = {}): GameState {
  const game = newGame(8);
  const pokemon = { ...game.collection.team[0]!, uid: 'a', species, level, exp: undefined, moves: ['tackle'], ...extra };
  return { ...game, collection: { ...game.collection, team: [pokemon] } };
}

test('o nome identifica as formas de batalha; as fusões continuam permanentes', () => {
  for (const form of forms) assert.equal(isBattleFormName(form.name), form.kind !== 'fusion', form.name);
});

test('saves antigos: Mega e G-Max viram formas liberadas', () => {
  const base = { uid: 'x', species: 6, level: 70 };
  const mega = readPokemon({ ...base, form: 'charizard-mega-x' })!;
  assert.equal(mega.form, undefined);
  assert.deepEqual(mega.unlocked, ['charizard-mega-x']);
  assert.equal(readPokemon({ ...base, form: 'charizard-gmax', hp: 150 })!.hp, 100);
  assert.equal(readPokemon({ uid: 'n', species: 800, level: 70, form: 'necrozma-ultra' })!.form, 'necrozma-ultra');
  assert.deepEqual(readPokemon(mega)!.unlocked, ['charizard-mega-x']);
});

test('a pedra libera a forma sem mudar o Pokémon, e dá para liberar as outras', () => {
  let game = gameWith(6, 70);
  game = { ...game, progress: { ...game.progress, bag: { 'charizardite-x': 1, 'gmax-stone': 1 } } };
  for (const name of ['charizard-mega-x', 'charizard-gmax']) {
    const choice = formChoices(game, game.collection.team[0]!).find((entry) => entry.form === name)!;
    game = apply(game, usePokemonItem('a', { ...choice }));
  }
  const pokemon = game.collection.team[0]!;
  assert.equal(pokemon.form, undefined);
  assert.deepEqual(battleFormsOf(pokemon).map((form) => form.name).sort(), ['charizard-gmax', 'charizard-mega-x']);
  assert.deepEqual(game.progress.bag, {});
  assert.ok(!formChoices(game, pokemon).some((entry) => entry.form === 'charizard-gmax'));
});

test('na batalha: escolhe a forma, transforma uma vez sem gastar o turno e volta ao normal no save', () => {
  const game = gameWith(6, 70, { unlocked: ['charizard-mega-x', 'charizard-gmax'] });
  const { state } = startOpponentBattle(game.collection.team, [rival(19, 5)], trainer);
  const me = state.player.team[0]!;
  assert.equal(availableForms(me).length, 2);
  const mega = act(state, {}, { kind: 'transform', form: 'charizard-mega-x' });
  const after = mega.state.player.team[0]!;
  assert.equal(mega.state.turn, 0);
  assert.equal(after.form, 'charizard-mega-x');
  assert.deepEqual(after.types, ['fire', 'dragon']);
  assert.ok(after.stats.atk > me.stats.atk);
  assert.equal(availableForms(after).length, 0);
  assert.throws(() => act(mega.state, {}, { kind: 'transform', form: 'charizard-gmax' }));
  const back = normalForms(mega.state).player.team[0]!;
  assert.equal(back.form, undefined);
  assert.deepEqual(back.stats, me.stats);
  const saved = settleBattle(game, { ...mega.state, phase: 'ended', result: 'win' }, {}, null, null).state.collection.team[0]!;
  assert.equal(saved.form, undefined);
  assert.equal(saved.unlocked?.length, 2);
});

test('G-Max dá 50% de HP e acaba ao sair de campo', () => {
  const game = gameWith(6, 70, { unlocked: ['charizard-gmax'] });
  const extra = { ...game.collection.team[0]!, uid: 'b', unlocked: undefined };
  const { state } = startOpponentBattle([...game.collection.team, extra], [rival(19, 5)], trainer);
  const normal = state.player.team[0]!.stats.hp;
  const big = act(state, {}, { kind: 'transform', form: 'charizard-gmax' }).state;
  assert.equal(big.player.team[0]!.stats.hp, Math.floor(normal * 1.5));
  assert.equal(big.player.team[0]!.hp, big.player.team[0]!.stats.hp);
  const out = act(big, {}, { kind: 'switch', to: 1 }).state.player.team[0]!;
  assert.equal(out.form, undefined);
  assert.equal(out.stats.hp, normal);
  assert.equal(availableForms(out).length, 0);
});

test('treinadores transformam a partir do nível 50; selvagens e níveis baixos não', () => {
  const game = gameWith(6, 70);
  const strong = startOpponentBattle(game.collection.team, [rival(6, 50), rival(94, 60)], trainer);
  assert.ok(strong.state.foe.team[0]!.form);
  assert.ok(strong.events.some((event) => event.k === 'form'));
  assert.equal(strong.state.foe.team[1]!.form, undefined);
  const weak = startOpponentBattle(game.collection.team, [rival(6, 49)], trainer);
  assert.equal(weak.state.foe.team[0]!.form, undefined);
  assert.ok(!weak.events.some((event) => event.k === 'form'));
});

test('a auto-batalha transforma antes de atacar', () => {
  const game = gameWith(6, 70, { unlocked: ['charizard-gmax', 'charizard-mega-y'] });
  const { state } = startOpponentBattle(game.collection.team, [rival(19, 5)], trainer);
  assert.deepEqual(autoRequest(state), { kind: 'transform', form: 'charizard-mega-y' });
});

test('quem não liberou nada não ganha botão', () => {
  assert.equal(availableForms(teamCombatants(gameWith(6, 70).collection.team)[0]!).length, 0);
});
