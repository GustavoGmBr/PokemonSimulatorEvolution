// Os 31 golpes de aço. Recargas e alcances são valores de partida, a validar jogando.
import { area, burst, cone, dash, melee, self, shoot } from './builders.ts';
import type { ArenaMove } from '../moves.ts';

export const steelMoves: readonly ArenaMove[] = [
  // corpo a corpo
  melee(1.2)('bullet-punch', 1),
  melee(1.3)('metal-claw', 1.5),
  melee(1.7)('steel-wing', 2.5),
  melee(1.5)('smart-strike', 2.5),
  melee(1.4)('double-iron-bash', 4),
  melee(1.4)('meteor-mash', 4.5, 0.2),
  melee(2)('iron-tail', 5, 0.2),
  // na série o poder depende da vida do alvo; aqui é fixo
  melee(1.3)('hard-press', 4, 0.3, 80),
  melee(1.8)('gigaton-hammer', 18, 0.7),
  // investidas
  dash(3.5, 13)('iron-head', 3.5),
  // na série o poder depende de velocidade ou peso; aqui é fixo
  dash(3.5, 12)('gyro-ball', 3.5, 0.2, 80),
  dash(3.5, 11)('heavy-slam', 4, 0.4, 80),
  dash(4, 14)('spin-out', 6, 0.2),
  dash(5, 18)('sunsteel-strike', 9, 0.4),
  dash(4.5, 13)('steel-roller', 12, 0.5),
  // projéteis
  shoot(6, 14)('magnet-bomb', 2),
  shoot(6.5, 18)('mirror-shot', 2.5),
  shoot(6, 15)('gear-grind', 2.5),
  shoot(7, 20)('tachyon-cutter', 3),
  shoot(7, 17)('flash-cannon', 4, 0.2),
  shoot(5, 13)('anchor-shot', 4.5),
  shoot(9, 18)('steel-beam', 16, 0.9),
  burst(7, 8, 1.9)('doom-desire', 16, 1.2),
  // cones
  cone(4, 70)('metal-sound', 8),
  cone(5, 80)('make-it-rain', 12, 0.4),
  // área ao redor
  // na série devolve o dano recebido; aqui tem poder fixo
  area(2.5)('metal-burst', 6, 0.5, 80),
  // no próprio usuário
  self('iron-defense', 12),
  self('autotomize', 12),
  self('shift-gear', 14),
  self('gear-up', 14),
  self('kings-shield', 12),
];
