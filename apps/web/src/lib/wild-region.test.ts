import assert from 'node:assert/strict';
import test from 'node:test';
import challenges from '@pokesim-evolution/data/challenges';
import { getWildSpecies, wildSpecies } from '@pokesim-evolution/data/wild-species';
import { getWildMap } from '@pokesim-evolution/data/wild-maps';
import { seededRandom } from './ivs';
import { newGame } from './test-game';
import {
  allRegions, defaultSettings, newSpeciesWeight, readWild, regionBadges, regionLevelCap, residentsRange, rollResidents, searchMap, spawnNext,
  speciesPool, standingOf, wildCap, wildPopulation,
} from './wild';

const [kanto, johto] = challenges.regions.map((region) => region.circuits[0]!);
const kantoAll = [...kanto!.gyms, ...kanto!.elite, kanto!.champion].map(({ slug }) => slug);

function progressWith(extra: string[], withKanto = true) {
  const base = newGame(8).progress;
  return { ...base, challenges: { ...base.challenges, defeated: [...(withKanto ? kantoAll : []), ...extra] } };
}

test('o limite de nível de cada região recomeça e sobe com o avanço nela', () => {
  const start = progressWith([]);
  assert.equal(regionLevelCap(start, 1), 100);
  assert.equal(regionLevelCap(start, 2), 10);
  assert.equal(regionBadges(start, 2), 0);
  assert.equal(regionLevelCap(progressWith([johto!.gyms[0]!.slug]), 2), 16);
  const gyms = johto!.gyms.map(({ slug }) => slug);
  assert.equal(regionLevelCap(progressWith(gyms), 2), 58);
  assert.equal(regionLevelCap(progressWith([...gyms, johto!.elite[0]!.slug]), 2), 65);
  assert.equal(regionLevelCap(progressWith([...gyms, johto!.champion.slug]), 2), 100);
  assert.equal(regionLevelCap({ ...start, cycle: 1 }, 2), 100);
});

test('o mapa único usa o melhor limite de nível e a melhor população já alcançados', () => {
  const none = progressWith([], false);
  assert.equal(wildCap(none), regionLevelCap(none, 1));
  assert.equal(wildCap(progressWith([])), 100);
  assert.deepEqual([wildPopulation(none).min, wildPopulation(none).total], [3, 8]);
  assert.equal(wildPopulation(progressWith([])).total, 20);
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
  for (let step = 0; step < 6; step += 1) board = spawnNext({ ...board, minLevel: 80, maxLevel: 100 }, standing, wildPopulation(progress), undefined, random)!;
  assert.ok(board.encounters.length === 6);
  assert.ok(board.encounters.every(({ species, level }) => board.residents!.includes(species) && level <= 10));
  const { residents: _residents, ...old } = board;
  const read = readWild(JSON.parse(JSON.stringify(old)));
  assert.ok(read && !read.residents);
  assert.ok(spawnNext({ ...read, encounters: [] }, standing, wildPopulation(progress), undefined, random));
  assert.deepEqual(readWild(JSON.parse(JSON.stringify(board)))?.residents, board.residents);
});
