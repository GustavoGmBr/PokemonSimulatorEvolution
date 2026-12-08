// A arena: o Pokémon em campo (e o resto da equipe no banco) contra um ou mais inimigos. Distâncias em tiles, tempos em segundos.
// `target` e `rival` apontam sempre para o inimigo "em foco": quem está agindo ou, entre os passos, o mais perto do jogador.
import { canUse, newCooldowns, tick, use, type Cooldowns } from './cooldowns.ts';
import { damageOf, type Attacker, type MoveData } from './damage.ts';
import type { ArenaMove } from './moves.ts';
import {
  afflict, blocked, boosted, changeStages, cure, DISABLE_TIME, fieldBoost, FIELD_TIME, FIELDS, has, helpless, hitChance, newEffects, start, walkFactor, type Effects,
} from './effects.ts';
import { AIM_LOCK, choose, footwork, leadAim, REACTION, threat } from './ai.ts';
import { faintFoe, foesTurn, newFoe, standing, type Foe, type FoeSetup, type Mind, type Mode, type Outcome } from './foes.ts';
import { benchTurn, newMember, requestSwitch, switchTurn, type Member, type Switching } from './team.ts';
import { ballTurn, throwBall, type CaptureRoll, type Throw } from './capture.ts';
import { bossTurn, newBoss, type Boss, type Strike } from './boss.ts';
import { dodgeTurn, requestDodge, type Dodge } from './dodge.ts';
import { HEAL_FACTOR, healingPenalty } from './healing.ts';
import { around, shotStops, sight, solid, step as stepTo, type Walls } from './walls.ts';
import { takeForm, type FormSetup } from './forms.ts';
import { itemsTurn, newBag, useItem, type ItemId, type ItemKind, type ItemShortcut } from './items.ts';

export const ARENA = { width: 28, height: 16 } as const;
/** Multiplica o HP para a luta durar mais que 2 ou 3 acertos. Valor a ajustar jogando. */
export const HP_SCALE = 3;
/** Quanto o alvo fica inconsciente antes de levantar de novo. */
export const FAINT_TIME = 3;

/** Golpes com poder até este valor viram sozinhos para o inimigo; os mais fortes saem para onde o jogador olha. */
export const AUTO_AIM_MAX_POWER = 75;

/** Linhas da folha de sprites: frente, esquerda, direita e costas. */
export type Facing = 0 | 1 | 2 | 3;
const forward: Record<Facing, readonly [number, number]> = { 0: [0, 1], 1: [-1, 0], 2: [1, 0], 3: [0, -1] };

export type Fighter = Attacker & {
  x: number; y: number; facing: Facing; radius: number; baseSpeed: number;
  hp: number; maxHp: number; moving: boolean; clock: number;
  effects: Effects;
  /** último golpe solto (Copycat e Disable olham para ele) */
  lastMove: Loadout | null;
  /** como era antes do Transform */
  original: (Pick<Fighter, 'types' | 'stats' | 'baseSpeed' | 'radius' | 'look'> & { moves: readonly Loadout[] }) | null;
  /** nome do sprite, para a tela desenhar (o Transform troca) */
  look: string;
  name: string;
  /** chefe: golpes que derrubam na certa só tiram uma parte do HP */
  unyielding?: boolean;
};

export type Loadout = ArenaMove & { data: MoveData };

export type Side = 'player' | 'target';
const other = (side: Side): Side => (side === 'player' ? 'target' : 'player');

export type Projectile = {
  x: number; y: number; dx: number; dy: number; speed: number; left: number; splash: number;
  move: Loadout; by: Side;
  /** segundos até sair (golpes de vários projéteis saem em fila) */
  delay: number;
  /** o inimigo que atirou */
  foe?: Foe;
};

/** Avisos para a tela desenhar; ela esvazia a lista a cada quadro. */
export type ArenaEvent =
  /** `angle`: direção do golpe em radianos (0 é para a direita) */
  | { kind: 'cast'; move: Loadout; by: Side; x: number; y: number; angle: number }
  | { kind: 'burst'; move: Loadout; by: Side; x: number; y: number; radius: number }
  /** golpe de status que alcançou o outro */
  | { kind: 'touch'; move: Loadout; by: Side; x: number; y: number }
  | { kind: 'hit'; move: Loadout; by: Side; x: number; y: number; damage: number; effectiveness: number; crit: boolean }
  /** texto que sobe sobre um dos Pokémon: efeito, cura, dano por tempo ou erro */
  | { kind: 'note'; x: number; y: number; text: string; tone: 'good' | 'bad' | 'info' }
  /** um círculo de ataque do chefe explodiu */
  | { kind: 'strike'; x: number; y: number; radius: number; type: string };

export type Dash = { move: Loadout; left: number; speed: number; dx: number; dy: number };

export type HazardKind = 'spikes' | 'toxic-spikes' | 'stealth-rock' | 'sticky-web';
/** Armadilha no chão; `by` é quem colocou e não é atingido. */
export type Hazard = { kind: HazardKind; x: number; y: number; radius: number; by: Side; left: number; wait: number };
export const HAZARD_TIME = 15;
const HAZARDS = new Set<string>(['spikes', 'toxic-spikes', 'stealth-rock', 'sticky-web']);

export type Arena = {
  player: Fighter;
  target: Fighter;
  moves: readonly Loadout[];
  cooldowns: Cooldowns;
  casting: { slot: number; left: number } | null;
  projectiles: Projectile[];
  dash: Dash | null;
  hazards: Hazard[];
  /** acertos seguidos que ainda faltam de um golpe múltiplo; `foe` é o inimigo envolvido */
  combos: { move: Loadout; by: Side; left: number; wait: number; done: number; foe: Foe }[];
  /** ponto do mouse no campo, em tiles; com ele, os golpes do jogador vão nessa direção */
  pointer: readonly [number, number] | null;
  /** velocidade atual do jogador, para o inimigo mirar à frente */
  drift: [number, number];
  /** golpes que o Metronome pode sortear */
  pool: readonly Loadout[];
  events: ArenaEvent[];
  /** segundos até a equipe inteira levantar (só no treino) */
  downed: number;
  /** os inimigos andam até o jogador e atacam */
  fights: boolean;
  /** a cabeça do inimigo em foco */
  rival: Mind;
  /** a equipe do jogador; `player`, `moves` e `cooldowns` são os de `team[current]` */
  team: Member[];
  current: number;
  switching: Switching | null;
  /** esquiva em andamento e a recarga dela (vale para a equipe toda) */
  dodge: Dodge | null;
  dodgeWait: number;
  /** itens que restam e a recarga de cada grupo */
  bag: Record<ItemId, number>;
  itemWait: Record<ItemKind, number>;
  /** recarga entre uma troca e outra */
  switchWait: number;
  foes: Foe[];
  mode: Mode;
  outcome: Outcome;
  /** quantos inimigos podem atacar ao mesmo tempo */
  attackers: number;
  /** a bola em voo ou balançando */
  ball: Throw | null;
  capture: CaptureRoll;
  /** ataques do chefe ou do líder */
  boss: Boss | null;
  strikes: Strike[];
  effectiveness: (type: string, defender: readonly string[]) => number;
  random: () => number;
  /** obstáculos do cenário */
  walls: Walls | null;
  /** HP que a poção do treinador adversário ainda devolve (uma vez) */
  foePotion: number;
};

/** `dx`/`dy` entre -1 e 1; `slot` é o golpe pedido neste passo (0 a 3); `swap` é a posição na equipe; `ball` é a bola lançada. */
export type Input = { dx: number; dy: number; slot: number | null; swap?: number | null; ball?: string | null; dodge?: boolean; item?: ItemId | ItemShortcut | null;
  /** transformar (Mega, Primal, G-Max) */
  form?: string | null };

export type FighterSetup = Attacker & {
  radius: number; baseSpeed: number;
  look?: string; name?: string;
  /** multiplica o HP (seguidores de horda, chefes) */
  bulk?: number;
  unyielding?: boolean;
};

export function newFighter(setup: FighterSetup, x: number, y: number, facing: Facing): Fighter {
  const maxHp = Math.round(setup.stats.hp * HP_SCALE * (setup.bulk ?? 1));
  return {
    level: setup.level, types: setup.types, stats: setup.stats, radius: setup.radius, baseSpeed: setup.baseSpeed,
    look: setup.look ?? '', name: setup.name ?? '', x, y, facing, hp: maxHp, maxHp, moving: false, clock: 0,
    effects: newEffects(), lastMove: null, original: null, unyielding: setup.unyielding,
  };
}

export function newArena(setup: {
  player?: FighterSetup; target?: FighterSetup; moves?: readonly Loadout[];
  effectiveness: Arena['effectiveness']; random?: () => number; fights?: boolean;
  /** golpes do alvo; sem eles, usa um Tackle do próprio tipo */
  targetMoves?: readonly Loadout[]; pool?: readonly Loadout[];
  /** equipe e inimigos; sem eles, valem `player`/`moves` e `target`/`targetMoves` */
  team?: readonly { setup: FighterSetup; moves: readonly Loadout[]; forms?: readonly FormSetup[] }[];
  walls?: Walls | null; foePotion?: number;
  foes?: readonly FoeSetup[];
  mode?: Mode; capture?: CaptureRoll; attempts?: number; attackers?: number;
  boss?: { type: string };
  /** posição de quem começa em campo */
  lead?: number;
}): Arena {
  const team = (setup.team ?? [{ setup: setup.player!, moves: setup.moves!, forms: undefined }])
    .map((member) => newMember(member.setup, member.moves, ARENA.width / 2 - 3, ARENA.height / 2, member.forms));
  const mode = setup.mode ?? 'training';
  const foes = (setup.foes ?? [{ setup: setup.target!, moves: setup.targetMoves }])
    .map((foe, index) => newFoe(foe, index, mode, setup.attempts));
  const lead = setup.lead && team[setup.lead] ? setup.lead : 0;
  const first = team[lead]!;
  return {
    player: first.body,
    target: foes[0]!.body,
    rival: foes[0]!.mind,
    moves: first.moves,
    cooldowns: first.cooldowns,
    casting: null,
    projectiles: [],
    dash: null,
    hazards: [],
    combos: [],
    pointer: null,
    drift: [0, 0],
    pool: setup.pool ?? [],
    events: [],
    downed: 0,
    fights: setup.fights ?? false,
    team,
    current: lead,
    switching: null,
    switchWait: 0,
    dodge: null,
    dodgeWait: 0,
    bag: newBag(),
    itemWait: { potion: 0, cure: 0, revive: 0 },
    foes,
    mode,
    outcome: null,
    attackers: setup.attackers ?? 2,
    ball: null,
    capture: setup.capture ?? (() => ({ shakes: 0, caught: false })),
    boss: setup.boss ? newBoss(setup.boss.type) : null,
    strikes: [],
    effectiveness: setup.effectiveness,
    random: setup.random ?? Math.random,
    walls: setup.walls ?? null,
    foePotion: setup.foePotion ?? 0,
  };
}

/** Põe um inimigo em foco. */
export function focus(arena: Arena, foe: Foe) {
  arena.target = foe.body;
  arena.rival = foe.mind;
}

/** Roda a ação com este inimigo em foco e devolve o foco a quem estava. */
export function against(arena: Arena, foe: Foe, action: () => void) {
  const { target, rival } = arena;
  focus(arena, foe);
  action();
  arena.target = target;
  arena.rival = rival;
}

const foeOf = (arena: Arena, body: Fighter) => arena.foes.find((foe) => foe.body === body);

/** O foco entre os passos: o inimigo de pé mais perto do jogador (ou o mais perto em campo). */
export function focusNearest(arena: Arena) {
  const up = standing(arena);
  const options = up.length ? up : arena.foes.filter((foe) => foe.state === 'down' || foe.state === 'active');
  const near = (foe: Foe) => Math.hypot(foe.body.x - arena.player.x, foe.body.y - arena.player.y);
  const best = [...options].sort((a, b) => near(a) - near(b))[0];
  if (best) focus(arena, best);
}

/** Tiles por segundo: de 3 a 5,5 conforme o Speed base. */
export const moveSpeed = (baseSpeed: number) => 3 + Math.min(150, baseSpeed) / 60;
/** O Speed encurta a recarga em até 25%. */
export const cooldownOf = (cooldown: number, baseSpeed: number) => cooldown * (1 - Math.min(0.25, baseSpeed / 600));
/** A recarga de um golpe para quem tem este Speed; os de cura demoram mais. */
export const cooldownFor = (move: Loadout, baseSpeed: number) => cooldownOf(move.cooldown * healingPenalty(move.data), baseSpeed);

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function walk(arena: Arena, input: Input, dt: number, pace = 1) {
  const { player } = arena;
  const length = Math.hypot(input.dx, input.dy);
  player.moving = length > 0;
  if (!length) return;
  // Na diagonal mantém a direção atual se ela ainda faz parte do movimento.
  const [fx, fy] = forward[player.facing];
  if (!((fx && Math.sign(input.dx) === fx) || (fy && Math.sign(input.dy) === fy))) {
    player.facing = input.dx < 0 ? 1 : input.dx > 0 ? 2 : input.dy < 0 ? 3 : 0;
  }
  const factor = walkFactor(player) * pace;
  if (!factor) { player.moving = false; return; }
  const step = moveSpeed(player.baseSpeed) * factor * dt / length;
  const [x, y] = stepTo(arena.walls, player, player.x + input.dx * step, player.y + input.dy * step);
  // Não atravessa inimigo de pé; quem já está encostado pode se afastar.
  const bumps = standing(arena).some(({ body }) => {
    const after = Math.hypot(x - body.x, y - body.y);
    return after < player.radius + body.radius && after < Math.hypot(player.x - body.x, player.y - body.y);
  });
  if (bumps) return;
  player.x = x;
  player.y = y;
  player.clock += dt * 8 * pace;
}

/** Intervalo entre os acertos de um golpe múltiplo. */
export const HIT_INTERVAL = 0.16;

/** Quantas vezes o golpe bate desta vez. De 2 a 5, os dois menores são os mais comuns. */
function hitCount(move: MoveData, random: () => number): number {
  const min = move.minHits || 1;
  const max = move.maxHits || 1;
  if (min === max) return max;
  const roll = random();
  if (min === 2 && max === 5) return roll < 0.35 ? 2 : roll < 0.7 ? 3 : roll < 0.85 ? 4 : 5;
  return min + Math.floor(roll * (max - min + 1));
}

/** Golpes que miram sozinhos: os fracos que têm direção (área e os do próprio usuário não têm). */
export function autoAims(move: Loadout): boolean {
  const { kind } = move.shape;
  // Nos golpes múltiplos conta a soma de três acertos.
  const times = Math.min(3, move.data.maxHits || 1);
  const strength = (move.power ?? move.data.power) * (move.rising ? (times * (times + 1)) / 2 : times);
  return kind !== 'area' && kind !== 'self' && strength <= AUTO_AIM_MAX_POWER;
}

/** Direção reta de um para o outro. */
function toward(from: Fighter, to: Fighter): readonly [number, number] {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  return distance > 0 ? [(to.x - from.x) / distance, (to.y - from.y) / distance] : forward[from.facing];
}

/** Direção do jogador até o mouse, ou nada se o mouse não está no campo. */
function pointed({ player, pointer }: Arena): readonly [number, number] | null {
  if (!pointer) return null;
  const x = pointer[0] - player.x;
  const y = pointer[1] - player.y;
  const length = Math.hypot(x, y);
  return length > 0.05 ? [x / length, y / length] : null;
}

/** Direção em que o golpe do jogador sai agora: a do mouse; sem ele, os fracos miram sozinhos. */
export function aimOf(arena: Arena, slot: number): readonly [number, number] {
  const { player, target } = arena;
  const mouse = pointed(arena);
  if (mouse) return mouse;
  return autoAims(arena.moves[slot]!) && target.hp > 0 ? toward(player, target) : forward[player.facing];
}

const facingOf = (x: number, y: number): Facing => (Math.abs(x) >= Math.abs(y) ? (x < 0 ? 1 : 2) : (y < 0 ? 3 : 0));

const SELF_TARGETS = new Set(['user', 'users-field', 'user-and-allies', 'user-or-ally', 'ally']);
/** Golpes de dano cujas quedas de atributo recaem sobre quem usa. */
const SELF_DEBUFF = new Set([
  'close-combat', 'superpower', 'overheat', 'draco-meteor', 'leaf-storm', 'psycho-boost', 'fleur-cannon', 'v-create',
  'hammer-arm', 'dragon-ascent', 'clanging-scales', 'armor-cannon', 'scale-shot', 'make-it-rain', 'spin-out', 'headlong-rush',
]);
const SHIELDS = new Set([
  'protect', 'detect', 'kings-shield', 'spiky-shield', 'baneful-bunker', 'silk-trap', 'obstruct', 'burning-bulwark',
  'mat-block', 'wide-guard', 'quick-guard', 'crafty-shield', 'max-guard',
]);

export const note = (arena: Arena, who: Fighter, text: string, tone: 'good' | 'bad' | 'info') =>
  arena.events.push({ kind: 'note', x: who.x, y: who.y, text, tone });

/** Tira HP; quem chega a zero cai e perde os efeitos. */
export function hurt(arena: Arena, who: Fighter, amount: number) {
  if (who.hp <= 0 || amount <= 0) return;
  who.hp = Math.max(has(who, 'endure') ? 1 : 0, who.hp - Math.max(1, Math.floor(amount)));
  if (who.hp > 0) return;
  who.effects = newEffects();
  who.lastMove = null;
  revert(arena, who);
  const foe = foeOf(arena, who);
  if (foe) faintFoe(arena, foe);
  else {
    arena.casting = null;
    arena.dash = null;
  }
}

function heal(arena: Arena, who: Fighter, amount: number) {
  const gained = Math.min(who.maxHp - who.hp, Math.max(1, Math.floor(amount)));
  if (who.hp <= 0 || gained <= 0) return;
  who.hp += gained;
  note(arena, who, `+${gained}`, 'good');
}

const stages = (arena: Arena, who: Fighter, changes: NonNullable<MoveData['statChanges']>, fromFoe: boolean) => {
  for (const text of changeStages(who, changes, fromFoe)) note(arena, who, text, text.includes('-') ? 'bad' : 'good');
};

/** Status e quedas que o golpe causa em quem foi atingido. */
function foeEffects(arena: Arena, move: MoveData, user: Fighter, foe: Fighter) {
  if (move.name === 'disable') {
    const last = foe.lastMove;
    if (!last) note(arena, foe, 'Disable falhou', 'info');
    else {
      foe.effects.disabled = { name: last.name, label: last.data.displayName, left: DISABLE_TIME };
      note(arena, foe, `${last.data.displayName} desativado!`, 'bad');
    }
    return;
  }
  if (move.name === 'taunt') { start(foe, 'taunt'); note(arena, foe, 'Provocado!', 'bad'); }
  if (move.name === 'encore') { start(foe, 'encore'); note(arena, foe, 'Golpes travados!', 'bad'); }
  if (move.name === 'whirlwind' || move.name === 'roar') { start(foe, 'flee'); note(arena, foe, 'Fugiu!', 'bad'); }
  if (move.name === 'transform') transform(arena, user, foe);
  const status = move.category === 'status';
  const chance = (percent = 0) => arena.random() * 100 < percent;
  if (move.ailment && (status || move.ailment === 'trap' || (move.ailmentChance && chance(move.ailmentChance)))) {
    const text = afflict(foe, move.ailment, move.name, arena.random);
    if (text) note(arena, foe, text, 'bad');
  }
  if (move.flinchChance && chance(move.flinchChance)) start(foe, 'flinch');
  if (status && ['mean-look', 'block', 'spider-web'].includes(move.name)) { start(foe, 'root'); note(arena, foe, 'Sem saída!', 'bad'); }
  if (move.name === 'topsy-turvy') for (const stage of Object.values(foe.effects.stages)) stage.value *= -1;
  if (move.name === 'psych-up') user.effects.stages = structuredClone(foe.effects.stages);
  if (move.name === 'pain-split') {
    const share = Math.floor((user.hp + foe.hp) / 2);
    user.hp = Math.min(user.maxHp, share);
    foe.hp = Math.min(foe.maxHp, share);
  }
  if (status && move.statChanges?.length) stages(arena, foe, move.statChanges, true);
}

/** Assume forma, tipos, atributos (menos o HP) e golpes do outro, até cair. */
function transform(arena: Arena, user: Fighter, foe: Fighter) {
  if (user.original) return;
  const mine = user === arena.player ? arena : arena.rival;
  const theirs = user === arena.player ? arena.rival : arena;
  user.original = { types: user.types, stats: user.stats, baseSpeed: user.baseSpeed, radius: user.radius, look: user.look, moves: mine.moves };
  Object.assign(user, { types: foe.types, stats: { ...foe.stats, hp: user.stats.hp }, baseSpeed: foe.baseSpeed, radius: foe.radius, look: foe.look });
  mine.moves = [...theirs.moves];
  // O que estava preparando apontava para os golpes antigos.
  if (user === arena.player) arena.casting = null;
  note(arena, user, 'Transformou!', 'good');
}

export function revert(arena: Arena, who: Fighter) {
  if (!who.original) return;
  const { moves, ...form } = who.original;
  Object.assign(who, form);
  (foeOf(arena, who)?.mind ?? arena).moves = moves;
  who.original = null;
}

/** O que o golpe faz em quem o usa, na hora em que sai. */
function selfEffects(arena: Arena, move: MoveData, user: Fighter, foe: Fighter) {
  const { name } = move;
  // Memento: único golpe sem mira que derruba os atributos do inimigo.
  if (name === 'memento') { stages(arena, foe, move.statChanges ?? [], true); return; }
  if (name === 'rest') {
    heal(arena, user, user.maxHp * HEAL_FACTOR);
    cure(user);
    user.effects.ailment = { kind: 'sleep', left: 4, bad: false, ticks: 0 };
    return;
  }
  if ((move.healing ?? 0) > 0) {
    if (user.hp === user.maxHp) note(arena, user, 'HP cheio', 'info');
    else heal(arena, user, (user.maxHp * move.healing! * HEAL_FACTOR) / 100);
  }
  if (move.statChanges?.length) stages(arena, user, move.statChanges, false);
  const field = FIELDS[name];
  if (field) { user.effects.fields[field.kind] = { move: name, left: FIELD_TIME }; note(arena, user, `${move.displayName}!`, 'good'); }
  if (SHIELDS.has(name)) { start(user, 'protect'); user.effects.shield = name; note(arena, user, 'Protegido!', 'good'); }
  if (name === 'endure') start(user, 'endure');
  if (name === 'reflect' || name === 'aurora-veil') start(user, 'reflect');
  if (name === 'light-screen' || name === 'aurora-veil') start(user, 'lightScreen');
  if (name === 'safeguard') start(user, 'safeguard');
  if (name === 'mist') start(user, 'mist');
  if (name === 'focus-energy' || name === 'laser-focus' || name === 'dragon-cheer') start(user, 'focus');
  if (name === 'aqua-ring' || name === 'ingrain') start(user, 'regen');
  if (name === 'ingrain') start(user, 'root');
  if (name === 'wish') start(user, 'wish');
  if (name === 'refresh' || name === 'heal-bell' || name === 'aromatherapy') { cure(user); note(arena, user, 'Curado!', 'good'); }
  if (name === 'haze') { user.effects.stages = {}; foe.effects.stages = {}; }
  if (name === 'stockpile') stages(arena, user, [{ stat: 'defense', change: 1 }, { stat: 'special-defense', change: 1 }], false);
  if (name === 'acupressure') {
    const stat = ['attack', 'defense', 'special-attack', 'special-defense', 'speed', 'accuracy', 'evasion'][Math.floor(arena.random() * 7)]!;
    stages(arena, user, [{ stat, change: 2 }], false);
  }
  if (name === 'belly-drum' && user.hp > user.maxHp / 2) {
    hurt(arena, user, user.maxHp / 2);
    stages(arena, user, [{ stat: 'attack', change: 6 }], false);
  }
  if ((name === 'substitute' || name === 'shed-tail') && user.hp > user.maxHp / 4 && !has(user, 'substitute')) {
    hurt(arena, user, user.maxHp / 4);
    user.effects.decoy = Math.floor(user.maxHp / 4);
    start(user, 'substitute');
  }
  if (name === 'curse') {
    if (!user.types.includes('ghost')) stages(arena, user, [{ stat: 'attack', change: 1 }, { stat: 'defense', change: 1 }, { stat: 'speed', change: -1 }], false);
    else { hurt(arena, user, user.maxHp / 2); start(foe, 'curse'); note(arena, foe, 'Amaldiçoado!', 'bad'); }
  }
}

/** Parte do HP máximo que o Perish Song tira de um chefe, no lugar de derrubar. */
export const PERISH_BOSS = 0.25;
/** Limpam as armadilhas do outro lado e soltam quem usa. */
const SPINS = new Set(['rapid-spin', 'mortal-spin']);
/** Limpam as armadilhas dos dois lados. */
const SWEEPS = new Set(['defog', 'tidy-up']);

function clearTraps(arena: Arena, by: Side, name: string) {
  const user = arena[by];
  const before = arena.hazards.length;
  if (SWEEPS.has(name)) arena.hazards = [];
  else arena.hazards = arena.hazards.filter((hazard) => hazard.by === by);
  let freed = false;
  if (SPINS.has(name)) {
    for (const key of ['trap', 'seed', 'web'] as const) {
      freed ||= has(user, key);
      delete user.effects.timers[key];
    }
  }
  if (arena.hazards.length < before || freed) note(arena, user, 'Limpou as armadilhas!', 'good');
}

/** Perish Song: quem canta e quem ouve começam a contagem. Só sair de campo livra. */
function sing(arena: Arena, by: Side, move: Loadout) {
  const user = arena[by];
  const heard = by === 'player'
    ? coveredBy(arena, move, [1, 0]).map((foe) => foe.body)
    : !arena.dodge && covers(arena, by, move, [1, 0]) ? [arena.player] : [];
  for (const body of [user, ...heard]) {
    if (body.hp <= 0 || has(body, 'perish')) continue;
    start(body, 'perish');
    note(arena, body, 'Ouviu a canção!', 'bad');
  }
}

/** Um golpe encostando: proteção, precisão, dano e efeitos. `order`: qual acerto de um golpe múltiplo, começando em 1. */
function land(arena: Arena, by: Side, loadout: Loadout, order: number) {
  const user = arena[by];
  const foe = arena[other(by)];
  if (foe.hp <= 0) return;
  if (arena.dodge && foe === arena.player) { note(arena, foe, 'Esquivou!', 'good'); return; }
  if (loadout.name === 'dream-eater' && foe.effects.ailment?.kind !== 'sleep') { note(arena, foe, 'Só pega quem está dormindo', 'info'); return; }
  const move = { ...loadout.data, power: (loadout.power ?? loadout.data.power) * (loadout.rising ? order : 1) };
  const contact = loadout.shape.kind === 'melee' || loadout.shape.kind === 'dash';
  if (has(foe, 'protect')) {
    note(arena, foe, 'Bloqueado!', 'info');
    if (!contact) return;
    const { shield } = foe.effects;
    if (shield === 'spiky-shield') hurt(arena, user, user.maxHp / 8);
    if (shield === 'baneful-bunker') afflict(user, 'poison', shield, arena.random);
    if (shield === 'burning-bulwark') afflict(user, 'burn', shield, arena.random);
    if (shield === 'kings-shield') stages(arena, user, [{ stat: 'attack', change: -1 }], true);
    return;
  }
  const chance = hitChance(user, foe);
  if (chance < 1 && arena.random() >= chance) { note(arena, user, 'Errou!', 'info'); return; }
  if (move.category === 'status') {
    arena.events.push({ kind: 'touch', move: loadout, by, x: foe.x, y: foe.y });
    foeEffects(arena, move, user, foe);
    return;
  }
  const effectiveness = arena.effectiveness(move.type, foe.types);
  const critStage = Math.min(3, (move.critRate ?? 0) + (has(user, 'focus') ? 2 : 0));
  const crit = arena.random() < 1 / [24, 8, 2, 1][critStage]!;
  const roll = 85 + Math.floor(arena.random() * 16);
  let damage = Math.floor(damageOf(boosted(user), boosted(foe), move, effectiveness, roll, crit) * fieldBoost(user, move.type));
  const physical = move.category === 'physical';
  if (damage > 0 && physical && user.effects.ailment?.kind === 'burn') damage = Math.max(1, Math.floor(damage / 2));
  if (damage > 0 && has(foe, physical ? 'reflect' : 'lightScreen')) damage = Math.max(1, Math.floor(damage / 2));
  const dealt = Math.min(damage, foe.hp);
  arena.events.push({ kind: 'hit', move: loadout, by, x: foe.x, y: foe.y, damage, effectiveness, crit });
  const decoy = has(foe, 'substitute');
  if (decoy) {
    foe.effects.decoy -= damage;
    note(arena, foe, 'No substituto', 'info');
    if (foe.effects.decoy <= 0) delete foe.effects.timers.substitute;
  } else hurt(arena, foe, damage);
  if (effectiveness === 0) return;
  if (loadout.name === 'stone-axe' && order === 1) place(arena, by, 'stealth-rock', foe.x, foe.y, 1.5);
  if (move.type === 'fire' && foe.effects.ailment?.kind === 'freeze') foe.effects.ailment = null;
  if ((move.drain ?? 0) > 0) heal(arena, user, (dealt * move.drain! * HEAL_FACTOR) / 100);
  if ((move.drain ?? 0) < 0) hurt(arena, user, (dealt * -move.drain!) / 100);
  if ((move.healing ?? 0) < 0) hurt(arena, user, (user.maxHp * -move.healing!) / 100);
  const changes = move.statChanges ?? [];
  const lucky = changes.length > 0 && (!move.statChance || arena.random() * 100 < move.statChance);
  const onUser = SELF_DEBUFF.has(move.name) || changes.every((c) => c.change > 0) || (changes.some((c) => c.change > 0) && move.target === 'user');
  // Em golpes múltiplos, o que vale para quem ataca só conta uma vez.
  if (lucky && onUser && order === 1 && user.hp > 0) stages(arena, user, changes, false);
  if (decoy || foe.hp <= 0) return;
  foeEffects(arena, move, user, foe);
  if (lucky && !onUser) stages(arena, foe, changes, true);
}

function place(arena: Arena, by: Side, kind: HazardKind, x: number, y: number, radius: number) {
  arena.hazards = arena.hazards.filter((hazard) => hazard.by !== by || hazard.kind !== kind);
  arena.hazards.push({ kind, x, y, radius, by, left: HAZARD_TIME, wait: 0 });
}

/** O golpe de um lado pegaria no outro, saindo agora nesta direção? */
export function covers(arena: Arena, by: Side, move: Loadout, [fx, fy]: readonly [number, number]): boolean {
  const user = arena[by];
  const foe = arena[other(by)];
  const { shape } = move;
  if (foe.hp <= 0 || shape.kind === 'self') return false;
  // Atrás de árvore ou pedra, projétil e investida não pegam.
  if ((shape.kind === 'projectile' || shape.kind === 'dash') && !sight(arena.walls, user, foe)) return false;
  const rx = foe.x - user.x;
  const ry = foe.y - user.y;
  const distance = Math.hypot(rx, ry);
  const ahead = rx * fx + ry * fy;
  const aside = Math.abs(rx * fy - ry * fx);
  /** menor distância do outro a um caminho reto desse comprimento */
  const fromPath = (length: number) => Math.hypot(ahead - clamp(ahead, 0, length), aside);
  switch (shape.kind) {
    case 'area':
      return distance <= shape.radius + foe.radius;
    case 'cone': {
      const off = Math.abs(Math.atan2(rx * fy - ry * fx, ahead));
      // O corpo conta: basta encostar na borda do cone.
      const slack = Math.asin(Math.min(1, foe.radius / Math.max(distance, foe.radius)));
      return distance <= shape.range + foe.radius && off <= (shape.angle * Math.PI) / 360 + slack;
    }
    case 'melee':
      return ahead > 0 && ahead <= shape.range + foe.radius && aside <= foe.radius + 0.4;
    case 'dash':
      return fromPath(shape.distance) <= user.radius + foe.radius;
    case 'projectile': {
      if (fromPath(shape.range) <= foe.radius + 0.25) return true;
      if (!shape.splash) return false;
      if (ahead > 0 && ahead <= shape.range) return aside <= shape.splash + foe.radius * 0.5;
      return Math.hypot(ahead - shape.range, aside) <= shape.splash + foe.radius;
    }
  }
}

/** Os inimigos de pé que o golpe do jogador pegaria nesta direção, do mais perto para o mais longe. */
function coveredBy(arena: Arena, move: Loadout, aim: readonly [number, number]): Foe[] {
  const near = (foe: Foe) => Math.hypot(foe.body.x - arena.player.x, foe.body.y - arena.player.y);
  return standing(arena).filter((foe) => {
    let hit = false;
    against(arena, foe, () => { hit = covers(arena, 'player', move, aim); });
    return hit;
  }).sort((a, b) => near(a) - near(b));
}

/** Quem o golpe do jogador pegaria se saísse agora. */
export const coveredFoes = (arena: Arena, slot: number): Foe[] => coveredBy(arena, arena.moves[slot]!, aimOf(arena, slot));
export const reaches = (arena: Arena, slot: number): boolean => coveredFoes(arena, slot).length > 0;

/** Primeiro acerto; se o golpe for múltiplo, os outros vêm em seguida. */
function strike(arena: Arena, by: Side, move: Loadout) {
  const extra = hitCount(move.data, arena.random) - 1;
  const foe = foeOf(arena, arena.target)!;
  const dodged = by === 'target' && !!arena.dodge;
  land(arena, by, move, 1);
  if (extra > 0 && !dodged) arena.combos.push({ move, by, left: extra, wait: HIT_INTERVAL, done: 1, foe });
}

function follow(arena: Arena, dt: number) {
  arena.combos = arena.combos.filter((combo) => {
    combo.wait -= dt;
    if (combo.wait > 1e-9) return true;
    combo.done += 1;
    against(arena, combo.foe, () => land(arena, combo.by, combo.move, combo.done));
    combo.left -= 1;
    combo.wait += HIT_INTERVAL;
    return combo.left > 0;
  });
}

/** Golpes que machucam quem usa, acertando ou não: tiram esta parte do HP máximo. */
export const SELF_BLAST: Record<string, number> = { explosion: 0.5, 'self-destruct': 0.5 };

/** Golpes que o Metronome e o Copycat não repetem. */
const UNCOPYABLE = new Set([
  'metronome', 'copycat', 'mimic', 'sketch', 'transform', 'mirror-move', 'assist', 'sleep-talk', 'me-first', 'nature-power', 'struggle', 'snatch', 'instruct',
]);

/** O golpe sai agora, nesta direção. */
function release(arena: Arena, by: Side, move: Loadout, [fx, fy]: readonly [number, number]) {
  const user = arena[by];
  const foe = arena[other(by)];
  const { shape, data, name } = move;
  const reason = blocked(user, data);
  if (reason) { note(arena, user, reason, 'info'); return; }
  // Confusão e paixão podem fazer o golpe falhar.
  if (has(user, 'confusion') && arena.random() < 1 / 3) {
    note(arena, user, 'Se feriu na confusão!', 'bad');
    hurt(arena, user, user.maxHp / 16);
    return;
  }
  if (has(user, 'infatuation') && arena.random() < 0.5) { note(arena, user, 'Apaixonado demais...', 'bad'); return; }
  if (name !== 'copycat') user.lastMove = move;
  arena.events.push({ kind: 'cast', move, by, x: user.x, y: user.y, angle: Math.atan2(fy, fx) });

  // Metronome sorteia e Copycat repete: o golpe escolhido já sai mirado.
  if (name === 'metronome' || name === 'copycat') {
    const options = arena.pool.filter((option) => !UNCOPYABLE.has(option.name));
    const next = name === 'metronome' ? options[Math.floor(arena.random() * options.length)] : foe.lastMove;
    if (!next || UNCOPYABLE.has(next.name)) { note(arena, user, name === 'copycat' ? 'Nada para copiar' : 'Metronome falhou', 'info'); return; }
    note(arena, user, `${next.data.displayName}!`, 'good');
    release(arena, by, next, (by === 'player' && pointed(arena)) || toward(user, foe));
    return;
  }

  if (name === 'perish-song') { sing(arena, by, move); return; }
  if (SPINS.has(name) || SWEEPS.has(name)) clearTraps(arena, by, name);
  if (data.category === 'status' && (shape.kind === 'self' || SELF_TARGETS.has(data.target ?? ''))) selfEffects(arena, data, user, foe);
  if (HAZARDS.has(name)) place(arena, by, name as HazardKind, user.x, user.y, shape.kind === 'area' ? shape.radius : 2.5);
  if (shape.kind === 'projectile') {
    const count = hitCount(data, arena.random);
    for (let i = 0; i < count; i += 1) {
      arena.projectiles.push({
        x: user.x, y: user.y, dx: fx, dy: fy, speed: shape.speed, left: shape.range, move, by, splash: shape.splash ?? 0, delay: i * HIT_INTERVAL,
        foe: by === 'target' ? foeOf(arena, user) : undefined,
      });
    }
  } else if (shape.kind === 'dash') {
    (by === 'player' ? arena : arena.rival).dash = { move, left: shape.distance, speed: shape.speed, dx: fx, dy: fy };
  } else if (shape.kind !== 'self') {
    // Corpo a corpo, cone e área acertam na hora.
    if (by === 'target') {
      if (covers(arena, by, move, [fx, fy])) strike(arena, by, move);
    } else {
      // Corpo a corpo pega só o mais perto; cone e área pegam todos.
      const hits = coveredBy(arena, move, [fx, fy]);
      for (const hit of shape.kind === 'melee' ? hits.slice(0, 1) : hits) against(arena, hit, () => strike(arena, by, move));
    }
  }
  const recoil = SELF_BLAST[name];
  if (recoil && user.hp > 0) {
    const amount = Math.floor(user.maxHp * recoil);
    note(arena, user, `${amount}`, 'bad');
    hurt(arena, user, amount);
  }
}

/** Investida: avança em linha reta e acerta uma vez quem encostar. */
function rush(arena: Arena, by: Side, dt: number) {
  const user = arena[by];
  const hand = by === 'player' ? arena : arena.rival;
  const dash = hand.dash!;
  const { dx: fx, dy: fy } = dash;
  const step = Math.min(dash.left, dash.speed * dt);
  let x = clamp(user.x + fx * step, user.radius, ARENA.width - user.radius);
  let y = clamp(user.y + fy * step, user.radius, ARENA.height - user.radius);
  // A investida para no obstáculo, sem deslizar.
  if (solid(arena.walls, x, y, user.radius) && !solid(arena.walls, user.x, user.y, user.radius)) { x = user.x; y = user.y; }
  const stuck = x === user.x && y === user.y;
  const meets = (body: Fighter) => body.hp > 0 && Math.hypot(x - body.x, y - body.y) <= user.radius + body.radius;
  const hit = by === 'player' ? standing(arena).find((foe) => meets(foe.body)) : undefined;
  const touching = by === 'player' ? !!hit : meets(arena.player);
  dash.left -= step;
  user.moving = true;
  user.clock += dt * 16;
  if (hit) against(arena, hit, () => strike(arena, by, dash.move));
  else if (touching) strike(arena, by, dash.move);
  else { user.x = x; user.y = y; }
  if (touching || stuck || dash.left <= 1e-9) hand.dash = null;
}

/** Explosão de um projétil de área: pega todo mundo do outro lado que estiver no raio. */
function explode(arena: Arena, shot: Projectile) {
  arena.events.push({ kind: 'burst', move: shot.move, by: shot.by, x: shot.x, y: shot.y, radius: shot.splash });
  const caught = (body: Fighter) => Math.hypot(shot.x - body.x, shot.y - body.y) <= shot.splash + body.radius;
  if (shot.by === 'target') { if (caught(arena.player)) land(arena, shot.by, shot.move, 1); return; }
  for (const foe of standing(arena)) if (caught(foe.body)) against(arena, foe, () => land(arena, shot.by, shot.move, 1));
}

function fly(arena: Arena, dt: number) {
  arena.projectiles = arena.projectiles.filter((shot) => {
    if (shot.delay > 1e-9) { shot.delay -= dt; return true; }
    const victims = shot.by === 'player' ? standing(arena).map((foe) => foe.body) : arena.dodge ? [] : [arena.player];
    const ahead = (body: Fighter) => (body.x - shot.x) * shot.dx + (body.y - shot.y) * shot.dy;
    const before = victims.map(ahead);
    const step = Math.min(shot.left, shot.speed * dt);
    shot.x += shot.dx * step;
    shot.y += shot.dy * step;
    shot.left -= step;
    const distance = (body: Fighter) => Math.hypot(shot.x - body.x, shot.y - body.y);
    const contact = victims.find((body) => body.hp > 0 && distance(body) <= body.radius + 0.25);
    // Projétil de área também explode quando acaba de passar ao lado.
    const passing = shot.splash > 0 && victims.some((body, i) => body.hp > 0 && before[i]! > 0 && ahead(body) <= 0 && distance(body) <= shot.splash + body.radius * 0.5);
    const gone = shot.left <= 1e-9 || shotStops(arena.walls, shot.x, shot.y) || shot.x <= 0 || shot.y <= 0 || shot.x >= ARENA.width || shot.y >= ARENA.height;
    if (!contact && !passing && !gone) return true;
    // Quem atirou (ou quem levou) fica em foco enquanto o golpe se resolve.
    const involved = shot.foe ?? (contact && foeOf(arena, contact));
    const resolve = () => {
      if (shot.splash) explode(arena, shot);
      else if (contact) land(arena, shot.by, shot.move, 1);
    };
    if (involved) against(arena, involved, resolve);
    else resolve();
    return false;
  });
}

/** Armadilhas: agem em quem está em cima, ao entrar e a cada segundo. */
function traps(arena: Arena, dt: number) {
  arena.hazards = arena.hazards.filter((hazard) => {
    hazard.left -= dt;
    hazard.wait -= dt;
    const inside = (hazard.by === 'player' ? standing(arena).map((foe) => foe.body) : arena.dodge ? [] : [arena.player])
      .filter((body) => body.hp > 0 && Math.hypot(body.x - hazard.x, body.y - hazard.y) <= hazard.radius + body.radius * 0.5);
    const acts = inside.length > 0 && hazard.wait <= 0 && hazard.kind !== 'sticky-web';
    if (acts) hazard.wait = 1;
    for (const victim of inside) {
      if (hazard.kind === 'sticky-web') start(victim, 'web');
      else if (!acts) continue;
      else if (hazard.kind === 'toxic-spikes') {
        const text = afflict(victim, 'poison', hazard.kind, arena.random);
        if (text) note(arena, victim, text, 'bad');
      } else {
        const share = hazard.kind === 'stealth-rock' ? arena.effectiveness('rock', victim.types) / 30 : 1 / 30;
        const amount = Math.floor(victim.maxHp * share);
        if (amount > 0) { note(arena, victim, `${amount}`, 'bad'); hurt(arena, victim, amount); }
      }
    }
    return hazard.left > 1e-9;
  });
}

/** Fugindo: corre para longe do outro, deslizando pela parede se encurralado. */
function flee(arena: Arena, who: Fighter, from: Fighter, dt: number) {
  const [ax, ay] = toward(from, who);
  const step = moveSpeed(who.baseSpeed) * walkFactor(who) * dt;
  const keep = (x: number, y: number) => stepTo(arena.walls, who, x, y);
  let [x, y] = keep(who.x + ax * step, who.y + ay * step);
  if (Math.hypot(x - who.x, y - who.y) < step * 0.5) {
    const turn = (who.y < ARENA.height / 2) === (ax > 0) ? 1 : -1;
    [x, y] = keep(who.x - ay * turn * step, who.y + ax * turn * step);
  }
  who.moving = step > 0;
  who.facing = facingOf(ax, ay);
  who.x = x;
  who.y = y;
  who.clock += dt * 8;
}

/** Tempo dos efeitos e o dano ou cura de cada segundo. */
function wear(arena: Arena, who: Fighter, foe: Fighter, dt: number) {
  if (who.hp <= 0) return;
  const { effects } = who;
  for (const [key, stage] of Object.entries(effects.stages)) {
    stage.left -= dt;
    if (stage.left <= 1e-9) delete effects.stages[key as keyof typeof effects.stages];
  }
  const ending: string[] = [];
  for (const key of Object.keys(effects.timers) as (keyof typeof effects.timers)[]) {
    effects.timers[key]! -= dt;
    if (effects.timers[key]! <= 1e-9) { delete effects.timers[key]; ending.push(key); }
  }
  if (ending.includes('yawn')) {
    const text = afflict(who, 'sleep', 'yawn', arena.random);
    if (text) note(arena, who, text, 'bad');
  }
  if (ending.includes('perish')) {
    const amount = who.unyielding ? Math.floor(who.maxHp * PERISH_BOSS) : who.hp;
    note(arena, who, 'A canção acabou!', 'bad');
    hurt(arena, who, amount);
    if (who.hp <= 0) return;
  }
  if (ending.includes('wish')) heal(arena, who, (who.maxHp / 2) * HEAL_FACTOR);
  for (const key of Object.keys(effects.guard) as (keyof typeof effects.guard)[]) {
    effects.guard[key]! -= dt;
    if (effects.guard[key]! <= 1e-9) delete effects.guard[key];
  }
  if (effects.disabled) {
    effects.disabled.left -= dt;
    if (effects.disabled.left <= 1e-9) effects.disabled = null;
  }
  for (const kind of Object.keys(effects.fields) as (keyof typeof effects.fields)[]) {
    effects.fields[kind]!.left -= dt;
    if (effects.fields[kind]!.left <= 1e-9) delete effects.fields[kind];
  }
  if (effects.ailment) {
    effects.ailment.left -= dt;
    if (effects.ailment.left <= 1e-9) effects.ailment = null;
  }

  effects.pulse += dt;
  if (effects.pulse < 1 - 1e-9) return;
  effects.pulse -= 1;
  const lose = (share: number) => {
    if (who.hp <= 0) return 0;
    const amount = Math.max(1, Math.floor(who.maxHp * share));
    note(arena, who, `${amount}`, 'bad');
    hurt(arena, who, amount);
    return amount;
  };
  const { ailment } = effects;
  if (ailment?.kind === 'poison') { ailment.ticks += 1; lose(ailment.bad ? ailment.ticks / 150 : 1 / 50); }
  if (ailment?.kind === 'burn') lose(1 / 80);
  if (has(who, 'trap')) lose(1 / 60);
  if (has(who, 'curse')) lose(1 / 30);
  if (has(who, 'seed')) { const taken = lose(1 / 60); if (taken) heal(arena, foe, taken * HEAL_FACTOR); }
  if (has(who, 'regen')) heal(arena, who, (who.maxHp / 60) * HEAL_FACTOR);
}

/** Ritmo do alvo: preparo mínimo (para dar para desviar) e intervalo entre golpes. */
export const RIVAL = { windup: 0.4, wait: 0.8, speed: 0.85 } as const;
/** Quanto o jogador anda enquanto prepara um golpe forte. */
export const CASTING_PACE = 0.45;

/** Anda sem sair da arena nem entrar no jogador. Diz se conseguiu avançar. */
function stride(arena: Arena, dx: number, dy: number, pace: number, dt: number): boolean {
  const { player, target } = arena;
  const factor = walkFactor(target) * pace;
  const step = moveSpeed(target.baseSpeed) * RIVAL.speed * factor * dt;
  if (step <= 0) return true;
  const [x, y] = stepTo(arena.walls, target, target.x + dx * step, target.y + dy * step);
  const from = Math.hypot(target.x - player.x, target.y - player.y);
  const after = Math.hypot(x - player.x, y - player.y);
  if (after < player.radius + target.radius && after < from) return true;
  const moved = Math.hypot(x - target.x, y - target.y);
  target.x = x;
  target.y = y;
  target.moving = moved > 0;
  target.clock += dt * 8 * factor;
  return moved > step * 0.5;
}

/** Muda o lado para o qual rodeia, sem ficar indo e voltando a cada passo. */
function turnAround({ rival }: Arena) {
  if (rival.turned > 0) return;
  rival.side = rival.side === 1 ? -1 : 1;
  rival.turned = 0.8;
}

function rivalTurn(arena: Arena, dt: number) {
  const { player, target, rival } = arena;
  target.moving = false;
  if (target.hp <= 0 || helpless(target) || has(target, 'flee')) {
    rival.casting = null;
    rival.dash = null;
    if (target.hp > 0 && has(target, 'flee')) flee(arena, target, player, dt);
    return;
  }
  if (!arena.fights || player.hp <= 0) { rival.casting = null; rival.dash = null; return; }
  rival.wait -= dt;
  rival.turned -= dt;
  if (rival.dash) {
    if (walkFactor(target)) rush(arena, 'target', dt);
    else rival.dash = null;
    return;
  }
  const casting = rival.casting;
  if (casting) {
    casting.left -= dt;
    // Acompanha o jogador até perto de soltar.
    if (casting.left > AIM_LOCK) [casting.dx, casting.dy] = leadAim(arena, casting.move, casting.left);
    target.facing = facingOf(casting.dx, casting.dy);
    if (casting.left > 1e-9) return;
    rival.casting = null;
    rival.wait = RIVAL.wait;
    release(arena, 'target', casting.move, [casting.dx, casting.dy]);
    return;
  }
  const aim = toward(target, player);
  target.facing = facingOf(...aim);

  const escape = threat(arena, !!arena.casting && reaches(arena, arena.casting.slot));
  rival.alarm = escape ? rival.alarm + dt : 0;
  if (escape && rival.alarm >= REACTION && walkFactor(target)) {
    if (!stride(arena, escape[0], escape[1], 1, dt)) turnAround(arena);
    return;
  }

  const busy = arena.foes.filter((foe) => foe.mind !== rival && (foe.mind.casting || foe.mind.dash)).length;
  if (rival.wait <= 0 && busy < arena.attackers) {
    const move = choose(arena, (option, direction) => covers(arena, 'target', option, direction));
    if (move) {
      use(rival.cooldowns, move.name, cooldownFor(move, target.baseSpeed));
      const left = Math.max(move.windup, RIVAL.windup);
      const [dx, dy] = leadAim(arena, move, left);
      rival.casting = { move, left, dx, dy };
      return;
    }
  }
  const { dx, dy, pace } = footwork(arena);
  const path = around(arena, target, player, [dx, dy]);
  if (path) { stride(arena, path[0], path[1], 1, dt); return; }
  // Encostou na parede rodeando: troca de lado.
  if (pace && !stride(arena, dx, dy, pace, dt)) turnAround(arena);
}

/** Solta o golpe que o jogador pediu ou preparou. */
function fire(arena: Arena, slot: number) {
  const move = arena.moves[slot]!;
  const aim = aimOf(arena, slot);
  // O sprite vira para o lado mais próximo da mira.
  if (arena.pointer || autoAims(move)) arena.player.facing = facingOf(...aim);
  release(arena, 'player', move, aim);
}

/** Um passo fixo da arena. */
export function stepArena(arena: Arena, input: Input, dt: number): void {
  benchTurn(arena, dt);
  tick(arena.cooldowns, dt);
  for (const foe of arena.foes) tick(foe.mind.cooldowns, dt);
  focusNearest(arena);
  if (input.swap !== null && input.swap !== undefined) requestSwitch(arena, input.swap);
  if (input.ball) throwBall(arena, input.ball);
  switchTurn(arena, dt);
  arena.dodgeWait = Math.max(0, arena.dodgeWait - dt);
  if (input.dodge) requestDodge(arena, input);
  itemsTurn(arena, dt);
  if (input.item) useItem(arena, input.item);
  if (input.form) takeForm(arena, input.form);

  const { player } = arena;
  wear(arena, player, arena.target, dt);
  for (const foe of arena.foes) if (foe.state === 'active') against(arena, foe, () => wear(arena, foe.body, arena.player, dt));
  const before = [player.x, player.y] as const;

  if (arena.dodge && player.hp > 0) {
    // Esquivando não se começa golpe, mas o que está sendo preparado continua.
    dodgeTurn(arena, dt);
    if (arena.casting) {
      arena.casting.left -= dt;
      if (arena.casting.left <= 1e-9) {
        const { slot } = arena.casting;
        arena.casting = null;
        fire(arena, slot);
      }
    }
  } else if (arena.switching) {
    arena.dodge = null;
    // Trocando: anda devagar e não ataca.
    arena.casting = null;
    arena.dash = null;
    player.moving = false;
    if (player.hp > 0 && !helpless(player)) walk(arena, input, dt, CASTING_PACE);
  } else if (player.hp <= 0 || helpless(player) || has(player, 'flee')) {
    // Caído, dormindo, congelado ou fugindo: o que estava preparando se perde.
    player.moving = false;
    arena.casting = null;
    arena.dash = null;
    if (player.hp > 0 && !helpless(player)) flee(arena, player, arena.target, dt);
  } else if (arena.dash) {
    if (walkFactor(player)) rush(arena, 'player', dt);
    else arena.dash = null;
  } else if (arena.casting) {
    // Preparando um golpe forte: anda devagar e ainda pode virar para mirar.
    walk(arena, input, dt, CASTING_PACE);
    const mouse = pointed(arena);
    if (mouse) player.facing = facingOf(...mouse);
    arena.casting.left -= dt;
    if (arena.casting.left <= 1e-9) {
      const { slot } = arena.casting;
      arena.casting = null;
      fire(arena, slot);
    }
  } else {
    walk(arena, input, dt);
    const move = input.slot === null ? undefined : arena.moves[input.slot];
    const reason = move && blocked(player, move.data);
    if (reason) note(arena, player, reason, 'info');
    else if (move && use(arena.cooldowns, move.name, cooldownFor(move, player.baseSpeed))) {
      if (move.windup > 0) arena.casting = { slot: input.slot!, left: move.windup };
      else fire(arena, input.slot!);
    }
  }

  // Velocidade suavizada, para uma troca de direção não virar a mira do inimigo de uma vez.
  arena.drift[0] += ((player.x - before[0]) / dt - arena.drift[0]) * 0.2;
  arena.drift[1] += ((player.y - before[1]) / dt - arena.drift[1]) * 0.2;

  fly(arena, dt);
  follow(arena, dt);
  for (const foe of arena.foes) if (foe.state === 'active') against(arena, foe, () => rivalTurn(arena, dt));
  traps(arena, dt);
  bossTurn(arena, dt);
  ballTurn(arena, dt);
  foesTurn(arena, dt);
  focusNearest(arena);
}
