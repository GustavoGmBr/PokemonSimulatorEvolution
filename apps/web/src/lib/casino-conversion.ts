// O cassino saiu do jogo na 1.8.0: o que ficou nos saves antigos (fichas e rodadas abertas) vira dinheiro.

/** Quanto vale cada ficha antiga, em ₽. */
export const CHIP_VALUE = 5;

const chipsOf = (value: unknown) => (typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : 0);

/**
 * Fichas que o save antigo ainda tinha: o saldo mais a aposta em fichas de uma rodada que ficou aberta.
 * Numa rodada apostando um Pokémon não há fichas a devolver: ele simplesmente continua na coleção.
 */
export function legacyChips(progress: { casinoChips?: unknown; casinoRound?: unknown }): number {
  const round = progress.casinoRound as { stake?: { chips?: unknown; uid?: unknown } } | null | undefined;
  const stake = round && typeof round === 'object' ? round.stake : undefined;
  return chipsOf(progress.casinoChips) + (stake && !stake.uid ? chipsOf(stake.chips) : 0);
}
