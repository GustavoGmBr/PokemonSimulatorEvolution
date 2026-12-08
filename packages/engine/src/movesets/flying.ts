// Os 26 golpes voadores. Recargas e alcances são valores de partida, a validar jogando.
import { area, burst, cone, dash, melee, self, shoot } from './builders.ts';
import type { ArenaMove } from '../moves.ts';

export const flyingMoves: readonly ArenaMove[] = [
  // corpo a corpo
  melee(1.2)('peck', 0.9),
  melee(1.2)('pluck', 2),
  melee(1.7)('wing-attack', 2),
  melee(1.7)('dual-wingbeat', 2.5),
  melee(1.4)('drill-peck', 3.5),
  melee(1.4)('beak-blast', 8, 0.8),
  // investidas
  dash(4, 21)('aerial-ace', 2),
  dash(4, 18)('acrobatics', 2),
  dash(3.5, 13)('sky-drop', 3, 0.4),
  dash(4, 12)('bounce', 5, 0.5),
  dash(5, 16)('fly', 6, 0.6),
  dash(5, 19)('brave-bird', 10, 0.3),
  dash(5, 19)('dragon-ascent', 10, 0.4),
  dash(5.5, 22)('sky-attack', 14, 1),
  // projéteis
  shoot(5.5, 10)('gust', 1.2),
  shoot(6, 16)('air-slash', 2.5),
  shoot(5.5, 12)('mirror-move', 8),
  shoot(7, 15)('oblivion-wing', 5, 0.3),
  shoot(8, 18)('aeroblast', 8, 0.4),
  burst(6.5, 8, 2)('hurricane', 12, 0.6),
  // cones
  cone(4, 80)('air-cutter', 2.5),
  cone(3.5, 55)('chatter', 3),
  cone(4, 70)('feather-dance', 8),
  // área ao redor
  area(4)('defog', 14),
  // no próprio usuário
  self('roost', 16),
  self('tailwind', 18),
];
