// Os 29 golpes venenosos. Recargas e alcances são valores de partida, a validar jogando.
import { area, burst, cone, dash, melee, self, shoot } from './builders.ts';
import type { ArenaMove } from '../moves.ts';

export const poisonMoves: readonly ArenaMove[] = [
  // corpo a corpo
  melee(1.2)('poison-fang', 1.8),
  melee(2)('poison-tail', 2),
  melee(1.5)('poison-jab', 3),
  melee(1.4)('cross-poison', 3),
  melee(1.4)('dire-claw', 3.5),
  // investida
  dash(3, 13)('mortal-spin', 2),
  // projéteis
  shoot(5, 14)('poison-sting', 0.8),
  shoot(5, 11)('acid', 1.2),
  shoot(5, 12)('acid-spray', 2),
  shoot(5.5, 11)('sludge', 2.2),
  shoot(6, 13)('venoshock', 2.5),
  shoot(6, 15)('barb-barrage', 2.5),
  shoot(5, 10)('toxic', 8),
  shoot(5, 10)('gastro-acid', 8),
  burst(6, 10, 1.5)('sludge-bomb', 5, 0.3),
  shoot(7, 14)('malignant-chain', 8, 0.4),
  burst(6, 9, 1.6)('gunk-shot', 10, 0.6),
  // cones
  cone(3.5, 60)('smog', 1.2),
  cone(3.5, 60)('poison-powder', 8),
  cone(4, 70)('poison-gas', 8),
  cone(4, 50)('clear-smog', 2),
  cone(3.5, 80)('venom-drench', 10),
  cone(4.5, 60)('belch', 12, 0.6),
  // área ao redor
  area(3.5)('sludge-wave', 7, 0.4),
  area(3)('toxic-spikes', 15),
  // no próprio usuário
  self('acid-armor', 14),
  self('coil', 12),
  self('baneful-bunker', 12),
  self('purify', 18),
];
