// Golpes que curam: recarregam mais devagar e curam menos que na série, para a luta não se arrastar.
import type { MoveData } from './damage.ts';

/** Quanto sobra de toda cura feita por golpe. */
export const HEAL_FACTOR = 0.7;
/** Multiplica a recarga de quem só cura. */
export const HEAL_COOLDOWN = 1.6;
/** Multiplica a recarga dos golpes de dano que roubam HP. */
export const DRAIN_COOLDOWN = 1.4;

/** Curam sem ter isso nos dados do catálogo. */
const HEALERS = new Set(['rest', 'wish', 'aqua-ring', 'ingrain', 'leech-seed']);

export function healingPenalty(move: MoveData): number {
  if ((move.healing ?? 0) > 0 || HEALERS.has(move.name)) return HEAL_COOLDOWN;
  return (move.drain ?? 0) > 0 ? DRAIN_COOLDOWN : 1;
}
