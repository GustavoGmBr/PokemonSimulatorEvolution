import { getWildSpecies } from '@pokesim-evolution/data/wild-species';
// Ponte entre o jogo (equipe, mochila, selvagens) e o motor de batalha: monta os combatentes,
// executa as ações do jogador (golpe, troca, fuga, bola, item) e grava o resultado no save.
import { battleMoves, getBattleItem, getBattleSpecies, typeChart } from '@pokesim-evolution/data/battle-data';
import { getPokemon } from '@pokesim-evolution/data/pokedex';
import type { Bag } from '../journey-saves';
import { capture, type GameState, type GameUpdate } from '../game-state';
import { createPokemon, loseDefeated, pokemonCount, type OwnedPokemon } from '../pokemon-collection';
import type { WildEncounter } from '../wild';
import { removeEncounter, rollHorde } from '../wild';
import {
  activeOf, aliveFoes, battleAi, chooseAction, combatantFrom, createBattle, failedThrow, finishCapture, hordeThrow,
  type BattleContext, type BattleEvent, type BattleState, type Combatant, type TrainerInfo,
} from './engine';
import { attemptCapture, captureChance, type CaptureInput } from './capture';
import { pickAutoOption, pickAutoReplacement, pickAutoSlot } from './auto-battle';
import { AREA_DAMAGE, isAreaMove } from './area';
import { expForLevel } from './experience';
import { HEAL_EFFECTS, STATUS_CURES, applyHealItem, applyStatusCure } from './items';
import { levelUpMoves, toMoveSlot, type BattleInstance } from './pokemon';
import { resumableRng } from './rng';
import { statsOf } from './pokemon';
import { recordDefeat, recordSimple } from '../missions';
import { earn } from '../rewards';
import { amuletCoinOf, withAmuletCoin } from '../charms';
import { researchLevel, researchMoneyMultiplier, rollDrops } from '../research';
import { seededRandom } from '../ivs';
import { itemLimit } from '../shop';
import { battleFormsOf, formOf, speciesBattleForms } from '../training';
import { availableForms, revert, type BattleForm } from './transform';
import { awayUids } from '../expedition-lock';
import type { MoveSlot, Species } from './types';

export const battleContext: BattleContext = {
  species(id) {
    const species = getBattleSpecies(id);
    if (!species) throw new Error(`Espécie ${id} sem dados de batalha.`);
    return species;
  },
  moves: battleMoves,
  chart: typeChart,
};

/** Soma dos atributos base de uma espécie mediana: ela vale o dinheiro "cheio" do nível. */
const averageStrength = 425;
export const legendaryMoneyBonus = 1.5;

/**
 * Quanto a força da espécie pesa no dinheiro: o quadrado da soma dos atributos base em relação à mediana (um Rattata vale
 * cerca de um terço, um Dragonite o dobro), com mais 50% para lendários, míticos e afins.
 */
export function speciesWorth(species: number) {
  const total = Object.values(getBattleSpecies(species)?.baseStats ?? {}).reduce((sum, value) => sum + value, 0) || averageStrength;
  return (total / averageStrength) ** 2 * (getWildSpecies(species)?.special ? legendaryMoneyBonus : 1);
}

/** Dinheiro por vencer um selvagem: 5 × o nível dele × a força da espécie, mais o bônus de 60%. */
export const wildReward = (level: number, species: number) => earn(Math.max(1, Math.floor(level * 5 * speciesWorth(species))));

export function speciesName(id: number) {
  return getPokemon(id)?.displayName ?? `Espécie ${id}`;
}

function movesOf(pokemon: OwnedPokemon, species: Species): MoveSlot[] {
  const names = pokemon.moves?.filter((name) => battleMoves.has(name));
  if (names && names.length > 0) return names.map((name) => toMoveSlot(battleMoves.get(name)!));
  return levelUpMoves(species, pokemon.level, battleMoves).map(toMoveSlot);
}

function instanceOf(pokemon: OwnedPokemon, species: Species): BattleInstance {
  const stats = statsOf(pokemon, species);
  return {
    speciesId: pokemon.species, level: pokemon.level, exp: pokemon.exp ?? expForLevel(species.growthRate, pokemon.level),
    shiny: pokemon.shiny, ...(pokemon.shadow ? { shadow: true } : {}), ivs: pokemon.ivs, moves: movesOf(pokemon, species), currentHp: stats.hp, friendship: species.baseHappiness,
  };
}

/** A equipe do jogador como combatentes (fora de batalha todos têm o HP cheio). */
export function teamCombatants(team: readonly OwnedPokemon[], playerCap?: number, restore = false): Combatant[] {
  return team.map((pokemon) => {
    const species = battleContext.species(pokemon.species);
    const form = formOf(pokemon);
    const effective = form ? { ...species, types: form.types, baseStats: form.baseStats } : species;
    const combatant = combatantFrom(instanceOf(pokemon, effective), effective, pokemon.nickname ?? form?.displayName ?? speciesName(pokemon.species), pokemon.uid);
    if (form) combatant.form = form.name;
    const unlocked = form ? [] : battleFormsOf(pokemon);
    if (unlocked.length) {
      combatant.forms = unlocked;
      if (pokemon.nickname) combatant.nicknamed = true;
    }
    combatant.hp = restore ? combatant.stats.hp : Math.min(combatant.stats.hp, pokemon.hp ?? combatant.stats.hp);
    combatant.status = restore ? null : pokemon.status ?? null;
    if (playerCap !== undefined) combatant.levelCap = playerCap;
    combatant.pendingMoves = [...(pokemon.pendingMoves ?? [])];
    return combatant;
  });
}

export function wildCombatant(encounter: WildEncounter): Combatant {
  const species = battleContext.species(encounter.species);
  const instance: BattleInstance = {
    speciesId: encounter.species, level: encounter.level, exp: expForLevel(species.growthRate, encounter.level), shiny: encounter.shiny,
    ...(encounter.shadow ? { shadow: true } : {}), ivs: encounter.ivs, moves: levelUpMoves(species, encounter.level, battleMoves).map(toMoveSlot), currentHp: 1, friendship: species.baseHappiness,
  };
  const combatant = combatantFrom(instance, species, speciesName(encounter.species));
  combatant.hp = combatant.stats.hp;
  return combatant;
}

/** Começa a luta contra um selvagem; `lead` é o Pokémon da equipe que abre a batalha. */
export function startWildBattle(team: readonly OwnedPokemon[], encounter: WildEncounter, leadUid?: string | null, playerCap?: number) {
  const player = teamCombatants(team, playerCap);
  const lead = player.findIndex((c) => c.ref === leadUid);
  if (lead > 0) player.unshift(...player.splice(lead, 1));
  return createBattle({ player, foe: [wildCombatant(encounter)], seed: Math.floor(Math.random() * 2 ** 31), kind: 'wild' });
}

/** Começa a luta contra uma horda: brilho e IVs de cada membro são sorteados agora. */
export function startHordeBattle(team: readonly OwnedPokemon[], encounter: WildEncounter, leadUid?: string | null, playerCap?: number) {
  const player = teamCombatants(team, playerCap);
  const lead = player.findIndex((c) => c.ref === leadUid);
  if (lead > 0) player.unshift(...player.splice(lead, 1));
  return createBattle({ player, foe: rollHorde(encounter).map(wildCombatant), seed: Math.floor(Math.random() * 2 ** 31), kind: 'wild', horde: true });
}

/** Nível a partir do qual os adversários usam Mega, Primal e Gigantamax. */
export const foeFormLevel = 50;

/** O adversário de um treinador: se a espécie tem formas de batalha e o nível permite, uma delas já vem escolhida. */
export function trainerCombatant(encounter: WildEncounter, pick = Math.floor(Math.random() * 1000)): Combatant {
  const combatant = wildCombatant(encounter);
  const forms = encounter.level >= foeFormLevel ? speciesBattleForms(encounter.species) : [];
  const form = forms[pick % Math.max(1, forms.length)];
  if (form) {
    const { types, baseStats } = battleContext.species(encounter.species);
    combatant.forms = [form];
    combatant.species = { types, baseStats };
  }
  return combatant;
}

export function startOpponentBattle(team: readonly OwnedPokemon[], opponents: readonly WildEncounter[], trainer: TrainerInfo, opponentCap?: number, playerCap?: number) {
  // Fora das lutas contra selvagens (treinadores, ginásios, torneios…) a equipe entra e sai com HP cheio e sem status.
  const player = team.flatMap((pokemon) => {
    if (opponentCap === undefined || pokemon.level <= opponentCap) return teamCombatants([pokemon], playerCap, true);
    const species = battleContext.species(pokemon.species);
    const scaled = { ...pokemon, level: opponentCap, exp: expForLevel(species.growthRate, opponentCap) };
    const combatant = teamCombatants([scaled], playerCap, true)[0]!;
    return [{ ...combatant, capped: true }];
  });
  return createBattle({ player, foe: opponents.map((entry) => trainerCombatant(entry)), seed: Math.floor(Math.random() * 2 ** 31), kind: 'trainer', trainer });
}

export type BattleRequest =
  | { kind: 'move'; slot: number; target?: number }
  | { kind: 'switch'; to: number }
  | { kind: 'run' }
  | { kind: 'transform'; form: string }
  | { kind: 'ball'; item: string; /** horda: o adversário que recebe a bola */ target?: number }
  | { kind: 'item'; item: string; target: number };

export interface BattleStep { state: BattleState; events: BattleEvent[]; bag: Bag }

function take(bag: Bag, item: string): Bag | null {
  const left = bag[item] ?? 0;
  if (left <= 0) return null;
  const next = { ...bag, [item]: left - 1 };
  if (next[item] === 0) delete next[item];
  return next;
}

/** Efeitos dos amuletos nesta batalha: XP multiplicado (Lucky Egg) e bônus de captura por espécie (Amuleto de Captura). */
export type Perks = { expMultiplier?: number; catchBonus?: (species: number) => number };

function captureInput(state: BattleState, ball: string, perks: Perks = {}): CaptureInput {
  const foe = activeOf(state, 'foe');
  const species = battleContext.species(foe.speciesId);
  return {
    maxHp: foe.stats.hp, currentHp: foe.hp, captureRate: species.captureRate, ball,
    catchingBonus: perks.catchBonus?.(foe.speciesId) ?? 0,
    statusMultiplier: foe.status === 'sleep' || foe.status === 'freeze' ? 2 : foe.status ? 1.5 : 1,
    context: {
      types: foe.types, weight: species.weight, height: species.height, firstTurn: state.turn === 0,
      leadTypes: activeOf(state, 'player').types, asleep: foe.status === 'sleep',
    },
  };
}

/** Quais bolas e itens de cura a mochila tem para usar em batalha. */
export function battleBag(bag: Bag, kind: 'wild' | 'trainer') {
  const have = (category: 'captura' | 'cura') => Object.entries(bag)
    .filter(([, quantity]) => quantity > 0)
    .flatMap(([name, quantity]) => {
      const item = getBattleItem(name);
      return item && item.category === category && (category === 'captura' || name in HEAL_EFFECTS || name in STATUS_CURES)
        ? [{ name, displayName: item.displayName, quantity }] : [];
    });
  return { balls: kind === 'trainer' ? [] : have('captura'), heals: have('cura') };
}

/** Chance de captura atual, com HP, status, turno e Amuleto de Captura da mochila. */
export function battleBallChance(state: BattleState, ball: string, perks: Perks = {}) {
  return state.kind === 'trainer' ? 0 : captureChance(captureInput(state, ball, perks));
}

/** Aplica uma ação do jogador. Lança um `Error` com a mensagem se a ação não vale (item sem efeito, sem bola…). */
export function act(input: BattleState, bag: Bag, request: BattleRequest, perks: Perks = {}): BattleStep {
  const ctx = perks.expMultiplier && perks.expMultiplier !== 1 ? { ...battleContext, expMultiplier: perks.expMultiplier } : battleContext;
  // Horde: o alvo do golpe ou da bola vira o adversário "ativo" (quem dá a chance de captura, por exemplo).
  const aimed = input.horde && (request.kind === 'move' || request.kind === 'ball') ? request.target : undefined;
  const state: BattleState = aimed !== undefined && aimed !== input.foe.active && (input.foe.team[aimed]?.hp ?? 0) > 0
    ? { ...input, foe: { ...input.foe, active: aimed } } : input;
  switch (request.kind) {
    case 'move': {
      const result = chooseAction(state, { kind: 'move', slot: request.slot, target: request.target }, ctx);
      return { ...result, bag };
    }
    case 'switch': {
      const result = chooseAction(state, { kind: 'switch', to: request.to }, ctx);
      return { ...result, bag };
    }
    case 'transform': {
      if (state.phase !== 'choose') throw new Error('Escolha o próximo Pokémon primeiro.');
      return { ...chooseAction(state, { kind: 'transform', form: request.form }, ctx), bag };
    }
    case 'run': {
      if (state.phase !== 'choose') throw new Error('Escolha o próximo Pokémon primeiro.');
      return { ...chooseAction(state, { kind: 'run' }, ctx), bag };
    }
    case 'ball': {
      if (state.kind === 'trainer') throw new Error('Não dá para capturar o Pokémon de um treinador!');
      if (state.phase !== 'choose') throw new Error('Escolha o próximo Pokémon primeiro.');
      const item = getBattleItem(request.item);
      if (!item || item.category !== 'captura') throw new Error('Escolha uma Poké Bola.');
      const left = take(bag, item.name);
      if (!left) throw new Error(`Você não tem ${item.displayName}.`);
      const rng = resumableRng(state.rng);
      const attempt = attemptCapture(rng, captureInput(state, item.name, perks));
      const next: BattleState = { ...state, rng: rng.state };
      const throwText = `Você lançou ${item.displayName}!`;
      if (state.horde) {
        const target = activeOf(next, 'foe');
        const result = hordeThrow(next, ctx, item.name, attempt.shakes, attempt.caught, `${throwText} ${attempt.caught ? `Capturou ${target.name}!` : `${target.name} escapou!`}`);
        return { ...result, bag: left };
      }
      if (attempt.caught) {
        const result = finishCapture(next, ctx, item.name, attempt.shakes, `${throwText} Capturou ${activeOf(next, 'foe').name}!`);
        return { ...result, bag: left };
      }
      const result = failedThrow(next, ctx, item.name, attempt.shakes, `${throwText} ${activeOf(next, 'foe').name} escapou!`);
      return { ...result, bag: left };
    }
    case 'item': {
      if (state.phase !== 'choose') throw new Error('Escolha o próximo Pokémon primeiro.');
      const item = getBattleItem(request.item);
      const target = state.player.team[request.target];
      if (!item || !(item.name in HEAL_EFFECTS || item.name in STATUS_CURES) || !target) throw new Error('Item ou alvo inválido.');
      const heals = item.name in HEAL_EFFECTS;
      const cure = item.name in STATUS_CURES ? applyStatusCure(item.name, target.status, target.confusion > 0, target.hp <= 0) : null;
      const hpUse = heals ? applyHealItem(item.name, target.hp, target.stats.hp) : null;
      const hpOk = hpUse?.ok === true;
      const cureOk = cure?.ok === true;
      if (!hpOk && !cureOk) {
        const hpReason = hpUse && !hpUse.ok ? hpUse.reason : null;
        const cureReason = cure && !cure.ok ? cure.reason : null;
        throw new Error(heals && cure ? (target.hp <= 0 ? (hpReason as string) : 'Não surtiria efeito.') : (hpReason ?? cureReason ?? 'Não surtiria efeito.'));
      }
      const left = take(bag, item.name);
      if (!left) throw new Error(`Você não tem ${item.displayName}.`);
      const next = JSON.parse(JSON.stringify(state)) as BattleState;
      const mon = next.player.team[request.target] as Combatant;
      const parts: string[] = [];
      let healed = 0;
      if (hpUse && hpUse.ok) { mon.hp = hpUse.newHp; healed = hpUse.healed; parts.push(`Recuperou ${hpUse.healed} HP.`); }
      if (cure && cure.ok) {
        if (cure.status) mon.status = null;
        if (cure.confusion) mon.confusion = 0;
        parts.push(cure.status ? 'O problema de status foi curado!' : 'A confusão passou!');
      }
      const result = chooseAction(next, { kind: 'pass', text: `Você usou ${item.displayName} em ${mon.name}! ${parts.join(' ')}` }, ctx);
      if (healed > 0 && request.target === next.player.active) result.events.unshift({ k: 'heal', side: 'player', amount: healed, hp: mon.hp, maxHp: mon.stats.hp, text: '' });
      return { ...result, bag: left };
    }
  }
}

export interface BattleOutcome {
  result: NonNullable<BattleState['result']>;
  money: number;
  caught: OwnedPokemon | null;
  /** Todos os capturados da batalha (nas hordas pode ser mais de um; sem captura, vazio). */
  caughtAll: OwnedPokemon[];
  levels: { name: string; level: number }[];
  /** mensagem se algo não coube no save (PC cheio) */
  problem: string | null;
  /** Morte permanente: nomes dos Pokémon derrotados que foram apagados. */
  lost: string[];
  fainted: string[];
  /** itens e tesouros deixados pelos selvagens */
  drops: [item: string, quantity: number][];
  /** Morte permanente: não sobrou nenhum Pokémon, então o save será apagado. */
  gameOver: boolean;
}

/** Cópia da batalha com a equipe do jogador de volta à forma normal. */
export function normalForms(battle: BattleState): BattleState {
  const team = battle.player.team.map((c) => {
    if (!c.normal) return c;
    const copy: Combatant = JSON.parse(JSON.stringify(c));
    revert(copy);
    return copy;
  });
  return { ...battle, player: { ...battle.player, team } };
}

/**
 * Grava no save o que a batalha rendeu: XP, níveis e golpes da equipe, mochila, dinheiro, captura (com Pokédex)
 * e a saída do selvagem do mapa quando ele foi vencido ou capturado. HP/status só são persistidos nas lutas contra selvagens; as demais batalhas curam a equipe.
 */
export function settleBattle(game: GameState, battle: BattleState, bag: Bag, encounterId: string | null, ball: string | null, opponentReward = 0, saveExperience = true): { state: GameState; outcome: BattleOutcome } {
  const result = battle.result ?? 'fled';
  // Mega, Primal e G-Max acabam com a batalha: o que vai para o save é o Pokémon normal.
  battle = normalForms(battle);
  const before = new Map(game.collection.team.map((pokemon) => [pokemon.uid, pokemon.level]));
  const grown = new Map(battle.player.team.filter((c) => c.ref).map((c) => [c.ref, c]));
  const patch = (pokemon: OwnedPokemon): OwnedPokemon => {
    const fought = grown.get(pokemon.uid);
    if (!saveExperience || !fought || fought.capped) return pokemon;
    return {
      ...pokemon, level: fought.level, exp: fought.exp, moves: fought.moves.map((slot) => slot.name),
      ...(fought.pendingMoves.length > 0 ? { pendingMoves: [...fought.pendingMoves] } : { pendingMoves: undefined }),
    };
  };
  let collection = {
    ...game.collection,
    team: game.collection.team.map((pokemon) => {
      const fought = grown.get(pokemon.uid);
      if (!fought) return patch(pokemon);
      // Só a luta contra selvagens deixa marcas: depois de qualquer outra batalha a equipe volta curada.
      if (battle.kind === 'trainer') { const { hp: _hp, ...healed } = patch(pokemon); return { ...healed, status: null }; }
      return { ...patch(pokemon), hp: fought.hp, status: fought.status };
    }),
    boxes: game.collection.boxes.map((box) => ({ ...box, slots: box.slots.map((slot) => (slot ? patch(slot) : slot)) })),
  };
  // Morte permanente: quem ainda estiver desmaiado no fim da luta (mesmo que ela tenha sido uma fuga) é apagado.
  const permadeath = game.progress.mode === 'permadeath';
  const dead = permadeath ? battle.player.team.filter((c) => c.ref && c.hp <= 0) : [];
  if (dead.length > 0) collection = loseDefeated(collection, dead.map((c) => c.ref), awayUids(game.progress));
  const foe = activeOf(battle, 'foe');
  const hordeCaught = battle.horde ? battle.foe.team.filter((c) => c.caught) : [];
  const hordeDefeated = battle.horde ? battle.foe.team.filter((c) => !c.caught && c.hp <= 0) : [];
  const combatMoney = result === 'win'
    ? (encounterId === null ? opponentReward : battle.horde ? hordeDefeated.reduce((sum, c) => sum + wildReward(c.level, c.speciesId), 0) : wildReward(foe.level, foe.speciesId))
    : 0;
  const money = withAmuletCoin(combatMoney, amuletCoinOf(game.progress) * researchMoneyMultiplier(game.progress));
  // Itens e tesouros deixados pelos selvagens derrotados. O sorteio é fixo por encontro, para o resumo e o save conferirem.
  const drops = new Map<string, number>();
  const finalBag: Bag = { ...bag };
  if (encounterId && result === 'win') {
    (battle.horde ? hordeDefeated : [foe]).forEach((member, index) => {
      for (const [item, quantity] of rollDrops(researchLevel(game.progress, 'drops'), member.level, seededRandom(`${encounterId}:${index}:${member.speciesId}:${member.level}`))) {
        const added = Math.min(quantity, itemLimit(item) - (finalBag[item] ?? 0));
        if (added <= 0) continue;
        finalBag[item] = (finalBag[item] ?? 0) + added;
        drops.set(item, (drops.get(item) ?? 0) + added);
      }
    });
  }
  const progress = {
    ...game.progress, bag: finalBag,
    money: game.progress.money + money,
    stats: {
      ...game.progress.stats,
      wins: game.progress.stats.wins + (result === 'win' ? 1 : 0),
      losses: game.progress.stats.losses + (result === 'lose' ? 1 : 0),
    },
  };
  // Fugir de uma horda a mantém no mapa, a menos que algum membro já tenha sido capturado.
  const gone = result === 'win' || result === 'captured' || hordeCaught.length > 0;
  let state: GameState = { ...game, collection, progress, wild: encounterId && game.wild && gone ? removeEncounter(game.wild, encounterId) : game.wild };
  if (encounterId && result === 'win') {
    if (battle.horde) {
      for (const member of hordeDefeated) state = recordDefeat(state, member.speciesId);
      state = recordSimple(state, 'horde');
    } else state = recordDefeat(state, foe.speciesId);
  }
  if (battle.areaUses) state = recordSimple(state, 'area', battle.areaUses);

  let caught: OwnedPokemon | null = null;
  const caughtAll: OwnedPokemon[] = [];
  let problem: string | null = null;
  if (battle.horde) {
    for (const member of hordeCaught) {
      const species = battleContext.species(member.speciesId);
      const keep = { ...createPokemon(member.speciesId, { level: member.level, shiny: member.shiny, shadow: member.shadow, ivs: member.ivs, ball: member.caught }), exp: expForLevel(species.growthRate, member.level), moves: member.moves.map((slot) => slot.name) };
      const stored = capture(state, keep);
      if (typeof stored === 'string') problem = stored; else { state = stored; caughtAll.push(keep); }
    }
    caught = caughtAll[0] ?? null;
  } else if (result === 'captured') {
    const species = battleContext.species(foe.speciesId);
    caught = { ...createPokemon(foe.speciesId, { level: foe.level, shiny: foe.shiny, shadow: foe.shadow, ivs: foe.ivs, ball: ball ?? undefined }), exp: expForLevel(species.growthRate, foe.level), moves: foe.moves.map((slot) => slot.name) };
    const stored = capture(state, caught);
    if (typeof stored === 'string') { problem = stored; caught = null; } else { state = stored; caughtAll.push(caught); }
  }
  const levels = saveExperience ? battle.player.team.filter((c) => c.ref && !c.capped && c.level > (before.get(c.ref) ?? c.level)).map((c) => ({ name: c.name, level: c.level })) : [];
  const gameOver = permadeath && pokemonCount(state.collection) === 0;
  const fainted = battle.player.team.filter((c) => c.ref && c.hp <= 0).map((c) => c.name);
  return { state, outcome: { result, money, caught, caughtAll, levels, problem, lost: dead.map((c) => c.name), fainted, gameOver, drops: [...drops] } };
}

// ---------- Captura direta (sem batalha) ----------

/** Dados da captura de um selvagem sem lutar: HP cheio, sem status e a primeira bola do encontro. */
function directInput(encounter: WildEncounter, ball: string, team: readonly OwnedPokemon[], weakened = false): CaptureInput {
  const species = battleContext.species(encounter.species);
  const lead = team[0] ? battleContext.species(team[0].species) : null;
  const maxHp = statsOf({ level: encounter.level, ivs: encounter.ivs, shiny: encounter.shiny }, species).hp;
  return {
    maxHp, currentHp: weakened ? 1 : maxHp, captureRate: species.captureRate, ball, statusMultiplier: 1,
    context: { types: species.types, weight: species.weight, height: species.height, firstTurn: !weakened, leadTypes: lead?.types ?? [], asleep: false },
  };
}

/** Chance (0 a 1) de a bola capturar o selvagem sem batalha. */
export function directCaptureOdds(encounter: WildEncounter, ball: string, team: readonly OwnedPokemon[]): number {
  return captureChance(directInput(encounter, ball, team));
}

export interface DirectThrow {
  caught: boolean;
  shakes: 0 | 1 | 2 | 3;
  /** Grava o resultado: gasta a bola, guarda o Pokémon capturado e tira o selvagem do mapa (também quando ele escapa). */
  apply: GameUpdate;
}

/** Lança uma bola num selvagem sem batalha. Lança um `Error` com a mensagem se não vale (sem a bola, não é uma bola). */
export function throwDirect(state: GameState, encounter: WildEncounter, ball: string): DirectThrow {
  const item = getBattleItem(ball);
  if (!item || item.category !== 'captura') throw new Error('Escolha uma Poké Bola.');
  if (!take(state.progress.bag, item.name)) throw new Error(`Você não tem ${item.displayName}.`);
  const attempt = attemptCapture({ int: (max) => Math.floor(Math.random() * max) }, directInput(encounter, item.name, state.collection.team));
  const apply: GameUpdate = (current) => {
    const bag = take(current.progress.bag, item.name);
    if (!bag) return `Você não tem ${item.displayName}.`;
    let next: GameState = { ...current, progress: { ...current.progress, bag } };
    if (attempt.caught) {
      const caught = capture(next, createPokemon(encounter.species, { level: encounter.level, shiny: encounter.shiny, shadow: encounter.shadow, ivs: encounter.ivs, ball: item.name }));
      if (typeof caught === 'string') return caught;
      next = caught;
    }
    return { ...next, wild: next.wild ? removeEncounter(next.wild, encounter.id) : null };
  };
  return { caught: attempt.caught, shakes: attempt.shakes, apply };
}

// ---------- Captura de chefes derrotados ----------

/** Chance (0 a 1) de capturar um chefe recém-derrotado: ele fica com 1 de HP, sem status. */
export function bossCaptureOdds(boss: WildEncounter, ball: string, team: readonly OwnedPokemon[]): number {
  return captureChance(directInput(boss, ball, team, true));
}

/** Sorteia o arremesso de uma bola no chefe derrotado. A bola só é gasta (e o chefe só entra na coleção) quando o resultado é gravado. */
export function throwAtBoss(boss: WildEncounter, ball: string, team: readonly OwnedPokemon[], rng: { int(max: number): number } = { int: (max) => Math.floor(Math.random() * max) }) {
  return attemptCapture(rng, directInput(boss, ball, team, true));
}

/** Guarda o chefe capturado no time ou no PC. Devolve a mensagem de erro se não houver lugar. */
export function keepBoss(state: GameState, boss: WildEncounter, ball: string): GameState | string {
  return capture(state, createPokemon(boss.species, { level: boss.level, shiny: boss.shiny, ivs: boss.ivs, ball }));
}

// ---------- Auto-batalha ----------

/** Pedido do próximo passo da auto-batalha, ou null quando não há o que escolher (batalha acabada ou ninguém para entrar). */
export function autoRequest(state: BattleState): BattleRequest | null {
  const foe = activeOf(state, 'foe');
  if (state.phase === 'choose') {
    const me = activeOf(state, 'player');
    // A auto-batalha transforma assim que pode, na forma de maior soma de atributos.
    const strength = (form: BattleForm) => Object.values(form.baseStats).reduce((sum, value) => sum + value, form.kind === 'gmax' ? form.baseStats.hp / 2 : 0);
    const best = [...availableForms(me)].sort((a, b) => strength(b) - strength(a))[0];
    if (best) return { kind: 'transform', form: best.name };
    if (state.horde) return hordeAutoRequest(state, me);
    const options = battleAi.scoreMoves(me, foe, battleContext).map(({ slot, score }) => ({
      slot, score, attack: battleContext.moves.get(me.moves[slot]!.name)?.category !== 'status',
    }));
    return { kind: 'move', slot: pickAutoSlot(options) };
  }
  if (state.phase === 'replace') {
    const candidates = state.player.team.flatMap((combatant, index) => (combatant.hp > 0 && index !== state.player.active
      ? [{ index, matchup: battleAi.matchup(combatant, foe, battleContext) }] : []));
    const to = pickAutoReplacement(candidates);
    return to < 0 ? null : { kind: 'switch', to };
  }
  return null;
}

/**
 * Na horda a auto-batalha pesa cada golpe contra cada adversário: o golpe em área vale a soma dos alvos (com o dano reduzido
 * de cada um) e o de alvo único vai no adversário em que rende mais, dando prioridade a quem ele derruba.
 */
function hordeAutoRequest(state: BattleState, me: Combatant): BattleRequest {
  const foes = aliveFoes(state);
  const perFoe = foes.map((index) => ({
    index, scores: new Map(battleAi.scoreMoves(me, state.foe.team[index]!, battleContext).map(({ slot, score }) => [slot, score])),
  }));
  const slots = [...(perFoe[0]?.scores.keys() ?? [])];
  const options = slots.map((slot) => {
    const move = battleContext.moves.get(me.moves[slot]!.name);
    const best = perFoe.reduce((top, entry) => ((entry.scores.get(slot) ?? 0) > (top.scores.get(slot) ?? 0) ? entry : top), perFoe[0]!);
    const area = move !== undefined && isAreaMove(move) && foes.length > 1;
    const total = perFoe.reduce((sum, entry) => sum + (entry.scores.get(slot) ?? 0), 0);
    return { slot, target: best.index, attack: move?.category !== 'status', score: area ? total * (move.category === 'status' ? 1 : AREA_DAMAGE) : best.scores.get(slot) ?? 0 };
  });
  const pick = pickAutoOption(options);
  return { kind: 'move', slot: pick?.slot ?? -1, target: pick?.target ?? foes[0] };
}
