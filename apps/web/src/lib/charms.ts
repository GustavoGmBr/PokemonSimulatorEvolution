import type { JourneyProgress } from './journey-saves';
import catalog from '@pokesim-evolution/data/challenges';
import { getWildSpecies } from '@pokesim-evolution/data/wild-species';
import { amuletCoinMultiplier, bonusGenerations, catchingBonus, catchingCap, luckyEggMultiplier } from './charm-rules';
import { completedGenerations } from './wild';

export { withAmuletCoin } from './charm-rules';

type Progress = Pick<JourneyProgress, 'bag' | 'cycle' | 'challenges'>;
const has = (progress: Progress, item: string) => (progress.bag[item] ?? 0) > 0;

/** Multiplicador de XP do Lucky Egg para esta jornada (1 sem o item na mochila). */
export const luckyEggOf = (progress: Progress) => has(progress, 'lucky-egg') ? luckyEggMultiplier(bonusGenerations(completedGenerations(progress))) : 1;
/** Multiplicador do dinheiro ganho em combate com o Amulet Coin (1 sem o item na mochila). */
export const amuletCoinOf = (progress: Progress) => has(progress, 'amulet-coin') ? amuletCoinMultiplier(bonusGenerations(completedGenerations(progress))) : 1;

const regionChallenges = catalog.regions.map(({ circuits }) => circuits.flatMap((circuit) => [
  ...circuit.gyms.map((entry) => entry.slug), ...circuit.elite.map((entry) => entry.slug), circuit.champion.slug,
]));

/**
 * Bônus do Amuleto de Captura por espécie: parte do teto (30%, +5% por geração concluída da 2ª à 9ª) proporcional aos
 * ginásios, à Elite dos 4 e ao campeão vencidos na região do Pokémon (no Novo Jogo+ vale o teto em todas).
 */
export function catchBonusOf(progress: Progress): (species: number) => number {
  if (!has(progress, 'catching-charm')) return () => 0;
  const cap = catchingCap(bonusGenerations(completedGenerations(progress)));
  return (species) => {
    if (progress.cycle > 0) return catchingBonus(1, 1, cap);
    const slugs = regionChallenges[(getWildSpecies(species)?.region ?? 0) - 1] ?? [];
    return catchingBonus(slugs.filter((slug) => progress.challenges.defeated.includes(slug)).length, slugs.length, cap);
  };
}
