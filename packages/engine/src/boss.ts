// Padrões de ataque dos chefes e líderes: círculos avisados no chão, que dá para desviar, em fases.
import { changeStages, has } from './effects.ts';
import { ARENA, hurt, note, type Arena } from './arena.ts';
import { standing } from './foes.ts';

export type Pattern = 'rain' | 'cross' | 'ring';
/** Círculo avisado: explode quando `left` chega a zero. */
export type Strike = { x: number; y: number; radius: number; left: number; total: number; type: string };
export type Boss = { type: string; phase: 1 | 2 | 3; wait: number; step: number; hurtAt: number };

/** Intervalo entre os padrões em cada fase. */
export const PATTERN_WAIT = { 1: 7, 2: 5.5, 3: 4 } as const;
export const WARNING_TIME = 1.1;
/** Parte do HP máximo que cada círculo tira, antes do tipo. */
export const STRIKE_SHARE = 0.11;
const patterns: readonly Pattern[] = ['rain', 'cross', 'ring'];

export const newBoss = (type: string): Boss => ({ type, phase: 1, wait: 4, step: 0, hurtAt: 0 });

/** Com equipe, a fase muda no último Pokémon; sozinho, a cada terço do HP. */
function phaseOf(arena: Arena): Boss['phase'] {
  if (arena.foes.length > 1) {
    const left = arena.foes.filter((foe) => foe.state === 'active' || foe.state === 'waiting').length;
    return left <= 1 ? 3 : left <= Math.ceil(arena.foes.length / 2) ? 2 : 1;
  }
  const body = arena.foes[0]!.body;
  const share = body.hp / body.maxHp;
  return share > 0.66 ? 1 : share > 0.33 ? 2 : 3;
}

export function spawnPattern(arena: Arena, pattern: Pattern, phase: Boss['phase']) {
  const { player, boss } = arena;
  const leader = standing(arena)[0];
  if (!boss || !leader) return;
  const add = (x: number, y: number, radius: number, after: number) => {
    const left = WARNING_TIME + after;
    arena.strikes.push({
      x: Math.min(ARENA.width - 1, Math.max(1, x)), y: Math.min(ARENA.height - 1, Math.max(1, y)), radius, left, total: left, type: boss.type,
    });
  };
  if (pattern === 'rain') {
    add(player.x, player.y, 1.6, 0);
    for (let i = 0; i < 2 + phase * 2; i += 1) {
      add(player.x + (arena.random() - 0.5) * 10, player.y + (arena.random() - 0.5) * 8, 1.4, 0.18 * (i + 1));
    }
  } else if (pattern === 'cross') {
    const { x, y } = player;
    add(x, y, 1.3, 0);
    for (let i = 1; i <= 1 + phase; i += 1) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) add(x + dx * i * 2.4, y + dy * i * 2.4, 1.3, i * 0.16);
    }
  } else {
    // Anel em volta do líder: dá para ficar bem perto ou bem longe.
    const { x, y } = leader.body;
    const rings = phase === 3 ? [3.6, 6.4] : [4];
    rings.forEach((distance, ring) => {
      const count = Math.round(distance * 2.6);
      for (let i = 0; i < count; i += 1) {
        const angle = (i / count) * Math.PI * 2;
        add(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, 1.2, ring * 0.5);
      }
    });
  }
}

export function bossTurn(arena: Arena, dt: number) {
  const { boss, player } = arena;
  if (!boss) return;

  arena.strikes = arena.strikes.filter((strike) => {
    strike.left -= dt;
    if (strike.left > 1e-9) return true;
    arena.events.push({ kind: 'strike', x: strike.x, y: strike.y, radius: strike.radius, type: strike.type });
    const inside = Math.hypot(player.x - strike.x, player.y - strike.y) <= strike.radius + player.radius * 0.3;
    if (inside && player.hp > 0 && !has(player, 'protect') && !arena.dodge) {
      // Golpes que se sobrepõem não somam: depois de um, há um respiro curto.
      // O tipo pesa menos que num golpe, para um círculo não tirar metade da vida.
      const matchup = arena.effectiveness(strike.type, player.types);
      const amount = Math.floor(player.maxHp * STRIKE_SHARE * (matchup > 1 ? 1.35 : matchup < 1 && matchup > 0 ? 0.7 : matchup));
      if (amount > 0 && boss.hurtAt <= 0) {
        boss.hurtAt = 0.5;
        note(arena, player, `${amount}`, 'bad');
        hurt(arena, player, amount);
      }
    }
    return false;
  });
  boss.hurtAt = Math.max(0, boss.hurtAt - dt);

  const leader = standing(arena)[0];
  if (!arena.fights || !leader || player.hp <= 0 || arena.outcome) return;
  const phase = phaseOf(arena);
  if (phase > boss.phase) {
    boss.phase = phase;
    boss.wait = Math.min(boss.wait, 1);
    note(arena, leader.body, `Fase ${phase}!`, 'bad');
    changeStages(leader.body, [{ stat: 'attack', change: 1 }, { stat: 'special-attack', change: 1 }], false);
  }
  boss.wait -= dt;
  if (boss.wait > 0) return;
  boss.wait = PATTERN_WAIT[boss.phase];
  spawnPattern(arena, patterns[boss.step % patterns.length]!, boss.phase);
  boss.step += 1;
}
