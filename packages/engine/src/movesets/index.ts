import type { ArenaMove } from '../moves.ts';
import { bugMoves } from './bug.ts';
import { darkMoves } from './dark.ts';
import { dragonMoves } from './dragon.ts';
import { electricMoves } from './electric.ts';
import { fireMoves } from './fire.ts';
import { grassMoves } from './grass.ts';
import { groundMoves } from './ground.ts';
import { fairyMoves } from './fairy.ts';
import { flyingMoves } from './flying.ts';
import { fightingMoves } from './fighting.ts';
import { ghostMoves } from './ghost.ts';
import { iceMoves } from './ice.ts';
import { normalMoves } from './normal.ts';
import { poisonMoves } from './poison.ts';
import { psychicMoves } from './psychic.ts';
import { rockMoves } from './rock.ts';
import { steelMoves } from './steel.ts';
import { waterMoves } from './water.ts';

export { normalMoves, psychicMoves, fightingMoves, darkMoves, steelMoves, bugMoves, poisonMoves, flyingMoves, dragonMoves, groundMoves, fairyMoves, electricMoves, fireMoves, ghostMoves, grassMoves, iceMoves, rockMoves, waterMoves };

/** Todos os golpes que já funcionam na arena, pelo nome do catálogo. */
export const arenaMoves: ReadonlyMap<string, ArenaMove> = new Map([...fireMoves, ...waterMoves, ...grassMoves, ...electricMoves, ...iceMoves, ...rockMoves, ...ghostMoves, ...fairyMoves, ...groundMoves, ...dragonMoves, ...flyingMoves, ...poisonMoves, ...bugMoves, ...steelMoves, ...darkMoves, ...fightingMoves, ...psychicMoves, ...normalMoves].map((move) => [move.name, move]));

/** Os 4 golpes com que a arena abre. */
export const prototypeMoves: readonly ArenaMove[] = ['tackle', 'ember', 'water-gun', 'earthquake'].map((name) => arenaMoves.get(name)!);
