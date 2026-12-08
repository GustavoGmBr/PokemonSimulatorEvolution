// Os 24 golpes fada. Recargas e alcances são valores de partida, a validar jogando.
import { area, burst, cone, dash, melee, self, shoot } from './builders.ts';
import type { ArenaMove } from '../moves.ts';

export const fairyMoves: readonly ArenaMove[] = [
  // corpo a corpo
  melee(1.2)('draining-kiss', 2.5),
  melee(1.5)('spirit-break', 3),
  // investida
  dash(3.5, 13)('play-rough', 5, 0.2),
  // projéteis
  shoot(5, 7)('sweet-kiss', 8),
  shoot(5, 9)('charm', 8),
  shoot(5.5, 11)('baby-doll-eyes', 6),
  // na série tira metade da vida; aqui tem poder fixo
  shoot(6, 10)('natures-madness', 8, 0.4, 90),
  burst(6.5, 10, 1.5)('moonblast', 5, 0.3),
  shoot(8, 17)('fleur-cannon', 12, 0.6),
  // cones
  cone(4, 70)('fairy-wind', 1.2),
  cone(4, 60)('disarming-voice', 1.2),
  cone(4.5, 70)('alluring-voice', 4),
  cone(5.5, 80)('springtide-storm', 8, 0.4),
  // área ao redor
  area(3)('dazzling-gleam', 4.5, 0.25),
  area(4)('misty-explosion', 18, 0.8),
  area(3.5)('fairy-lock', 15),
  // no próprio usuário
  self('moonlight', 18),
  self('floral-healing', 18),
  self('crafty-shield', 12),
  self('flower-shield', 14),
  self('aromatic-mist', 14),
  self('decorate', 14),
  self('misty-terrain', 20),
  self('geomancy', 20, 0.8),
];
