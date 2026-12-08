export type CombatStats = { hp: number; atk: number; def: number; spa: number; spd: number; spe: number };

/** O que o motor precisa saber de um golpe do catálogo. */
export type MoveData = {
  name: string; displayName: string; type: string; category: 'physical' | 'special' | 'status'; power: number;
  /** golpes que batem várias vezes; `power` é o de cada acerto */
  minHits?: number | null; maxHits?: number | null;
  /** efeitos, como vêm no catálogo */
  target?: string; ailment?: string | null; ailmentChance?: number; flinchChance?: number; critRate?: number;
  drain?: number; healing?: number; statChanges?: readonly { stat: string; change: number }[]; statChance?: number;
};

export type Attacker = { level: number; types: readonly string[]; stats: CombatStats };

/**
 * A mesma fórmula do jogo por turnos (nível, poder, ataque contra defesa, STAB, tipo e crítico).
 * `roll` vai de 85 a 100 e `effectiveness` vem da tabela de tipos.
 */
export function damageOf(
  attacker: Attacker, defender: Attacker, move: MoveData, effectiveness: number, roll: number, crit: boolean,
): number {
  if (effectiveness === 0 || move.power <= 0) return 0;
  const physical = move.category === 'physical';
  const atk = Math.max(1, attacker.stats[physical ? 'atk' : 'spa']);
  const def = Math.max(1, defender.stats[physical ? 'def' : 'spd']);
  let damage = Math.floor(Math.floor((Math.floor((2 * attacker.level) / 5) + 2) * move.power * atk / def) / 50) + 2;
  if (crit) damage = Math.floor(damage * 1.5);
  damage = Math.floor((damage * roll) / 100);
  if (attacker.types.includes(move.type)) damage = Math.floor(damage * 1.5);
  return Math.max(1, Math.floor(damage * effectiveness));
}
