import assert from 'node:assert/strict';
import test from 'node:test';
import challenges from '@pokesim-evolution/data/challenges';
import { getWildSpecies, wildSpecies } from '@pokesim-evolution/data/wild-species';
import { getWildMap } from '@pokesim-evolution/data/wild-maps';
import { seededRandom } from './ivs';
import { newGame } from './test-game';
import { createSave, loadSaves } from './journey-saves';
import { trainerSprites } from './trainer-sprites';
import {
  allRegions, defaultSettings, newSpeciesWeight, readWild, regionBadges, residentsRange, rollResidents, searchMap, spawnNext,
  isRare, legacyLevelCapOf, legacyPopulationOf, levelCapOf, rareRegionsOf, residentWeight, rulerCap, rulerPopulation, rulerStepOf, rulerSteps, speciesPool, standingOf, wildCap, wildPopulation,
} from './wild';

const [kanto, johto] = challenges.regions.map((region) => region.circuits[0]!);
const kantoAll = [...kanto!.gyms, ...kanto!.elite, kanto!.champion].map(({ slug }) => slug);

function progressWith(extra: string[], withKanto = true) {
  const base = newGame(8).progress;
  return { ...base, challenges: { ...base.challenges, defeated: [...(withKanto ? kantoAll : []), ...extra] } };
}

test('a régua única tem 36 passos: 4 por região, e o fim no Novo Jogo+', () => {
  const none = { ...progressWith([], false), badges: 0, ruler: { floor: 0 } };
  assert.equal(rulerSteps, 36);
  assert.equal(rulerStepOf(none), 0);
  assert.equal(rulerStepOf({ ...none, badges: 4 }), 1);
  assert.equal(rulerStepOf({ ...none, badges: 8 }), 2);
  const kantoDone = { ...none, badges: 8, challenges: { ...none.challenges, defeated: kantoAll } };
  assert.equal(rulerStepOf(kantoDone), 4);
  const johtoGyms = johto!.gyms.map(({ slug }) => slug);
  assert.equal(rulerStepOf({ ...kantoDone, challenges: { ...kantoDone.challenges, defeated: [...kantoAll, ...johtoGyms.slice(0, 4)] } }), 5);
  assert.equal(rulerStepOf({ ...kantoDone, challenges: { ...kantoDone.challenges, defeated: [...kantoAll, ...johtoGyms, johto!.elite[0]!.slug] } }), 6);
  assert.equal(rulerStepOf({ ...none, cycle: 1 }), 36);
});

test('o teto de nível sobe de 10 a 100 com a régua e nunca desce', () => {
  const caps = Array.from({ length: 37 }, (_, step) => rulerCap(step));
  assert.deepEqual([caps[0], caps[1], caps[2], caps[6], caps[12], caps[24], caps[36]], [10, 20, 30, 55, 70, 85, 100]);
  assert.ok(caps.every((cap, step) => step === 0 || cap >= caps[step - 1]!));
  const none = { ...progressWith([], false), badges: 0, ruler: { floor: 0 } };
  assert.equal(levelCapOf(none), 10);
  assert.equal(levelCapOf({ ...none, badges: 8 }), 30);
  // Quem já tinha um teto maior (save antigo) mantém, pelo piso; jogo novo não tem piso.
  assert.equal(levelCapOf({ ...none, badges: 8, ruler: { floor: 58 } }), 58);
  assert.equal(levelCapOf({ ...none, cycle: 1 }), 100);
  assert.equal(wildCap(none), levelCapOf(none));
  assert.equal(legacyLevelCapOf({ badges: 8, challenges: { defeated: kantoAll } }), 100);
});

test('a população do mapa cresce com a régua, de 4–6 e 16 a 10–12 e 36, e as pesquisas somam até 30 e 90', () => {
  assert.deepEqual(rulerPopulation(0), { min: 4, max: 6, total: 16 });
  assert.deepEqual(rulerPopulation(36), { min: 10, max: 12, total: 36 });
  for (let step = 1; step <= 36; step += 1) {
    const before = rulerPopulation(step - 1); const now = rulerPopulation(step);
    assert.ok(now.max >= before.max && now.total >= before.total && now.min <= now.max);
  }
  const none = { ...progressWith([], false), badges: 0, ruler: { floor: 0 } };
  assert.deepEqual([wildPopulation(none).min, wildPopulation(none).total], [4, 16]);
  assert.equal(wildPopulation({ ...none, cycle: 1 }).total, 36);
  // Enxame e Reforço no nível máximo (9) levam ao teto de 30 soltos e 90 no total.
  const maxed = { ...none, cycle: 1, research: { swarm: 9, brood: 9 } as never };
  assert.deepEqual([wildPopulation(maxed).max, wildPopulation(maxed).total], [30, 90]);
  // O piso de população de um save antigo (Kanto zerado: 10 soltos e 20 no total) vira o piso gravado (ruler.crowd); sem ele, vale só a régua nova, que é menor.
  const legacy = legacyPopulationOf({ cycle: 0, challenges: { defeated: kantoAll } });
  assert.deepEqual([legacy.max, legacy.total], [10, 20]);
  assert.equal(wildPopulation({ ...none, badges: 8, challenges: { ...none.challenges, defeated: kantoAll } }).total, rulerPopulation(4).total);
  assert.equal(wildPopulation({ ...none, ruler: { floor: 0, crowd: { min: 40, max: 40, total: 200 } } }).total, 200);
});

test('um save de antes da régua ganha o piso ao ser lido, e o piso gravado não muda depois', () => {
  const { progress } = createSave({ trainer: 'Teste', starter: 'Bulbasaur', trainerSprite: 'x', gender: 'male' } as never);
  assert.deepEqual(progress.ruler, { floor: 0 });
  const sprite = trainerSprites.find((entry) => entry.gender === 'male')?.id ?? 'x';
  const save = createSave({ trainer: 'Teste', starter: 'Bulbasaur', trainerSprite: sprite, gender: 'male' } as never);
  const read = (value: unknown) => loadSaves({ getItem: () => JSON.stringify({ version: 1, saves: [value] }) })[0]!.progress;
  const migrated = read({ ...save, progress: { ...save.progress, ruler: undefined, badges: 8, challenges: { ...save.progress.challenges, defeated: kantoAll } } });
  assert.equal(migrated.ruler!.floor, 100);
  assert.equal(migrated.ruler!.crowd!.total, 20);
  const again = read({ ...save, progress: { ...migrated, challenges: { ...migrated.challenges, defeated: [] } } });
  assert.deepEqual(again.ruler, migrated.ruler);
  assert.equal(levelCapOf(migrated), 100);
});

test('as evoluções entram com a régua: só primeiras formas até o passo 1, a segunda no 2 e todas no 6', () => {
  const stages = (step: number) => new Set(speciesPool('campina', step).map((id) => getWildSpecies(id)!.pre.length));
  assert.deepEqual([...stages(0)], [0]);
  assert.deepEqual([...stages(1)], [0]);
  assert.deepEqual([...stages(2)].sort(), [0, 1]);
  assert.ok(stages(6).has(2));
});

test('moradores: de 15 a 25 espécies, sem repetir, e as novas pesam mais', () => {
  const pool = Array.from({ length: 300 }, (_, index) => index + 1);
  const caught = new Set(pool.slice(0, 250));
  let fresh = 0, total = 0;
  for (let round = 0; round < 400; round += 1) {
    const residents = rollResidents(pool, caught, seededRandom(`m${round}`));
    assert.ok(residents.length >= residentsRange.min && residents.length <= residentsRange.max);
    assert.equal(new Set(residents).size, residents.length);
    fresh += residents.filter((id) => !caught.has(id)).length;
    total += residents.length;
  }
  // 50 novas de 300 (um sexto): sem peso seriam ~17% dos moradores; com peso 3, uns 38%.
  const share = fresh / total, plain = 50 / 300, weighted = (50 * newSpeciesWeight) / (50 * newSpeciesWeight + 250);
  assert.ok(share > plain * 1.8 && Math.abs(share - weighted) < 0.04, String(share));
  // Com a Pokédex completa o peso some, e uma lista curta traz todas as espécies.
  assert.equal(rollResidents([5, 6, 7], new Set(), seededRandom('x')).length, 3);
  assert.deepEqual(rollResidents(pool, new Set(pool), seededRandom('a')), rollResidents(pool, new Set(pool), seededRandom('a')));
});

test('o mapa novo traz moradores de todas as gerações, dentro do bioma, sem lendários e com estágio liberado', () => {
  const progress = newGame(0).progress;
  const standing = standingOf(progress);
  const random = seededRandom('johto');
  const generations = new Set<number>();
  for (let round = 0; round < 40; round += 1) {
    const board = searchMap(defaultSettings(100), standing, wildPopulation(progress), random);
    assert.ok(typeof board !== 'string');
    const types = getWildMap(board.map).types as readonly string[];
    const residents = board.residents!;
    assert.ok(residents.length >= residentsRange.min);
    for (const id of residents) {
      const species = getWildSpecies(id)!;
      generations.add(species.region);
      assert.ok(!species.special && species.types.some((type) => types.includes(type)));
      // Sem insígnias só aparecem as primeiras formas.
      assert.equal(species.pre.filter((pre) => getWildSpecies(pre)).length, 0);
    }
  }
  assert.ok(generations.size >= 6);
  assert.ok(speciesPool('campina', 8).length > speciesPool('campina', 0).length);
  assert.equal(allRegions.length, 9);
  assert.ok(wildSpecies.length > 1000);
});

test('só os moradores nascem, dentro do limite de nível; mapas antigos sem moradores continuam abrindo', () => {
  const progress = progressWith([]);
  const standing = { ...standingOf(progress), cap: 10 };
  const random = seededRandom('nasce');
  let board = searchMap(defaultSettings(10), standing, wildPopulation(progress), random);
  assert.ok(typeof board !== 'string');
  for (let step = 0; step < 4; step += 1) board = spawnNext({ ...board, minLevel: 80, maxLevel: 100 }, standing, wildPopulation(progress), undefined, random)!;
  assert.ok(board.encounters.length === 4);
  assert.ok(board.encounters.every(({ species, level }) => board.residents!.includes(species) && level <= 10));
  const { residents: _residents, ...old } = board;
  const read = readWild(JSON.parse(JSON.stringify(old)));
  assert.ok(read && !read.residents);
  assert.ok(spawnNext({ ...read, encounters: [] }, standing, wildPopulation(progress), undefined, random));
  assert.deepEqual(readWild(JSON.parse(JSON.stringify(board)))?.residents, board.residents);
});

test('lendários, místicos, Ultra Beasts e paradoxos só aparecem depois dos ginásios da região deles', () => {
  const none = { ...progressWith([], false), badges: 0 };
  assert.deepEqual(rareRegionsOf(none), []);
  const kantoGyms = progressWith([], false);
  kantoGyms.challenges.defeated = kanto!.gyms.map(({ slug }) => slug);
  assert.deepEqual(rareRegionsOf(kantoGyms), [1]);
  const maps = ['campina', 'floresta', 'litoral', 'vulcao', 'caverna', 'pantano', 'tecnologico', 'pico', 'santuario'] as const;
  const rares = (rare: readonly number[]) => maps.flatMap((map) => speciesPool(map, 99, rare)).map((id) => getWildSpecies(id)!).filter(isRare);
  assert.equal(rares([]).length, 0);
  const onlyKanto = rares([1]);
  assert.ok(onlyKanto.length > 0 && onlyKanto.every(({ region }) => region === 1));
  assert.ok(rares(allRegions).some(({ region }) => region === 9) && rares(allRegions).some(({ id }) => id >= 793 && id <= 799));
  // O mapa novo respeita isso com o progresso real.
  const standing = standingOf(newGame(0).progress);
  assert.deepEqual(standing.rare, []);
  for (let round = 0; round < 30; round += 1) {
    const board = searchMap(defaultSettings(100), standing, wildPopulation(newGame(0).progress), seededRandom(`raro${round}`));
    assert.ok(typeof board !== 'string' && board.residents!.every((id) => !isRare(getWildSpecies(id)!)));
  }
});

test('as primeiras formas pesam mais que as finais, e a diferença diminui com as insígnias', () => {
  const find = (stage: number) => wildSpecies.find((species) => !isRare(species) && species.pre.length === stage)!;
  const [first, second, third] = [find(0), find(1), find(2)];
  for (const step of [2, 6, 12]) assert.ok(residentWeight(first, step) > residentWeight(second, step));
  assert.ok(residentWeight(second, 6) > residentWeight(third, 6));
  assert.ok(residentWeight(second, 12) > residentWeight(second, 3) && residentWeight(third, 12) > residentWeight(third, 6));
  const rare = wildSpecies.find(isRare)!;
  assert.ok(residentWeight(rare, 8) < residentWeight(first, 8) / 5);
  // Na prática, entre os moradores sobram mais primeiras formas.
  const pool = speciesPool('campina', 8);
  const random = seededRandom('forma');
  let firsts = 0; let finals = 0;
  for (let round = 0; round < 200; round += 1) {
    for (const id of rollResidents(pool, new Set(pool), random, (entry) => residentWeight(getWildSpecies(entry)!, 8))) {
      if (getWildSpecies(id)!.pre.length === 0) firsts += 1; else finals += 1;
    }
  }
  const poolFirsts = pool.filter((id) => getWildSpecies(id)!.pre.length === 0).length;
  assert.ok(firsts / (firsts + finals) > poolFirsts / pool.length);
});
