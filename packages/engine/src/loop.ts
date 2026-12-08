/** Duração de cada atualização do combate, em segundos (60 por segundo). */
export const STEP = 1 / 60;
/** Teto de atraso recuperado de uma vez (aba em segundo plano, engasgo). */
export const MAX_FRAME = 0.25;

export type Clock = { pending: number };

export const newClock = (): Clock => ({ pending: 0 });

/** Acumula o tempo do quadro e chama `update` em passos fixos. Devolve quantos passos rodaram. */
export function advance(clock: Clock, elapsed: number, update: (dt: number) => void): number {
  clock.pending += Math.min(Math.max(elapsed, 0), MAX_FRAME);
  let steps = 0;
  // A folga evita perder um passo por arredondamento de ponto flutuante.
  while (clock.pending >= STEP - 1e-9) {
    update(STEP);
    clock.pending -= STEP;
    steps += 1;
  }
  return steps;
}
