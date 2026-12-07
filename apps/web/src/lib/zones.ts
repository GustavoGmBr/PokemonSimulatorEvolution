// O mundo de selvagens: 9 zonas num desenho 3 x 3, ligadas por portões. Aqui ficam o desenho, as zonas já refeitas
// e o acesso à grade andável de cada mapa (refeito por código ou o antigo de 48 x 28).
import type { WildMapId } from '@pokesim-evolution/data/wild-maps';
import { wildGrid } from '@pokesim-evolution/data/wild-species';
import { campinaProfile, generateZone, isLiquidTile, isWalkableTile, type Gate, type Profile, type Rect, type Side, type Zone } from './zone-gen';

/** Desenho do mundo, de cima para baixo e da esquerda para a direita (a Campina fica no centro). */
export const worldLayout: readonly (readonly WildMapId[])[] = [
  ['pico', 'santuario', 'vulcao'],
  ['floresta', 'campina', 'litoral'],
  ['caverna', 'pantano', 'tecnologico'],
];

const step: Record<Side, [number, number]> = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };
export const oppositeSide: Record<Side, Side> = { n: 's', s: 'n', w: 'e', e: 'w' };

/** A zona vizinha de `map` no lado `side`, ou null na borda do mundo. */
export function neighborOf(map: WildMapId, side: Side): WildMapId | null {
  for (let row = 0; row < worldLayout.length; row += 1) {
    const col = worldLayout[row]!.indexOf(map);
    if (col < 0) continue;
    const [dx, dy] = step[side];
    return worldLayout[row + dy]?.[col + dx] ?? null;
  }
  return null;
}

type Recipe = Omit<Profile, 'sides'>;

/** Receita de cada zona (o que muda no terreno de um bioma para outro). A Campina é a base. */
const recipes: Record<WildMapId, Recipe> = {
  campina: campinaProfile,
  floresta: {
    seed: 11, tall: 0.6, decor: 0.94, liquid: [{ x: 28, y: 40, radius: 5, stretch: 1.3 }], grove: 0.5, border: 3, rocks: 0.994,
    building: { x: 62, y: 10, w: 7, h: 4 }, yard: null, fence: 'rails',
  },
  litoral: {
    seed: 13, tall: 0.66, decor: 0.95, liquid: [{ x: 84, y: 38, radius: 22, stretch: 1.5 }], grove: 0.74, border: 2.4, rocks: 0.99,
    building: { x: 14, y: 12, w: 6, h: 4 }, yard: null, fence: 'rails', pier: { x: 50, y: 37, length: 22 },
  },
  vulcao: {
    seed: 17, tall: 0.62, decor: 0.95, grove: 0.62, border: 3, rocks: 0.985,
    liquid: [{ x: 66, y: 20, radius: 9, stretch: 1.4 }, { x: 26, y: 44, radius: 6, stretch: 1.2 }, { x: 78, y: 44, radius: 5, stretch: 1.2 }],
    building: { x: 14, y: 10, w: 7, h: 4 }, yard: null, fence: 'rails',
  },
  caverna: {
    seed: 19, tall: 0.6, decor: 0.95, liquid: [{ x: 70, y: 40, radius: 7, stretch: 1.3 }], grove: 0.52, border: 3.4, rocks: 0.99,
    building: { x: 12, y: 36, w: 7, h: 4 }, yard: null, fence: 'rails',
  },
  pantano: {
    seed: 23, tall: 0.62, decor: 0.94, grove: 0.58, border: 3, rocks: 0.993,
    liquid: [{ x: 30, y: 40, radius: 9, stretch: 1.3 }, { x: 72, y: 16, radius: 8, stretch: 1.3 }, { x: 62, y: 46, radius: 6, stretch: 1.3 }],
    building: { x: 14, y: 10, w: 8, h: 5 }, yard: { x: 10, y: 7, w: 17, h: 13 }, fence: 'graves',
  },
  tecnologico: {
    seed: 29, tall: 0.6, decor: 0.95, liquid: [{ x: 30, y: 42, radius: 6, stretch: 1.3 }], grove: 0.72, border: 2.6, rocks: 0.992,
    building: { x: 66, y: 10, w: 10, h: 5 }, yard: { x: 62, y: 7, w: 18, h: 13 }, fence: 'barrier',
  },
  pico: {
    seed: 31, tall: 0.6, decor: 0.95, liquid: [{ x: 66, y: 40, radius: 8, stretch: 1.4 }], grove: 0.64, border: 3, rocks: 0.991,
    building: { x: 16, y: 10, w: 8, h: 4 }, yard: { x: 12, y: 7, w: 18, h: 12 }, fence: 'rails',
  },
  santuario: {
    seed: 37, tall: 0.6, decor: 0.94, liquid: [{ x: 30, y: 42, radius: 7, stretch: 1.3 }], grove: 0.68, border: 3, rocks: 0.994,
    building: { x: 64, y: 10, w: 7, h: 4 }, yard: null, fence: 'rails',
  },
};

const allSides: Side[] = ['n', 's', 'w', 'e'];

const zones = new Map<WildMapId, Zone>();

/** Zonas já refeitas (arte e grade por código). As outras ainda usam o mapa antigo. */
export function isRemade(map: WildMapId) {
  return map in recipes;
}

export function zoneOf(map: WildMapId): Zone | null {
  const recipe = recipes[map];
  if (!recipe) return null;
  let zone = zones.get(map);
  if (!zone) {
    // Só ganham portão os lados que têm zona vizinha no desenho do mundo.
    zone = generateZone({ ...recipe, sides: allSides.filter((side) => neighborOf(map, side) !== null) });
    zones.set(map, zone);
  }
  return zone;
}

type Grid = { cols: number; rows: number; walkable: readonly string[]; swim: readonly string[] };
const grids = new Map<WildMapId, Grid>();

/** Grade andável e de líquido do mapa, no formato de texto ('1' = sim) que o simulador lê. */
export function gridOf(map: WildMapId): Grid {
  let grid = grids.get(map);
  if (grid) return grid;
  const zone = zoneOf(map);
  if (zone) {
    const walkable: string[] = [];
    const swim: string[] = [];
    for (let row = 0; row < zone.rows; row += 1) {
      let walk = '';
      let liquid = '';
      for (let col = 0; col < zone.cols; col += 1) {
        const tile = zone.tiles[row * zone.cols + col]!;
        walk += isWalkableTile(tile) ? '1' : '0';
        liquid += isLiquidTile(tile) ? '1' : '0';
      }
      walkable.push(walk);
      swim.push(liquid);
    }
    grid = { cols: zone.cols, rows: zone.rows, walkable, swim };
  } else {
    grid = { cols: wildGrid.cols, rows: wildGrid.rows, walkable: wildGrid.walkable[map], swim: wildGrid.swim[map] };
  }
  grids.set(map, grid);
  return grid;
}

export const colsOf = (map: WildMapId) => gridOf(map).cols;
export const rowsOf = (map: WildMapId) => gridOf(map).rows;

export function gatesOf(map: WildMapId): readonly Gate[] {
  return zoneOf(map)?.gates ?? [];
}

/** O portão em que o ponto (em tiles) está pisando, se houver. */
export function gateAt(map: WildMapId, x: number, y: number): Gate | null {
  for (const gate of gatesOf(map)) {
    if (x >= gate.x && x < gate.x + gate.w && y >= gate.y && y < gate.y + gate.h) return gate;
  }
  return null;
}

export type { Gate, Rect, Side };
