// Os 50 golpes lutadores. Recargas e alcances são valores de partida, a validar jogando.
import { burst, cone, dash, melee, self, shoot } from './builders.ts';
import type { ArenaMove } from '../moves.ts';

export const fightingMoves: readonly ArenaMove[] = [
  // corpo a corpo: golpes rápidos
  melee(1.2)('rock-smash', 1),
  melee(1.2)('power-up-punch', 1.2),
  melee(1.3)('karate-chop', 1.2),
  melee(1.3)('double-kick', 1.8),
  melee(1.3)('arm-thrust', 2),
  // três chutes, cada um mais forte que o anterior
  { ...melee(1.4)('triple-kick', 2.5), rising: true },
  melee(1.4)('rolling-kick', 2),
  melee(1.3)('force-palm', 2),
  melee(1.3)('revenge', 2.5),
  melee(1.3)('storm-throw', 2.5),
  melee(1.3)('circle-throw', 3),
  melee(1.3)('vital-throw', 3),
  melee(1.3)('upper-hand', 2.5),
  melee(1.3)('wake-up-slap', 3),
  // golpes médios e pesados
  melee(1.3)('brick-break', 3),
  melee(1.3)('drain-punch', 4),
  melee(1.4)('submission', 4),
  // na série o poder vem do peso, do nível ou do dano recebido; aqui é fixo
  melee(1.4)('low-kick', 3.5, 0, 80),
  melee(1.3)('seismic-toss', 4, 0.2, 60),
  melee(1.4)('counter', 6, 0.5, 80),
  melee(1.7)('sacred-sword', 4.5),
  melee(1.4)('cross-chop', 6, 0.2),
  melee(1.4)('dynamic-punch', 7, 0.5),
  melee(1.5)('hammer-arm', 6, 0.3),
  melee(1.5)('axe-kick', 8, 0.3),
  melee(1.4)('close-combat', 9, 0.2),
  melee(1.5)('superpower', 9, 0.3),
  melee(1.5)('focus-punch', 12, 1.2),
  // investidas
  dash(3.5, 22)('mach-punch', 1),
  dash(3.5, 14)('low-sweep', 2.5),
  dash(4, 16)('sky-uppercut', 4),
  dash(4, 14)('jump-kick', 6, 0.3),
  dash(3.5, 12)('body-press', 4, 0.2),
  dash(4, 16)('reversal', 5, 0, 80),
  dash(4.5, 13)('flying-press', 7, 0.4),
  dash(5, 18)('collision-course', 9, 0.3),
  dash(4.5, 16)('high-jump-kick', 10, 0.4),
  // projéteis
  shoot(5.5, 20)('vacuum-wave', 1),
  shoot(7, 11)('aura-sphere', 4, 0.2),
  shoot(7, 17)('secret-sword', 4.5, 0.2),
  shoot(4, 12)('octolock', 12),
  burst(6.5, 9, 1.8)('focus-blast', 10, 0.6),
  // na série o usuário desmaia para causar o dano; aqui tem poder fixo
  shoot(4, 10)('final-gambit', 25, 0.8, 120),
  // cone
  cone(3.5, 90)('meteor-assault', 18, 0.8),
  // no próprio usuário
  self('detect', 10),
  self('quick-guard', 12),
  self('mat-block', 15),
  self('bulk-up', 12),
  self('coaching', 14),
  self('no-retreat', 20),
];
