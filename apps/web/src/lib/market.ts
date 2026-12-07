// Mercado Pokémon: ofertas premium que renovam a cada hora (os fixados ficam), encomenda de qualquer espécie e venda de Pokémon.
// Todas as espécies nascem nos mapas, então o Mercado vende o que o mapa não dá: Pokémon brilhantes, Shadow, perfeitos e raros
// já prontos, e a escolha exata da espécie. Tudo aqui é puro: o sorteio recebe a função aleatória.
import { getWildSpecies } from '@pokesim-evolution/data/wild-species';
import type { GameState, GameUpdate } from './game-state';
import { ivStars, perfectIvs, readIvs, rollIvs, type Ivs, type Random } from './ivs';
import { addPokemon, createPokemon, createUid, pokedexTotal, removePokemon, type OwnedPokemon } from './pokemon-collection';
import { haggleDiscountPerLevel, rareOffersAt, refreshDiscountPerLevel, researchLevel, salesBonusPerLevel, type Research } from './research';
import { allRegions, isRare, rareRegionsOf, rulerStepOf, spawnableSpecies } from './wild';

export const marketRefreshMs = 60 * 60 * 1000;
export const marketRefreshPrice = 3_000;
export const marketBasePrice = 10_000;
const minRefreshPrice = 500;

export type OfferKind = 'perfect' | 'shiny' | 'shadow' | 'rare';
/** Ofertas premium por hora, sem pesquisa: 3 perfeitas (4★), 3 brilhantes e 2 Shadow. */
const baseSlots: readonly OfferKind[] = ['perfect', 'perfect', 'perfect', 'shiny', 'shiny', 'shiny', 'shadow', 'shadow'];
/** As ofertas extras do Estoque ampliado seguem esta ordem. */
const extraSlots: readonly OfferKind[] = ['shiny', 'perfect', 'shadow'];

export type MarketEntry = {
  id: string; species: number; shiny: boolean; shadow?: boolean; rare?: boolean; kind?: OfferKind; ivs: Ivs; price: number; available: boolean; favorite: boolean;
};
export type MarketStock = { period: number; entries: MarketEntry[] };

type Owner = { research?: Research };
type Progress = Owner & Parameters<typeof rareRegionsOf>[0] & Parameters<typeof rulerStepOf>[0];

export const marketPeriod = (now: number) => Math.floor(now / marketRefreshMs);
export const msUntilRefresh = (now: number) => (marketPeriod(now) + 1) * marketRefreshMs - now;

// ---------- preços e pesquisas do Mercado ----------

/** Desconto da Negociação sobre qualquer compra (3% por nível). */
export const discountMultiplier = (progress: Owner) => 1 - haggleDiscountPerLevel * researchLevel(progress, 'haggle');
export const discounted = (progress: Owner, price: number) => Math.floor(price * discountMultiplier(progress));
/** Bônus da Valorização sobre a venda (5% por nível). */
export const salesMultiplier = (progress: Owner) => 1 + salesBonusPerLevel * researchLevel(progress, 'sales');
export const refreshPriceOf = (progress: Owner) => Math.max(minRefreshPrice, marketRefreshPrice - refreshDiscountPerLevel * researchLevel(progress, 'refresh'));

/** Quantas ofertas premium há por hora: as 8 de base, mais uma por nível do Estoque ampliado e as raras do Colecionador. */
export function marketSlots(progress: Owner): OfferKind[] {
  const extra = Array.from({ length: researchLevel(progress, 'stock') }, (_, index) => extraSlots[index % extraSlots.length]!);
  const rares = Array.from({ length: rareOffersAt(researchLevel(progress, 'rarity')) }, () => 'rare' as const);
  return [...baseSlots, ...extra, ...rares];
}

/**
 * Preço de uma oferta (antes do desconto): ₽ 10.000; brilhante ×12; Shadow ×6; raro ×8; 3★ ×1,5 e 4★ ×2,5.
 * São Pokémon já prontos, com a qualidade garantida.
 */
export function marketPrice(shiny: boolean, stars: number, shadow = false, rare = false) {
  return Math.floor(marketBasePrice * (shiny ? 12 : 1) * (shadow ? 6 : 1) * (rare ? 8 : 1) * (stars === 4 ? 2.5 : stars === 3 ? 1.5 : 1));
}

/** Reajusta o preço de ofertas guardadas pela regra atual (ofertas do Mercado antigo tinham outra conta). */
export const repriceEntries = (entries: readonly MarketEntry[]): MarketEntry[] =>
  entries.map((entry) => {
    const price = marketPrice(entry.shiny, ivStars(entry.ivs), entry.shadow, entry.rare);
    return price === entry.price ? entry : { ...entry, price };
  });

// ---------- encomenda ----------

export const orderQualities = [
  { id: 'comum', name: 'Comum', stars: 2, factor: 1, text: '2★ ou mais de IVs' },
  { id: 'boa', name: 'Boa', stars: 3, factor: 2, text: '3★ ou mais de IVs' },
  { id: 'perfeita', name: 'Perfeita', stars: 4, factor: 6, text: '4★: IVs perfeitos' },
] as const;
export type OrderQuality = (typeof orderQualities)[number]['id'];

/** Preço base de uma espécie encomendada: ₽ 3.000 na primeira forma, ₽ 6.000 na segunda, ₽ 10.000 na terceira e ₽ 60.000 nas raras. */
export function orderBasePrice(species: number) {
  const entry = getWildSpecies(species);
  if (!entry) return 0;
  if (isRare(entry)) return 60_000;
  return [3_000, 6_000, 10_000][Math.min(2, entry.pre.length)]!;
}

export const orderPrice = (progress: Owner, species: number, quality: OrderQuality) =>
  discounted(progress, orderBasePrice(species) * orderQualities.find((entry) => entry.id === quality)!.factor);

/** Espécies que podem ser encomendadas agora: as que o progresso já deixa nascer (evoluções pela régua, raras pelos ginásios). */
export function orderableSpecies(progress: Progress): number[] {
  return spawnableSpecies(rulerStepOf(progress), allRegions, rareRegionsOf(progress)).map(({ id }) => id);
}

/** Encomenda uma espécie: chega no nível 1, numa Poké Bola, com os IVs da qualidade escolhida. */
export function orderPokemon(species: number, quality: OrderQuality, random: Random = Math.random): GameUpdate {
  return (state) => {
    if (!orderableSpecies(state.progress).includes(species)) return 'Esta espécie ainda não pode ser encomendada.';
    const price = orderPrice(state.progress, species, quality);
    if (state.progress.money < price) return 'Dinheiro insuficiente.';
    const { stars } = orderQualities.find((entry) => entry.id === quality)!;
    let ivs = stars === 4 ? perfectIvs() : rollIvs(random);
    while (ivStars(ivs) < stars) ivs = rollIvs(random);
    return receive(state, species, { ivs, shiny: false }, price);
  };
}

// ---------- venda ----------

/** Valor base de cada bola na venda (preço do jogo antigo); as demais bolas valem como a Poké Bola. */
const ballSalePrices: Record<string, number> = { 'poke-ball': 200, 'great-ball': 600, 'ultra-ball': 1200 };

export type SaleInput = { level: number; ball?: string | null; legendary: boolean; shiny: boolean; ivStars: number };

/** Valor de venda: (bola ÷ 2 + 10 por nível) × lendário (×3) × shiny (×10) × IVs (3★ ×1,5; 4★ ×2). Master Bola: 20 por nível. */
export function saleValue(input: SaleInput) {
  const ball = input.ball ?? 'poke-ball';
  const base = ball === 'master-ball' ? input.level * 20 : (ballSalePrices[ball] ?? ballSalePrices['poke-ball']!) / 2 + input.level * 10;
  const ivs = input.ivStars === 4 ? 2 : input.ivStars === 3 ? 1.5 : 1;
  return Math.floor(base * (input.legendary ? 3 : 1) * (input.shiny ? 10 : 1) * ivs);
}

/** Quanto rende um Pokémon; `bonus` é o da Valorização (veja `salesMultiplier`). */
export function pokemonValue(pokemon: OwnedPokemon, bonus = 1) {
  return Math.floor(saleValue({
    level: pokemon.level, ball: pokemon.ball, shiny: pokemon.shiny, ivStars: ivStars(pokemon.ivs),
    legendary: Boolean(getWildSpecies(pokemon.species)?.special),
  }) * bonus);
}

// ---------- estoque premium ----------

function rollOffer(kind: OfferKind, taken: ReadonlySet<number>, random: Random, normal: readonly number[], rarePool: readonly number[]): MarketEntry | null {
  const source = (kind === 'rare' ? rarePool : normal).filter((id) => !taken.has(id));
  if (!source.length) return null;
  const species = source[Math.floor(random() * source.length)]!;
  const shiny = kind === 'shiny';
  const shadow = kind === 'shadow';
  // Perfeita e Shadow vêm com IVs perfeitos; as demais, com ao menos 2★ (raras, 3★).
  const floor = kind === 'rare' ? 3 : 2;
  let ivs = kind === 'perfect' || shadow ? perfectIvs() : rollIvs(random);
  while (ivStars(ivs) < floor) ivs = rollIvs(random);
  const rare = kind === 'rare';
  return {
    id: createUid(), species, shiny, ...(shadow ? { shadow } : {}), ...(rare ? { rare } : {}), kind, ivs, available: true, favorite: false,
    price: marketPrice(shiny, ivStars(ivs), shadow, rare),
  };
}

function rollEntries(kinds: readonly OfferKind[], taken: ReadonlySet<number>, random: Random, progress: Progress): MarketEntry[] {
  const step = rulerStepOf(progress);
  const rareRegions = rareRegionsOf(progress);
  const normal = spawnableSpecies(step, allRegions).filter((species) => !isRare(species)).map(({ id }) => id);
  const rare = spawnableSpecies(step, allRegions, rareRegions).filter(isRare).map(({ id }) => id);
  const used = new Set(taken);
  const entries: MarketEntry[] = [];
  for (const kind of kinds) {
    // Sem raro disponível, a vaga vira uma oferta perfeita.
    const entry = rollOffer(kind, used, random, normal, rare) ?? (kind === 'rare' ? rollOffer('perfect', used, random, normal, rare) : null);
    if (!entry) continue;
    used.add(entry.species);
    entries.push(entry);
  }
  return entries;
}

/** Tipos de oferta que ainda faltam, descontando os que os Pokémon guardados já cobrem. */
function missingKinds(slots: readonly OfferKind[], kept: readonly MarketEntry[]): OfferKind[] {
  const left = [...slots];
  for (const entry of kept) {
    const at = entry.kind ? left.indexOf(entry.kind) : left.length - 1;
    if (at >= 0) left.splice(at, 1);
  }
  return left;
}

/** O estoque precisa ser renovado (virou a hora) ou completado? */
export function needsSync(stock: MarketStock | null, now: number, progress: Owner) {
  return !stock || stock.period !== marketPeriod(now) || stock.entries.length < marketSlots(progress).length;
}

/** Estoque atual: na virada da hora só os fixados (ainda à venda) ficam; faltando ofertas, completa. */
export function syncStock(stock: MarketStock | null, now: number, progress: Progress, random: Random = Math.random): MarketStock {
  const period = marketPeriod(now);
  const kept = repriceEntries(!stock ? [] : stock.period === period ? stock.entries : stock.entries.filter((entry) => entry.favorite && entry.available));
  const entries = [...kept, ...rollEntries(missingKinds(marketSlots(progress), kept), new Set(kept.map((entry) => entry.species)), random, progress)];
  return { period, entries };
}

function withMarket(state: GameState, market: MarketStock): GameState {
  return { ...state, progress: { ...state.progress, market } };
}

/** Garante o estoque da hora ao abrir o mercado (e quando a hora vira). */
export function openMarket(now: number): GameUpdate {
  return (state) => (needsSync(state.progress.market, now, state.progress) ? withMarket(state, syncStock(state.progress.market, now, state.progress)) : state);
}

/** Troca o estoque (₽ 3.000, menos com a Renovação barata); os fixados ficam. */
export function refreshMarket(now: number): GameUpdate {
  return (state) => {
    const price = refreshPriceOf(state.progress);
    if (state.progress.money < price) return `São necessários ₽ ${price.toLocaleString('pt-BR')} para atualizar o estoque.`;
    const current = syncStock(state.progress.market, now, state.progress);
    const kept = current.entries.filter((entry) => entry.favorite && entry.available);
    const entries = [...kept, ...rollEntries(missingKinds(marketSlots(state.progress), kept), new Set(kept.map((entry) => entry.species)), Math.random, state.progress)];
    return { ...state, progress: { ...state.progress, money: state.progress.money - price, market: { period: current.period, entries } } };
  };
}

/** Fixa (ou solta) um Pokémon do estoque: ele sobrevive às renovações até ser comprado. */
export function pinEntry(id: string, favorite: boolean, now: number): GameUpdate {
  return (state) => {
    const stock = syncStock(state.progress.market, now, state.progress);
    const entry = stock.entries.find((item) => item.id === id);
    if (!entry) return 'Este Pokémon não está mais no estoque.';
    if (!entry.available) return 'Um Pokémon comprado não pode ser fixado.';
    return withMarket(state, { ...stock, entries: stock.entries.map((item) => (item.id === id ? { ...item, favorite } : item)) });
  };
}

/** Entrega o Pokémon comprado ou encomendado: nível 1, numa Poké Bola, e a espécie entra na Pokédex. */
function receive(state: GameState, species: number, traits: { ivs: Ivs; shiny: boolean; shadow?: boolean }, price: number, market?: MarketStock): GameState | string {
  const collection = addPokemon(state.collection, createPokemon(species, { level: 1, shiny: traits.shiny, shadow: traits.shadow, ivs: traits.ivs, ball: 'poke-ball' }));
  if (typeof collection === 'string') return collection;
  const { progress } = state;
  return {
    ...state, collection,
    progress: {
      ...progress, money: progress.money - price,
      caughtSpecies: progress.caughtSpecies.includes(species) ? progress.caughtSpecies : [...progress.caughtSpecies, species],
      ...(market ? { market } : {}),
    },
  };
}

/** Compra uma oferta do estoque (com o desconto da Negociação): ela chega no nível 1, com os IVs mostrados, numa Poké Bola. */
export function buyEntry(id: string, now: number): GameUpdate {
  return (state) => {
    const stock = syncStock(state.progress.market, now, state.progress);
    const entry = stock.entries.find((item) => item.id === id);
    if (!entry) return 'Este Pokémon não está mais no estoque. Veja as novas ofertas.';
    if (!entry.available) return 'Este Pokémon já foi comprado.';
    const price = discounted(state.progress, entry.price);
    if (state.progress.money < price) return 'Dinheiro insuficiente.';
    return receive(state, entry.species, entry, price, { ...stock, entries: stock.entries.map((item) => (item.id === id ? { ...item, available: false, favorite: false } : item)) });
  };
}

/** Vende Pokémon da equipe ou do PC. Favoritos ficam, e a equipe não pode ficar vazia. */
export function sellPokemon(uids: readonly string[]): GameUpdate {
  return (state) => {
    if (uids.length === 0) return 'Escolha ao menos um Pokémon.';
    const result = removePokemon(state.collection, uids);
    if (typeof result === 'string') return result;
    if (result.removed.length === 0) return 'Remova a marca de favorito antes de vender este Pokémon.';
    const bonus = salesMultiplier(state.progress);
    const total = result.removed.reduce((sum, pokemon) => sum + pokemonValue(pokemon, bonus), 0);
    return { ...state, collection: result.collection, progress: { ...state.progress, money: state.progress.money + total } };
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const kinds: readonly string[] = ['perfect', 'shiny', 'shadow', 'rare'];

function readEntry(value: unknown): MarketEntry | null {
  if (!isRecord(value) || typeof value.id !== 'string' || !value.id) return null;
  const { species, price } = value;
  if (typeof species !== 'number' || !Number.isSafeInteger(species) || species < 1 || species > pokedexTotal) return null;
  if (typeof price !== 'number' || !Number.isSafeInteger(price) || price < 0) return null;
  return {
    id: value.id, species, price, shiny: value.shiny === true, ...(value.shadow === true ? { shadow: true } : {}), ...(value.rare === true ? { rare: true } : {}),
    ...(typeof value.kind === 'string' && kinds.includes(value.kind) ? { kind: value.kind as OfferKind } : {}),
    ivs: value.shadow === true ? perfectIvs() : readIvs(value.ivs, value.id),
    available: value.available !== false, favorite: value.favorite === true,
  };
}

export function readMarket(value: unknown): MarketStock | null {
  if (!isRecord(value) || typeof value.period !== 'number' || !Number.isSafeInteger(value.period) || !Array.isArray(value.entries)) return null;
  const entries = value.entries.slice(0, 40).map(readEntry).filter((entry): entry is MarketEntry => entry !== null);
  return { period: value.period, entries };
}

