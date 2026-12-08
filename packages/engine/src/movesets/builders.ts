import type { ArenaMove, MoveShape } from '../moves.ts';

const move = (shape: MoveShape) => (name: string, cooldown: number, windup = 0, power?: number): ArenaMove =>
  ({ name, cooldown, windup, shape, ...(power === undefined ? {} : { power }) });

export const shoot = (range: number, speed: number) => move({ kind: 'projectile', range, speed });
export const burst = (range: number, speed: number, splash: number) => move({ kind: 'projectile', range, speed, splash });
export const melee = (range = 1.2) => move({ kind: 'melee', range });
export const cone = (range: number, angle: number) => move({ kind: 'cone', range, angle });
export const dash = (distance: number, speed = 14) => move({ kind: 'dash', distance, speed });
export const area = (radius: number) => move({ kind: 'area', radius });
export const self = move({ kind: 'self' });
