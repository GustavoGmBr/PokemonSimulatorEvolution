/**
 * Regras puras dos amuletos que dependem do progresso: Lucky Egg (XP), Amulet Coin (dinheiro) e Shiny Charm (brilhante).
 * Cada um só vale com o item na mochila; o resto da lógica fica aqui para ser testado sem o jogo.
 */

/** Gerações concluídas que contam para os bônus: da 2ª em diante. */
export const bonusGenerations = (completed: number) => Math.max(0, completed - 1);

/** Lucky Egg: 2× de XP, +25% por geração concluída depois da 1ª, até 4×. */
export const luckyEggMultiplier = (extraGenerations: number) => Math.min(4, 2 + 0.25 * extraGenerations);
/** Amulet Coin: 2× de dinheiro, +50% por geração concluída depois da 1ª, até 5×. */
export const amuletCoinMultiplier = (extraGenerations: number) => Math.min(5, 2 + 0.5 * extraGenerations);

/** Dinheiro ganho em combate com o Amulet Coin (arredonda para baixo, como o valor base). */
export const withAmuletCoin = (money: number, multiplier: number) => Math.floor(money * multiplier);

/** Teto do bônus do Amuleto de Captura: 30%, +5% por geração concluída da 2ª à 9ª (até 70%). */
export const catchingCap = (extraGenerations: number) => Math.min(0.7, 0.3 + 0.05 * extraGenerations);
/** Amuleto de Captura: parte do teto proporcional aos desafios da região do Pokémon já vencidos. */
export const catchingBonus = (defeated: number, total: number, cap = 0.3) =>
  total > 0 ? cap * Math.min(1, Math.max(0, defeated) / total) : 0;

/** Shiny Charm: 1 rolagem extra de brilhante (1 em 2.048 em Kanto), +1 por geração concluída da 2ª à 9ª (até 9). */
export const shinyExtraRolls = (extraGenerations: number) => Math.min(9, 1 + Math.max(0, extraGenerations));

/** Chance de ao menos uma das `1 + extraRolls` rolagens dar brilhante. */
export const shinyProbability = (chance: number, extraRolls: number) => 1 - (1 - chance) ** (1 + extraRolls);

/** Sorteia o brilho: a rolagem normal mais as extras do Shiny Charm, cada uma com a chance base. */
export function rollsShiny(random: () => number, chance: number, extraRolls = 0) {
  for (let roll = 0; roll <= extraRolls; roll += 1) if (random() < chance) return true;
  return false;
}

/** Chance base de um Pokémon nascer Shadow (1 em 12.288). */
export const shadowChance = 1 / 12288;
/** O Amuleto Shadow funciona como o Shiny Charm: mesmas rolagens extras, mesma regra de Pokédex completa. */
export const shadowExtraRolls = shinyExtraRolls;
export const shadowProbability = shinyProbability;
export const rollsShadow = rollsShiny;

/** Regiões cuja Pokédex está toda capturada (`speciesByRegion`: região → espécies dela). */
export function completedDexRegions(caught: readonly number[], speciesByRegion: ReadonlyMap<number, readonly number[]>) {
  const owned = new Set(caught);
  return [...speciesByRegion].filter(([, species]) => species.length > 0 && species.every((id) => owned.has(id))).map(([region]) => region);
}
