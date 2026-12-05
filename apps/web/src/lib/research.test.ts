import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buyResearch, challengeDone, maxLevelOf, nextLevel, raiseIvs, readResearch, researches, rollDrops, dropChances, dropPool,
  researchMoneyMultiplier, researchXpMultiplier,
} from './research';
import { createSave, loadSaves, restartJourney } from './journey-saves';
import { extraRollsOf, searchMap, spawnNext, standingOf, shinyOdds, shinyChance } from './wild';
import { wildPopulation } from './wild';
import { settleBattle, startWildBattle } from './battle/session';
import { itemName } from './training';
import { perfectIvs, seededRandom, statKeys } from './ivs';
import type { GameState } from './game-state';
import { rollLoot, startExpedition } from './expedition';
import { destinations } from './expedition-save';
import { getTreasure, sellAllTreasures, sellTreasure, treasures } from './treasures';
import { itemLimit } from './shop';
import { apply, newGame, withBoxed } from './test-game';

const rich = (game: GameState, extra: Partial<GameState['progress']> = {}): GameState => ({ ...game, progress: { ...game.progress, money: 100_000_000, ...extra } });

test('os níveis liberados só pedem dinheiro; os extras pedem o desafio', () => {
  let game = rich(newGame(0));
  assert.equal(buyResearch('xp')(newGame(0)) , 'Dinheiro insuficiente.');
  for (let level = 0; level < 5; level += 1) game = apply(game, buyResearch('xp'));
  assert.match(buyResearch('xp')(game) as string, /Nível travado\. Vença 50 batalhas/);
  game = { ...game, progress: { ...game.progress, stats: { ...game.progress.stats, wins: 50 } } };
  game = apply(game, buyResearch('xp'));
  assert.equal(game.progress.research?.xp, 6);
  assert.equal(researchXpMultiplier(game.progress), 1.3);
});

test('com tudo cumprido, toda pesquisa chega ao último nível', () => {
  const base = rich(newGame(8), { cycle: 1, caughtSpecies: Array.from({ length: 600 }, (_, i) => i + 1) });
  let game: GameState = { ...base, progress: { ...base.progress,
    stats: { wins: 9999, losses: 0, captures: 9999, shinies: 99, trainersDefeated: 9999, tournamentTitles: 99 },
    tower: { points: 0, total: 0, record: 99 }, missions: { lifetime: { counts: { defeat: 9999, boss: 99, horde: 99 }, claimed: {} } } } };
  for (const research of researches) {
    while (nextLevel(research, game.progress.research?.[research.id] ?? 0)) game = apply(game, buyResearch(research.id));
    assert.equal(game.progress.research![research.id], maxLevelOf(research));
    assert.equal(buyResearch(research.id)(game), 'Pesquisa completa.');
    for (const [, challenge] of research.extra) assert.ok(challengeDone(game.progress, challenge));
    for (let level = 0; level <= maxLevelOf(research); level += 1) assert.ok(research.bonus(level));
  }
  assert.equal(researchMoneyMultiplier(game.progress), 1.5);
});

test('as pesquisas antigas das Expedições continuam valendo e passam para o Novo Jogo+', () => {
  assert.deepEqual(readResearch(undefined, { mastery: 2, treasure: 0, training: 99 }), { mastery: 2, training: 5 });
  assert.equal(readResearch('x'), undefined);
  const save = createSave({ trainer: 'Teste', starter: 'Bulbasaur', trainerSprite: 'x', gender: 'male' } as never);
  const sprite = 'player_ace_trainer_female';
  const raw = JSON.stringify({ version: 1, saves: [{ ...save, trainerSprite: sprite, progress: { ...save.progress, expedition: { research: { mastery: 3, treasure: 1, training: 0 }, waiting: [] } } }] });
  const loaded = loadSaves({ getItem: () => raw })[0]!;
  assert.deepEqual(loaded.progress.research, { mastery: 3, treasure: 1 });
  assert.deepEqual(restartJourney(loaded, 'Bulbasaur').progress.research, { mastery: 3, treasure: 1 });
});

test('Genética sobe o menor IV sem passar de 31', () => {
  assert.deepEqual(raiseIvs(perfectIvs(), 10), perfectIvs());
  const zero = Object.fromEntries(statKeys.map((key) => [key, 0])) as ReturnType<typeof perfectIvs>;
  assert.deepEqual(Object.values(raiseIvs(zero, 10)), [10, 10, 10, 10, 10, 10]);
  assert.deepEqual(raiseIvs(zero, 0), zero);
});

test('brilhante, Shadow e IVs valem nos selvagens', () => {
  const game = rich(newGame(8), { research: { shiny: 10, genetics: 10 } });
  assert.equal(shinyOdds(false, false, 1, extraRollsOf(game.progress).research!.shiny).base, shinyChance * 2);
  const standing = standingOf(game.progress);
  const population = wildPopulation(game.progress, 1);
  let board = searchMap({ region: 1, minLevel: 5, maxLevel: 5, map: null }, standing, population, seededRandom('mapa'));
  assert.ok(typeof board !== 'string');
  const next = spawnNext(board, standing, population, undefined, seededRandom('s'), null, extraRollsOf(game.progress))!;
  assert.ok(Object.values(next.encounters[0]!.ivs).every((iv) => iv >= 10));
  // Um sorteio logo abaixo do dobro da chance só dá brilhante com a pesquisa.
  const roll = () => shinyChance * 1.5;
  board = searchMap({ region: 1, minLevel: 5, maxLevel: 5, map: null }, standing, population, seededRandom('mapa')) as typeof next;
  assert.equal(spawnNext(board, standing, population, undefined, roll, null, extraRollsOf(game.progress))!.encounters[0]!.shiny, true);
  assert.equal(spawnNext(board, standing, population, undefined, roll)!.encounters[0]!.shiny, false);
});

test('selvagens deixam suprimentos e tesouros sem pesquisa; o Coletor aumenta chance, quantidade e qualidade', () => {
  for (const [item] of dropPool.flat()) assert.notEqual(itemName(item), item.replaceAll('-', ' '), item);
  assert.deepEqual(rollDrops(0, 100, () => 0.99), []);
  const sample = (level: number, wild: number) => {
    const random = seededRandom(`itens${level}:${wild}`);
    return Array.from({ length: 40000 }, () => rollDrops(level, wild, random)).flat();
  };
  const none = sample(0, 100), full = sample(10, 100);
  // 5% de suprimento + 8% de tesouro sem pesquisa: cerca de 5.200 itens em 40.000 selvagens.
  assert.ok(none.length > 4700 && none.length < 5700);
  assert.deepEqual(dropChances(0), { supply: 0.05, treasure: 0.08 });
  assert.ok(full.length > none.length * 3);
  assert.ok(none.every(([, quantity]) => quantity === 1) && full.every(([, quantity]) => quantity === 2));
  const tier = (drops: [string, number][]) => Math.max(...drops.map(([item]) => getTreasure(item)?.tier ?? 0));
  assert.equal(tier(none), 1);
  assert.equal(tier(full), 5);
  assert.equal(tier(sample(10, 20)), 2);
  assert.deepEqual([...new Set(none.map(([item]) => item).filter((item) => !getTreasure(item)))].sort(), ['exp-candy-p', 'poke-ball', 'potion']);
});

test('tesouros: os 20 itens, venda por unidade e de uma vez', () => {
  assert.equal(treasures.length, 20);
  for (const treasure of treasures) assert.equal(itemName(treasure.name), treasure.displayName);
  const game = { ...newGame(0), progress: { ...newGame(0).progress, money: 0, bag: { nugget: 3, pearl: 150, potion: 2 } } };
  const one = apply(game, sellTreasure('nugget', 1));
  assert.equal(one.progress.money, 5000);
  assert.equal(one.progress.bag.nugget, 2);
  const all = apply(one, sellAllTreasures());
  assert.equal(all.progress.money, 5000 + 10000 + 150000);
  assert.deepEqual(all.progress.bag, { potion: 2 });
  assert.equal(typeof sellTreasure('potion', 1)(all), 'string');
  assert.equal(typeof sellAllTreasures()(all), 'string');
  assert.equal(itemLimit('pearl'), 999);
});

test('todo destino de expedição traz tesouros dos seus níveis', () => {
  const game = newGame(8);
  for (const destination of destinations) {
    const loot = rollLoot(game.progress, destination, false, 100, seededRandom(destination.id));
    const found = loot.items.filter(([item]) => getTreasure(item));
    assert.ok(found.reduce((sum, [, quantity]) => sum + quantity, 0) >= destination.treasure.count, destination.id);
    for (const [item] of found) assert.ok(getTreasure(item)!.tier >= destination.treasure.from && getTreasure(item)!.tier <= destination.treasure.to);
  }
});

test('o selvagem derrotado deixa itens e mais dinheiro; o resumo e o save conferem', () => {
  const game = rich(newGame(8), { research: { money: 10 }, bag: {} });
  const outcomes = Array.from({ length: 60 }, (_, index) => {
    const encounter = { id: `e${index}`, species: 19, level: 20, shiny: false, ivs: perfectIvs() };
    const { state } = startWildBattle(game.collection.team, encounter, null);
    const ended = { ...state, phase: 'ended' as const, result: 'win' as const };
    const first = settleBattle(game, ended, {}, encounter.id, null);
    const second = settleBattle(game, ended, {}, encounter.id, null);
    assert.deepEqual(first.outcome.drops, second.outcome.drops);
    for (const [item, quantity] of first.outcome.drops) assert.equal(first.state.progress.bag[item], quantity);
    const plain = settleBattle({ ...game, progress: { ...game.progress, research: undefined } }, ended, {}, encounter.id, null);
    assert.equal(first.outcome.money, Math.floor(plain.outcome.money * 1.5));
    return first.outcome.drops.length;
  });
  assert.ok(outcomes.some((count) => count > 0));
  assert.ok(outcomes.some((count) => count === 0));
});

test('Rotas rápidas encurta a expedição sem mexer no saque', () => {
  const { game, uids } = withBoxed(rich(newGame(8)), [1, 4, 7], 30);
  const fast = { ...game, progress: { ...game.progress, research: { speed: 8, training: 1 } } };
  const slow = { ...game, progress: { ...game.progress, research: { training: 1 } } };
  const quick = apply(fast, startExpedition('vale', false, uids, 0, () => 0.99)).progress.expedition!.active!;
  const normal = apply(slow, startExpedition('vale', false, uids, 0, () => 0.99)).progress.expedition!.active!;
  assert.equal(normal.endsAt, 600_000);
  assert.equal(quick.endsAt, 360_000);
  assert.deepEqual({ ...quick.loot, pokemon: [] }, { ...normal.loot, pokemon: [] });
});
