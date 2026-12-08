/** Espera curta entre dois golpes quaisquer. */
export const GLOBAL_COOLDOWN = 0.25;

/** Recargas de um Pokémon: cada um guarda as suas, e trocar de Pokémon não as zera. */
export type Cooldowns = { global: number; moves: Record<string, number> };

export const newCooldowns = (): Cooldowns => ({ global: 0, moves: {} });

export function canUse(state: Cooldowns, move: string): boolean {
  return state.global <= 0 && (state.moves[move] ?? 0) <= 0;
}

/** Gasta o golpe se ele estiver pronto. */
export function use(state: Cooldowns, move: string, cooldown: number): boolean {
  if (!canUse(state, move)) return false;
  state.moves[move] = cooldown;
  state.global = GLOBAL_COOLDOWN;
  return true;
}

/** Sobras de arredondamento contam como pronto. */
const down = (left: number, dt: number) => (left - dt > 1e-9 ? left - dt : 0);

export function tick(state: Cooldowns, dt: number): void {
  state.global = down(state.global, dt);
  for (const move of Object.keys(state.moves)) state.moves[move] = down(state.moves[move]!, dt);
}
