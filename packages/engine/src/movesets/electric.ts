// Os 39 golpes elétricos. Recargas e alcances são valores de partida, a validar jogando.
import { area, burst, cone, dash, melee, self, shoot } from './builders.ts';
import type { ArenaMove } from '../moves.ts';

export const electricMoves: readonly ArenaMove[] = [
  // corpo a corpo
  melee(1)('nuzzle', 1),
  melee(1.2)('thunder-fang', 2),
  melee(1.2)('thunder-punch', 2.5),
  melee(1.3)('zing-zap', 3.5),
  melee(1.6)('bolt-beak', 4),
  melee(1.4)('plasma-fists', 6, 0.2),
  melee(1.5)('double-shock', 12, 0.5),
  // investidas
  dash(3, 15)('spark', 2),
  dash(3.5, 15)('wild-charge', 4),
  dash(4, 12)('aura-wheel', 8, 0.2),
  dash(4.5, 20)('electro-drift', 6, 0.2),
  dash(3.5, 13)('supercell-slam', 6, 0.3),
  dash(4, 18)('fusion-bolt', 8, 0.4),
  dash(5, 18)('volt-tackle', 13, 0.5),
  dash(5, 22)('bolt-strike', 15, 0.6),
  // projéteis
  shoot(4.5, 14)('thunder-shock', 1),
  shoot(5, 8)('thunder-wave', 6),
  shoot(4, 8)('electrify', 8),
  shoot(5, 7)('eerie-impulse', 8),
  shoot(5, 12)('charge-beam', 2),
  shoot(6.5, 16)('shock-wave', 2),
  shoot(6, 18)('thunderclap', 2.5),
  shoot(6, 11)('volt-switch', 3),
  shoot(6, 12)('rising-voltage', 3),
  // o catálogo não traz o poder: na série depende da velocidade
  burst(6.5, 9, 1.2)('electro-ball', 3.5, 0, 80),
  shoot(8, 20)('thunderbolt', 5, 0.2),
  burst(5.5, 7, 1.8)('thunder-cage', 6, 0.3),
  burst(9, 20, 1.6)('thunder', 10, 0.6),
  burst(8, 6, 2.2)('zap-cannon', 14, 0.8),
  shoot(11, 26)('electro-shot', 15, 0.9),
  // cones
  cone(4, 80)('electroweb', 2.5),
  cone(5, 90)('overdrive', 5, 0.3),
  // área ao redor
  area(2.5)('parabolic-charge', 3),
  area(3.5)('discharge', 5, 0.3),
  // no próprio usuário
  self('charge', 8),
  self('magnet-rise', 12),
  self('magnetic-flux', 12),
  self('ion-deluge', 15),
  self('electric-terrain', 20),
];
