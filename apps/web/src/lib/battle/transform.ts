// Mega Evolução, forma Primal e Gigantamax dentro da batalha. Os dados da forma viajam no próprio combatente,
// então o motor não precisa do catálogo. Cada Pokémon transforma uma vez por batalha; a Mega dura até o fim ou até
// desmaiar, e o G-Max também acaba quando o Pokémon sai de campo.
import { calcStats } from './stats.ts';
import type { Combatant } from './engine';
import type { Stats, TypeName } from './types';

export type FormKind = 'mega' | 'primal' | 'gmax';
export interface BattleForm { name: string; kind: FormKind; displayName: string; types: TypeName[]; baseStats: Stats }

export const gmaxHpMultiplier = 1.5;

/** Atributos de um combatente com os atributos base dados (o G-Max ganha 50% de HP). */
export function formStats(c: Pick<Combatant, 'level' | 'ivs' | 'shiny'>, baseStats: Stats, kind?: FormKind): Stats {
  const stats = calcStats(baseStats, c.level, c.ivs, c.shiny);
  if (kind === 'gmax') stats.hp = Math.floor(stats.hp * gmaxHpMultiplier);
  return stats;
}

/** Troca os atributos mantendo a mesma fração de HP (quem está de pé continua de pé). */
function applyStats(c: Combatant, stats: Stats) {
  const before = c.stats.hp;
  c.stats = stats;
  c.hp = c.hp <= 0 ? 0 : Math.min(stats.hp, Math.max(1, Math.ceil((c.hp * stats.hp) / before)));
}

export const availableForms = (c: Combatant): BattleForm[] => (c.transformed || c.hp <= 0 ? [] : c.forms ?? []);

/** Assume a forma (altera o combatente). Devolve o aviso, ou `null` se ele não pode. */
export function transform(c: Combatant, name: string, normal: { types: TypeName[]; baseStats: Stats }): string | null {
  const form = availableForms(c).find((entry) => entry.name === name);
  if (!form) return null;
  const old = c.name;
  c.transformed = true;
  c.normal = { name: old, types: [...c.types], baseStats: normal.baseStats };
  if (!c.nicknamed) c.name = form.displayName;
  c.form = form.name;
  c.types = [...form.types];
  applyStats(c, formStats(c, form.baseStats, form.kind));
  return form.kind === 'gmax' ? `${old} assumiu a forma Gigantamax!` : form.kind === 'primal' ? `${old} despertou a forma Primal!` : `${old} Mega Evoluiu!`;
}

export const activeForm = (c: Combatant): BattleForm | undefined => (c.normal ? c.forms?.find((entry) => entry.name === c.form) : undefined);

/** Volta à forma normal (a transformação continua gasta). */
export function revert(c: Combatant) {
  if (!c.normal) return;
  const { name, types, baseStats } = c.normal;
  c.name = name;
  c.types = [...types];
  delete c.form;
  delete c.normal;
  applyStats(c, formStats(c, baseStats));
}

/** Saída de campo: só o G-Max acaba. */
export function leaveField(c: Combatant) {
  if (activeForm(c)?.kind === 'gmax') revert(c);
}
