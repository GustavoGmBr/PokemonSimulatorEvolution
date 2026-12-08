// Os 53 golpes de planta. Recargas e alcances são valores de partida, a validar jogando.
import { area, burst, cone, dash, melee, self, shoot } from './builders.ts';
import type { ArenaMove } from '../moves.ts';

export const grassMoves: readonly ArenaMove[] = [
  // corpo a corpo
  melee(2.4)('vine-whip', 1.2),
  melee(2)('branch-poke', 1.2),
  melee(1.4)('needle-arm', 2.5),
  melee(1.3)('trop-kick', 3),
  melee(1.4)('horn-leech', 3.5),
  melee(1.5)('leaf-blade', 4),
  melee(1.8)('ivy-cudgel', 5, 0.2),
  melee(2.8)('power-whip', 9, 0.4),
  melee(1.4)('wood-hammer', 10, 0.4),
  melee(2.6)('solar-blade', 12, 0.8),
  // investidas
  dash(3, 14)('trailblaze', 2),
  dash(3.5, 18)('grassy-glide', 2),
  // projéteis
  shoot(4, 8)('absorb', 1.5),
  shoot(4.5, 8)('mega-drain', 2),
  shoot(5.5, 8)('giga-drain', 4),
  shoot(4, 7)('strength-sap', 8),
  shoot(5, 7)('leech-seed', 6),
  shoot(5, 8)('worry-seed', 6),
  shoot(5, 7)('forests-curse', 8),
  shoot(5, 11)('leafage', 1),
  shoot(6, 14)('bullet-seed', 2),
  // o catálogo não traz o poder: na série depende do peso do alvo
  shoot(5, 9)('grass-knot', 3, 0, 80),
  shoot(7, 9)('magical-leaf', 2),
  shoot(5.5, 12)('flower-trick', 3),
  shoot(5.5, 8)('leaf-tornado', 2.5),
  shoot(6, 9)('apple-acid', 3.5),
  shoot(5, 7)('grav-apple', 3.5),
  shoot(6, 10)('drum-beating', 3.5),
  shoot(6.5, 9)('grass-pledge', 3.5),
  burst(5, 6, 1.2)('syrup-bomb', 3),
  burst(5.5, 8, 1.8)('matcha-gotcha', 5),
  burst(5.5, 7, 1.6)('seed-bomb', 4),
  burst(7, 8, 1.2)('energy-ball', 5),
  burst(8, 9, 2.5)('frenzy-plant', 20, 1),
  shoot(11, 24)('solar-beam', 10, 0.9),
  // cones
  cone(4.5, 60)('razor-leaf', 2),
  cone(3.5, 60)('stun-spore', 7),
  cone(3.5, 70)('sleep-powder', 12),
  cone(2.5, 80)('spore', 15),
  cone(4, 90)('cotton-spore', 8),
  cone(4.5, 40)('grass-whistle', 10),
  cone(3, 50)('spicy-extract', 8),
  cone(6, 40)('leaf-storm', 15, 0.6),
  // área ao redor
  area(3.5)('petal-blizzard', 6, 0.3),
  area(3)('petal-dance', 12, 0.4),
  area(3.5)('seed-flare', 10, 0.6),
  // no próprio usuário
  self('synthesis', 12),
  self('jungle-healing', 14),
  self('aromatherapy', 14),
  self('ingrain', 15),
  self('cotton-guard', 8),
  self('spiky-shield', 10),
  self('grassy-terrain', 20),
];
