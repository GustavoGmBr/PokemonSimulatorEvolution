import assert from 'node:assert/strict';
import test from 'node:test';
import { beginFight, buyWithPoints, endRun, fightInfo, finishFight, startRun, startTowerBattle, towerFoes, towerOf } from './tower';
import { readTower } from './tower-save';
import { getWildSpecies } from '@pokesim-evolution/data/wild-species';
import { ivStars } from './ivs';
import { act, autoRequest } from './battle/session';
import type { BattleState } from './battle/engine';
import { apply, newGame, withBoxed } from './test-game';
import type { GameState } from './game-state';

const entered = () => {
  const { game, uids } = withBoxed(newGame(4), [6, 9, 3]);
  return apply(game, startRun(uids, 1234));
};
const won = (game: GameState, change: (state: BattleState) => void = () => {}) => {
  const started = apply(game, beginFight);
  const battle = startTowerBattle(towerOf(started.progress).run!).state;
  change(battle);
  return apply(started, finishFight({ ...battle, phase: 'ended', result: 'win' }));
};

test('a Torre pede 4 insígnias e 3 Pokémon de espécies diferentes', () => {
  const locked = withBoxed(newGame(3), [6, 9, 3]);
  assert.match(startRun(locked.uids)(locked.game) as string, /4 insígnias/);
  const repeated = withBoxed(newGame(4), [6, 6, 3]);
  assert.match(startRun(repeated.uids)(repeated.game) as string, /repita/);
  assert.match(startRun(repeated.uids.slice(0, 2))(repeated.game) as string, /Escolha 3/);
});

test('blocos: nível, recompensa e Chefe a cada 7 lutas', () => {
  assert.deepEqual([0, 7, 14, 21, 28, 35, 90].map((wins) => fightInfo(wins).level), [50, 60, 70, 80, 90, 100, 100]);
  assert.equal(fightInfo(6).boss, true);
  assert.equal(fightInfo(7).boss, false);
  const sum = (wins: number) => Array.from({ length: wins }, (_, index) => fightInfo(index).reward).reduce((a, b) => a + b, 0);
  assert.equal(sum(7), 12);
  assert.equal(sum(21), 57);
});

test('adversários: fixos para a corrida, sem repetição, mais fortes a cada bloco', () => {
  assert.deepEqual(towerFoes(9, 3), towerFoes(9, 3));
  for (let seed = 0; seed < 40; seed += 1) for (const wins of [0, 6, 13, 20, 24, 31, 34, 41]) {
    const foes = towerFoes(seed, wins);
    const info = fightInfo(wins);
    assert.equal(new Set(foes.map((foe) => foe.species)).size, 3);
    assert.ok(foes.every((foe) => foe.level === info.level));
    if (info.tier === 4) assert.ok(foes.every((foe) => ivStars(foe.ivs) >= 3));
    if (info.tier >= 5) assert.ok(foes.every((foe) => ivStars(foe.ivs) === 4));
    if (!info.boss) assert.ok(foes.every((foe) => !getWildSpecies(foe.species)!.special));
    else if (info.tier >= 5) assert.equal(foes.filter((foe) => getWildSpecies(foe.species)!.special).length, 2);
    else assert.ok(foes.every((foe) => !getWildSpecies(foe.species)!.special));
  }
});

test('os dois lados lutam no nível do bloco, sem XP, e a luta não tem fuga', () => {
  const run = towerOf(entered().progress).run!;
  const { state } = startTowerBattle(run);
  assert.ok([...state.player.team, ...state.foe.team].every((c) => c.level === 50));
  assert.ok(state.player.team.every((c) => c.capped));
  assert.equal(state.kind, 'trainer');
  let battle = state;
  for (let turn = 0; turn < 300 && battle.phase !== 'ended'; turn += 1) battle = act(battle, {}, autoRequest(battle)!).state;
  assert.equal(battle.phase, 'ended');
});

test('HP continua entre as lutas e a equipe é curada ao fechar o bloco', () => {
  let game = won(entered(), (battle) => { battle.player.team[0]!.hp = 7; battle.player.team[0]!.status = 'poison'; battle.player.team[1]!.hp = 0; });
  let run = towerOf(game.progress).run!;
  assert.equal(run.wins, 1);
  assert.deepEqual([run.team[0]!.hp, run.team[0]!.status, run.team[1]!.hp], [7, 'poison', 0]);
  const resumed = startTowerBattle(run).state;
  assert.equal(resumed.player.team[0]!.hp, 7);
  assert.equal(resumed.player.active, 0);
  for (let fight = 1; fight < 7; fight += 1) game = won(game);
  run = towerOf(game.progress).run!;
  assert.equal(run.wins, 7);
  assert.ok(run.team.every((member) => member.hp === undefined && !member.status));
  assert.deepEqual([towerOf(game.progress).points, towerOf(game.progress).record], [12, 7]);
  assert.equal(game.progress.stats.wins, 0);
  assert.equal(game.progress.money, 3000);
});

test('derrota ou desistência encerra a corrida e os PB ficam', () => {
  const game = apply(won(entered()), beginFight);
  const battle = startTowerBattle(towerOf(game.progress).run!).state;
  const lost = apply(game, finishFight({ ...battle, phase: 'ended', result: 'lose' }));
  assert.deepEqual(lost.progress.tower, { points: 1, total: 1, record: 1 });
  assert.deepEqual(apply(won(entered()), endRun).progress.tower, { points: 1, total: 1, record: 1 });
  assert.equal(lost.collection.team.length, 6);
});

test('a luta fica marcada no save (fechar no meio conta como derrota)', () => {
  const game = apply(entered(), beginFight);
  const saved = readTower(JSON.parse(JSON.stringify(game.progress.tower)))!;
  assert.equal(saved.run!.fighting, true);
  assert.match(beginFight(game) as string, /em andamento/);
  assert.equal(apply(game, endRun).progress.tower!.run, undefined);
});

test('loja: gasta PB e respeita o limite da mochila', () => {
  const game = newGame();
  const rich: GameState = { ...game, progress: { ...game.progress, tower: { points: 70, total: 70, record: 0 } } };
  const bought = apply(rich, buyWithPoints('master-ball', 1));
  assert.deepEqual([bought.progress.bag['master-ball'], bought.progress.tower!.points], [1, 10]);
  assert.match(buyWithPoints('shiny-stone', 1)(bought) as string, /insuficientes/);
  assert.match(buyWithPoints('exp-candy-p', 100)(rich) as string, /máximo/);
});
