// A equipe: cada Pokémon guarda o próprio HP, os golpes e as recargas.
import { newCooldowns, tick, type Cooldowns } from './cooldowns.ts';
import { has, newEffects } from './effects.ts';
import { dropForm, type FormKind, type FormSetup } from './forms.ts';
import { FAINT_TIME, newFighter, note, revert, type Arena, type Fighter, type FighterSetup, type Loadout } from './arena.ts';

/** Tempo para chamar um e soltar o outro; nele não dá para atacar. */
export const SWITCH_TIME = 2;
/** Espera entre uma troca e a próxima. */
export const SWITCH_COOLDOWN = 3;
/** Quando o Pokémon cai, o próximo entra mais rápido. */
export const FAINT_SWITCH = 1.5;

export type Member = {
  body: Fighter; moves: readonly Loadout[]; cooldowns: Cooldowns;
  /** formas liberadas; `transformed` diz que já gastou a vez, `normal` guarda como era enquanto está transformado */
  forms: readonly FormSetup[]; transformed: boolean;
  normal: { kind: FormKind; shape: Pick<Fighter, 'types' | 'stats' | 'baseSpeed' | 'radius' | 'look' | 'name' | 'maxHp'> } | null;
};
export type Switching = { to: number; left: number; total: number; /** o atual caiu */ forced: boolean };

export const newMember = (setup: FighterSetup, moves: readonly Loadout[], x: number, y: number, forms: readonly FormSetup[] = []): Member => (
  { body: newFighter(setup, x, y, 2), moves, cooldowns: newCooldowns(), forms, transformed: false, normal: null }
);

/** O jogador pediu para trocar para a posição `to` da equipe. */
export function requestSwitch(arena: Arena, to: number) {
  const next = arena.team[to];
  if (!next || to === arena.current || next.body.hp <= 0 || arena.outcome) return;
  if (arena.switching) {
    // Com o atual caído dá para escolher outro enquanto o próximo não entra.
    if (arena.switching.forced) arena.switching.to = to;
    return;
  }
  const { player } = arena;
  if (arena.switchWait > 0) { note(arena, player, `Troca em ${Math.ceil(arena.switchWait)}s`, 'info'); return; }
  if (has(player, 'trap') || has(player, 'root')) { note(arena, player, 'Preso: não dá para trocar', 'info'); return; }
  arena.switching = { to, left: SWITCH_TIME, total: SWITCH_TIME, forced: false };
}

function swap(arena: Arena, to: number) {
  const out = arena.team[arena.current]!;
  const next = arena.team[to]!;
  revert(arena, out.body);
  if (out.body.hp <= 0 || out.normal?.kind === 'gmax') dropForm(out);
  out.moves = arena.moves;
  out.cooldowns = arena.cooldowns;
  const { fields, ailment, lasting } = out.body.effects;
  // Quem sai perde buffs e efeitos passageiros, mas leva o status; clima e terreno ficam com quem entra.
  out.body.effects = { ...newEffects(), ailment: out.body.hp > 0 ? ailment : null, lasting: out.body.hp > 0 ? lasting : null };
  out.body.lastMove = null;
  out.body.moving = false;
  Object.assign(next.body, { x: out.body.x, y: out.body.y, facing: out.body.facing });
  next.body.effects.fields = fields;
  arena.current = to;
  arena.player = next.body;
  arena.moves = next.moves;
  arena.cooldowns = next.cooldowns;
  arena.casting = null;
  arena.dash = null;
  note(arena, next.body, `${next.body.name || 'Pokémon'}, vai!`, 'good');
}

/** Recargas de quem está no banco continuam correndo. */
export function benchTurn(arena: Arena, dt: number) {
  arena.team.forEach((member, index) => { if (index !== arena.current) tick(member.cooldowns, dt); });
}

export function switchTurn(arena: Arena, dt: number) {
  arena.switchWait = Math.max(0, arena.switchWait - dt);
  const alive = arena.team.findIndex((member) => member.body.hp > 0);
  if (alive < 0) {
    arena.switching = null;
    if (arena.mode !== 'training') { arena.outcome ??= 'loss'; return; }
    // No treino a equipe inteira levanta depois de um tempo.
    if (arena.downed <= 0) arena.downed = FAINT_TIME;
    arena.downed -= dt;
    if (arena.downed <= 1e-9) {
      arena.downed = 0;
      for (const member of arena.team) member.body.hp = member.body.maxHp;
    }
    return;
  }
  if (arena.player.hp <= 0 && !arena.switching?.forced) {
    arena.switching = { to: alive, left: FAINT_SWITCH, total: FAINT_SWITCH, forced: true };
  }
  const { switching } = arena;
  if (!switching) return;
  switching.left -= dt;
  if (switching.left > 1e-9) return;
  arena.switching = null;
  if (!switching.forced) arena.switchWait = SWITCH_COOLDOWN;
  // O escolhido pode ter ficado de fora no meio do caminho.
  if (arena.team[switching.to]!.body.hp > 0 && (switching.forced || arena.player.hp > 0)) swap(arena, switching.to);
}
