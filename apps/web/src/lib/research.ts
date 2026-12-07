// Pesquisas: bônus permanentes comprados com dinheiro, separados por tipo. Cada pesquisa tem níveis liberados, que só
// pedem dinheiro, e níveis extras travados por um desafio da jornada.
import challenges from '@pokesim-evolution/data/challenges';
import type { GameState, GameUpdate } from './game-state';
import type { JourneyProgress } from './journey-saves';
import { statKeys, maxIv, type Ivs, type Random } from './ivs';
import { rollTreasure } from './treasures';

export const researchTypes = [
  { id: 'batalha', name: 'Batalha' },
  { id: 'captura', name: 'Captura' },
  { id: 'coleta', name: 'Coleta' },
  { id: 'expedicao', name: 'Expedição' },
  { id: 'mapa', name: 'Mapa' },
  { id: 'mercado', name: 'Mercado' },
] as const;
export type ResearchType = (typeof researchTypes)[number]['id'];

// ---------- desafios que destravam os níveis extras ----------

type Progress = Pick<JourneyProgress, 'badges' | 'cycle' | 'challenges' | 'stats' | 'caughtSpecies' | 'missions' | 'tower'>;
const kantoChampion = challenges.regions.flatMap(({ circuits }) => circuits).find(({ id }) => id === 'kanto')!.champion.slug;
const lifetime = (progress: Progress, id: string) => progress.missions?.lifetime.counts[id] ?? 0;

const counters = {
  wins: { value: (p: Progress) => p.stats.wins, text: (n: number) => `Vença ${n} batalhas` },
  defeat: { value: (p: Progress) => lifetime(p, 'defeat'), text: (n: number) => `Derrote ${n} Pokémon selvagens` },
  captures: { value: (p: Progress) => p.stats.captures, text: (n: number) => `Capture ${n} Pokémon` },
  trainers: { value: (p: Progress) => p.stats.trainersDefeated, text: (n: number) => `Vença ${n} treinadores` },
  badges: { value: (p: Progress) => (p.cycle > 0 ? 8 : p.badges), text: (n: number) => `Conquiste ${n} insígnias` },
  champion: { value: (p: Progress) => Number(p.cycle > 0 || p.challenges.defeated.includes(kantoChampion)), text: () => 'Vença o campeão de Kanto' },
  dex: { value: (p: Progress) => p.caughtSpecies.length, text: (n: number) => `Registre ${n} espécies na Pokédex` },
  cups: { value: (p: Progress) => p.stats.tournamentTitles, text: (n: number) => `Vença ${n} torneios` },
  bosses: { value: (p: Progress) => lifetime(p, 'boss'), text: (n: number) => `Derrote ${n} chefes` },
  hordes: { value: (p: Progress) => lifetime(p, 'horde'), text: (n: number) => `Vença ${n} hordas` },
  tower: { value: (p: Progress) => p.tower?.record ?? 0, text: (n: number) => `Faça ${n} vitórias seguidas na Torre` },
} as const;
export type Challenge = readonly [counter: keyof typeof counters, target: number];

export const challengeText = ([counter, target]: Challenge) => counters[counter].text(target);
export const challengeValue = (progress: Progress, [counter, target]: Challenge) => Math.min(target, counters[counter].value(progress));
export const challengeDone = (progress: Progress, challenge: Challenge) => challengeValue(progress, challenge) >= challenge[1];

// ---------- as pesquisas ----------

type Definition = {
  id: string; type: ResearchType; name: string; description: string;
  /** o bônus no nível dado, em texto */
  bonus: (level: number) => string;
  /** preço de cada nível liberado */
  costs: readonly number[];
  /** níveis extras: preço e o desafio que destrava */
  extra: readonly (readonly [cost: number, challenge: Challenge])[];
};

const percent = (value: number) => `${Math.round(value * 100)}%`;
export const trainingXp = [0, 5000, 10000, 15000, 20000, 25000] as const;
export const xpPerLevel = 0.05;
export const moneyPerLevel = 0.05;
export const rarePerLevel = 0.1;
/** Sem pesquisa, o selvagem derrotado já pode deixar um suprimento e um tesouro; o Coletor aumenta a chance e a quantidade. */
export const unresearchedSupplyChance = 0.05;
export const unresearchedTreasureChance = 0.08;
export const supplyChance = 0.1;
export const supplyPerLevel = 0.04;
export const treasureDropChance = 0.15;
export const treasureDropPerLevel = 0.02;
export const doublePerLevel = 0.1;
export const masteryPerLevel = 0.07;
export const treasurePerLevel = 0.02;
export const speedPerLevel = 0.05;
/** Mapa: Pokémon soltos ao mesmo tempo (Enxame) e total que nasce no mapa (Reforço de população) por nível. */
export const swarmPerLevel = 2;
export const broodPerLevel = 6;
/** Mercado: desconto nas compras, bônus na venda, oferta a mais no estoque, desconto na renovação e ofertas raras. */
export const haggleDiscountPerLevel = 0.03;
export const salesBonusPerLevel = 0.05;
export const refreshDiscountPerLevel = 500;
export const rareOffersAt = (level: number) => Math.floor((level + 1) / 2);

export const researches = [
  { id: 'xp', type: 'batalha', name: 'Estudo de combate', description: 'Mais XP nas batalhas (soma com o Ovo da Sorte).',
    bonus: (n) => `+${percent(n * xpPerLevel)} de XP`, costs: [5000, 10000, 20000, 35000, 60000],
    extra: [[90000, ['wins', 50]], [130000, ['defeat', 150]], [180000, ['badges', 8]], [250000, ['champion', 1]], [350000, ['wins', 500]]] },
  { id: 'money', type: 'batalha', name: 'Patrocínio', description: 'Mais dinheiro nas batalhas e nas expedições (soma com o Amuleto Moeda).',
    bonus: (n) => `+${percent(n * moneyPerLevel)} de dinheiro`, costs: [8000, 16000, 30000, 50000, 80000],
    extra: [[120000, ['trainers', 25]], [170000, ['badges', 5]], [240000, ['cups', 3]], [320000, ['champion', 1]], [450000, ['trainers', 150]]] },
  { id: 'shiny', type: 'captura', name: 'Pesquisa brilhante', description: 'Aumenta a chance de brilhante nos selvagens, nas hordas e nas expedições.',
    bonus: (n) => `+${percent(n * rarePerLevel)} na chance de brilhante`, costs: [25000, 45000, 70000, 110000, 160000],
    extra: [[230000, ['captures', 100]], [320000, ['dex', 100]], [430000, ['champion', 1]], [580000, ['dex', 250]], [800000, ['captures', 750]]] },
  { id: 'shadow', type: 'captura', name: 'Pesquisa das sombras', description: 'Aumenta a chance de Shadow nos selvagens, nas hordas e nas expedições.',
    bonus: (n) => `+${percent(n * rarePerLevel)} na chance de Shadow`, costs: [25000, 45000, 70000, 110000, 160000],
    extra: [[230000, ['defeat', 300]], [320000, ['badges', 8]], [430000, ['bosses', 10]], [580000, ['champion', 1]], [800000, ['tower', 35]]] },
  { id: 'genetics', type: 'captura', name: 'Genética', description: 'Selvagens e Pokémon de expedição nascem com IVs melhores: sobe o menor valor possível de cada atributo.',
    bonus: (n) => (n ? `nenhum IV abaixo de ${n}` : 'IVs de 0 a 31'), costs: [20000, 40000, 65000, 100000, 150000],
    extra: [[220000, ['captures', 150]], [300000, ['badges', 6]], [420000, ['champion', 1]], [580000, ['dex', 200]], [800000, ['defeat', 1000]]] },
  { id: 'drops', type: 'coleta', name: 'Coletor de campo',
    description: 'Selvagens derrotados deixam suprimentos e tesouros mesmo sem pesquisa. Ela aumenta a chance e a quantidade, e os níveis 1, 4, 7 e 10 liberam itens e tesouros melhores.',
    bonus: (n) => `${percent(dropChances(n).supply)} de suprimento, ${percent(dropChances(n).treasure)} de tesouro${n ? `, ${percent(n * doublePerLevel)} de vir em dobro` : ''}`, costs: [5000, 12000, 22000, 38000, 60000],
    extra: [[90000, ['defeat', 100]], [130000, ['badges', 4]], [190000, ['hordes', 10]], [270000, ['champion', 1]], [380000, ['defeat', 750]]] },
  { id: 'mastery', type: 'expedicao', name: 'Domínio de expedição', description: 'Mais saque em todas as expedições.',
    bonus: (n) => `+${percent(n * masteryPerLevel)} de saque`, costs: [20000, 40000, 80000, 160000, 320000],
    extra: [[450000, ['badges', 8]], [600000, ['champion', 1]], [800000, ['wins', 500]]] },
  { id: 'treasure', type: 'expedicao', name: 'Faro para tesouros', description: 'Mais chance do prêmio raro das expedições (exceto Master Bola).',
    bonus: (n) => `+${Math.round(n * treasurePerLevel * 100)} pontos na chance do raro`, costs: [50000, 150000, 400000],
    extra: [[600000, ['champion', 1]], [900000, ['dex', 200]]] },
  { id: 'training', type: 'expedicao', name: 'Treino de campo', description: 'O grupo ganha XP durante a expedição, dividido entre os membros.',
    bonus: (n) => `${trainingXp[n as 0]!.toLocaleString('pt-BR')} XP a cada 10 minutos`, costs: [30000, 90000, 250000],
    extra: [[450000, ['champion', 1]], [700000, ['wins', 750]]] },
  { id: 'speed', type: 'expedicao', name: 'Rotas rápidas', description: 'As expedições voltam mais cedo, com o mesmo saque.',
    bonus: (n) => `-${percent(n * speedPerLevel)} no tempo`, costs: [40000, 80000, 130000, 220000, 350000],
    extra: [[480000, ['badges', 8]], [650000, ['champion', 1]], [900000, ['dex', 150]]] },
  { id: 'swarm', type: 'mapa', name: 'Enxame', description: 'Mais Pokémon soltos ao mesmo tempo em cada zona (soma com o progresso nos ginásios).',
    bonus: (n) => `+${n * swarmPerLevel} soltos ao mesmo tempo`, costs: [10000, 20000, 40000, 70000, 110000],
    extra: [[160000, ['defeat', 200]], [230000, ['badges', 8]], [320000, ['champion', 1]], [450000, ['defeat', 1500]]] },
  { id: 'brood', type: 'mapa', name: 'Reforço de população', description: 'Mais Pokémon nascem em cada mapa antes de ele ser concluído (soma com o progresso nos ginásios).',
    bonus: (n) => `+${n * broodPerLevel} Pokémon por mapa`, costs: [8000, 16000, 32000, 55000, 90000],
    extra: [[130000, ['defeat', 150]], [190000, ['captures', 200]], [270000, ['champion', 1]], [400000, ['defeat', 1200]]] },
  { id: 'haggle', type: 'mercado', name: 'Negociação', description: 'Desconto em todas as compras e encomendas do Mercado.',
    bonus: (n) => `-${percent(n * haggleDiscountPerLevel)} no preço`, costs: [6000, 14000, 28000, 50000, 80000],
    extra: [[120000, ['captures', 100]], [180000, ['champion', 1]], [260000, ['dex', 300]]] },
  { id: 'sales', type: 'mercado', name: 'Valorização', description: 'Pokémon vendidos rendem mais ₽.',
    bonus: (n) => `+${percent(n * salesBonusPerLevel)} no valor de venda`, costs: [6000, 14000, 28000, 50000, 80000],
    extra: [[120000, ['captures', 150]], [180000, ['champion', 1]], [260000, ['trainers', 100]]] },
  { id: 'stock', type: 'mercado', name: 'Estoque ampliado', description: 'Mais ofertas premium no estoque do Mercado a cada hora.',
    bonus: (n) => `+${n} ofertas premium`, costs: [15000, 35000, 70000, 120000],
    extra: [[200000, ['badges', 8]], [350000, ['champion', 1]]] },
  { id: 'refresh', type: 'mercado', name: 'Renovação barata', description: 'Renovar o estoque do Mercado custa menos.',
    bonus: (n) => `renovar custa ₽ ${Math.max(500, 3000 - n * refreshDiscountPerLevel).toLocaleString('pt-BR')}`, costs: [5000, 10000, 20000, 35000, 55000],
    extra: [] },
  { id: 'rarity', type: 'mercado', name: 'Colecionador', description: 'Passa a oferecer Pokémon raros (lendários, místicos, Ultra Beasts e paradoxos de regiões com ginásios vencidos).',
    bonus: (n) => (n ? `${rareOffersAt(n)} oferta${rareOffersAt(n) > 1 ? 's' : ''} rara${rareOffersAt(n) > 1 ? 's' : ''} por hora` : 'sem ofertas raras'), costs: [30000, 60000, 110000, 180000, 280000],
    extra: [[400000, ['champion', 1]], [600000, ['dex', 400]]] },
] as const satisfies readonly Definition[];

export type ResearchId = (typeof researches)[number]['id'];
export type Research = Partial<Record<ResearchId, number>>;

export const getResearch = (id: ResearchId): Definition => researches.find((entry) => entry.id === id)!;
export const maxLevelOf = (research: Definition) => research.costs.length + research.extra.length;
export const researchLevel = (progress: { research?: Research }, id: ResearchId) => progress.research?.[id] ?? 0;

/** O próximo nível: preço e, nos extras, o desafio. `null` quando a pesquisa está completa. */
export function nextLevel(research: Definition, level: number): { cost: number; challenge?: Challenge } | null {
  if (level < research.costs.length) return { cost: research.costs[level]! };
  const extra = research.extra[level - research.costs.length];
  return extra ? { cost: extra[0], challenge: extra[1] } : null;
}

export function buyResearch(id: ResearchId): GameUpdate {
  return (state: GameState) => {
    const research = researches.find((entry) => entry.id === id);
    if (!research) return 'Pesquisa indisponível.';
    const level = researchLevel(state.progress, id);
    const next = nextLevel(research, level);
    if (!next) return 'Pesquisa completa.';
    if (next.challenge && !challengeDone(state.progress, next.challenge)) return `Nível travado. ${challengeText(next.challenge)}.`;
    if (state.progress.money < next.cost) return 'Dinheiro insuficiente.';
    return { ...state, progress: { ...state.progress, money: state.progress.money - next.cost, research: { ...state.progress.research, [id]: level + 1 } } };
  };
}

/** Leitura do save. `legacy` são as três pesquisas que ficavam dentro das Expedições. */
export function readResearch(value: unknown, legacy?: unknown): Research | undefined {
  const record = (input: unknown) => (typeof input === 'object' && input !== null && !Array.isArray(input) ? input as Record<string, unknown> : {});
  const raw = { ...record(legacy), ...record(value) };
  const result: Research = {};
  for (const research of researches) {
    const level = raw[research.id];
    if (typeof level === 'number' && Number.isSafeInteger(level) && level > 0) result[research.id] = Math.min(maxLevelOf(research), level);
  }
  return Object.keys(result).length ? result : undefined;
}

// ---------- efeitos ----------

type Owner = { research?: Research };
/** Rotas rápidas: quanto sobra do tempo de uma expedição (1 sem a pesquisa). */
export const researchTimeMultiplier = (progress: Owner) => 1 - speedPerLevel * researchLevel(progress, 'speed');
export const researchXpMultiplier = (progress: Owner) => 1 + xpPerLevel * researchLevel(progress, 'xp');
export const researchMoneyMultiplier = (progress: Owner) => 1 + moneyPerLevel * researchLevel(progress, 'money');
export const researchShinyMultiplier = (progress: Owner) => 1 + rarePerLevel * researchLevel(progress, 'shiny');
export const researchShadowMultiplier = (progress: Owner) => 1 + rarePerLevel * researchLevel(progress, 'shadow');

/** Genética: leva os IVs sorteados de 0–31 para `mínimo`–31 (31 continua 31). */
export function raiseIvs(ivs: Ivs, minimum: number): Ivs {
  if (minimum <= 0) return ivs;
  return Object.fromEntries(statKeys.map((key) => [key, minimum + Math.floor((ivs[key] * (maxIv + 1 - minimum)) / (maxIv + 1))])) as Ivs;
}

/** Suprimentos por categoria, com o nível do Coletor a partir do qual aparecem. */
export const dropPool: readonly (readonly (readonly [item: string, level: number])[])[] = [
  [['poke-ball', 0], ['great-ball', 4], ['ultra-ball', 7]],
  [['potion', 0], ['super-potion', 4], ['revive', 4], ['hyper-potion', 7], ['max-revive', 10]],
  [['exp-candy-p', 0], ['exp-candy-m', 4], ['exp-candy-g', 7], ['exp-candy-gg', 10]],
];

function rollSupply(level: number, random: Random): string {
  const category = dropPool[Math.floor(random() * dropPool.length)]!.filter(([, from]) => level >= from);
  // Dentro da categoria, os itens melhores são mais raros.
  const weights = category.map(([, from]) => (from >= 10 ? 1 : from >= 7 ? 2 : from >= 4 ? 4 : 8));
  let at = random() * weights.reduce((sum, weight) => sum + weight, 0);
  return category.find((_, index) => (at -= weights[index]!) < 0)?.[0] ?? category[0]![0];
}

/**
 * O melhor tesouro que um selvagem pode deixar: depende do nível do Coletor e também do nível do selvagem, para que
 * farmar Pokémon fracos não renda relíquias.
 */
export function wildTreasureTier(research: number, wildLevel: number) {
  const byResearch = research >= 10 ? 5 : research >= 7 ? 4 : research >= 4 ? 3 : research >= 1 ? 2 : 1;
  const byWild = wildLevel >= 70 ? 5 : wildLevel >= 50 ? 4 : wildLevel >= 30 ? 3 : 2;
  return Math.min(byResearch, byWild);
}

/** Chances de um selvagem derrotado deixar suprimento e tesouro, conforme o nível do Coletor. */
export const dropChances = (research: number) => ({
  supply: research ? supplyChance + research * supplyPerLevel : unresearchedSupplyChance,
  treasure: research ? treasureDropChance + research * treasureDropPerLevel : unresearchedTreasureChance,
});

/** Sorteia o que um selvagem derrotado deixa: até um suprimento e até um tesouro. */
export function rollDrops(research: number, wildLevel: number, random: Random): [item: string, quantity: number][] {
  const quantity = () => (random() < research * doublePerLevel ? 2 : 1);
  const found: [string, number][] = [];
  if (random() < dropChances(research).supply) found.push([rollSupply(research, random), quantity()]);
  if (random() < dropChances(research).treasure) found.push([rollTreasure(1, wildTreasureTier(research, wildLevel), random), quantity()]);
  return found;
}
