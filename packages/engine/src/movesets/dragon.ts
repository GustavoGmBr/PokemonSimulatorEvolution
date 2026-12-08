// Os 25 golpes dragão. Recargas e alcances são valores de partida, a validar jogando.
import { area, burst, cone, dash, melee, self, shoot } from './builders.ts';
import type { ArenaMove } from '../moves.ts';

export const dragonMoves: readonly ArenaMove[] = [
  // corpo a corpo
  melee(1.4)('dual-chop', 2),
  melee(1.4)('dragon-claw', 3),
  melee(2.1)('dragon-tail', 3),
  melee(1.5)('dragon-hammer', 4.5, 0.2),
  melee(1.4)('order-up', 3.5),
  // investidas
  dash(4.5, 15)('dragon-rush', 8, 0.3),
  dash(4.5, 18)('glaive-rush', 11, 0.3),
  // projéteis
  // na série o dano é fixo; aqui é um poder fixo
  shoot(5.5, 12)('dragon-rage', 2.5, 0, 50),
  shoot(5.5, 8)('twister', 1.5),
  shoot(6.5, 15)('dragon-darts', 3),
  shoot(6, 15)('scale-shot', 2.5),
  shoot(7, 13)('dragon-pulse', 4.5),
  shoot(7.5, 15)('spacial-rend', 8, 0.3),
  shoot(7, 17)('fickle-beam', 4, 0.2),
  shoot(8.5, 18)('dynamax-cannon', 9, 0.5),
  shoot(9, 19)('eternabeam', 25, 1.2),
  burst(7, 10, 2.2)('draco-meteor', 14, 0.7),
  // cones
  cone(3.5, 55)('dragon-breath', 2.5),
  cone(2.2, 150)('breaking-swipe', 3),
  cone(4.5, 80)('clanging-scales', 9, 0.3),
  cone(6, 45)('roar-of-time', 18, 0.9),
  cone(5, 65)('dragon-energy', 15, 0.6),
  // área ao redor
  area(2.5)('outrage', 10, 0.2),
  // no próprio usuário
  self('dragon-dance', 12),
  self('dragon-cheer', 14),
];
