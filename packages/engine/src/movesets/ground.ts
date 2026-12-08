// Os 25 golpes de terra. Recargas e alcances são valores de partida, a validar jogando.
import { area, burst, cone, dash, melee, self, shoot } from './builders.ts';
import type { ArenaMove } from '../moves.ts';

export const groundMoves: readonly ArenaMove[] = [
  // corpo a corpo
  melee(1.7)('bone-club', 2),
  melee(1.3)('stomping-tantrum', 3),
  // investidas
  dash(5, 11)('dig', 6, 0.7),
  dash(4, 15)('drill-run', 4, 0.2),
  dash(4, 14)('high-horsepower', 5, 0.2),
  dash(4.5, 16)('headlong-rush', 10, 0.4),
  // projéteis
  shoot(4, 12)('mud-slap', 1),
  shoot(5.5, 13)('mud-shot', 1.8),
  shoot(6, 14)('bonemerang', 2.5),
  shoot(5.5, 14)('bone-rush', 2.5),
  burst(5, 9, 1.2)('mud-bomb', 2.5),
  burst(5, 9, 1.3)('sand-tomb', 4),
  burst(6, 12, 1.5)('earth-power', 5, 0.3),
  // na série derruba de uma vez; aqui é uma rachadura muito forte e lenta
  shoot(6, 9)('fissure', 20, 1.1, 150),
  // cones
  cone(3.5, 55)('sand-attack', 6),
  cone(4.5, 65)('scorching-sands', 4),
  // área ao redor
  area(3)('earthquake', 10, 0.6),
  area(2.5)('bulldoze', 3.5, 0.2),
  // na série o poder é sorteado; aqui é fixo
  area(3)('magnitude', 5, 0.4, 70),
  area(3.5)('lands-wrath', 9, 0.4),
  area(4)('precipice-blades', 14, 0.6),
  area(3)('spikes', 15),
  // no próprio usuário
  self('mud-sport', 14),
  self('rototiller', 16),
  self('shore-up', 18),
];
