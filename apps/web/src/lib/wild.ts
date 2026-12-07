// Selvagens: sorteio do mapa e dos Pokémon que aparecem nele. Tudo aqui é puro (o sorteio recebe a função aleatória).
import { wildMaps, wildMapIds, type WildMapId } from '@pokesim-evolution/data/wild-maps';
import { getWildSpecies, wildSpecies, type WildSpecies } from '@pokesim-evolution/data/wild-species';
import challenges from '@pokesim-evolution/data/challenges';
import { createUid } from './pokemon-collection';
import { hordeMaxSize, hordeMinSize, hordeSize, type HordeOdds } from './horde';
import { bonusGenerations, completedDexRegions, rollsShadow, rollsShiny, shadowChance, shadowExtraRolls, shadowProbability, shinyExtraRolls, shinyProbability } from './charm-rules';
import { broodPerLevel, raiseIvs, researchLevel, swarmPerLevel, researchShadowMultiplier, researchShinyMultiplier, type Research } from './research';
import { perfectChance, perfectIvs, readIvs, rollIvs, starThresholds, type Ivs } from './ivs';

/** Quantos Pokémon aparecem ao todo em cada mapa, e quantos podem estar soltos ao mesmo tempo. */
const initialSpawns = 24;
const maximumCapacity = 40;
const maximumSpawns = 120;

type CompletionProgress = { cycle: number; challenges: { defeated: readonly string[] } };

/** Gerações concluídas: as regiões em que todos os campeões foram vencidos (no Novo Jogo+, todas). */
export function completedGenerations(progress: CompletionProgress) {
  return progress.cycle > 0 ? challenges.regions.length : challenges.regions.filter(({ circuits }) =>
    circuits.every(({ champion }) => progress.challenges.defeated.includes(champion.slug))).length;
}

/** Região 0 = o mapa misto, com as espécies de todas as gerações liberadas (só depois de completar todas as regiões). */
export const mixedRegion = 0;

/** Etapas de cada região: 0 começo, 1 todos os ginásios, 2 toda a Elite dos 4, 3 o campeão. No Novo Jogo+ (jogo zerado) todas valem. */
export function regionStage(progress: CompletionProgress, region: number): 0 | 1 | 2 | 3 {
  if (progress.cycle > 0) return 3;
  const circuits = challenges.regions[region - 1]?.circuits;
  if (!circuits) return 0;
  const defeated = (entries: readonly { slug: string }[]) => entries.every(({ slug }) => progress.challenges.defeated.includes(slug));
  if (!defeated(circuits.flatMap((circuit) => circuit.gyms))) return 0;
  if (!defeated(circuits.flatMap((circuit) => circuit.elite))) return 1;
  return defeated(circuits.map((circuit) => circuit.champion)) ? 3 : 2;
}

/** O mapa misto só abre com todas as regiões completas (ou no Novo Jogo+). */
export const mixedUnlocked = (progress: CompletionProgress) => completedGenerations(progress) === challenges.regions.length;

/**
 * População de antes da régua única (a etapa mais avançada em qualquer região; o mapa cheio com todas completas).
 * Hoje só serve para guardar o piso dos saves antigos.
 */
const legacyStages = [
  { min: 3, max: 4, total: 8 }, { min: 4, max: 6, total: 12 }, { min: 6, max: 8, total: 15 }, { min: 10, max: 10, total: 20 },
] as const;
export function legacyPopulationOf(progress: CompletionProgress) {
  if (mixedUnlocked(progress)) return { min: 15, max: 15, total: 30 };
  return legacyStages[Math.max(...challenges.regions.map((_, index) => regionStage(progress, index + 1)))]!;
}

/** O mapa é um só, com todas as gerações: a população cresce com o passo da régua única (e nunca fica abaixo do piso do save). */
export function wildPopulation(progress: CapProgress) {
  const ruler = rulerPopulation(rulerStepOf(progress));
  const floor = progress.ruler?.crowd;
  const swarm = researchLevel(progress, 'swarm') * swarmPerLevel;
  const brood = researchLevel(progress, 'brood') * broodPerLevel;
  const max = Math.max(ruler.max, floor?.max ?? 0) + swarm;
  return { min: Math.max(ruler.min, floor?.min ?? 0) + swarm, max, total: Math.max(ruler.total, floor?.total ?? 0) + brood, capacity: max };
}

/** `capacity` é o máximo de soltos ao mesmo tempo; o mapa sorteia um valor entre `min` e `max`. */
export type WildPopulation = { min: number; max: number; capacity: number; total: number };
/** Chance de um selvagem ser brilhante (1 em 4096). */
export const shinyChance = 1 / 4096;

export type Random = () => number;

/** Rolagens extras de brilhante de cada espécie (Shiny Charm): nenhuma por padrão. */
export type ExtraShiny = (species: number) => number;
const noExtraShiny: ExtraShiny = () => 0;
/** Rolagens extras de cada espécie para brilhante (Shiny Charm) e Shadow (Amuleto Shadow). */
export type ExtraRolls = { shiny: ExtraShiny; shadow: ExtraShiny; /** bônus das Pesquisas */ research?: Boost };
/** Multiplicadores das chances de brilhante e Shadow e o menor IV possível (Genética). */
export type Boost = { shiny: number; shadow: number; minIv: number };
const noBoost: Boost = { shiny: 1, shadow: 1, minIv: 0 };
export const researchBoost = (progress: { research?: Research }): Boost =>
  ({ shiny: researchShinyMultiplier(progress), shadow: researchShadowMultiplier(progress), minIv: researchLevel(progress, 'genetics') });
const noExtraRolls: ExtraRolls = { shiny: noExtraShiny, shadow: noExtraShiny };
export { shadowChance };

const speciesByRegion = new Map<number, number[]>();
for (const species of wildSpecies) speciesByRegion.set(species.region, [...(speciesByRegion.get(species.region) ?? []), species.id]);

/** Regiões cuja Pokédex o jogador já capturou inteira (o Shiny Charm só vale nelas). */
export const completedDexes = (progress: { caughtSpecies: readonly number[] }) => completedDexRegions(progress.caughtSpecies, speciesByRegion);

/** Com o Shiny Charm na mochila, cada espécie de uma região de Pokédex completa ganha rolagens extras de brilhante. */
export function extraShinyOf(progress: CompletionProgress & { bag: Record<string, number>; caughtSpecies: readonly number[] }): ExtraShiny {
  if ((progress.bag['shiny-charm'] ?? 0) <= 0) return noExtraShiny;
  const regions = new Set(completedDexes(progress));
  const rolls = shinyExtraRolls(bonusGenerations(completedGenerations(progress)));
  return (species) => (regions.has(getWildSpecies(species)?.region ?? 0) ? rolls : 0);
}

/** Com o Amuleto Shadow na mochila, vale a mesma regra do Shiny Charm: regiões de Pokédex completa ganham rolagens extras de Shadow. */
export function extraShadowOf(progress: CompletionProgress & { bag: Record<string, number>; caughtSpecies: readonly number[] }): ExtraShiny {
  if ((progress.bag['shadow-charm'] ?? 0) <= 0) return noExtraShiny;
  const regions = new Set(completedDexes(progress));
  const rolls = shadowExtraRolls(bonusGenerations(completedGenerations(progress)));
  return (species) => (regions.has(getWildSpecies(species)?.region ?? 0) ? rolls : 0);
}
export const extraRollsOf = (progress: CompletionProgress & { bag: Record<string, number>; caughtSpecies: readonly number[]; research?: Research }): ExtraRolls =>
  ({ shiny: extraShinyOf(progress), shadow: extraShadowOf(progress), research: researchBoost(progress) });

/** Chance de Shadow de uma região para o texto da configuração: `base` e, com o Amuleto Shadow, a chance melhorada. */
export const shadowOdds = (charm: boolean, dexComplete: boolean, extraRolls: number, multiplier = 1) => ({
  base: shadowChance * multiplier, boosted: charm && dexComplete ? shadowProbability(shadowChance * multiplier, extraRolls) : null,
});
/** Rolagens extras de Shadow do Amuleto Shadow para esta jornada. */
export const shadowRollsOf = (progress: CompletionProgress) => shadowExtraRolls(bonusGenerations(completedGenerations(progress)));

/** Chance de brilhante de uma região para o texto da configuração: `base` e, com o amuleto, a chance melhorada. */
export const shinyOdds = (charm: boolean, dexComplete: boolean, extraRolls: number, multiplier = 1) => ({
  base: shinyChance * multiplier, boosted: charm && dexComplete ? shinyProbability(shinyChance * multiplier, extraRolls) : null,
});
/** Rolagens extras de brilhante do Shiny Charm para esta jornada (as gerações concluídas aumentam). */
export const shinyRollsOf = (progress: CompletionProgress) => shinyExtraRolls(bonusGenerations(completedGenerations(progress)));
/** Um membro de horda: o nível, o brilho e os IVs são sorteados quando a horda aparece no mapa. */
export type HordeMember = { level: number; shiny: boolean; shadow?: boolean; ivs: Ivs };
/**
 * Um Pokémon solto no mapa. A posição não é salva: ele anda por conta própria.
 * Em uma horda, `horde` traz cada membro (todos da mesma espécie), com os brilhantes na frente: `shiny` vale se algum
 * membro é brilhante (assim o brilhante aparece no mapa) e `ivs` fica neutro, pois os IVs só são revelados na batalha.
 */
export type WildEncounter = { id: string; species: number; level: number; shiny: boolean; shadow?: boolean; ivs: Ivs; horde?: HordeMember[] };

// ---------- Hordas ----------

export { hordeCharm, hordeCharmPrice, hordeOdds, hordeSize, type HordeOdds } from './horde';

/** Sorteia o nível, o brilho e os IVs de um membro de horda; os brilhantes vão para a frente. */
function rollMembers(levels: number[], random: Random, extraShiny = 0, extraShadow = 0, boost = noBoost): HordeMember[] {
  return levels
    .map((level): HordeMember => ({ level, ...rollTraits(random, extraShiny, extraShadow, boost) }))
    .sort((a, b) => rank(b) - rank(a));
}

/** Brilho, Shadow e IVs de um Pokémon selvagem. O Shadow sempre nasce com IVs perfeitos (100%). */
function rollTraits(random: Random, extraShiny: number, extraShadow: number, boost = noBoost): { shiny: boolean; shadow?: true; ivs: Ivs } {
  const shiny = rollsShiny(random, shinyChance * boost.shiny, extraShiny);
  const shadow = rollsShadow(random, shadowChance * boost.shadow, extraShadow);
  const ivs = shadow || random() < perfectChance ? perfectIvs() : raiseIvs(rollIvs(random), boost.minIv);
  return { shiny, ...(shadow ? { shadow: true as const } : {}), ivs };
}

/** Ordem na horda: os Shadows na frente, depois os brilhantes. */
const rank = (member: { shiny: boolean; shadow?: boolean }) => Number(member.shadow === true) * 2 + Number(member.shiny);

/** Os adversários de uma batalha de horda: um por membro, com o brilho e os IVs que já foram sorteados no mapa. */
export function rollHorde(encounter: WildEncounter): WildEncounter[] {
  return (encounter.horde ?? [{ level: encounter.level, shiny: encounter.shiny, ivs: encounter.ivs }]).map((member, index) => ({
    id: `${encounter.id}:${index}`, species: encounter.species, level: member.level, shiny: member.shiny, ...(member.shadow ? { shadow: true } : {}), ivs: { ...member.ivs },
  }));
}

const hordeEncounter = (id: string, species: number, members: HordeMember[]): WildEncounter =>
  ({ id, species, level: Math.max(...members.map((member) => member.level)), shiny: members.some((member) => member.shiny), ...(members.some((member) => member.shadow) ? { shadow: true } : {}), ivs: { ...noIvs }, horde: members });

const noIvs: Ivs = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };


/**
 * O mapa sorteado: `pending` são os Pokémon que ainda vão aparecer; acabando todos, é preciso procurar outro mapa.
 * `minLevel`/`maxLevel` e `chosenMap` guardam a configuração da procura (`chosenMap` nulo = mapa sorteado).
 */
export type WildBoard = {
  id: string; region: number; map: WildMapId; minLevel: number; maxLevel: number; chosenMap: WildMapId | null;
  total: number; pending: number; encounters: WildEncounter[];
  /** Espécies que moram neste mapa (só elas nascem). Mapas antigos não têm: valem todas as possíveis da região. */
  residents?: number[];
  /** Quantos podem estar soltos ao mesmo tempo neste mapa (sorteado entre o mínimo e o máximo da região). */
  capacity?: number;
};
/** O que o jogador escolhe na tela de configuração antes de procurar um mapa. */
export type WildSettings = { minLevel: number; maxLevel: number; map: WildMapId | null };

export const minWildLevel = 1;
const gymLevelCaps = [16, 22, 28, 34, 40, 46, 52, 58] as const;
const baseLevelCap = 10;
const defaultMinLevel = 2;

export const MAX_WILD_LEVEL = 100;
/** "Insígnias" que valem no Novo Jogo+: tudo liberado e sem limite de nível. */
export const postGameBadges = gymLevelCaps.length + 1;

/** As insígnias que contam para as regras de selvagens: no Novo Jogo+ (jogo zerado), todas as liberações valem. */
export function wildBadges(progress: { badges: number; cycle?: number }) {
  return (progress.cycle ?? 0) > 0 ? postGameBadges : progress.badges;
}

const kantoCircuit = challenges.regions.flatMap(({ circuits }) => circuits).find(({ id }) => id === 'kanto')!;

/** Nível máximo liberado: 10 antes do primeiro ginásio e sobe a cada insígnia; depois de zerar o jogo, não há limite (100). */
export function levelCap(badges: number) {
  if (badges >= postGameBadges) return MAX_WILD_LEVEL;
  return badges <= 0 ? baseLevelCap : gymLevelCaps[Math.min(gymLevelCaps.length, badges) - 1]!;
}

/**
 * Teto de nível de antes da régua única (só Kanto). Hoje só serve para guardar o piso dos saves antigos.
 * Era: as insígnias liberam até o nível do último líder; depois, cada membro da Elite dos 4 de
 * Kanto vencido libera o nível dele (65, 70, 80, 90) e o campeão libera o máximo. No Novo Jogo+ não há limite.
 */
export function legacyLevelCapOf(progress: { badges: number; cycle?: number; challenges?: { defeated: readonly string[] } }) {
  const base = levelCap(wildBadges(progress));
  const defeated = progress.challenges?.defeated ?? [];
  if (base >= MAX_WILD_LEVEL || defeated.includes(kantoCircuit.champion.slug)) return MAX_WILD_LEVEL;
  // A Elite é enfrentada em ordem, então vale o último membro vencido.
  const reached = kantoCircuit.elite.filter((member) => defeated.includes(member.slug)).map((member) => member.level);
  return Math.min(MAX_WILD_LEVEL, Math.max(base, ...reached));
}

type CapProgress = { badges: number; cycle?: number; challenges?: { defeated: readonly string[] }; ruler?: { floor: number; crowd?: { min: number; max: number; total: number } }; research?: Research };

/** Insígnias conquistadas em uma região (nas que têm dois circuitos, vale o mais avançado). Em Kanto, as do cartão. */
export function regionBadges(progress: CapProgress, region: number) {
  if ((progress.cycle ?? 0) > 0) return gymLevelCaps.length;
  if (region === 1) return Math.min(gymLevelCaps.length, progress.badges);
  const defeated = progress.challenges?.defeated ?? [];
  const gyms = challenges.regions[region - 1]?.circuits.map((circuit) => circuit.gyms.filter((gym) => defeated.includes(gym.slug)).length) ?? [];
  return Math.min(gymLevelCaps.length, Math.max(0, ...gyms));
}

/** Etapas da régua única: 4 por região (ginásios 1–4, ginásios 5–8, Elite dos 4 e campeão), 36 nas 9 regiões. */
export const rulerSteps = challenges.regions.length * 4;

/** Passos de uma região: 1 com 4 insígnias, 2 com as 8, 3 com a Elite dos 4 e 4 com o campeão. */
function regionSteps(progress: CapProgress, region: number) {
  const stage = regionStage({ cycle: progress.cycle ?? 0, challenges: { defeated: progress.challenges?.defeated ?? [] } }, region);
  if (stage >= 2) return stage + 1;
  const gyms = regionBadges(progress, region);
  return gyms >= gymLevelCaps.length ? 2 : gyms >= gymLevelCaps.length / 2 ? 1 : 0;
}

/** Onde o jogador está na régua única, de 0 a 36 (no Novo Jogo+, o fim). */
export function rulerStepOf(progress: CapProgress) {
  if ((progress.cycle ?? 0) > 0) return rulerSteps;
  return Math.min(rulerSteps, challenges.regions.reduce((sum, _, index) => sum + regionSteps(progress, index + 1), 0));
}

/** Nível máximo em cada passo: de 10 a 100, com curva suave entre os pontos. */
const capPoints = [[0, 10], [1, 20], [2, 30], [6, 55], [12, 70], [24, 85], [36, 100]] as const;
export function rulerCap(step: number) {
  const at = Math.min(rulerSteps, Math.max(0, step));
  const next = capPoints.findIndex(([point]) => point >= at);
  const [x1, y1] = capPoints[next]!;
  if (next === 0 || x1 === at) return y1;
  const [x0, y0] = capPoints[next - 1]!;
  return Math.round(y0 + ((y1 - y0) * (at - x0)) / (x1 - x0));
}

/**
 * Pokémon no mapa em cada passo da régua: `min`–`max` soltos ao mesmo tempo (sorteado a cada mapa) e `total` (quantos nascem ao todo).
 * Vai de 6 soltos e 16 no total até 12 e 36; o resto (até 30 e 90) vem das pesquisas Enxame e Reforço de população.
 */
export function rulerPopulation(step: number) {
  const at = Math.min(rulerSteps, Math.max(0, step));
  const max = 6 + Math.round((6 * at) / rulerSteps);
  return { min: max - 2, max, total: 16 + Math.round((20 * at) / rulerSteps) };
}

/**
 * Nível máximo liberado: o da régua e, nos saves de antes da régua, o piso que eles já tinham (`ruler.floor`).
 * Vale para o treino, as balas, as batalhas, as Expedições e os selvagens.
 */
export function levelCapOf(progress: CapProgress) {
  if ((progress.cycle ?? 0) > 0) return MAX_WILD_LEVEL;
  return Math.min(MAX_WILD_LEVEL, Math.max(rulerCap(rulerStepOf(progress)), progress.ruler?.floor ?? 0));
}
export const wildCap = levelCapOf;

/** Onde o jogador está na campanha: as insígnias liberam as evoluções; o teto de nível sobe com a Elite e os campeões. */
export type Standing = {
  badges: number; cap: number;
  /** passo na régua única (0–36): libera evoluções e dá peso às formas */ step: number;
  /** já pode escolher o bioma (venceu algum campeão) */ mapChoice?: boolean;
  /** espécies já capturadas: pesam menos ao sortear os moradores */ caught?: readonly number[];
  /** regiões com todos os ginásios vencidos: liberam lendários, místicos, Ultra Beasts e paradoxos delas */ rare?: readonly number[];
};
export const standingOf = (progress: CapProgress & { caughtSpecies?: readonly number[] }): Standing => ({
  badges: wildBadges(progress), cap: wildCap(progress), step: rulerStepOf(progress),
  mapChoice: progress.challenges ? mapChoiceRegions({ cycle: progress.cycle ?? 0, challenges: progress.challenges }).length > 0 : false,
  caught: progress.caughtSpecies ?? [],
  rare: progress.challenges ? rareRegionsOf({ cycle: progress.cycle ?? 0, challenges: progress.challenges, badges: progress.badges }) : [],
});

/** Regiões em que todos os ginásios já foram vencidos (no Novo Jogo+, todas): as espécies raras da região passam a poder aparecer. */
export const rareRegionsOf = (progress: CompletionProgress & { badges?: number }): number[] =>
  challenges.regions.map((_, index) => index + 1).filter((region) => regionStage(progress, region) >= 1 ||
    regionBadges({ badges: progress.badges ?? 0, cycle: progress.cycle, challenges: progress.challenges }, region) >= gymLevelCaps.length);

/** Deixa a faixa de níveis dentro do limite liberado, com o mínimo nunca acima do máximo. */
export function clampLevels(minLevel: number, maxLevel: number, cap: number): [number, number] {
  const clamp = (value: number) => Math.min(cap, Math.max(minWildLevel, Math.round(Number.isFinite(value) ? value : minWildLevel)));
  const max = clamp(maxLevel);
  return [Math.min(clamp(minLevel), max), max];
}

/** Configuração inicial: do nível 2 ao máximo liberado, mapa sorteado. */
export function defaultSettings(cap: number): WildSettings {
  const [minLevel, maxLevel] = clampLevels(defaultMinLevel, cap, cap);
  return { minLevel, maxLevel, map: null };
}

export function settingsOf(board: WildBoard, standing: Standing): WildSettings {
  const [minLevel, maxLevel] = clampLevels(board.minLevel, board.maxLevel, standing.cap);
  return { minLevel, maxLevel, map: canChooseMap(standing) ? board.chosenMap : null };
}

/** Regiões em que o mapa pode ser escolhido: as que já tiveram o Campeão vencido (todas no Novo Jogo+) e, com todas completas, o mapa misto. */
export function mapChoiceRegions(progress: CompletionProgress): number[] {
  const regions = challenges.regions.map((_, index) => index + 1).filter((region) => regionStage(progress, region) === 3);
  return mixedUnlocked(progress) ? [mixedRegion, ...regions] : regions;
}

/** Escolher o bioma (em vez de sorteá-lo) só é possível depois de vencer o primeiro Campeão. */
export const canChooseMap = (standing: Standing) => standing.mapChoice === true;

/** Todas as regiões: no mapa único nascem espécies de todas as gerações. */
export const allRegions: readonly number[] = challenges.regions.map((_, index) => index + 1);

/** Espécies que podem morar em um bioma agora (todas as gerações, com o estágio de evolução liberado pelas insígnias e as raras só das regiões com ginásios vencidos). */
export const speciesPool = (map: WildMapId, step: number, rare: readonly number[] = []) =>
  eligibleSpecies(map, mixedRegion, step, allRegions, rare).map(({ id }) => id);

/** Paradoxos (Paldea) e Ultra Beasts (Alola): contam como raros, como os lendários e místicos (`special`). */
const rareIds = new Set<number>([
  ...Array.from({ length: 12 }, (_, index) => 984 + index), 1005, 1006, 1009, 1010, 1020, 1021, 1022, 1023,
  ...Array.from({ length: 7 }, (_, index) => 793 + index), 803, 804, 805, 806,
]);
export const isRare = (species: WildSpecies) => species.special || rareIds.has(species.id);

/** Peso de uma espécie na escolha dos moradores: as primeiras formas pesam mais, e as evoluídas ganham peso conforme as insígnias; raras quase nunca. */
const stageWeights = [[1], [1, 0.5], [1, 0.6, 0.3], [1, 0.8, 0.6]] as const;
/** Passos da régua em que as evoluções entram: a segunda forma no 2, a terceira no 6. */
export const rareWeight = 0.1;
export function residentWeight(species: WildSpecies, step: number) {
  const weights = stageWeights[step < 2 ? 0 : step < 6 ? 1 : step < 12 ? 2 : 3];
  const stage = stageOf(species, allRegions);
  return (weights[Math.min(stage, weights.length - 1)] ?? 1) * (isRare(species) ? rareWeight : 1);
}

/** Quantas espécies moram em cada mapa e quanto uma espécie nova pesa a mais no sorteio dos moradores. */
export const residentsRange = { min: 15, max: 25 } as const;
export const newSpeciesWeight = 3;

/** Sorteia os moradores de um mapa: de 15 a 25 espécies da lista, e as que o jogador ainda não capturou pesam o triplo. */
export function rollResidents(pool: readonly number[], caught: ReadonlySet<number>, random: Random, weightOf: (id: number) => number = () => 1): number[] {
  const count = Math.min(pool.length, residentsRange.min + Math.floor(random() * (residentsRange.max - residentsRange.min + 1)));
  const left = pool.map((id) => ({ id, weight: (caught.has(id) ? 1 : newSpeciesWeight) * weightOf(id) }));
  const chosen: number[] = [];
  while (chosen.length < count) {
    let at = random() * left.reduce((sum, entry) => sum + entry.weight, 0);
    const index = Math.max(0, left.findIndex((entry) => (at -= entry.weight) < 0));
    chosen.push(left.splice(index, 1)[0]!.id);
  }
  return chosen.sort((a, b) => a - b);
}

/** Regiões liberadas: Kanto desde o começo e cada uma seguinte depois de vencer o campeão da anterior (no Novo Jogo+, todas). */
export function unlockedRegions(progress: CompletionProgress): number[] {
  const open = [1];
  for (let region = 1; region < challenges.regions.length && regionStage(progress, region) === 3; region += 1) open.push(region + 1);
  return open;
}

/** Passos 0–1: só as primeiras formas; 2–5: até a segunda; a partir do 6: todas. */
function maxStage(step: number) {
  return step < 2 ? 0 : step < 6 ? 1 : Infinity;
}

/** Estágio de evolução = pré-evoluções que existem em regiões liberadas. */
function stageOf(species: WildSpecies, unlocked: readonly number[]) {
  return species.pre.filter((id) => {
    const pre = getWildSpecies(id);
    return pre !== undefined && unlocked.includes(pre.region);
  }).length;
}

/** Todas as espécies que podem aparecer agora no mapa (qualquer tipo de mapa): regiões liberadas e estágio permitido pelas insígnias. */
export function spawnableSpecies(step: number, unlocked: readonly number[], rare: readonly number[] = []) {
  const limit = maxStage(step);
  return wildSpecies.filter((species) => (!isRare(species) || rare.includes(species.region)) && unlocked.includes(species.region) && stageOf(species, unlocked) <= limit);
}

export function eligibleSpecies(map: WildMapId, region: number, step: number, unlocked: readonly number[], rare: readonly number[] = []) {
  const types = wildMaps.find((entry) => entry.id === map)!.types as readonly string[];
  const limit = maxStage(step);
  return wildSpecies.filter((species) => (!isRare(species) || rare.includes(species.region)) && (region === mixedRegion ? unlocked.includes(species.region) : species.region === region) &&
    species.types.some((type) => types.includes(type)) && stageOf(species, unlocked) <= limit);
}

function pick<T>(items: readonly T[], random: Random): T {
  return items[Math.floor(random() * items.length)]!;
}

function sorteio(board: WildBoard, standing: Standing, random: Random, teamLevel?: number, horde: HordeOdds | null = null, extra: ExtraRolls = noExtraRolls): WildEncounter | null {
  const { map, region, encounters: alive } = board;
  const { step, cap } = standing;
  // Mapas antigos (sem moradores) sorteiam entre as espécies possíveis da região em que foram abertos.
  const pool = board.residents
    ? board.residents.flatMap((id) => getWildSpecies(id) ?? [])
    : eligibleSpecies(map, region, step, allRegions);
  if (!pool.length) return null;

  // Prefere uma espécie que ainda não esteja solta no mapa.
  const fresh = pool.filter((species) => !alive.some((encounter) => encounter.species === species.id));
  const species = pick(fresh.length ? fresh : pool, random);
  const [low, high] = clampLevels(board.minLevel, board.maxLevel, cap);
  const levelOf = () => teamLevel ?? low + Math.floor(random() * (high - low + 1));
  if (horde && random() < horde.chance) {
    return hordeEncounter(createUid(), species.id, rollMembers(Array.from({ length: hordeSize(horde, random) }, levelOf), random, extra.shiny(species.id), extra.shadow(species.id), extra.research));
  }
  return {
    id: createUid(),
    species: species.id,
    level: levelOf(),
    ...rollTraits(random, extra.shiny(species.id), extra.shadow(species.id), extra.research),
  };
}

/** Mapas da região em que há pelo menos uma espécie possível. */
export function availableMaps(region: number, step: number, unlocked: readonly number[]): WildMapId[] {
  return wildMapIds.filter((id) => eligibleSpecies(id as WildMapId, region, step, unlocked).length > 0) as WildMapId[];
}

/** Procura um mapa novo conforme a configuração. Sem mapa escolhido, sorteia entre os possíveis; os Pokémon aparecem aos poucos. */
export function searchMap(settings: WildSettings, standing: Standing, population: WildPopulation, random: Random = Math.random): WildBoard | string {
  const { step, cap } = standing;
  const maps = availableMaps(mixedRegion, step, allRegions);
  if (!maps.length) return 'Nenhum Pokémon aparece nos mapas ainda.';

  let map: WildMapId;
  if (settings.map) {
    if (!canChooseMap(standing)) return 'Escolher o bioma só será possível depois de vencer o primeiro Campeão.';
    if (!maps.includes(settings.map)) return 'Nenhum Pokémon aparece neste mapa ainda.';
    map = settings.map;
  } else {
    map = pick(maps, random);
  }

  const [minLevel, maxLevel] = clampLevels(settings.minLevel, settings.maxLevel, cap);
  return rollBoard(map, minLevel, maxLevel, settings.map, standing, population, random);
}

/** Um mapa novo do bioma `map`: sorteia os moradores e quantos podem estar soltos; os Pokémon aparecem aos poucos. */
export function rollBoard(
  map: WildMapId, minLevel: number, maxLevel: number, chosenMap: WildMapId | null, standing: Standing, population: WildPopulation, random: Random = Math.random,
): WildBoard {
  return {
    id: createUid(), region: mixedRegion, map, minLevel, maxLevel, chosenMap,
    total: population.total, pending: population.total, encounters: [],
    residents: rollResidents(speciesPool(map, standing.step, standing.rare), new Set(standing.caught), random,
      (id) => residentWeight(getWildSpecies(id)!, standing.step)),
    capacity: population.min + Math.floor(random() * (population.max - population.min + 1)),
  };
}

export function pendingSpawns(board: WildBoard, population: WildPopulation) {
  return board.pending + Math.max(0, population.total - board.total);
}

/** Quantos podem estar soltos neste mapa: o sorteado na procura (mapas antigos: o máximo da região), nunca abaixo do mínimo atual. */
export const boardCapacity = (board: WildBoard, population: WildPopulation) =>
  Math.min(population.max, Math.max(board.capacity ?? population.max, population.min));

export function canSpawn(board: WildBoard, population: WildPopulation) {
  return board.encounters.length < boardCapacity(board, population) && pendingSpawns(board, population) > 0;
}

/** No Novo Jogo+, a média da equipe define o nível e cada vaga pode ser reposta indefinidamente. */
export function spawnNext(board: WildBoard, standing: Standing, population: WildPopulation, teamLevel?: number, random: Random = Math.random, horde: HordeOdds | null = null, extra: ExtraRolls = noExtraRolls): WildBoard | null {
  if (!canSpawn(board, population)) return null;
  const encounter = sorteio(board, standing, random, teamLevel, horde, extra);
  if (!encounter) return null;
  return {
    ...board, total: Math.max(board.total, population.total),
    pending: pendingSpawns(board, population) - 1,
    encounters: [...board.encounters, encounter],
  };
}

/** Mapa concluído: nada mais vai aparecer e não sobrou nenhum Pokémon. */
export function isCleared(board: WildBoard, population: WildPopulation) {
  return pendingSpawns(board, population) === 0 && board.encounters.length === 0;
}

export function removeEncounter(board: WildBoard, id: string): WildBoard {
  return { ...board, encounters: board.encounters.filter((encounter) => encounter.id !== id) };
}

// ---------- Leitura de dados salvos ----------

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function readWild(value: unknown): WildBoard | null {
  if (!isRecord(value) || !Array.isArray(value.encounters)) return null;
  const { id, region, map, pending } = value;
  const total = typeof value.total === 'number' && Number.isSafeInteger(value.total) &&
    value.total >= 1 && value.total <= maximumSpawns ? value.total : initialSpawns;
  if (typeof id !== 'string' || !id || typeof region !== 'number' || !Number.isSafeInteger(region) || region < 0 || region > 9 ||
      typeof map !== 'string' || !wildMapIds.includes(map) ||
      typeof pending !== 'number' || !Number.isSafeInteger(pending) || pending < 0 || pending > total) return null;

  const ids = new Set<string>();
  const encounters = value.encounters.flatMap((entry: unknown): WildEncounter[] => {
    if (!isRecord(entry)) return [];
    const { id: encounterId, species, level } = entry;
    if (typeof encounterId !== 'string' || !encounterId || ids.has(encounterId) || typeof species !== 'number' ||
        !getWildSpecies(species) || typeof level !== 'number' || !Number.isSafeInteger(level)) return [];
    ids.add(encounterId);
    const members = Array.isArray(entry.horde) ? entry.horde.slice(0, hordeMaxSize).flatMap((member: unknown, index): HordeMember[] => {
      // Hordas salvas antes do brilho aparecer no mapa guardavam só o nível: o brilho e os IVs são sorteados na leitura.
      if (typeof member === 'number' && Number.isSafeInteger(member)) return rollMembers([Math.min(100, Math.max(1, member))], Math.random);
      if (!isRecord(member) || typeof member.level !== 'number' || !Number.isSafeInteger(member.level)) return [];
      const shadow = member.shadow === true;
      return [{ level: Math.min(100, Math.max(1, member.level)), shiny: member.shiny === true, ...(shadow ? { shadow } : {}), ivs: shadow ? perfectIvs() : readIvs(member.ivs, `${encounterId}:${index}`) }];
    }).sort((a, b) => rank(b) - rank(a)) : [];
    if (members.length >= hordeMinSize) return [hordeEncounter(encounterId, species, members)];
    return [{
      id: encounterId, species, level: Math.min(100, Math.max(1, level)), shiny: entry.shiny === true,
      ...(entry.shadow === true ? { shadow: true } : {}),
      ivs: entry.shadow === true ? perfectIvs() : readIvs(entry.ivs, encounterId),
    }];
  }).slice(0, maximumCapacity);

  // Mapas salvos antes da configuração não guardam os níveis: valem do 2 ao máximo liberado (ajustado ao sortear).
  const whole = (entry: unknown, fallback: number) =>
    typeof entry === 'number' && Number.isSafeInteger(entry) && entry >= 1 && entry <= 100 ? entry : fallback;
  const residents = Array.isArray(value.residents)
    ? [...new Set(value.residents.filter((entry: unknown): entry is number => typeof entry === 'number' && getWildSpecies(entry) !== undefined))].slice(0, 40) : [];
  const chosenMap = typeof value.chosenMap === 'string' && wildMapIds.includes(value.chosenMap) ? value.chosenMap as WildMapId : null;
  return {
    id, region, map: map as WildMapId, minLevel: whole(value.minLevel, defaultMinLevel), maxLevel: whole(value.maxLevel, 100),
    chosenMap, total, pending, encounters,
    ...(residents.length ? { residents } : {}),
    ...(typeof value.capacity === 'number' && Number.isSafeInteger(value.capacity) && value.capacity >= 1 && value.capacity <= maximumCapacity ? { capacity: value.capacity } : {}),
  };
}

// ---------- Chances (para mostrar na configuração) ----------

let naturalStarOdds: number[] | null = null;

/** Chance natural de cada nível de estrela (índice 0–4) só com IVs sorteados; 4★ natural é praticamente impossível. */
export function starOdds(): number[] {
  if (naturalStarOdds) return naturalStarOdds;
  // Distribuição da soma de seis IVs (0–31) por convolução.
  let sums = [1];
  for (let step = 0; step < 6; step += 1) {
    const next = new Array<number>(sums.length + 31).fill(0);
    sums.forEach((count, total) => { for (let iv = 0; iv <= 31; iv += 1) next[total + iv]! += count; });
    sums = next;
  }
  const all = 32 ** 6;
  const atLeast = (minimum: number) => sums.slice(minimum).reduce((sum, count) => sum + count, 0) / all;
  const reached = [1, ...starThresholds.map(atLeast)];
  naturalStarOdds = reached.map((value, stars) => value - (reached[stars + 1] ?? 0));
  return naturalStarOdds;
}

/** Chance de um selvagem sair com pelo menos `stars` estrelas, contando os IVs perfeitos garantidos. */
export function chanceOfStars(stars: 3 | 4) {
  const odds = starOdds();
  const natural = stars === 3 ? odds[3]! + odds[4]! : odds[4]!;
  return perfectChance + (1 - perfectChance) * natural;
}

