/** Formato do golpe em campo. Distâncias em tiles, ângulos em graus. */
export type MoveShape =
  /** `splash`: explode em área ao acertar, ao passar perto do alvo ou no fim do alcance */
  | { kind: 'projectile'; speed: number; range: number; splash?: number }
  | { kind: 'melee'; range: number }
  | { kind: 'cone'; range: number; angle: number }
  | { kind: 'dash'; speed: number; distance: number }
  | { kind: 'area'; radius: number }
  | { kind: 'self' };

/**
 * Tempos em segundos. Tipo, categoria e poder vêm do catálogo, pelo nome;
 * `power` cobre os golpes cujo poder o catálogo não traz (variável).
 */
export type ArenaMove = {
  name: string; cooldown: number; windup: number; shape: MoveShape; power?: number;
  /** golpe múltiplo em que cada acerto é mais forte: poder × 1, × 2, × 3... */
  rising?: boolean;
};
