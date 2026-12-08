// Auto battle: a cabeça do inimigo emprestada ao jogador. Só decide os comandos; a arena executa como se fossem teclas.
import { canUse } from './cooldowns.ts';
import { footwork, leadAim, worth } from './ai.ts';
import { against, ARENA, covers, type Arena, type Input, type Loadout } from './arena.ts';
import { has, helpless } from './effects.ts';
import { standing, type Foe } from './foes.ts';
import { bestItem, fallen } from './items.ts';
import { formsReady } from './forms.ts';
import { around } from './walls.ts';

/** Com menos que isto de HP, usa poção. */
const HEAL_AT = 0.4;
/** Com menos que isto e sem poção à mão, troca. */
const RETREAT_AT = 0.25;
/** Desvia quando o golpe está a este tempo de sair ou chegar. */
const DODGE_AT = 0.15;

export type Pilot = { side: 1 | -1; turned: number; last: readonly [number, number] };
export const newPilot = (): Pilot => ({ side: 1, turned: 0, last: [0, 0] });

export type AutoCommand = Input & {
  /** para onde mirar, no lugar do mouse */
  pointer: readonly [number, number] | null;
};

type Direction = readonly [number, number];

const toward = (from: { x: number; y: number }, to: { x: number; y: number }): Direction => {
  const gap = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  return [(to.x - from.x) / gap, (to.y - from.y) / gap];
};

/** A mesma arena vista do outro lado, para a IA pensar como se fosse o jogador. */
function mirror(arena: Arena, pilot: Pilot): Arena {
  const flip = <T extends { by: 'player' | 'target' }>(list: readonly T[]) => list.map((one) => ({ ...one, by: one.by === 'player' ? 'target' as const : 'player' as const }));
  const casting = arena.rival.casting;
  return {
    ...arena,
    player: arena.target,
    target: arena.player,
    moves: arena.rival.moves,
    casting: casting ? { slot: Math.max(0, arena.rival.moves.indexOf(casting.move)), left: casting.left } : null,
    rival: { ...arena.rival, moves: arena.moves, cooldowns: arena.cooldowns, casting: null, dash: arena.dash, side: pilot.side },
    projectiles: flip(arena.projectiles),
    hazards: flip(arena.hazards),
    drift: [0, 0],
  };
}

/** Quem atacar: o líder da horda se estiver perto, senão o mais próximo. */
function pickFoe(arena: Arena): Foe | undefined {
  const near = (foe: Foe) => Math.hypot(foe.body.x - arena.player.x, foe.body.y - arena.player.y);
  const up = standing(arena).sort((a, b) => near(a) - near(b));
  return up.find((foe) => foe.leader && near(foe) < 7) ?? up[0];
}

/** Perigo avisado: para onde sair e se está em cima da hora. */
function danger(arena: Arena): { away: Direction; urgent: boolean } | null {
  const { player } = arena;
  for (const strike of arena.strikes) {
    const gap = Math.hypot(player.x - strike.x, player.y - strike.y);
    if (gap > strike.radius + player.radius * 0.3 + 0.2) continue;
    const away: Direction = gap > 0.05 ? toward(strike, player) : toward(strike, { x: ARENA.width / 2, y: ARENA.height / 2 });
    return { away, urgent: strike.left <= DODGE_AT };
  }
  const aside = (dx: number, dy: number, from: { x: number; y: number }): Direction => {
    // Sai para o lado em que já está; perto da parede, para o lado do meio do campo.
    const cross = (player.x - from.x) * dy - (player.y - from.y) * dx;
    let sign = Math.abs(cross) < 0.05 ? 1 : Math.sign(cross);
    const x = player.x + dy * sign * 2;
    const y = player.y - dx * sign * 2;
    if (x < 1 || x > ARENA.width - 1 || y < 1 || y > ARENA.height - 1) sign = -sign;
    return [dy * sign, -dx * sign];
  };
  for (const shot of arena.projectiles) {
    if (shot.by !== 'target' || shot.delay > 0) continue;
    const ahead = (player.x - shot.x) * shot.dx + (player.y - shot.y) * shot.dy;
    const off = Math.abs((player.x - shot.x) * shot.dy - (player.y - shot.y) * shot.dx);
    if (ahead <= 0 || ahead > Math.min(shot.left + 1, 6) || off > player.radius + 0.5 + shot.splash) continue;
    return { away: aside(shot.dx, shot.dy, shot), urgent: ahead / shot.speed <= DODGE_AT };
  }
  for (const foe of standing(arena)) {
    const casting = foe.mind.casting;
    if (!casting || casting.move.shape.kind === 'self') continue;
    let hits = false;
    against(arena, foe, () => { hits = covers(arena, 'target', casting.move, [casting.dx, casting.dy]); });
    if (!hits) continue;
    const away = casting.move.shape.kind === 'area' ? toward(foe.body, player) : aside(casting.dx, casting.dy, foe.body);
    return { away, urgent: casting.left <= DODGE_AT };
  }
  return null;
}

/** O melhor golpe pronto que pega agora, e a direção dele. */
function attack(arena: Arena, view: Arena): { slot: number; aim: Direction } | null {
  let best: { slot: number; aim: Direction; value: number } | null = null;
  arena.moves.forEach((move: Loadout, slot) => {
    if (!canUse(arena.cooldowns, move.name)) return;
    const aim = leadAim(view, move, move.windup);
    let value = worth(view, move);
    if (value <= 0) return;
    if (move.shape.kind !== 'self') {
      // Golpe que pega vários vale por cada um.
      const hit = standing(arena).filter((foe) => {
        let covered = false;
        against(arena, foe, () => { covered = covers(arena, 'player', move, aim); });
        return covered;
      }).length;
      if (!hit || !covers(arena, 'player', move, aim)) return;
      if (move.shape.kind !== 'melee' && move.shape.kind !== 'dash') value *= 1 + (hit - 1) * 0.6;
    }
    if (!best || value > best.value) best = { slot, aim, value };
  });
  return best;
}

/** O reserva que melhor se sai contra este inimigo. */
function bestBench(arena: Arena, foe: Foe, minimum: number): number | null {
  const score = (index: number) => {
    const { body, moves } = arena.team[index]!;
    const gives = Math.max(0, ...moves.filter((move) => move.data.category !== 'status').map((move) => arena.effectiveness(move.data.type, foe.body.types)));
    const takes = Math.max(...foe.body.types.map((type) => arena.effectiveness(type, body.types)));
    return gives - takes + body.hp / body.maxHp;
  };
  const options = arena.team.map((_, index) => index)
    .filter((index) => index !== arena.current && arena.team[index]!.body.hp / arena.team[index]!.body.maxHp >= minimum)
    .sort((a, b) => score(b) - score(a));
  return options[0] ?? null;
}

/** Os comandos do auto battle para este passo. */
export function autoCommand(arena: Arena, pilot: Pilot, dt: number): AutoCommand {
  const command: AutoCommand = { dx: 0, dy: 0, slot: null, swap: null, dodge: false, item: null, pointer: null };
  const { player } = arena;
  pilot.turned = Math.max(0, pilot.turned - dt);
  if (arena.outcome) return command;
  const foe = pickFoe(arena);
  const canRevive = arena.itemWait.revive <= 0 && arena.bag.revive + arena.bag['max-revive'] > 0 && !!fallen(arena);
  if (player.hp <= 0) {
    if (canRevive) command.item = 'revive';
    if (foe) command.swap = bestBench(arena, foe, 0.01);
    return command;
  }

  const share = player.hp / player.maxHp;
  // Transforma assim que pode, na forma de mais atributos.
  const strength = (stats: object) => Object.values(stats as Record<string, number>).reduce((sum, value) => sum + value, 0);
  command.form = [...formsReady(arena)].sort((a, b) => strength(b.setup.stats) - strength(a.setup.stats))[0]?.name ?? null;
  if ((player.effects.ailment || player.effects.lasting || has(player, 'confusion')) && arena.itemWait.cure <= 0 && bestItem(arena, 'cure')) command.item = 'auto-cure';
  else if (share < HEAL_AT && arena.itemWait.potion <= 0 && bestItem(arena, 'potion')) command.item = 'auto-potion';
  else if (canRevive) command.item = 'revive';
  // A canção só se perde saindo de campo: troca antes de a contagem acabar.
  if ((player.effects.timers.perish ?? 9) < 5 && !arena.switching && foe) command.swap = bestBench(arena, foe, 0.01);
  if (!foe) return command;

  const canHeal = arena.itemWait.potion <= 0 && !!bestItem(arena, 'potion');
  if (command.swap == null && share < RETREAT_AT && !canHeal && !arena.switching && arena.switchWait <= 0) command.swap = bestBench(arena, foe, 0.5);

  against(arena, foe, () => {
    const view = mirror(arena, pilot);
    // Enquanto prepara um golpe forte, continua mirando nele.
    const preparing = arena.casting ? arena.moves[arena.casting.slot] : undefined;
    let aim = preparing ? leadAim(view, preparing, arena.casting!.left) : toward(player, foe.body);
    const threat = danger(arena);

    if (!arena.casting && !arena.switching && !helpless(player) && !arena.dash && !arena.dodge) {
      const choice = attack(arena, view);
      if (choice) { command.slot = choice.slot; aim = choice.aim; }
    }

    if (threat) {
      [command.dx, command.dy] = threat.away;
      command.dodge = threat.urgent && arena.dodgeWait <= 0;
    } else {
      const step = footwork(view);
      if (step.pace) { command.dx = step.dx; command.dy = step.dy; }
      const path = around(arena, player, foe.body, [command.dx, command.dy]);
      if (path) [command.dx, command.dy] = path;
      // Pediu para andar e não saiu do lugar (parede): troca o lado.
      const stuck = (command.dx || command.dy) && Math.hypot(player.x - pilot.last[0], player.y - pilot.last[1]) < 0.01;
      const cornered = player.x < 1.5 || player.x > ARENA.width - 1.5 || player.y < 1.5 || player.y > ARENA.height - 1.5;
      if ((stuck || cornered) && !pilot.turned) { pilot.side = pilot.side === 1 ? -1 : 1; pilot.turned = 1; }
      // Encurralado, contorna pelo meio em vez de recuar contra a parede.
      if (cornered && command.dx * (ARENA.width / 2 - player.x) + command.dy * (ARENA.height / 2 - player.y) < 0) {
        [command.dx, command.dy] = toward(player, { x: ARENA.width / 2, y: ARENA.height / 2 });
      }
    }
    command.pointer = [player.x + aim[0] * 5, player.y + aim[1] * 5];
  });
  pilot.last = [player.x, player.y];
  return command;
}
