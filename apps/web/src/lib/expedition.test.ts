import assert from 'node:assert/strict';
import test from 'node:test';
import {
  autoPick, cancelExpedition, checkGroup, collectExpedition, destinations, expeditionOf, getDestination, lootPercent,
  receiveWaiting, regionBonus, rewardSpecies, rollLoot, startExpedition,
} from './expedition';
import { buyResearch } from './research';
import { getTreasure } from './treasures';
import { guardExpedition } from './expedition-lock';
import { readExpedition } from './expedition-save';
import { sellPokemon } from './market';
import { sendToPc, withdraw, removePokemon, loseDefeated, boxPokemon, addBox } from './pokemon-collection';
import { onCollection, type GameState } from './game-state';
import { towerCandidates } from './tower';
import { ivStars } from './ivs';
import { getWildSpecies } from '@pokesim-evolution/data/wild-species';
import { apply, newGame, withBoxed } from './test-game';

const minutes = (value: number) => value * 60_000;
const seeded = (value: number) => () => value;
const sent = () => {
  const { game, uids } = withBoxed(newGame(8), [1, 4, 7], 30);
  return { game: apply(game, startExpedition('vale', false, uids, 0, seeded(0.99))), uids };
};
const collect = (game: GameState, now: number) => {
  const result = collectExpedition(game, now);
  if (typeof result === 'string') throw new Error(result);
  return result;
};

test('resultado do saque: de 25% a 200%, proporcional ao poder', () => {
  assert.deepEqual([0, 100, 200, 300, 400, 4000].map((power) => lootPercent(power, 200)), [25, 50, 100, 150, 200, 200]);
});

test('nível mínimo, tipo exigido, tamanho do grupo e só Pokémon do PC', () => {
  const { game, uids } = withBoxed(newGame(8), [1, 1, 2], 30);
  assert.equal(checkGroup(game, getDestination('mata')!, false, uids).problem, null);
  assert.match(checkGroup(game, getDestination('mata')!, false, uids.slice(1)).problem!, /tipo exigido \(2 de 3\)/);
  assert.match(checkGroup(game, getDestination('caverna')!, false, uids).problem!, /Fogo|tipo exigido/);
  assert.match(checkGroup(game, getDestination('ilha')!, false, uids).problem!, /nível 40/);
  assert.match(checkGroup(game, getDestination('vale')!, false, [game.collection.team[0]!.uid]).problem!, /PC/);
  const many = withBoxed(newGame(8), Array(9).fill(1), 30);
  assert.match(checkGroup(many.game, getDestination('vale')!, false, many.uids).problem!, /até 5/);
  assert.match(startExpedition('mata', false, uids)(newGame(1)) as string, /não liberado/);
  assert.match(startExpedition('vale', true, uids)(game) as string, /campeão de Kanto/);
});

test('escolha automática cumpre o tipo e completa com os mais fortes', () => {
  const { game } = withBoxed(newGame(8), [150, 150, 150, 150, 150, 150, 1, 1, 1], 60);
  const picked = autoPick(game, getDestination('mata')!, false);
  assert.equal(picked.length, 8);
  assert.equal(checkGroup(game, getDestination('mata')!, false, picked).problem, null);
});

test('o tempo conta pelo relógio e o saque é sorteado na partida', () => {
  const { game } = sent();
  const active = expeditionOf(game.progress).active!;
  assert.equal(active.endsAt, minutes(10));
  assert.match(collectExpedition(game, minutes(9)) as string, /não voltou/);
  const reloaded = { ...game, progress: { ...game.progress, expedition: readExpedition(JSON.parse(JSON.stringify(game.progress.expedition))) } };
  assert.deepEqual(reloaded.progress.expedition!.active, active);
  const { state, report } = collect(reloaded, minutes(60 * 24));
  assert.equal(state.progress.money, game.progress.money + active.loot.money);
  assert.equal(report.money, active.loot.money);
  assert.equal(expeditionOf(state.progress).active, undefined);
  assert.equal(expeditionOf(state.progress).last!.destination, 'vale');
});

test('cancelar não dá recompensa', () => {
  const { game } = sent();
  const back = apply(game, cancelExpedition);
  assert.equal(back.progress.money, game.progress.money);
  assert.equal(expeditionOf(back.progress).active, undefined);
});

test('item que não cabe na mochila vira dinheiro', () => {
  const { game } = sent();
  const loot = expeditionOf(game.progress).active!.loot;
  const balls = loot.items.find(([item]) => item === 'poke-ball')![1];
  const full = { ...game, progress: { ...game.progress, bag: { ...game.progress.bag, 'poke-ball': 99 } } };
  const { state, report } = collect(full, minutes(10));
  assert.equal(state.progress.bag['poke-ball'], 99);
  assert.deepEqual(report.sold, [{ item: 'poke-ball', quantity: balls, money: balls * 150 }]);
  assert.equal(state.progress.money, game.progress.money + loot.money + balls * 150);
});

test('quem está em expedição não é vendido, movido, evoluído nem usado na Torre', () => {
  const { game, uids } = sent();
  const guarded = (next: GameState | string) => typeof next === 'string' ? next : guardExpedition(game, next);
  assert.match(guarded(sellPokemon([uids[0]!])(game)) as string, /expedição/);
  assert.match(guarded(onCollection((c) => withdraw(sendToPc(c, c.team[5]!.uid) as typeof c, uids[0]!))(game)) as string, /expedição/);
  assert.match(guarded(onCollection((c) => { const r = removePokemon(c, [uids[1]!]); return typeof r === 'string' ? r : r.collection; })(game)) as string, /expedição/);
  assert.ok(!towerCandidates(game).some((pokemon) => uids.includes(pokemon.uid)));
  assert.equal(typeof guarded(onCollection(addBox)(game)), 'object');
});

test('morte permanente: a expedição só é desfalcada se não sobrar mais ninguém', () => {
  const { game, uids } = sent();
  const team = game.collection.team.map((pokemon) => pokemon.uid);
  const away = new Set(uids);
  const onlyAway = loseDefeated(game.collection, team, away);
  assert.equal(onlyAway.team.length, 1);
  assert.ok(uids.includes(onlyAway.team[0]!.uid));
  const result = guardExpedition(game, { ...game, collection: onlyAway }) as GameState;
  assert.equal(result.progress.expedition!.active!.members.length, 2);
  const spare = withBoxed(game, [25], 5, 'livre');
  assert.equal(loseDefeated(spare.game.collection, team, away).team[0]!.uid, 'livre-0');
});

test('progresso por região', () => {
  const fresh = newGame(8);
  assert.deepEqual([regionBonus(fresh.progress).maxRegion, regionBonus(fresh.progress).catches], [1, 1]);
  assert.ok(rewardSpecies(fresh.progress, getDestination('ninho')!).every((entry) => entry.region === 1 && entry.pre.length === 0 && entry.types.includes('dragon')));
  const post = { ...fresh.progress, cycle: 1 };
  assert.deepEqual([regionBonus(post).maxRegion, regionBonus(post).multiplier, regionBonus(post).legends], [9, 2, true]);
  assert.ok(rewardSpecies(post, getDestination('ninho')!, true).length > 0);
});

test('Pokémon, brilhantes e Shadows só onde estão liberados', () => {
  const progress = { ...newGame(8).progress, cycle: 1 };
  for (const destination of destinations) {
    // Sorteio sempre baixo: tudo o que for possível acontece.
    const loot = rollLoot(progress, destination, false, 200, seeded(0));
    assert.equal(loot.pokemon.length, destination.doubleCatch ? 6 : 3, destination.id);
    assert.ok(loot.pokemon.every((pokemon) => pokemon.shiny === !!destination.shiny && !!pokemon.shadow === !!destination.shadow), destination.id);
    assert.ok(loot.pokemon.every((pokemon) => ivStars(pokemon.ivs) >= (pokemon.shadow ? 4 : 2)));
    assert.ok(loot.pokemon.every((pokemon) => pokemon.level >= 50 && pokemon.level <= 70));
  }
  assert.equal(rollLoot(progress, getDestination('vale')!, false, 200, seeded(0.999)).pokemon.length, 0);
});

test('modo difícil troca os prêmios comuns pelo principal em dobro', () => {
  const progress = newGame(8).progress;
  const hard = rollLoot(progress, getDestination('vale')!, true, 100, seeded(0.999));
  const supplies = (items: [string, number][]) => items.filter(([item]) => !getTreasure(item));
  assert.deepEqual(supplies(hard.items), [['poke-ball', 10]]);
  assert.deepEqual(supplies(rollLoot(progress, getDestination('vale')!, false, 100, seeded(0.999)).items), [['poke-ball', 5], ['great-ball', 2]]);
});

test('Pokémon da recompensa contam na Pokédex, não nas missões, e esperam se não houver vaga', () => {
  const { game, uids } = withBoxed(newGame(8), [1, 4, 7], 30);
  const started = apply(game, startExpedition('vale', false, uids, 0, seeded(0)));
  const { state, report } = collect(started, minutes(10));
  assert.equal(report.pokemon.length, 1);
  assert.ok(state.progress.caughtSpecies.includes(report.pokemon[0]!.species));
  assert.equal(state.progress.missions, started.progress.missions);
  assert.ok(getWildSpecies(report.pokemon[0]!.species));
  const waiting = { ...state, progress: { ...state.progress, expedition: { ...expeditionOf(state.progress), waiting: report.pokemon.map((p) => ({ ...p, uid: 'esperando' })) } } };
  assert.equal(expeditionOf(apply(waiting, receiveWaiting).progress).waiting.length, 0);
});

test('Treino de campo divide a XP e respeita o nível máximo', () => {
  const base = withBoxed(newGame(8), [1, 4], 30);
  const rich = { ...base.game, progress: { ...base.game.progress, money: 1_000_000 } };
  const trained = apply(rich, buyResearch('training'));
  assert.equal(trained.progress.money, 970_000);
  const started = apply(trained, startExpedition('vale', false, base.uids, 0, seeded(0.999)));
  assert.equal(expeditionOf(started.progress).active!.loot.xp, 5000);
  const { state, report } = collect(started, minutes(10));
  assert.equal(report.xp, 5000);
  const exp = (game: GameState) => boxPokemon(game.collection).find(({ pokemon }) => pokemon.uid === base.uids[0])!.pokemon.exp;
  assert.ok(exp(state)! > (exp(started) ?? 0));
});

test('save estragado das expedições é descartado com segurança', () => {
  assert.equal(readExpedition('x'), undefined);
  assert.deepEqual(readExpedition({ research: { mastery: 99 }, active: { destination: 'nada' }, waiting: [1] }), { waiting: [] });
});
