// Cabeça do inimigo: que golpe usar, para onde mirar, onde se posicionar e quando desviar.
import { canUse } from './cooldowns.ts';
import { blocked, boosted, FIELDS, fieldBoost, has, stageOf } from './effects.ts';
import { SELF_BLAST, type Arena, type Loadout } from './arena.ts';

/** Tempo que o inimigo leva para perceber um golpe vindo. */
export const REACTION = 0.18;
/** A mira para de acompanhar este tanto antes de o golpe sair, para dar para desviar. */
export const AIM_LOCK = 0.2;

const stats: Record<string, 'atk' | 'def' | 'spa' | 'spd' | 'spe' | 'acc' | 'eva'> = {
  attack: 'atk', defense: 'def', 'special-attack': 'spa', 'special-defense': 'spd', speed: 'spe', accuracy: 'acc', evasion: 'eva',
};

/** Quanto vale usar o golpe agora. Zero ou menos: não usar. */
export function worth(arena: Arena, move: Loadout): number {
  const { target: me, player: foe } = arena;
  const { data, name } = move;
  if (blocked(me, data)) return 0;
  if (name === 'dream-eater' && foe.effects.ailment?.kind !== 'sleep') return 0;
  // Só vale a pena cantar quando já está para cair.
  if (name === 'perish-song') return me.hp < me.maxHp * 0.3 && !has(foe, 'perish') ? 200 : 0;
  if (data.category !== 'status') {
    const physical = data.category === 'physical';
    const hits = ((data.minHits || 1) + (data.maxHits || 1)) / 2;
    const ratio = boosted(me).stats[physical ? 'atk' : 'spa'] / boosted(foe).stats[physical ? 'def' : 'spd'];
    return (move.power ?? data.power) * hits * arena.effectiveness(data.type, foe.types) * (me.types.includes(data.type) ? 1.5 : 1)
      * fieldBoost(me, data.type) * ratio
      // Explodir com pouca vida derruba o próprio inimigo: pensa duas vezes.
      * (name in SELF_BLAST && me.hp <= me.maxHp / 2 ? 0.3 : 1);
  }
  const share = me.hp / me.maxHp;
  const gap = Math.hypot(foe.x - me.x, foe.y - me.y);
  if ((data.healing ?? 0) > 0 || name === 'rest') return share < 0.5 ? 260 : 0;
  if (data.ailment === 'protect') return arena.casting || arena.projectiles.some((shot) => shot.by === 'player') ? 220 : 0;
  const field = FIELDS[name];
  if (field) {
    const helps = arena.rival.moves.some((other) => other.data.category !== 'status' && field.types.includes(other.data.type));
    return helps && me.effects.fields[field.kind]?.move !== name ? 100 : 0;
  }
  if (['spikes', 'toxic-spikes', 'stealth-rock', 'sticky-web'].includes(name)) {
    return arena.hazards.some((hazard) => hazard.by === 'target' && hazard.kind === name) || gap > 4 ? 0 : 80;
  }
  if (name === 'taunt') return has(foe, 'taunt') || !arena.moves.some((other) => other.data.category === 'status') ? 0 : 70;
  if (name === 'encore') return has(foe, 'encore') ? 0 : 110;
  if (name === 'disable') return foe.lastMove && !foe.effects.disabled ? 90 : 0;
  if (name === 'transform') return me.original ? 0 : 60;
  if (name === 'whirlwind' || name === 'roar') return share < 0.35 ? 70 : 0;
  if (name === 'substitute') return share > 0.5 && !has(me, 'substitute') ? 70 : 0;
  if (data.ailment) {
    const major = ['burn', 'poison', 'paralysis', 'sleep', 'freeze'].includes(data.ailment);
    const already = major ? !!foe.effects.ailment : has(foe, data.ailment === 'leech-seed' ? 'seed' : data.ailment as 'confusion');
    return already ? 0 : major ? 120 : 80;
  }
  const change = data.statChanges?.[0];
  if (change) {
    const mine = data.target === 'user' || data.target === 'user-and-allies';
    const stage = stageOf(mine ? me : foe, stats[change.stat] ?? 'atk');
    // Não fica empilhando o mesmo efeito: para em dois estágios.
    if (mine) return stage >= 2 ? 0 : gap > 3 ? 95 : 35;
    return stage <= -2 ? 0 : 60;
  }
  const guard = ({
    reflect: 'reflect', 'light-screen': 'lightScreen', 'aurora-veil': 'reflect', safeguard: 'safeguard', mist: 'mist',
    'focus-energy': 'focus', 'laser-focus': 'focus', 'aqua-ring': 'regen', ingrain: 'regen',
  } as const)[name as 'reflect'];
  if (guard) return has(me, guard) ? 0 : 85;
  if (name === 'mean-look' || name === 'block' || name === 'spider-web') return has(foe, 'root') ? 0 : 55;
  // Sem efeito na arena: não gasta a vez com isso.
  return 0;
}

/** Distância em que o inimigo quer ficar para usar este golpe. */
function comfort(arena: Arena, move: Loadout): number {
  const contact = arena.player.radius + arena.target.radius;
  const { shape } = move;
  if (shape.kind === 'melee') return contact + 0.3;
  if (shape.kind === 'dash') return Math.max(contact + 0.3, shape.distance * 0.65);
  if (shape.kind === 'cone') return Math.max(contact + 0.3, shape.range * 0.7);
  if (shape.kind === 'area') return Math.max(contact + 0.3, shape.radius * 0.7);
  if (shape.kind === 'projectile') return Math.min(6, shape.range * 0.7);
  return 4;
}

/** Para onde mirar: um pouco à frente de quem está andando. `time`: quanto falta para o golpe sair. */
export function leadAim(arena: Arena, move: Loadout, time: number): readonly [number, number] {
  const { target: me, player: foe, drift } = arena;
  const { shape } = move;
  const gap = Math.hypot(foe.x - me.x, foe.y - me.y);
  const travel = shape.kind === 'projectile' || shape.kind === 'dash' ? gap / shape.speed : 0;
  const x = foe.x + drift[0] * (time + travel) * 0.7 - me.x;
  const y = foe.y + drift[1] * (time + travel) * 0.7 - me.y;
  const length = Math.hypot(x, y);
  return length > 0 ? [x / length, y / length] : [-1, 0];
}

/** Escolhe um dos golpes prontos que alcançam; `covers` diz se pega nessa direção. */
export function choose(arena: Arena, covers: (move: Loadout, aim: readonly [number, number]) => boolean): Loadout | null {
  const options = arena.rival.moves
    .filter((move) => canUse(arena.rival.cooldowns, move.name))
    .filter((move) => move.shape.kind === 'self' || covers(move, leadAim(arena, move, move.windup)))
    .map((move) => ({ move, value: worth(arena, move) }))
    .filter((option) => option.value > 0);
  // Um pouco de sorte para não repetir sempre o mesmo.
  if (options.length > 1) for (const option of options) option.value *= 0.7 + arena.random() * 0.6;
  options.sort((a, b) => b.value - a.value);
  return options[0]?.move ?? null;
}

/** Direção para sair da frente do que vem vindo, ou nada. */
export function threat(arena: Arena, reaches: boolean): readonly [number, number] | null {
  const { target: me, player: foe } = arena;
  const side = (dx: number, dy: number): readonly [number, number] => {
    // Sai para o lado em que já está em relação à linha do golpe.
    const cross = (me.x - foe.x) * dy - (me.y - foe.y) * dx;
    const sign = Math.abs(cross) < 0.05 ? arena.rival.side : Math.sign(cross);
    return [dy * sign, -dx * sign];
  };
  for (const shot of arena.projectiles) {
    if (shot.by !== 'player') continue;
    const ahead = (me.x - shot.x) * shot.dx + (me.y - shot.y) * shot.dy;
    const aside = Math.abs((me.x - shot.x) * shot.dy - (me.y - shot.y) * shot.dx);
    if (ahead > 0 && ahead < Math.min(shot.left + 1, 6) && aside < me.radius + 0.6 + shot.splash) return side(shot.dx, shot.dy);
  }
  if (arena.casting && reaches) {
    const gap = Math.hypot(me.x - foe.x, me.y - foe.y) || 1;
    const away: [number, number] = [(me.x - foe.x) / gap, (me.y - foe.y) / gap];
    const { shape } = arena.moves[arena.casting.slot]!;
    // De área se foge para longe; do resto, para o lado.
    return shape.kind === 'area' ? away : side(away[0], away[1]);
  }
  return null;
}

/** Para onde andar enquanto não ataca: chegar perto, manter distância ou rodear. */
export function footwork(arena: Arena): { dx: number; dy: number; pace: number } {
  const { target: me, player: foe, rival } = arena;
  const gap = Math.hypot(foe.x - me.x, foe.y - me.y) || 1;
  const toward = [(foe.x - me.x) / gap, (foe.y - me.y) / gap] as const;
  const ready = rival.moves
    .filter((move) => move.data.category !== 'status' && (rival.cooldowns.moves[move.name] ?? 0) <= 0.6)
    .map((move) => ({ move, value: worth(arena, move) }))
    .filter((option) => option.value > 0)
    .sort((a, b) => b.value - a.value);
  // Sem ataque carregado, recua e espera.
  const want = ready[0] ? comfort(arena, ready[0].move) : 4;
  if (gap > want + 0.3) return { dx: toward[0], dy: toward[1], pace: 1 };
  if (want > 2 && gap < want - 1) return { dx: -toward[0], dy: -toward[1], pace: 0.8 };
  if (want <= 2) return { dx: 0, dy: 0, pace: 0 };
  return { dx: -toward[1] * rival.side, dy: toward[0] * rival.side, pace: 0.55 };
}
