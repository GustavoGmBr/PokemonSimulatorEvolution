// Os inimigos: quem está em campo, quem espera a vez, quem desmaiou e como cada modo termina.
import { newCooldowns, type Cooldowns } from './cooldowns.ts';
import { start } from './effects.ts';
import { step as stepTo } from './walls.ts';
import { ARENA, FAINT_TIME, newFighter, note, type Arena, type Dash, type Fighter, type FighterSetup, type Loadout } from './arena.ts';

/** `training`: o alvo levanta de novo. `wild`: fica desmaiado e pode ser capturado. `trainer`: entra o próximo da equipe. */
export type Mode = 'training' | 'wild' | 'trainer';
export type Outcome = null | 'win' | 'loss' | 'done';

/** Espera até o líder mandar o próximo Pokémon. */
export const NEXT_TIME = 1.5;
export const CAPTURE_ATTEMPTS = 3;
/** Quanto os seguidores fogem quando o líder da horda cai. */
export const PANIC_TIME = 5;
/** Folga entre inimigos, para os sprites não se amontoarem. */
const PERSONAL_SPACE = 0.9;

/** A cabeça de um inimigo; `wait` é o intervalo até o próximo golpe. */
export type Mind = {
  moves: readonly Loadout[]; cooldowns: Cooldowns; dash: Dash | null; wait: number;
  /** há quanto tempo vê um golpe vindo, e o lado para o qual rodeia */
  alarm: number; side: 1 | -1; turned: number;
  casting: { move: Loadout; left: number; dx: number; dy: number } | null;
};

export type Foe = {
  body: Fighter;
  mind: Mind;
  state: 'active' | 'waiting' | 'down' | 'gone' | 'caught';
  /** desmaiado: segundos até levantar ou dar a vez */
  timer: number;
  /** bolas que ainda dá para tentar nele */
  attempts: number;
  leader: boolean;
};

export type FoeSetup = { setup: FighterSetup; moves?: readonly Loadout[]; leader?: boolean };

/** Onde cada inimigo de um grupo aparece, em volta do primeiro. */
const spots = [[0, 0], [2, -3], [2, 3], [4, -1], [4, 1.5], [1, -5.5], [1, 5.5]] as const;

/** Onde cada inimigo começa, em tiles; na luta de treinador só um fica em campo, sempre no mesmo lugar. */
export function spawnPoint(index: number, mode: Mode): [number, number] {
  const [dx, dy] = mode === 'trainer' ? spots[0] : spots[index % spots.length]!;
  return [ARENA.width / 2 + 3 + dx, ARENA.height / 2 + dy];
}

export function newFoe({ setup, moves, leader }: FoeSetup, index: number, mode: Mode, attempts = CAPTURE_ATTEMPTS): Foe {
  const [x, y] = spawnPoint(index, mode);
  return {
    body: newFighter(setup, x, y, 1),
    mind: {
      moves: moves?.length ? moves : [{
        name: 'tackle', cooldown: 0, windup: 0, shape: { kind: 'melee', range: 0.8 },
        data: { name: 'tackle', displayName: 'Tackle', type: setup.types[0]!, category: 'physical', power: 50 },
      }],
      // Em grupo, cada um começa num tempo diferente para não atacarem juntos.
      cooldowns: newCooldowns(), casting: null, dash: null, wait: 1 + index * 0.35, alarm: 0, side: index % 2 ? -1 : 1, turned: 0,
    },
    state: mode === 'trainer' && index > 0 ? 'waiting' : 'active',
    timer: 0,
    attempts: mode === 'wild' ? attempts : 0,
    leader: !!leader,
  };
}

/** Os que estão em campo e de pé. */
export const standing = (arena: Arena): Foe[] => arena.foes.filter((foe) => foe.state === 'active' && foe.body.hp > 0);

export function faintFoe(arena: Arena, foe: Foe) {
  foe.state = 'down';
  // O selvagem fica no chão até as tentativas de captura acabarem.
  foe.timer = arena.mode === 'training' ? FAINT_TIME : arena.mode === 'wild' ? Infinity : NEXT_TIME;
  foe.mind.casting = null;
  foe.mind.dash = null;
  foe.body.moving = false;
  if (!foe.leader) return;
  for (const follower of standing(arena)) {
    start(follower.body, 'flee');
    follower.body.effects.timers.flee = PANIC_TIME;
    note(arena, follower.body, 'O líder caiu!', 'bad');
  }
}

/** Afasta inimigos que ficaram um em cima do outro. */
function spread(arena: Arena) {
  const up = standing(arena);
  for (let i = 0; i < up.length; i += 1) {
    for (let k = i + 1; k < up.length; k += 1) {
      const a = up[i]!.body;
      const b = up[k]!.body;
      const gap = Math.hypot(b.x - a.x, b.y - a.y);
      const push = (a.radius + b.radius + PERSONAL_SPACE - gap) / 2;
      if (push <= 0) continue;
      const [ux, uy] = gap > 0.001 ? [(b.x - a.x) / gap, (b.y - a.y) / gap] : [0, 1];
      for (const [body, sign] of [[a, -1], [b, 1]] as const) {
        [body.x, body.y] = stepTo(arena.walls, body, body.x + ux * push * sign, body.y + uy * push * sign);
      }
    }
  }
}

/** O treinador adversário tem uma poção para quando o Pokémon dele está por cair. */
function trainerPotion(arena: Arena) {
  if (arena.foePotion <= 0) return;
  const hurt = standing(arena).find((foe) => foe.body.hp < foe.body.maxHp * 0.3);
  if (!hurt) return;
  const gained = Math.min(hurt.body.maxHp - hurt.body.hp, Math.round(arena.foePotion));
  hurt.body.hp += gained;
  arena.foePotion = 0;
  note(arena, hurt.body, `Poção +${gained}`, 'good');
}

/** Tempo dos desmaiados, entrada do próximo e fim da luta. */
export function foesTurn(arena: Arena, dt: number) {
  spread(arena);
  trainerPotion(arena);
  for (const foe of arena.foes) {
    if (foe.state !== 'down') continue;
    foe.timer -= dt;
    if (foe.timer > 1e-9) continue;
    if (arena.mode === 'training') {
      foe.state = 'active';
      foe.body.hp = foe.body.maxHp;
      continue;
    }
    foe.state = 'gone';
    const next = arena.foes.find((other) => other.state === 'waiting');
    if (!next) continue;
    next.state = 'active';
    next.mind.wait = 1;
    note(arena, next.body, `${next.body.name || 'Próximo'}, vai!`, 'info');
  }
  if (arena.mode === 'training' || arena.outcome) return;
  if (arena.foes.every((foe) => foe.state === 'gone' || foe.state === 'caught')) {
    arena.outcome = arena.mode === 'trainer' ? 'win' : 'done';
    arena.strikes = [];
  }
}
