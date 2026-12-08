// Os 43 golpes sombrios. Recargas e alcances são valores de partida, a validar jogando.
import { area, burst, cone, dash, melee, self, shoot } from './builders.ts';
import type { ArenaMove } from '../moves.ts';

export const darkMoves: readonly ArenaMove[] = [
  // corpo a corpo
  melee(1.2)('power-trip', 1.2),
  melee(1.2)('bite', 1.5),
  melee(1.3)('thief', 2),
  melee(1.3)('payback', 2),
  melee(1.3)('assurance', 2),
  melee(1.5)('night-slash', 3),
  melee(1.5)('knock-off', 2.5),
  melee(1.2)('crunch', 3.5),
  melee(1.3)('lash-out', 3.5),
  melee(1.4)('throat-chop', 4),
  melee(1.2)('jaw-lock', 4),
  // na série o poder vem de fora do golpe; aqui é fixo
  melee(1.4)('punishment', 3, 0, 60),
  // na série cada membro da equipe bate uma vez
  melee(1.4)('beat-up', 4, 0, 12),
  melee(1.4)('foul-play', 4.5, 0.2),
  melee(1.4)('wicked-blow', 5, 0.3),
  melee(1.7)('kowtow-cleave', 5, 0.2),
  // investidas
  dash(3.5, 15)('pursuit', 1.5),
  dash(4, 18)('feint-attack', 2),
  dash(3.5, 22)('sucker-punch', 3),
  dash(3.5, 14)('false-surrender', 4, 0.3),
  dash(4, 14)('darkest-lariat', 5, 0.2),
  // projéteis
  shoot(5, 12)('fling', 2.5, 0, 60),
  shoot(7, 13)('dark-pulse', 4, 0.2),
  shoot(5, 10)('taunt', 8),
  shoot(5, 10)('torment', 10),
  shoot(5, 9)('flatter', 10),
  shoot(5, 10)('fake-tears', 8),
  shoot(5, 11)('embargo', 10),
  shoot(5, 14)('switcheroo', 12),
  shoot(5.5, 12)('quash', 10),
  shoot(5, 11)('topsy-turvy', 12),
  shoot(5.5, 11)('parting-shot', 12),
  // na série tira metade da vida ou devolve o dano; aqui têm poder fixo
  shoot(6, 10)('ruination', 8, 0.5, 80),
  burst(5.5, 11, 1.3)('comeuppance', 6, 0.3, 80),
  // cone
  cone(4.5, 75)('snarl', 2.5),
  // área ao redor
  area(2.3)('brutal-swing', 2.5),
  area(3.5)('night-daze', 6, 0.4),
  area(4)('dark-void', 20, 0.5),
  // no próprio usuário
  self('nasty-plot', 14),
  self('hone-claws', 10),
  self('snatch', 12),
  self('obstruct', 12),
  self('memento', 30),
];
