// Os 22 golpes de pedra. Recargas e alcances são valores de partida, a validar jogando.
import { area, burst, cone, dash, melee, self, shoot } from './builders.ts';
import type { ArenaMove } from '../moves.ts';

export const rockMoves: readonly ArenaMove[] = [
  // corpo a corpo
  melee(1.5)('stone-axe', 3),
  melee(1.7)('mighty-cleave', 5, 0.2),
  // investidas
  dash(4, 12)('rollout', 1.2),
  dash(4, 20)('accelerock', 1.2),
  dash(4.5, 15)('head-smash', 12, 0.5),
  // projéteis
  shoot(5.5, 12)('rock-throw', 1.2),
  shoot(6, 15)('smack-down', 1.5),
  shoot(6, 13)('rock-blast', 2),
  shoot(5, 11)('salt-cure', 4),
  shoot(5, 10)('tar-shot', 8),
  shoot(5.5, 8)('ancient-power', 3),
  shoot(7, 16)('power-gem', 4, 0.2),
  shoot(9, 19)('meteor-beam', 12, 1),
  burst(5, 10, 1.3)('rock-tomb', 3, 0.2),
  burst(6.5, 8, 1.9)('rock-wrecker', 15, 0.7),
  // cones
  cone(4, 70)('rock-slide', 3.5, 0.2),
  cone(4.5, 80)('diamond-storm', 6, 0.3),
  // área ao redor
  area(3)('stone-edge', 7, 0.35),
  area(3.5)('stealth-rock', 15),
  // no próprio usuário
  self('rock-polish', 12),
  self('wide-guard', 14),
  self('sandstorm', 20),
];
