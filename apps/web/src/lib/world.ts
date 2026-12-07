// O mundo de selvagens: a zona em que o jogador está fica em `GameState.wild`; as outras zonas que ele já visitou ficam
// guardadas no progresso do save (`progress.world`), do jeito que foram deixadas. Tudo aqui é puro.
import { wildMapIds, type WildMapId } from '@pokesim-evolution/data/wild-maps';
import type { GameState } from './game-state';
import { allRegions, availableMaps, clampLevels, isCleared, mixedRegion, readWild, rollBoard, standingOf, wildPopulation, type Random, type WildBoard } from './wild';

export type WorldState = {
  /** Zonas em que o jogador já esteve (a atual entra quando ele sai dela). */
  visited: WildMapId[];
  /** As outras zonas, como foram deixadas (a zona atual não entra aqui). */
  zones: Partial<Record<WildMapId, WildBoard>>;
};

export const emptyWorld: WorldState = { visited: [], zones: {} };
export const worldOf = (progress: { world?: WorldState }): WorldState => progress.world ?? emptyWorld;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isMap = (value: unknown): value is WildMapId => typeof value === 'string' && wildMapIds.includes(value);

/** Lê o mundo salvo: o que estiver estragado é descartado (a zona volta a ser sorteada quando o jogador entrar). */
export function readWorld(value: unknown): WorldState | undefined {
  if (!isRecord(value)) return undefined;
  const visited = Array.isArray(value.visited) ? [...new Set(value.visited.filter(isMap))] : [];
  const zones: WorldState['zones'] = {};
  if (isRecord(value.zones)) {
    for (const [map, entry] of Object.entries(value.zones)) {
      const board = isMap(map) ? readWild(entry) : null;
      if (isMap(map) && board && board.map === map) zones[map] = board;
    }
  }
  return visited.length || Object.keys(zones).length ? { visited, zones } : undefined;
}

/** Grava `board` como a zona atual: ela sai das guardadas (uma zona nova substitui a antiga) e conta como visitada. */
export function adoptBoard(state: GameState, board: WildBoard): GameState {
  const world = worldOf(state.progress);
  const { [board.map]: _replaced, ...zones } = world.zones;
  return {
    ...state, wild: board,
    progress: { ...state.progress, world: { visited: [...new Set([...world.visited, board.map])], zones } },
  };
}

/** Atravessa um portão: a zona atual fica guardada e a vizinha vira a atual (nova, se nunca foi visitada ou se já foi esvaziada). */
export function enterZone(state: GameState, to: WildMapId, random: Random = Math.random): GameState | string {
  const current = state.wild;
  if (!current) return 'Nenhum mapa aberto.';
  if (current.map === to) return state;

  const standing = standingOf(state.progress);
  const population = wildPopulation(state.progress);
  if (!availableMaps(mixedRegion, standing.step, allRegions).includes(to)) return 'Nenhum Pokémon aparece nesta zona ainda.';

  const world = worldOf(state.progress);
  const { [to]: parked, ...others } = world.zones;
  const zones = { ...others, [current.map]: current };
  let next = parked && !isCleared(parked, population) ? parked : null;
  if (!next) {
    const [minLevel, maxLevel] = clampLevels(current.minLevel, current.maxLevel, standing.cap);
    next = rollBoard(to, minLevel, maxLevel, null, standing, population, random);
  }
  return {
    ...state, wild: next,
    progress: { ...state.progress, world: { visited: [...new Set([...world.visited, current.map, to])], zones } },
  };
}

/** Renova a zona atual: mesmo bioma e mesmos níveis, com moradores e Pokémon novos. */
export function renewZone(state: GameState, random: Random = Math.random): GameState | string {
  const current = state.wild;
  if (!current) return 'Nenhum mapa aberto.';
  const standing = standingOf(state.progress);
  const [minLevel, maxLevel] = clampLevels(current.minLevel, current.maxLevel, standing.cap);
  return adoptBoard(state, rollBoard(current.map, minLevel, maxLevel, current.chosenMap, standing, wildPopulation(state.progress), random));
}

/** Teleporte: leva a uma zona que o jogador já visitou (a atual fica guardada, como ao atravessar um portão). */
export function teleportTo(state: GameState, to: WildMapId, random: Random = Math.random): GameState | string {
  const current = state.wild;
  if (!current) return 'Nenhum mapa aberto.';
  if (current.map === to) return state;
  if (!worldOf(state.progress).visited.includes(to)) return 'Você ainda não visitou esta zona.';
  return enterZone(state, to, random);
}
