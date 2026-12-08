// Os 24 golpes fantasma. Recargas e alcances são valores de partida, a validar jogando.
import { burst, cone, dash, melee, self, shoot } from './builders.ts';
import type { ArenaMove } from '../moves.ts';

export const ghostMoves: readonly ArenaMove[] = [
  // corpo a corpo
  melee(1.4)('lick', 1),
  melee(1.2)('astonish', 1),
  melee(2.2)('shadow-punch', 2.5),
  melee(1.4)('shadow-claw', 2),
  melee(1.4)('rage-fist', 2),
  // investidas
  dash(4, 20)('shadow-sneak', 1.2),
  dash(3.5, 14)('spectral-thief', 5),
  // somem nas sombras antes de atacar
  dash(5, 18)('phantom-force', 7, 0.8),
  dash(5.5, 20)('shadow-force', 12, 1),
  // projéteis
  shoot(5.5, 8)('confuse-ray', 8),
  shoot(5, 8)('nightmare', 12),
  shoot(5, 10)('spite', 10),
  shoot(5, 9)('trick-or-treat', 12),
  shoot(6, 11)('hex', 2.5),
  shoot(6.5, 9)('last-respects', 2),
  shoot(7, 17)('spirit-shackle', 4, 0.2),
  burst(6, 9, 1.4)('shadow-ball', 4, 0.2),
  burst(5.5, 10, 1.3)('poltergeist', 7, 0.4),
  shoot(8.5, 18)('moongeist-beam', 9, 0.5),
  // cones
  // na série o dano é igual ao nível; aqui tem poder fixo
  cone(4, 50)('night-shade', 2.5, 0, 60),
  cone(4.5, 70)('ominous-wind', 3),
  // no próprio usuário
  self('curse', 15),
  self('destiny-bond', 25),
  self('grudge', 20),
];
