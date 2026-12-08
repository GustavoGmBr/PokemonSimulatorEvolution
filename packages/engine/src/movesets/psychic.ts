// Os 66 golpes psíquicos. Recargas e alcances são valores de partida, a validar jogando.
import { area, burst, cone, dash, melee, self, shoot } from './builders.ts';
import type { ArenaMove } from '../moves.ts';

export const psychicMoves: readonly ArenaMove[] = [
  // corpo a corpo
  melee(1.3)('heart-stamp', 2),
  melee(1.7)('psyblade', 3.5),
  melee(1.3)('psychic-fangs', 4),
  // investidas
  dash(3.5, 13)('psyshield-bash', 3),
  dash(4, 15)('zen-headbutt', 4),
  // projéteis de dano
  shoot(6, 12)('confusion', 1.5),
  shoot(7, 17)('psybeam', 2.5),
  shoot(6, 14)('psycho-cut', 2.5),
  shoot(7, 15)('twin-beam', 2.5),
  // na série o poder cresce com os bônus; aqui é o do catálogo
  shoot(6, 12)('stored-power', 1.5),
  // na série o poder varia com o nível; aqui é fixo
  shoot(6, 9)('psywave', 2, 0, 60),
  shoot(6.5, 12)('psyshock', 4, 0.2),
  shoot(6.5, 13)('extrasensory', 4),
  shoot(6.5, 11)('psychic', 4.5, 0.2),
  shoot(5, 9)('dream-eater', 8, 0.3),
  shoot(7, 18)('hyperspace-hole', 5, 0.4),
  burst(6, 10, 1.3)('mist-ball', 6, 0.3),
  burst(6, 12, 1.3)('luster-purge', 6, 0.3),
  burst(6.5, 14, 1.4)('lumina-crash', 5, 0.3),
  burst(7, 15, 1.5)('photon-geyser', 9, 0.4),
  // chega tarde, como uma visão que se cumpre
  burst(7, 5, 1.6)('future-sight', 14, 1.2),
  burst(6, 9, 1.8)('psycho-boost', 14, 0.7),
  shoot(9, 19)('prismatic-laser', 22, 1.1),
  // projéteis de status
  shoot(5, 8)('hypnosis', 12),
  shoot(5, 10)('kinesis', 10),
  shoot(5, 10)('telekinesis', 12),
  shoot(6, 14)('miracle-eye', 10),
  shoot(5, 11)('heal-block', 14),
  shoot(5, 11)('psycho-shift', 12),
  shoot(5, 12)('trick', 12),
  shoot(5, 12)('role-play', 14),
  shoot(5, 12)('skill-swap', 14),
  shoot(5, 12)('power-swap', 14),
  shoot(5, 12)('guard-swap', 14),
  shoot(5, 12)('heart-swap', 14),
  shoot(5, 12)('speed-swap', 14),
  shoot(5, 11)('power-split', 14),
  shoot(5, 11)('guard-split', 14),
  shoot(5, 14)('instruct', 14),
  // cones
  cone(4.5, 70)('psychic-noise', 3.5),
  cone(3.5, 60)('magic-powder', 10),
  // área ao redor
  area(3)('expanding-force', 4.5, 0.3),
  area(4)('synchronoise', 12, 0.6),
  // na série devolve o dano especial; aqui tem poder fixo
  area(2.5)('mirror-coat', 8, 0.5, 80),
  area(3.5)('imprison', 16),
  area(4.5)('gravity', 20),
  area(4.5)('trick-room', 20),
  area(4.5)('wonder-room', 20),
  area(4.5)('magic-room', 20),
  // no próprio usuário
  self('teleport', 10),
  self('agility', 12),
  self('meditate', 10),
  self('calm-mind', 12),
  self('amnesia', 14),
  self('cosmic-power', 14),
  self('barrier', 12),
  self('light-screen', 18),
  self('reflect', 18),
  self('magic-coat', 12),
  self('ally-switch', 12),
  self('power-trick', 14),
  self('rest', 25),
  self('heal-pulse', 16),
  self('healing-wish', 30),
  self('lunar-dance', 30),
  self('psychic-terrain', 20),
];
