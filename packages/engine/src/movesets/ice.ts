// Os 24 golpes de gelo. Recargas e alcances são valores de partida, a validar jogando.
import { area, burst, cone, dash, melee, self, shoot } from './builders.ts';
import type { ArenaMove } from '../moves.ts';

export const iceMoves: readonly ArenaMove[] = [
  // corpo a corpo
  melee(1.2)('ice-fang', 2),
  melee(1.2)('ice-punch', 2.5),
  // três giros, cada um mais forte que o anterior
  { ...melee(1.4)('triple-axel', 5), rising: true },
  melee(1.5)('ice-hammer', 9, 0.4),
  // investidas
  dash(3.5, 13)('ice-ball', 1.5),
  dash(3.5, 12)('avalanche', 3, 0.3),
  dash(4, 15)('ice-spinner', 4),
  // projéteis
  shoot(4.5, 17)('ice-shard', 1),
  shoot(6, 13)('icicle-spear', 2),
  shoot(5.5, 12)('freeze-dry', 3),
  shoot(7, 16)('aurora-beam', 3),
  shoot(8, 18)('ice-beam', 5, 0.2),
  burst(5.5, 10, 1.4)('icicle-crash', 4.5, 0.2),
  // na série derruba de uma vez; aqui é um golpe muito forte e lento
  shoot(5, 6)('sheer-cold', 20, 1.2, 150),
  // cones
  cone(3.5, 60)('powder-snow', 1.2),
  cone(3, 45)('frost-breath', 2.5),
  cone(4.5, 70)('icy-wind', 2.5),
  cone(6, 90)('blizzard', 12, 0.6),
  // área ao redor
  area(3.5)('glaciate', 6, 0.4),
  // no próprio usuário
  self('mist', 15),
  self('haze', 15),
  self('aurora-veil', 18),
  self('hail', 20),
  self('snowscape', 20),
];
