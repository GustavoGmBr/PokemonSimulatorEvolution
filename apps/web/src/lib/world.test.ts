import assert from 'node:assert/strict';
import test from 'node:test';
import { newGame } from './test-game';
import { arrivalSpot, canStand } from './wild-world';
import { gatesOf, oppositeSide } from './zones';
import { adoptBoard, enterZone, readWorld, renewZone, teleportTo, worldOf } from './world';
import { isCleared, rollBoard, standingOf, wildPopulation, type WildBoard } from './wild';

function opened(map: 'campina' | 'floresta' = 'campina') {
  const game = newGame(0);
  const standing = standingOf(game.progress);
  const population = wildPopulation(game.progress);
  const board = rollBoard(map, 2, standing.cap, null, standing, population);
  return { ...adoptBoard({ ...game, wild: null }, board), population };
}

test('atravessar um portão guarda a zona atual e abre a vizinha; voltar traz a zona como foi deixada', () => {
  const start = opened('campina');
  const first = start.wild!;
  const seeded: WildBoard = { ...first, pending: first.pending - 2, encounters: [{ id: 'x1', species: 16, level: 5, shiny: false, ivs: { hp: 1, atk: 1, def: 1, spa: 1, spd: 1, spe: 1 } }] };
  const state = { ...start, wild: seeded };

  const there = enterZone(state, 'floresta');
  assert.ok(typeof there !== 'string');
  assert.equal(there.wild!.map, 'floresta');
  assert.equal(worldOf(there.progress).zones.campina?.id, seeded.id, 'a Campina ficou guardada');
  assert.deepEqual([...worldOf(there.progress).visited].sort(), ['campina', 'floresta']);

  const back = enterZone(there, 'campina');
  assert.ok(typeof back !== 'string');
  assert.equal(back.wild!.id, seeded.id, 'a zona volta como foi deixada');
  assert.equal(back.wild!.encounters.length, 1);
  assert.equal(worldOf(back.progress).zones.floresta?.map, 'floresta');
  assert.equal(worldOf(back.progress).zones.campina, undefined, 'a zona atual não fica guardada');
});

test('zona esvaziada é renovada ao voltar, e renovar troca moradores mantendo bioma e níveis', () => {
  const start = opened('campina');
  const emptied = { ...start, wild: { ...start.wild!, pending: 0, encounters: [] } };
  assert.ok(isCleared(emptied.wild!, start.population));
  const away = enterZone(emptied, 'floresta') as typeof emptied;
  const back = enterZone(away, 'campina') as typeof emptied;
  assert.notEqual(back.wild!.id, emptied.wild!.id, 'a Campina esvaziada ganhou um mapa novo');
  assert.equal(back.wild!.pending, start.population.total);

  const renewed = renewZone(back) as typeof emptied;
  assert.equal(renewed.wild!.map, 'campina');
  assert.notEqual(renewed.wild!.id, back.wild!.id);
  assert.equal(renewed.wild!.minLevel, back.wild!.minLevel);
});

test('o mundo salvo é lido de volta e dados estragados são descartados', () => {
  const start = opened('campina');
  const away = enterZone(start, 'floresta') as typeof start;
  const copy = readWorld(JSON.parse(JSON.stringify(worldOf(away.progress))));
  assert.equal(copy?.zones.campina?.id, start.wild!.id);
  assert.deepEqual(copy?.visited.sort(), ['campina', 'floresta']);
  assert.equal(readWorld({ visited: ['nada'], zones: { campina: { id: 1 }, floresta: { id: 'a', map: 'campina' } } }), undefined);
  assert.equal(readWorld(null), undefined);
});

test('ao chegar por um portão o jogador reaparece em chão firme diante do portão oposto', () => {
  for (const gate of gatesOf('campina')) {
    const spot = arrivalSpot('campina', gate.side);
    assert.ok(canStand('campina', spot.x, spot.y), gate.side);
    assert.ok(Math.hypot(spot.x - (gate.x + gate.w / 2), spot.y - (gate.y + gate.h / 2)) < 8, `perto do portão ${gate.side}`);
    assert.equal(oppositeSide[oppositeSide[gate.side]], gate.side);
  }
});

test('o teleporte só leva a zonas já visitadas e guarda a zona atual', () => {
  const start = opened('campina');
  assert.equal(teleportTo(start, 'litoral'), 'Você ainda não visitou esta zona.');
  const away = enterZone(start, 'floresta');
  assert.ok(typeof away !== 'string');
  const jumped = teleportTo(away, 'campina');
  assert.ok(typeof jumped !== 'string');
  assert.equal(jumped.wild!.id, start.wild!.id);
  assert.equal(worldOf(jumped.progress).zones.floresta?.map, 'floresta');
  assert.equal(teleportTo(jumped, 'campina'), jumped);
  assert.equal(teleportTo({ ...jumped, wild: null }, 'floresta'), 'Nenhum mapa aberto.');
});
