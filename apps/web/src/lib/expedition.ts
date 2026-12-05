// Expedições: um grupo de Pokémon do PC sai por um tempo e volta com dinheiro, itens e, às vezes, Pokémon novos.
// Regras puras sobre o estado do jogo; a tela fica em screens/game/expedition-screen.tsx. O tempo conta com o jogo fechado.
import { getBattleSpecies } from '@pokesim-evolution/data/battle-data';
import { wildSpecies, type WildSpecies } from '@pokesim-evolution/data/wild-species';
import { getShopItem } from '@pokesim-evolution/data/shop-items';
import challenges from '@pokesim-evolution/data/challenges';
import { capture, type GameState, type GameUpdate } from './game-state';
import { ivStars, maxIv, perfectIvs, rollIvs, statKeys, type IvStars, type Ivs, type Random } from './ivs';
import { boxPokemon, createPokemon, updatePokemon, type OwnedPokemon } from './pokemon-collection';
import { teamCombatants } from './battle/session';
import { rollTreasure } from './treasures';
import { masteryPerLevel, raiseIvs, researchLevel, researchMoneyMultiplier, researchShadowMultiplier, researchShinyMultiplier, researchTimeMultiplier, trainingXp, treasurePerLevel, type Research } from './research';
import { addExperience, formOf, itemName } from './training';
import { completedGenerations, extraShadowOf, extraShinyOf, levelCapOf, shadowChance, shinyChance, unlockedRegions, wildBadges } from './wild';
import { rollsShadow, rollsShiny } from './charm-rules';
import { itemLimit } from './shop';
import { awayUids } from './expedition-lock';
import {
  destinations, emptyExpedition, expeditionOf, getDestination,
  type ActiveExpedition, type Destination, type ExpeditionState, type Loot, type Stacks,
} from './expedition-save';

export { awayUids, destinations, emptyExpedition, expeditionOf, getDestination };
export type { ActiveExpedition, Destination, ExpeditionState, Loot };

export const expeditionBadges = 1;
/** Quanto vale, em ₽, um item que não coube na mochila e não tem preço de loja. */
export const unpricedValue = 1000;

// ---------- liberação e exigências ----------

type Progress = GameState['progress'];

const kanto = challenges.regions.flatMap(({ circuits }) => circuits).find(({ id }) => id === 'kanto')!;
export const kantoDone = (progress: Progress) => progress.cycle > 0 || progress.challenges.defeated.includes(kanto.champion.slug);
export const expeditionUnlocked = (progress: Progress) => wildBadges(progress) >= expeditionBadges;
export const destinationUnlocked = (progress: Progress, destination: Destination) =>
  wildBadges(progress) >= destination.badges && (!destination.kantoChampion || kantoDone(progress));
export const hardUnlocked = kantoDone;

export const requiredLevel = (destination: Destination, hard: boolean) => Math.min(100, destination.minLevel + (hard ? 15 : 0));
export const requiredPower = (destination: Destination, hard: boolean) => Math.round(destination.power * (hard ? 1.5 : 1));

const typesOf = (pokemon: OwnedPokemon): readonly string[] => formOf(pokemon)?.types ?? getBattleSpecies(pokemon.species)?.types ?? [];
export const matchesType = (pokemon: OwnedPokemon, destination: Destination) => !destination.type || typesOf(pokemon).includes(destination.type.id);

/** Poder de fogo: HP/5 + o maior ataque + a média das defesas, multiplicado pelas estrelas de IV. */
export function firepower(pokemon: OwnedPokemon): number {
  const { stats } = teamCombatants([pokemon], undefined, true)[0]!;
  const base = stats.hp / 5 + Math.max(stats.atk, stats.spa) + (stats.def + stats.spd) / 2;
  return Math.floor(base * (1 + 0.25 * ivStars(pokemon.ivs)));
}

export const groupPower = (group: readonly OwnedPokemon[]) => group.reduce((sum, pokemon) => sum + firepower(pokemon), 0);

/** Resultado do saque (%): proporcional ao poder, de 25% a 200%. */
export function lootPercent(power: number, required: number): number {
  return Math.min(200, Math.max(25, Math.floor((power / required) * 100)));
}

/** Pokémon que podem sair em expedição: os do PC. */
export const expeditionPool = (game: GameState): OwnedPokemon[] => boxPokemon(game.collection).map(({ pokemon }) => pokemon);

export function checkGroup(game: GameState, destination: Destination, hard: boolean, uids: readonly string[]) {
  const pool = new Map(expeditionPool(game).map((pokemon) => [pokemon.uid, pokemon]));
  const group = [...new Set(uids)].flatMap((uid) => pool.get(uid) ?? []);
  const level = requiredLevel(destination, hard);
  const typed = destination.type ? group.filter((pokemon) => matchesType(pokemon, destination)).length : 0;
  const power = groupPower(group);
  const problem = !group.length ? 'Escolha ao menos um Pokémon do PC.'
    : group.length !== uids.length ? 'Só Pokémon do PC podem ir.'
    : group.length > destination.max ? `Este destino aceita até ${destination.max} Pokémon.`
    : group.some((pokemon) => pokemon.level < level) ? `Todos precisam estar no nível ${level} ou acima.`
    : destination.type && typed < destination.type.count ? `Faltam Pokémon do tipo exigido (${typed} de ${destination.type.count}).`
    : null;
  return { group, typed, power, percent: group.length ? lootPercent(power, requiredPower(destination, hard)) : 0, problem };
}

/** Escolha automática: cumpre a exigência de tipo com os mais fortes e completa o grupo com os mais fortes. */
export function autoPick(game: GameState, destination: Destination, hard: boolean): string[] {
  const level = requiredLevel(destination, hard);
  const ranked = expeditionPool(game).filter((pokemon) => pokemon.level >= level && getBattleSpecies(pokemon.species))
    .map((pokemon) => ({ pokemon, power: firepower(pokemon) })).sort((a, b) => b.power - a.power);
  const typed = destination.type ? ranked.filter(({ pokemon }) => matchesType(pokemon, destination)).slice(0, destination.type.count) : [];
  const chosen = new Set(typed.map(({ pokemon }) => pokemon.uid));
  for (const { pokemon } of ranked) {
    if (chosen.size >= destination.max) break;
    chosen.add(pokemon.uid);
  }
  return [...chosen];
}

// ---------- progresso por região ----------

const regionRows = [
  { from: 0, maxRegion: 1, stages: 0, ivStars: 0, catches: 1, multiplier: 1 },
  { from: 1, maxRegion: 2, stages: 1, ivStars: 0, catches: 1, multiplier: 1.15 },
  { from: 2, maxRegion: 4, stages: 9, ivStars: 1, catches: 2, multiplier: 1.3 },
  { from: 4, maxRegion: 6, stages: 9, ivStars: 1, catches: 2, multiplier: 1.5 },
  { from: 6, maxRegion: 9, stages: 9, ivStars: 2, catches: 3, multiplier: 1.75 },
  { from: 9, maxRegion: 9, stages: 9, ivStars: 2, catches: 3, multiplier: 2, legends: true },
] as const;

/** O que o progresso por região (regiões com todos os campeões vencidos; no Novo Jogo+, todas) libera. */
export function regionBonus(progress: Progress) {
  const done = completedGenerations(progress);
  const row = [...regionRows].reverse().find((entry) => done >= entry.from)!;
  // "Até Hoenn ou Sinnoh": dentro da faixa, a região seguinte à última concluída.
  return { done, ...row, maxRegion: Math.min(row.maxRegion, done + 1), legends: 'legends' in row };
}

/** Espécies que podem voltar com o grupo (sem os lendários). */
export function rewardSpecies(progress: Progress, destination: Destination, special = false): readonly WildSpecies[] {
  const bonus = regionBonus(progress);
  const open = new Set(unlockedRegions(progress).filter((region) => region <= bonus.maxRegion));
  const byId = new Map(wildSpecies.map((entry) => [entry.id, entry]));
  const stage = (entry: WildSpecies) => entry.pre.filter((id) => open.has(byId.get(id)?.region ?? 0)).length;
  return wildSpecies.filter((entry) => entry.special === special && open.has(entry.region) && getBattleSpecies(entry.id) &&
    (!destination.type || entry.types.includes(destination.type.id)) && (special || stage(entry) <= bonus.stages));
}

// ---------- sorteio do saque ----------

export const essenceItems = ['iv-hp', 'iv-attack', 'iv-defense', 'iv-special-attack', 'iv-special-defense', 'iv-speed'] as const;
export const stoneItems = ['fire-stone', 'water-stone', 'thunder-stone', 'leaf-stone', 'moon-stone', 'sun-stone', 'dusk-stone', 'dawn-stone', 'ice-stone'] as const;
const draw = <T,>(list: readonly T[], random: Random) => list[Math.floor(random() * list.length)]!;
const resolve = (item: string, random: Random): string => item === 'essence' ? draw(essenceItems, random) : item === 'stone' ? draw(stoneItems, random) : item;

/** Quanto dura uma expedição enviada agora (a pesquisa Rotas rápidas encurta; saque, XP e capturas não mudam). */
export const expeditionDuration = (destination: Destination, progress: { research?: Research }) =>
  Math.round(destination.minutes * 60 * researchTimeMultiplier(progress)) * 1000;

export const catchChance = (minutes: number) => minutes <= 15 ? 0.1 : minutes <= 25 ? 0.18 : minutes <= 35 ? 0.25 : minutes <= 50 ? 0.35 : 0.45;
export const rareChance = (destination: Destination, progress: { research?: Research }) =>
  destination.rare.chance + (destination.rare.item === 'master-ball' ? 0 : researchLevel(progress, 'treasure') * treasurePerLevel);
export const catchSlots = (progress: Progress, destination: Destination) => regionBonus(progress).catches * (destination.doubleCatch ? 2 : 1);
const resultRolls = (percent: number) => percent >= 200 ? 5 : percent >= 150 ? 2 : 0;

/** IVs sorteados com pelo menos `minimum` estrelas. */
export function rollIvsAtLeast(minimum: number, random: Random): Ivs {
  if (minimum >= 4) return perfectIvs();
  const ivs = rollIvs(random);
  while (ivStars(ivs) < (minimum as IvStars)) {
    const open = statKeys.filter((key) => ivs[key] < maxIv);
    const key = draw(open, random);
    ivs[key] = Math.min(maxIv, ivs[key] + 1 + Math.floor(random() * 8));
  }
  return ivs;
}

function rollPokemon(progress: Progress, destination: Destination, hard: boolean, percent: number, random: Random): OwnedPokemon[] {
  const bonus = regionBonus(progress);
  const regular = rewardSpecies(progress, destination);
  const special = bonus.legends && destination.minutes >= 60 ? rewardSpecies(progress, destination, true) : [];
  const chance = Math.min(1, catchChance(destination.minutes) * (percent / 100));
  const shinyExtra = extraShinyOf(progress);
  const shadowExtra = extraShadowOf(progress);
  const cap = levelCapOf(progress);
  const found: OwnedPokemon[] = [];
  for (let slot = 0; slot < catchSlots(progress, destination); slot += 1) {
    if (random() >= chance) continue;
    const pool = special.length && random() < 0.01 ? special : regular;
    if (!pool.length) continue;
    const species = draw(pool, random).id;
    // Brilhante e Shadow só nos destinos que os liberam.
    const shadow = !!destination.shadow && rollsShadow(random, shadowChance * researchShadowMultiplier(progress), shadowExtra(species) + resultRolls(percent));
    const shiny = !!destination.shiny && rollsShiny(random, shinyChance * researchShinyMultiplier(progress), shinyExtra(species) + resultRolls(percent));
    const ivs = shadow ? perfectIvs() : raiseIvs(rollIvsAtLeast(Math.min(4, bonus.ivStars + (hard ? 1 : 0)), random), researchLevel(progress, 'genetics'));
    const level = Math.max(1, Math.floor(cap * (0.5 + random() * 0.2)));
    found.push(createPokemon(species, { level, shiny, shadow, ivs, ball: 'poke-ball' }));
  }
  return found;
}

/** Sorteia, já na partida, tudo o que o grupo vai trazer. */
export function rollLoot(progress: Progress, destination: Destination, hard: boolean, percent: number, random: Random = Math.random): Loot {
  const bonus = regionBonus(progress);
  const factor = bonus.multiplier * (percent / 100) * (1 + masteryPerLevel * researchLevel(progress, 'mastery'));
  const items = new Map<string, number>();
  const add = (item: string, quantity: number) => {
    for (let unit = 0; unit < quantity; unit += 1) {
      const name = resolve(item, random);
      items.set(name, (items.get(name) ?? 0) + 1);
    }
  };
  const common: Stacks = hard ? [[destination.items[0]![0], destination.items[0]![1] * 2]] : destination.items;
  for (const [item, quantity] of common) add(item, Math.max(1, Math.round(quantity * factor)));
  let rare: string | null = null;
  if (random() < rareChance(destination, progress)) {
    rare = resolve(destination.rare.item, random);
    items.set(rare, (items.get(rare) ?? 0) + destination.rare.quantity);
  }
  const pokemon = rollPokemon(progress, destination, hard, percent, random);
  const { count, from, to } = destination.treasure;
  for (let unit = Math.max(1, Math.round(count * factor)); unit > 0; unit -= 1) {
    const name = rollTreasure(from, to, random);
    items.set(name, (items.get(name) ?? 0) + 1);
  }
  return {
    percent, money: Math.round(destination.money * factor * researchMoneyMultiplier(progress)), items: [...items], rare,
    xp: Math.round(trainingXp[researchLevel(progress, 'training') as 0]! * (destination.minutes / 10)),
    pokemon,
  };
}

// ---------- ações ----------

const withExpedition = (state: GameState, expedition: ExpeditionState): GameState => ({ ...state, progress: { ...state.progress, expedition } });

export function startExpedition(destinationId: string, hard: boolean, uids: readonly string[], now = Date.now(), random: Random = Math.random): GameUpdate {
  return (state) => {
    const destination = getDestination(destinationId);
    if (!destination || !expeditionUnlocked(state.progress) || !destinationUnlocked(state.progress, destination)) return 'Destino ainda não liberado.';
    if (hard && !hardUnlocked(state.progress)) return 'O modo difícil abre depois de vencer o campeão de Kanto.';
    const expedition = expeditionOf(state.progress);
    if (expedition.active) return 'Já há uma expedição em andamento.';
    const check = checkGroup(state, destination, hard, uids);
    if (check.problem) return check.problem;
    const members = check.group.map((pokemon) => pokemon.uid);
    return withExpedition(state, {
      ...expedition,
      last: { destination: destination.id, hard, members },
      active: { destination: destination.id, hard, members, startedAt: now, endsAt: now + expeditionDuration(destination, state.progress),
        loot: rollLoot(state.progress, destination, hard, check.percent, random) },
    });
  };
}

/** Traz o grupo de volta antes da hora, sem recompensa. */
export const cancelExpedition: GameUpdate = (state) => {
  const { active, ...expedition } = expeditionOf(state.progress);
  return active ? withExpedition(state, expedition) : 'Não há expedição em andamento.';
};

export const expeditionReady = (progress: { expedition?: ExpeditionState }, now = Date.now()) =>
  !!progress.expedition?.active && now >= progress.expedition.active.endsAt;

export type Collected = { destination: string; hard: boolean; percent: number; money: number; items: [string, number][]; sold: { item: string; quantity: number; money: number }[];
  xp: number; pokemon: OwnedPokemon[]; waiting: number };

/** Quanto vira em dinheiro cada unidade que não coube na mochila: metade do preço da loja, ou o valor fixo. */
export const overflowValue = (item: string) => {
  const price = getShopItem(item)?.price;
  return price ? Math.floor(price / 2) : unpricedValue;
};

/** Põe na coleção quem estava esperando vaga; devolve quem continua de fora. */
function admit(state: GameState, arrivals: readonly OwnedPokemon[]) {
  let next = state;
  const entered: OwnedPokemon[] = [];
  const left: OwnedPokemon[] = [];
  for (const pokemon of arrivals) {
    // Contam para a Pokédex, mas não para as missões de captura.
    const stored = capture(next, pokemon, false);
    if (typeof stored === 'string') left.push(pokemon);
    else { next = stored; entered.push(pokemon); }
  }
  return { state: next, entered, left };
}

/** Coleta o saque de uma expedição terminada. */
export function collectExpedition(state: GameState, now = Date.now()): { state: GameState; report: Collected } | string {
  const expedition = expeditionOf(state.progress);
  const { active, ...rest } = expedition;
  if (!active) return 'Não há expedição em andamento.';
  if (now < active.endsAt) return 'O grupo ainda não voltou.';
  const { loot } = active;
  const bag = { ...state.progress.bag };
  const items: [string, number][] = [];
  const sold: Collected['sold'] = [];
  for (const [item, quantity] of loot.items) {
    const kept = Math.max(0, Math.min(quantity, itemLimit(item) - (bag[item] ?? 0)));
    if (kept) { bag[item] = (bag[item] ?? 0) + kept; items.push([item, kept]); }
    if (quantity > kept) sold.push({ item, quantity: quantity - kept, money: (quantity - kept) * overflowValue(item) });
  }
  const money = loot.money + sold.reduce((sum, entry) => sum + entry.money, 0);
  const members = new Set(active.members);
  const present = boxPokemon(state.collection).filter(({ pokemon }) => members.has(pokemon.uid)).map(({ pokemon }) => pokemon);
  const each = present.length ? Math.floor(loot.xp / present.length) : 0;
  const cap = levelCapOf(state.progress);
  let collection = state.collection;
  if (each > 0) for (const member of present) collection = updatePokemon(collection, member.uid, (pokemon) => addExperience(pokemon, each, cap));
  const paid: GameState = { ...state, collection, progress: { ...state.progress, bag, money: state.progress.money + money, expedition: { ...rest, waiting: [] } } };
  const { state: filled, entered, left } = admit(paid, [...rest.waiting, ...loot.pokemon]);
  return {
    state: withExpedition(filled, { ...rest, waiting: left }),
    report: { destination: active.destination, hard: active.hard, percent: loot.percent, money: loot.money, items, sold, xp: each * present.length, pokemon: entered, waiting: left.length },
  };
}

/** Recebe os Pokémon que esperavam vaga na Estação. */
export const receiveWaiting: GameUpdate = (state) => {
  const expedition = expeditionOf(state.progress);
  if (!expedition.waiting.length) return 'Ninguém esperando.';
  const { state: filled, entered, left } = admit(state, expedition.waiting);
  return entered.length ? withExpedition(filled, { ...expedition, waiting: left }) : 'O PC continua cheio.';
};

export const lootText = (items: readonly (readonly [string, number])[]) => items.map(([item, quantity]) => `${quantity}× ${itemName(item)}`).join(', ');
