// Mega, Primal e Gigantamax na arena: uma vez por Pokémon; a Mega dura até ele cair, o G-Max também acaba quando sai de campo.
import { HP_SCALE, note, revert, type Arena, type Fighter, type FighterSetup } from './arena.ts';
import type { Member } from './team.ts';

export type FormKind = 'mega' | 'primal' | 'gmax';
export type FormSetup = { name: string; label: string; kind: FormKind; setup: FighterSetup };

const look = ({ types, stats, baseSpeed, radius, look: sprite, name, maxHp }: Fighter) =>
  ({ types, stats, baseSpeed, radius, look: sprite, name, maxHp });

/** Troca atributos e aparência mantendo a fração de HP. */
function wearShape(body: Fighter, shape: ReturnType<typeof look>) {
  const share = body.hp / body.maxHp;
  Object.assign(body, shape);
  body.hp = share <= 0 ? 0 : Math.min(body.maxHp, Math.max(1, Math.ceil(share * body.maxHp)));
}

/** As formas que o Pokémon em campo ainda pode assumir. */
export function formsReady(arena: Arena): readonly FormSetup[] {
  const member = arena.team[arena.current]!;
  return member.transformed || arena.player.hp <= 0 || arena.switching || arena.outcome ? [] : member.forms;
}

export function takeForm(arena: Arena, name: string) {
  const form = formsReady(arena).find((one) => one.name === name);
  if (!form) return;
  const member = arena.team[arena.current]!;
  const body = arena.player;
  revert(arena, body);
  member.transformed = true;
  member.normal = { kind: form.kind, shape: look(body) };
  const { setup } = form;
  const old = body.name;
  wearShape(body, {
    types: setup.types, stats: setup.stats, baseSpeed: setup.baseSpeed, radius: setup.radius, look: setup.look ?? body.look,
    name: setup.name ?? body.name, maxHp: Math.round(setup.stats.hp * HP_SCALE * (setup.bulk ?? 1)),
  });
  note(arena, body, form.kind === 'gmax' ? `${old} Gigantamax!` : form.kind === 'primal' ? `${old} Primal!` : `${old} Mega Evoluiu!`, 'good');
}

/** Volta à forma normal; a transformação continua gasta. */
export function dropForm(member: Member) {
  if (!member.normal) return;
  wearShape(member.body, member.normal.shape);
  member.normal = null;
}
