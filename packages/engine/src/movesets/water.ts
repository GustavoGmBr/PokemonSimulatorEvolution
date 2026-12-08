// Os 42 golpes de água. Recargas e alcances são valores de partida, a validar jogando.
import { area, burst, cone, dash, melee, self, shoot } from './builders.ts';
import type { ArenaMove } from '../moves.ts';

export const waterMoves: readonly ArenaMove[] = [
  // corpo a corpo
  melee(1)('clamp', 2),
  melee(1.8)('jet-punch', 1.5),
  melee(1.5)('razor-shell', 2.5),
  melee(1.4)('waterfall', 3),
  melee(1.2)('liquidation', 3.5),
  melee(1.3)('fishious-rend', 4),
  melee(2.2)('aqua-tail', 4),
  melee(1.4)('crabhammer', 6, 0.3),
  // investidas
  dash(3, 18)('aqua-jet', 1.5),
  dash(3)('flip-turn', 2),
  dash(3.5)('aqua-step', 3),
  dash(4, 12)('dive', 4, 0.4),
  dash(4.5, 16)('triple-dive', 5, 0.2),
  dash(5, 15)('wave-crash', 13, 0.5),
  // projéteis
  shoot(5, 11)('water-gun', 1.5),
  shoot(5.5, 16)('water-shuriken', 1.2),
  shoot(4, 7)('soak', 5),
  shoot(6, 8)('bubble-beam', 2.5),
  shoot(5, 9)('octazooka', 2.5),
  burst(4.5, 6, 1.5)('whirlpool', 2),
  burst(6, 8, 1.3)('water-pulse', 2.5),
  shoot(6, 9)('brine', 2.5),
  shoot(5, 14)('aqua-cutter', 2.5),
  shoot(6.5, 9)('water-pledge', 3.5),
  shoot(12, 18)('snipe-shot', 3.5),
  shoot(9, 14)('hydro-pump', 9, 0.5),
  burst(9, 9, 2.5)('hydro-cannon', 20, 1),
  // jatos em cone
  cone(3.5, 70)('bubble', 1.5),
  cone(3, 55)('chilling-water', 2),
  cone(4, 40)('scald', 3.5),
  cone(5, 30)('hydro-steam', 3.5),
  cone(4.5, 90)('muddy-water', 6, 0.3),
  cone(5.5, 55)('steam-eruption', 10, 0.6),
  // área ao redor
  area(3.5)('surf', 6, 0.4),
  area(3)('sparkling-aria', 5, 0.3),
  area(4.5)('origin-pulse', 10, 0.7),
  area(4)('water-spout', 20, 1),
  // no próprio usuário
  self('withdraw', 6),
  self('water-sport', 15),
  self('aqua-ring', 15),
  self('life-dew', 12),
  self('rain-dance', 20),
];
