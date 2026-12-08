// Os 31 golpes inseto. Recargas e alcances são valores de partida, a validar jogando.
import { area, burst, cone, dash, melee, self, shoot } from './builders.ts';
import type { ArenaMove } from '../moves.ts';

export const bugMoves: readonly ArenaMove[] = [
  // corpo a corpo
  melee(1.2)('fury-cutter', 1),
  melee(1.4)('twineedle', 1.5),
  melee(1.2)('bug-bite', 2),
  melee(1.5)('fell-stinger', 2),
  melee(1.4)('skitter-smack', 2.5),
  melee(1.2)('leech-life', 4),
  melee(1.4)('x-scissor', 3.5),
  // investidas
  dash(3.5, 16)('pounce', 1.8),
  dash(3.5, 11)('steamroller', 2.5),
  dash(4, 18)('u-turn', 3),
  dash(4, 15)('lunge', 3.5),
  // na série só funciona no primeiro turno; aqui é rápido, com recarga longa
  dash(4, 22)('first-impression', 12),
  dash(4.5, 15)('megahorn', 10, 0.4),
  // projéteis
  shoot(5.5, 15)('pin-missile', 2),
  shoot(5, 10)('infestation', 3),
  shoot(5, 12)('string-shot', 6),
  burst(5, 10, 1.5)('spider-web', 12),
  shoot(7, 17)('signal-beam', 3.5),
  shoot(6, 12)('attack-order', 4.5, 0.2),
  burst(6, 8, 1.4)('pollen-puff', 5, 0.3),
  // cones
  cone(3.5, 70)('struggle-bug', 1.8),
  cone(4, 75)('silver-wind', 3),
  cone(4.5, 70)('bug-buzz', 5, 0.2),
  cone(3.5, 60)('powder', 8),
  cone(4, 70)('rage-powder', 10),
  // área ao redor
  area(3)('sticky-web', 14),
  // no próprio usuário
  self('tail-glow', 14),
  self('quiver-dance', 12),
  self('defend-order', 12),
  self('heal-order', 18),
  self('silk-trap', 12),
];
