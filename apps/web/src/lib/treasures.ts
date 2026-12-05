// Tesouros: itens que só servem para vender. Caem de selvagens derrotados e voltam das expedições.
import type { GameUpdate } from './game-state';
import type { Random } from './ivs';

/** `tier` 1 (comum) a 5 (relíquias): define quando o tesouro começa a aparecer. */
export type Treasure = { name: string; displayName: string; value: number; tier: 1 | 2 | 3 | 4 | 5 };

const list = (tier: Treasure['tier'], entries: readonly (readonly [string, string, number])[]) =>
  entries.map(([name, displayName, value]): Treasure => ({ name, displayName, value, tier }));

export const treasures: readonly Treasure[] = [
  ...list(1, [['tiny-mushroom', 'Tiny Mushroom', 250], ['pearl', 'Pearl', 1000], ['relic-copper', 'Relic Copper', 1000], ['stardust', 'Stardust', 1500]]),
  ...list(2, [['big-mushroom', 'Big Mushroom', 2500], ['rare-bone', 'Rare Bone', 2500], ['big-pearl', 'Big Pearl', 4000], ['slowpoke-tail', 'Slowpoke Tail', 4900],
    ['nugget', 'Nugget', 5000], ['relic-silver', 'Relic Silver', 5000], ['star-piece', 'Star Piece', 6000]]),
  ...list(3, [['balm-mushroom', 'Balm Mushroom', 12500], ['pearl-string', 'Pearl String', 15000], ['big-nugget', 'Big Nugget', 20000]]),
  ...list(4, [['comet-shard', 'Comet Shard', 30000], ['relic-gold', 'Relic Gold', 30000], ['relic-vase', 'Relic Vase', 50000]]),
  ...list(5, [['relic-band', 'Relic Band', 100000], ['relic-statue', 'Relic Statue', 200000], ['relic-crown', 'Relic Crown', 300000]]),
];
const byName = new Map(treasures.map((treasure) => [treasure.name, treasure]));
export const getTreasure = (name: string) => byName.get(name);
export const treasureStack = 999;

/** Sorteia um tesouro dos níveis `from`–`to`. A chance de cada um é inversa ao valor: os caros são raros. */
export function rollTreasure(from: number, to: number, random: Random): string {
  const pool = treasures.filter((treasure) => treasure.tier >= from && treasure.tier <= to);
  let at = random() * pool.reduce((sum, treasure) => sum + 1 / treasure.value, 0);
  return (pool.find((treasure) => (at -= 1 / treasure.value) < 0) ?? pool[0]!).name;
}

export const treasuresValue = (bag: Record<string, number>) => treasures.reduce((sum, { name, value }) => sum + value * (bag[name] ?? 0), 0);

/** Vende `quantity` de um tesouro (o preço é fixo: bônus de dinheiro não se aplicam). */
export function sellTreasure(name: string, quantity: number): GameUpdate {
  return (state) => {
    const treasure = byName.get(name);
    const owned = state.progress.bag[name] ?? 0;
    if (!treasure || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > owned) return 'Você não tem essa quantidade.';
    const bag = { ...state.progress.bag, [name]: owned - quantity };
    if (!bag[name]) delete bag[name];
    return { ...state, progress: { ...state.progress, bag, money: state.progress.money + treasure.value * quantity } };
  };
}

export function sellAllTreasures(): GameUpdate {
  return (state) => {
    const total = treasuresValue(state.progress.bag);
    if (!total) return 'Não há tesouros para vender.';
    const bag = Object.fromEntries(Object.entries(state.progress.bag).filter(([name]) => !byName.has(name)));
    return { ...state, progress: { ...state.progress, bag, money: state.progress.money + total } };
  };
}
