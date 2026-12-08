import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  AILMENT_TIME, arenaMoves, badgesOf, choose, leadAim, FIELD_TIME, HAZARD_TIME, newArena, STAGE_TIME, STEP, stepArena, TIMER_TIME, type Arena, type Input, type Loadout, type MoveData,
} from './index.ts';

const raw = JSON.parse(readFileSync(new URL('../../data/catalog/battle-moves.json', import.meta.url), 'utf8')) as MoveData[];
const catalog = new Map(raw.map((move) => [move.name, move]));
const stats = { hp: 100, atk: 80, def: 80, spa: 80, spd: 80, spe: 80 };
const fighter = { level: 50, types: ['normal'], stats, radius: 0.5, baseSpeed: 80 };
const idle: Input = { dx: 0, dy: 0, slot: null };

const loadout = (name: string): Loadout => ({ ...arenaMoves.get(name)!, data: catalog.get(name)! });

/** Arena com esses golpes e o jogador colado no alvo. */
function arena(names: string[], options: { fights?: boolean; random?: () => number; enemy?: string[]; pool?: string[] } = {}) {
  const game = newArena({
    player: fighter, target: fighter, effectiveness: () => 1, random: options.random ?? (() => 0.5), fights: options.fights ?? false,
    moves: names.map(loadout), pool: (options.pool ?? []).map(loadout),
    ...(options.enemy ? { targetMoves: options.enemy.map(loadout) } : {}),
  });
  game.player.x = game.target.x - 1.2;
  return game;
}
const run = (game: Arena, seconds: number, input: Input = idle) => {
  for (let i = 0; i < Math.round(seconds / STEP); i += 1) stepArena(game, input, STEP);
};
const ready = (game: Arena) => { game.cooldowns.global = 0; game.cooldowns.moves = {}; };
const cast = (game: Arena, slot = 0) => {
  ready(game);
  stepArena(game, { ...idle, slot }, STEP);
  run(game, 1.5);
};
const damageOfTackle = (game: Arena, slot: number) => {
  const before = game.target.hp;
  ready(game);
  stepArena(game, { ...idle, slot }, STEP);
  return before - game.target.hp;
};

test('buffs e debuffs duram mais que os outros efeitos', () => {
  const others = [...Object.values(AILMENT_TIME), ...(['confusion', 'trap', 'seed', 'protect'] as const).map((key) => TIMER_TIME[key])];
  assert.ok(others.every((time) => time < STAGE_TIME));
});

test('buff aumenta o dano e some com o tempo', () => {
  const game = arena(['swords-dance', 'tackle']);
  const plain = damageOfTackle(game, 1);
  cast(game, 0);
  assert.equal(game.player.effects.stages.atk?.value, 2);
  assert.ok(damageOfTackle(game, 1) > plain * 1.7);
  run(game, STAGE_TIME);
  assert.deepEqual(game.player.effects.stages, {});
});

test('debuff vale no alvo', () => {
  const game = arena(['growl']);
  cast(game);
  assert.equal(game.target.effects.stages.atk?.value, -1);
  assert.equal(game.player.effects.stages.atk, undefined);
});

test('envenenamento tira HP aos poucos e acaba', () => {
  const game = arena(['toxic']);
  cast(game);
  assert.equal(game.target.effects.ailment?.kind, 'poison');
  const early = game.target.hp;
  run(game, 3);
  assert.ok(game.target.hp < early);
  run(game, AILMENT_TIME.poison);
  const after = game.target.hp;
  run(game, 3);
  assert.equal(game.target.hp, after);
  assert.equal(game.target.effects.ailment, null);
});

test('sono para o alvo por um tempo', () => {
  const game = arena(['spore'], { fights: true });
  cast(game);
  game.target.x = 11;
  game.player.x = 4;
  const x = game.target.x;
  run(game, 1);
  assert.equal(game.target.x, x);
  run(game, AILMENT_TIME.sleep);
  assert.ok(game.target.x < x);
});

test('paralisia deixa o alvo andando na metade da velocidade', () => {
  const walked = (paralyzed: boolean) => {
    const game = arena(['tackle'], { fights: true });
    game.player.x = 2;
    if (paralyzed) game.target.effects.ailment = { kind: 'paralysis', left: 8, bad: false, ticks: 0 };
    const x = game.target.x;
    run(game, 1);
    return x - game.target.x;
  };
  assert.ok(Math.abs(walked(true) - walked(false) / 2) < 0.05);
});

test('precisão baixada faz o alvo errar', () => {
  const hits = (lowered: boolean) => {
    let n = 0;
    // Sorteios alternados entre baixo e alto.
    const game = arena(['sand-attack'], { fights: true, random: () => (n++ % 2 ? 0.9 : 0.3) });
    if (lowered) game.target.effects.stages.acc = { value: -6, left: STAGE_TIME };
    run(game, 10);
    return game.player.maxHp - game.player.hp;
  };
  assert.ok(hits(false) > 0);
  assert.ok(hits(true) < hits(false));
});

test('cura recupera HP e proteção segura o golpe', () => {
  const game = arena(['recover', 'protect'], { fights: true });
  game.player.hp = 10;
  game.rival.wait = 99;
  cast(game, 0);
  assert.ok(game.player.hp > game.player.maxHp * 0.35);
  game.cooldowns.global = 0;
  const before = game.player.hp;
  stepArena(game, { ...idle, slot: 1 }, STEP);
  game.rival.wait = 0;
  run(game, 1);
  assert.equal(game.player.hp, before);
  assert.ok(badgesOf(game.player).some((badge) => badge.label === 'PROTEGIDO'));
});

test('dreno cura e recuo machuca quem ataca', () => {
  const drain = arena(['giga-drain']);
  drain.player.hp = 100;
  cast(drain);
  assert.ok(drain.player.hp > 100);
  const recoil = arena(['double-edge']);
  cast(recoil);
  assert.ok(recoil.player.hp < recoil.player.maxHp);
});

test('o jogador derrubado levanta', () => {
  const game = arena(['tackle'], { fights: true });
  game.player.hp = 1;
  run(game, 3);
  assert.equal(game.player.hp, 0);
  run(game, 4);
  assert.ok(game.player.hp > 0);
});

test('todo golpe roda com seus efeitos sem quebrar', () => {
  for (const name of arenaMoves.keys()) {
    const game = arena([name], { fights: true, random: () => 0.01 });
    stepArena(game, { ...idle, slot: 0 }, STEP);
    run(game, 2);
    for (const who of [game.player, game.target]) assert.ok(Number.isInteger(who.hp) && who.hp >= 0 && who.hp <= who.maxHp, `${name}: ${who.hp}`);
  }
});

test('clima e terreno reforçam o tipo por 30 s', () => {
  const game = arena(['rain-dance', 'water-gun', 'ember']);
  const water = damageOfTackle(game, 1);
  const fire = damageOfTackle(game, 2);
  cast(game, 0);
  assert.ok(damageOfTackle(game, 1) >= Math.floor(water * 1.4));
  run(game, 1);
  assert.equal(damageOfTackle(game, 2), fire);
  run(game, FIELD_TIME);
  assert.deepEqual(game.player.effects.fields, {});
});

test('armadilhas ficam 15 s no chão e ferem só o outro', () => {
  const game = arena(['spikes']);
  cast(game);
  assert.equal(game.hazards.length, 1);
  assert.ok(game.target.hp < game.target.maxHp);
  assert.equal(game.player.hp, game.player.maxHp);
  run(game, HAZARD_TIME);
  assert.equal(game.hazards.length, 0);
});

test('Metronome sorteia um golpe e Copycat repete o do inimigo', () => {
  const metronome = arena(['metronome'], { pool: ['metronome', 'tackle'] });
  cast(metronome);
  assert.ok(metronome.target.hp < metronome.target.maxHp);

  const copy = arena(['copycat']);
  cast(copy);
  assert.equal(copy.target.hp, copy.target.maxHp);
  copy.target.lastMove = loadout('tackle');
  cast(copy);
  assert.ok(copy.target.hp < copy.target.maxHp);
});

test('Transform copia forma e golpes; volta ao cair', () => {
  const game = arena(['transform'], { enemy: ['ember', 'growl'] });
  Object.assign(game.target, { types: ['fire'] });
  cast(game);
  assert.deepEqual(game.moves.map((move) => move.name), ['ember', 'growl']);
  assert.deepEqual(game.player.types, ['fire']);
  game.player.hp = 1;
  game.player.effects.ailment = { kind: 'poison', left: 5, bad: false, ticks: 0 };
  run(game, 1.5);
  assert.deepEqual(game.moves.map((move) => move.name), ['transform']);
  assert.deepEqual(game.player.types, ['normal']);
});

test('transformar no meio de um preparo não quebra', () => {
  const game = arena(['transform', 'earthquake'], { enemy: ['ember'] });
  ready(game);
  stepArena(game, { ...idle, slot: 0 }, STEP);
  ready(game);
  stepArena(game, { ...idle, slot: 1 }, STEP);
  run(game, 3);
  assert.equal(game.casting, null);
  assert.deepEqual(game.moves.map((move) => move.name), ['ember']);
});

test('Whirlwind e Roar fazem o inimigo fugir por 5 s', () => {
  for (const name of ['whirlwind', 'roar']) {
    const game = arena([name], { fights: true });
    game.rival.wait = 99;
    const gap = () => Math.hypot(game.target.x - game.player.x, game.target.y - game.player.y);
    const before = gap();
    cast(game);
    assert.ok(gap() > before + 2, name);
    run(game, TIMER_TIME.flee);
    assert.equal(game.target.effects.timers.flee, undefined);
  }
});

test('Disable trava o último golpe do inimigo por 15 s', () => {
  const game = arena(['disable'], { fights: true, enemy: ['tackle'] });
  game.target.lastMove = loadout('tackle');
  game.rival.wait = 99;
  cast(game);
  game.rival.wait = 0;
  run(game, 5);
  assert.equal(game.player.hp, game.player.maxHp);
  run(game, 12);
  assert.ok(game.player.hp < game.player.maxHp);
});

test('Taunt barra status e Encore barra tudo', () => {
  const taunt = arena(['taunt'], { fights: true, enemy: ['swords-dance', 'tackle'] });
  taunt.rival.wait = 99;
  cast(taunt);
  taunt.rival.wait = 0;
  run(taunt, 6);
  assert.equal(taunt.target.effects.stages.atk, undefined);
  assert.ok(taunt.player.hp < taunt.player.maxHp);

  const encore = arena(['encore'], { fights: true, enemy: ['tackle'] });
  encore.rival.wait = 99;
  cast(encore);
  encore.rival.wait = 0;
  run(encore, 3);
  assert.equal(encore.player.hp, encore.player.maxHp);
  run(encore, TIMER_TIME.encore);
  assert.ok(encore.player.hp < encore.player.maxHp);
});

test('o inimigo usa os próprios golpes, inclusive à distância e investida', () => {
  for (const name of ['ember', 'flame-wheel', 'earthquake', 'flamethrower']) {
    const game = arena(['tackle'], { fights: true, enemy: [name] });
    game.player.x = game.target.x - 2.5;
    run(game, 3);
    assert.ok(game.player.hp < game.player.maxHp, name);
  }
});

test('o inimigo escolhe o golpe mais forte contra o jogador e cura quando precisa', () => {
  const game = arena(['tackle'], { enemy: ['tackle', 'earthquake', 'recover'] });
  const pick = () => choose(game, () => true)?.name;
  assert.equal(pick(), 'earthquake');
  game.target.hp = 20;
  assert.equal(pick(), 'recover');
});

test('o inimigo mira à frente de quem está andando', () => {
  const game = arena(['tackle'], { enemy: ['water-gun'] });
  game.player.x = game.target.x - 5;
  game.drift = [0, 4];
  assert.ok(leadAim(game, game.rival.moves[0]!, 0.4)[1] > 0.3);
});

test('o inimigo desvia de um projétil', () => {
  const game = arena(['water-gun'], { fights: true, enemy: ['splash'] });
  game.player.x = game.target.x - 5.5;
  game.rival.wait = 99;
  const y = game.target.y;
  stepArena(game, { ...idle, slot: 0 }, STEP);
  run(game, 0.45);
  assert.ok(Math.abs(game.target.y - y) > 0.5);
});

test('com golpe à distância, o inimigo se afasta de quem chega perto', () => {
  const game = arena(['tackle'], { fights: true, enemy: ['water-gun'] });
  game.rival.wait = 99;
  const gap = () => Math.hypot(game.target.x - game.player.x, game.target.y - game.player.y);
  const before = gap();
  run(game, 1);
  assert.ok(gap() > before + 1);
});
