// Destinos, pesquisas e o formato salvo das Expedições, com a leitura segura dele (sem as regras, para o carregamento inicial ficar leve).
import { readPokemon, type OwnedPokemon } from './pokemon-collection';

export type Stacks = readonly (readonly [item: string, quantity: number])[];
/** `essence` = uma essência de IV sorteada por unidade; `stone` = uma pedra de evolução sorteada. */
export type Destination = {
  id: string; name: string; minutes: number; badges: number; kantoChampion?: boolean; max: number; minLevel: number;
  type?: { id: string; count: number }; power: number; money: number; items: Stacks;
  rare: { item: string; quantity: number; chance: number }; shiny?: boolean; shadow?: boolean; doubleCatch?: boolean;
};

export const destinations: readonly Destination[] = [
  { id: 'vale', name: 'Vale Verdejante', minutes: 10, badges: 1, max: 5, minLevel: 1, power: 200, money: 600,
    items: [['poke-ball', 5], ['great-ball', 2]], rare: { item: 'exp-candy-m', quantity: 1, chance: 0.08 } },
  { id: 'mata', name: 'Mata Secreta', minutes: 15, badges: 2, max: 8, minLevel: 15, type: { id: 'grass', count: 3 }, power: 600, money: 1200,
    items: [['super-potion', 3], ['exp-candy-p', 4]], rare: { item: 'exp-candy-g', quantity: 1, chance: 0.08 } },
  { id: 'caverna', name: 'Caverna Ardente', minutes: 20, badges: 3, max: 10, minLevel: 20, type: { id: 'fire', count: 4 }, power: 900, money: 2000,
    items: [['exp-candy-m', 4]], rare: { item: 'essence', quantity: 1, chance: 0.1 } },
  { id: 'deserto', name: 'Santuário do Deserto', minutes: 25, badges: 4, max: 15, minLevel: 28, type: { id: 'ground', count: 6 }, power: 1700, money: 3200,
    items: [['ultra-ball', 8]], rare: { item: 'stone', quantity: 1, chance: 0.1 } },
  { id: 'gruta', name: 'Gruta Gélida', minutes: 30, badges: 5, max: 20, minLevel: 34, type: { id: 'ice', count: 8 }, power: 2800, money: 4500,
    items: [['revive', 3], ['exp-candy-m', 6]], rare: { item: 'rare-candy', quantity: 1, chance: 0.12 } },
  { id: 'ilha', name: 'Ilha das Marés', minutes: 35, badges: 6, max: 25, minLevel: 40, type: { id: 'water', count: 10 }, power: 4000, money: 7000,
    items: [['ultra-ball', 12], ['hyper-potion', 6]], rare: { item: 'max-revive', quantity: 1, chance: 0.15 }, shiny: true },
  { id: 'usina', name: 'Usina Abandonada', minutes: 40, badges: 7, max: 30, minLevel: 45, type: { id: 'electric', count: 12 }, power: 5500, money: 10000,
    items: [['essence', 4], ['exp-candy-g', 4]], rare: { item: 'exp-candy-gg', quantity: 1, chance: 0.15 }, shiny: true },
  { id: 'assombrada', name: 'Torre Assombrada', minutes: 50, badges: 8, max: 40, minLevel: 52, type: { id: 'ghost', count: 16 }, power: 8500, money: 16000,
    items: [['exp-candy-g', 6], ['rare-candy', 2]], rare: { item: 'rare-candy', quantity: 3, chance: 0.18 }, shiny: true, shadow: true, doubleCatch: true },
  { id: 'ninho', name: 'Ninho do Dragão', minutes: 60, badges: 8, kantoChampion: true, max: 50, minLevel: 60, type: { id: 'dragon', count: 12 }, power: 12000, money: 25000,
    items: [['rare-candy', 5], ['essence', 5], ['exp-candy-gg', 2]], rare: { item: 'master-ball', quantity: 1, chance: 0.05 }, shiny: true, shadow: true, doubleCatch: true },
];

export const getDestination = (id: string) => destinations.find((entry) => entry.id === id);

// ---------- pesquisas ----------

export const researches = [
  { id: 'mastery', name: 'Domínio de expedição', effect: '+7% de saque por nível', costs: [20000, 40000, 80000, 160000, 320000] },
  { id: 'treasure', name: 'Faro para tesouros', effect: '+2 pontos na chance do prêmio raro por nível (exceto Master Bola)', costs: [50000, 150000, 400000] },
  { id: 'training', name: 'Treino de campo', effect: 'XP de 5.000, 10.000 ou 15.000 a cada 10 minutos, dividido pelo grupo', costs: [30000, 90000, 250000] },
] as const;
export type ResearchId = (typeof researches)[number]['id'];
export type Research = Record<ResearchId, number>;
export const trainingXp = [0, 5000, 10000, 15000] as const;

export type Loot = { percent: number; money: number; items: [string, number][]; rare: string | null; xp: number; pokemon: OwnedPokemon[] };
export type ActiveExpedition = { destination: string; hard: boolean; members: string[]; startedAt: number; endsAt: number; loot: Loot };
export type LastExpedition = { destination: string; hard: boolean; members: string[] };
export type ExpeditionState = { research: Research; active?: ActiveExpedition; last?: LastExpedition; /** Pokémon que voltaram e esperam vaga no PC */ waiting: OwnedPokemon[] };

export const emptyExpedition = (): ExpeditionState => ({ research: { mastery: 0, treasure: 0, training: 0 }, waiting: [] });
export const expeditionOf = (progress: { expedition?: ExpeditionState }) => progress.expedition ?? emptyExpedition();

// ---------- leitura do save ----------

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const count = (value: unknown, max = 1e12) => (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? Math.min(max, value) : 0);
const names = (value: unknown) => Array.isArray(value) ? [...new Set(value.filter((entry): entry is string => typeof entry === 'string'))].slice(0, 50) : [];
const pokemonList = (value: unknown) => Array.isArray(value) ? value.slice(0, 500).flatMap((entry) => {
  const pokemon = readPokemon(entry);
  return pokemon ? [pokemon] : [];
}) : [];

function readLoot(value: unknown): Loot {
  const loot = isRecord(value) ? value : {};
  const items = Array.isArray(loot.items) ? loot.items.flatMap((entry: unknown): [string, number][] =>
    Array.isArray(entry) && typeof entry[0] === 'string' && /^[a-z0-9-]{1,40}$/.test(entry[0]) && count(entry[1]) > 0 ? [[entry[0], count(entry[1], 9999)]] : []) : [];
  return { percent: count(loot.percent, 200), money: count(loot.money, 1e9), items, rare: typeof loot.rare === 'string' ? loot.rare : null,
    xp: count(loot.xp, 1e8), pokemon: pokemonList(loot.pokemon) };
}

export function readExpedition(value: unknown): ExpeditionState | undefined {
  if (!isRecord(value)) return;
  const raw = isRecord(value.research) ? value.research : {};
  const research = Object.fromEntries(researches.map((entry) => [entry.id, count(raw[entry.id], entry.costs.length)])) as Research;
  const run = isRecord(value.active) ? value.active : null;
  const active = run && typeof run.destination === 'string' && getDestination(run.destination)
    ? { destination: run.destination, hard: run.hard === true, members: names(run.members), startedAt: count(run.startedAt), endsAt: count(run.endsAt), loot: readLoot(run.loot) }
    : undefined;
  const previous = isRecord(value.last) ? value.last : null;
  const last = previous && typeof previous.destination === 'string' && getDestination(previous.destination)
    ? { destination: previous.destination, hard: previous.hard === true, members: names(previous.members) } : undefined;
  return { research, waiting: pokemonList(value.waiting), ...(active ? { active } : {}), ...(last ? { last } : {}) };
}
