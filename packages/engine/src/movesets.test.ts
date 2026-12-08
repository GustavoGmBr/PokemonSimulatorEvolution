import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { arenaMoves, autoAims, bugMoves, darkMoves, dragonMoves, electricMoves, fairyMoves, fightingMoves, fireMoves, flyingMoves, ghostMoves, grassMoves, groundMoves, iceMoves, newArena, normalMoves, psychicMoves, steelMoves, poisonMoves, rockMoves, reaches, waterMoves, STEP, stepArena, type ArenaMove } from './index.ts';

type Entry = { name: string; type: string; category: 'physical' | 'special' | 'status'; power: number; displayName: string; minHits?: number; maxHits?: number };
const catalog = new Map((JSON.parse(readFileSync(new URL('../../data/catalog/battle-moves.json', import.meta.url), 'utf8')) as Entry[])
  .map((move) => [move.name, move]));

test('todos os golpes de cada tipo já feito estão na arena, uma vez cada', () => {
  for (const [type, moves] of [['fire', fireMoves], ['water', waterMoves], ['grass', grassMoves], ['electric', electricMoves], ['ice', iceMoves], ['rock', rockMoves], ['ghost', ghostMoves], ['fairy', fairyMoves], ['ground', groundMoves], ['dragon', dragonMoves], ['flying', flyingMoves], ['poison', poisonMoves], ['bug', bugMoves], ['steel', steelMoves], ['dark', darkMoves], ['fighting', fightingMoves], ['psychic', psychicMoves], ['normal', normalMoves]] as const) {
    const expected = [...catalog.values()].filter((move) => move.type === type).map((move) => move.name).sort();
    assert.deepEqual(moves.map((move) => move.name).sort(), expected, type);
  }
});

test('todo golpe de dano tem poder', () => {
  for (const move of arenaMoves.values()) {
    const data = catalog.get(move.name)!;
    assert.ok(data, move.name);
    if (data.category !== 'status') assert.ok((move.power ?? data.power) > 0, move.name);
  }
});

const stats = { hp: 100, atk: 80, def: 80, spa: 80, spd: 80, spe: 80 };
const fighter = { level: 50, types: ['normal'], stats, radius: 0.5, baseSpeed: 80 };

function cast(move: ArenaMove, distance: number) {
  const arena = newArena({ player: fighter, target: fighter, moves: [{ ...move, data: catalog.get(move.name)! }], effectiveness: () => 1, random: () => 0.5 });
  arena.player.x = arena.target.x - distance;
  stepArena(arena, { dx: 0, dy: 0, slot: 0 }, STEP);
  for (let i = 0; i < 180; i += 1) stepArena(arena, { dx: 0, dy: 0, slot: null }, STEP);
  return arena;
}

test('cada golpe de dano acerta um alvo ao alcance; os de status não', () => {
  for (const move of arenaMoves.values()) {
    // Dream Eater precisa do alvo dormindo; tem teste próprio.
    if (move.name === 'dream-eater') continue;
    const arena = cast(move, 1.4);
    // Status não tem acerto de dano (o que tirar HP vem do efeito, com o tempo).
    const damaged = arena.events.some((event) => event.kind === 'hit');
    assert.equal(damaged, catalog.get(move.name)!.category !== 'status', move.name);
    assert.equal(arena.dash, null, move.name);
  }
});

test('cone não acerta quem está atrás e investida percorre a distância', () => {
  const flame = arenaMoves.get('flamethrower')!;
  const arena = newArena({ player: fighter, target: fighter, moves: [{ ...flame, data: catalog.get(flame.name)! }], effectiveness: () => 1 });
  arena.player.x = arena.target.x - 2;
  arena.player.facing = 1;
  stepArena(arena, { dx: 0, dy: 0, slot: 0 }, STEP);
  assert.equal(arena.target.hp, arena.target.maxHp);

  const wheel = arenaMoves.get('flame-wheel')!;
  const far = cast(wheel, 9);
  assert.ok(Math.abs(far.player.x - (far.target.x - 9) - 3.5) < 1e-6);
});

/** Solta o golpe com o alvo deslocado `aside` tiles para baixo, o jogador olhando reto para a direita. */
function castAside(name: string, distance: number, aside: number) {
  const move = arenaMoves.get(name)!;
  const arena = newArena({ player: fighter, target: fighter, moves: [{ ...move, data: catalog.get(name)! }], effectiveness: () => 1, random: () => 0.5 });
  arena.player.x = arena.target.x - distance;
  arena.target.y += aside;
  stepArena(arena, { dx: 0, dy: 0, slot: 0 }, STEP);
  for (let i = 0; i < 180; i += 1) stepArena(arena, { dx: 0, dy: 0, slot: null }, STEP);
  return arena.target.maxHp - arena.target.hp;
}

test('golpe fraco mira no inimigo; golpe forte sai para onde o jogador olha', () => {
  assert.ok(castAside('ember', 4, 2.5) > 0);
  assert.ok(castAside('water-gun', 4, -2.5) > 0);
  assert.ok(castAside('tackle', 0.9, 0.9) > 0);
  assert.ok(castAside('flame-wheel', 2, 2) > 0);
  assert.equal(castAside('fire-pledge', 4, 2.5), 0);
  assert.equal(castAside('flamethrower', 1, 3), 0);
  const aiming = [...arenaMoves.values()].filter((move) => autoAims({ ...move, data: catalog.get(move.name)! })).map((move) => move.name);
  assert.ok(aiming.includes('ember') && !aiming.includes('fire-blast') && !aiming.includes('lava-plume'));
});

test('projétil de área pega quem está ao lado do caminho', () => {
  assert.ok(castAside('fire-blast', 4, 1.6) > 0);
  assert.equal(castAside('armor-cannon', 4, 1.6), 0);
  assert.equal(castAside('fire-blast', 4, 3.5), 0);
});

test('a prévia de alcance confirma quem está dentro e quem está fora', () => {
  for (const move of arenaMoves.values()) {
    const arena = newArena({ player: fighter, target: fighter, moves: [{ ...move, data: catalog.get(move.name)! }], effectiveness: () => 1 });
    arena.player.x = arena.target.x - 1.4;
    assert.equal(reaches(arena, 0), move.shape.kind !== 'self', `${move.name} perto`);
    arena.player.x = arena.target.x - 18;
    assert.equal(reaches(arena, 0), false, `${move.name} longe`);
  }
});

test('golpes múltiplos acertam várias vezes', () => {
  const hitsOf = (name: string, roll: number) => {
    const move = arenaMoves.get(name)!;
    const arena = newArena({ player: fighter, target: fighter, moves: [{ ...move, data: catalog.get(name)! }], effectiveness: () => 1, random: () => roll });
    arena.player.x = arena.target.x - 2;
    stepArena(arena, { dx: 0, dy: 0, slot: 0 }, STEP);
    for (let i = 0; i < 180; i += 1) stepArena(arena, { dx: 0, dy: 0, slot: null }, STEP);
    assert.equal(arena.combos.length + arena.projectiles.length, 0, name);
    return arena.events.filter((event) => event.kind === 'hit').length;
  };
  assert.equal(hitsOf('water-shuriken', 0.1), 2);
  assert.equal(hitsOf('water-shuriken', 0.99), 5);
  assert.equal(hitsOf('ember', 0.5), 1);
});

test('cada giro do Triple Axel bate mais forte que o anterior', () => {
  const move = arenaMoves.get('triple-axel')!;
  const arena = newArena({ player: fighter, target: fighter, moves: [{ ...move, data: catalog.get(move.name)! }], effectiveness: () => 1, random: () => 0.5 });
  arena.player.x = arena.target.x - 1.2;
  stepArena(arena, { dx: 0, dy: 0, slot: 0 }, STEP);
  for (let i = 0; i < 60; i += 1) stepArena(arena, { dx: 0, dy: 0, slot: null }, STEP);
  const damage = arena.events.flatMap((event) => (event.kind === 'hit' ? [event.damage] : []));
  assert.ok(damage[0]! < damage[1]! && damage[1]! < damage[2]!, damage.join());
});

test('todo golpe do catálogo funciona na arena', () => {
  assert.deepEqual([...catalog.keys()].filter((name) => !arenaMoves.has(name)), []);
  assert.equal(arenaMoves.size, catalog.size);
});
