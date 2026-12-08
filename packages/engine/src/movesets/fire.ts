// Os 42 golpes de fogo. Recargas e alcances são valores de partida, a validar jogando.
import { area, burst, cone, dash, melee, self, shoot } from './builders.ts';
import type { ArenaMove } from '../moves.ts';

export const fireMoves: readonly ArenaMove[] = [
  // corpo a corpo
  melee()('fire-punch', 2.5),
  melee()('fire-fang', 2),
  melee(1.4)('blaze-kick', 3),
  melee(2.4)('fire-lash', 3),
  melee(1.6)('bitter-blade', 4),
  melee(1.4)('sacred-fire', 8, 0.3),
  melee()('temper-flare', 3),
  melee(1.4)('raging-fury', 12, 0.4),
  // investidas
  dash(3.5)('flame-wheel', 2),
  dash(3, 16)('flame-charge', 1.5),
  dash(5, 16)('flare-blitz', 13, 0.5),
  dash(3, 11)('heat-crash', 3, 0.2, 80),
  // projéteis
  shoot(5, 9)('ember', 1),
  burst(5.5, 8, 1.4)('flame-burst', 3),
  shoot(4, 7)('fire-spin', 2),
  burst(8, 9, 1.8)('fire-blast', 9, 0.5),
  burst(9, 7, 2.5)('blast-burn', 20, 1),
  shoot(5, 4)('will-o-wisp', 6),
  burst(6, 8, 2.2)('magma-storm', 9, 0.4),
  burst(8, 13, 1.5)('pyro-ball', 13, 0.4),
  burst(10, 14, 2)('blue-flare', 14, 0.7),
  burst(7, 10, 1.8)('fusion-flare', 9, 0.4),
  shoot(6, 9)('mystical-fire', 3),
  shoot(6.5, 9)('fire-pledge', 3.5),
  shoot(11, 15)('armor-cannon', 13, 0.5),
  // sopros em cone
  cone(4.5, 40)('flamethrower', 3.5),
  cone(5, 80)('heat-wave', 8, 0.4),
  cone(4, 60)('incinerate', 2.5),
  cone(6, 30)('overheat', 15, 0.7),
  cone(4, 70)('burning-jealousy', 3),
  cone(4.5, 50)('inferno', 9, 0.5),
  cone(4, 55)('torch-song', 3.5),
  // área ao redor
  area(4)('eruption', 20, 1),
  area(3)('lava-plume', 4, 0.3),
  area(3.5)('searing-shot', 9, 0.5),
  area(2.5)('fiery-dance', 3.5),
  area(3)('shell-trap', 18, 1),
  area(3.5)('mind-blown', 20, 0.8),
  area(2.5)('burn-up', 15, 0.6),
  // no próprio usuário
  self('sunny-day', 20),
  self('burning-bulwark', 10),
];
