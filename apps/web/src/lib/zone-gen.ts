// Geração por código das zonas do mundo de selvagens (Parte 2). Tudo é determinístico: a mesma semente gera sempre a mesma zona,
// então a arte (zone-art.ts) e a grade andável (zones.ts) nascem da mesma lista de tiles e nunca saem de sincronia.

/** Tipos de tile. A grade andável e a de líquido saem daqui. */
export const terrain = {
  grass: 0, tall: 1, flowers: 2, trail: 3, tree: 4, water: 5, rock: 6, fence: 7, barn: 8, gate: 9, bridge: 10,
} as const;
export type Terrain = (typeof terrain)[keyof typeof terrain];

export type Side = 'n' | 's' | 'e' | 'w';
/** Um portão: retângulo de tiles na borda da zona. Pisar nele leva à zona vizinha daquele lado. */
export type Gate = { side: Side; x: number; y: number; w: number; h: number };
export type Rect = { x: number; y: number; w: number; h: number };
export type FenceStyle = 'rails' | 'graves' | 'barrier';
export type Zone = {
  cols: number;
  rows: number;
  /** Um byte por tile (valores de `terrain`), linha a linha. */
  tiles: Uint8Array;
  gates: Gate[];
  barn: Rect | null;
  /** Como desenhar o que bloqueia pequeno (cerca, túmulos, barreiras). */
  fence: FenceStyle;
};

const walkableTiles = new Set<number>([terrain.grass, terrain.tall, terrain.flowers, terrain.trail, terrain.gate, terrain.bridge]);
export const isWalkableTile = (tile: number) => walkableTiles.has(tile);
export const isLiquidTile = (tile: number) => tile === terrain.water;

/** Gerador pseudoaleatório pequeno (mulberry32). */
export function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hash de 2 coordenadas em [0, 1): serve de ruído por tile e de variação na arte. */
export function hash2(x: number, y: number, salt = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(salt | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Ruído de valor suave em [0, 1). */
export function noise(x: number, y: number, salt = 0) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash2(x0, y0, salt);
  const b = hash2(x0 + 1, y0, salt);
  const c = hash2(x0, y0 + 1, salt);
  const d = hash2(x0 + 1, y0 + 1, salt);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

export const zoneCols = 96;
export const zoneRows = 56;

/** Portões no meio de cada lado pedido (por padrão, os quatro). */
export function gateRects(cols: number, rows: number, sides: readonly Side[] = ['n', 's', 'w', 'e']): Gate[] {
  const width = 6;
  const all: Gate[] = [
    { side: 'n', x: Math.floor((cols - width) / 2), y: 0, w: width, h: 2 },
    { side: 's', x: Math.floor((cols - width) / 2), y: rows - 2, w: width, h: 2 },
    { side: 'w', x: 0, y: Math.floor((rows - width) / 2), w: 2, h: width },
    { side: 'e', x: cols - 2, y: Math.floor((rows - width) / 2), w: 2, h: width },
  ];
  return all.filter((gate) => sides.includes(gate.side));
}

/** Receita de uma zona: o que muda de um bioma para o outro na geração do terreno. */
export type Profile = {
  seed: number;
  sides: readonly Side[];
  /** Limiar do ruído que vira terreno alternativo andável (mato alto, gelo fino, cascalho). */
  tall: number;
  /** Chance por tile de um enfeite andável (flores, cogumelos, cristais). */
  decor: number;
  /** Lagos, lava, mar ou gelo: elipses (centro, raio e achatamento horizontal). */
  liquid: readonly { x: number; y: number; radius: number; stretch: number }[];
  /** Limiar do ruído dos bosques (menor = mais fechado). */
  grove: number;
  /** Espessura base do bosque da borda. */
  border: number;
  /** Limiar do hash das pedras soltas (menor = mais pedras). */
  rocks: number;
  building: Rect;
  /** Quintal cercado em volta da construção, se houver. */
  yard: Rect | null;
  fence: FenceStyle;
  /** Trecho de cais: faixa de ponte sobre o líquido. */
  pier?: { x: number; y: number; length: number };
  /** Trilhas próprias; sem isso, cada portão liga ao centro. */
  trails?: (cols: number, rows: number) => { points: { x: number; y: number }[]; width: number }[];
};

class Canvas {
  readonly cols: number;
  readonly rows: number;
  readonly tiles: Uint8Array;
  constructor(cols: number, rows: number) {
    this.cols = cols;
    this.rows = rows;
    this.tiles = new Uint8Array(cols * rows);
  }
  inside(x: number, y: number) { return x >= 0 && y >= 0 && x < this.cols && y < this.rows; }
  get(x: number, y: number) { return this.inside(x, y) ? this.tiles[y * this.cols + x]! : terrain.tree; }
  set(x: number, y: number, value: number) { if (this.inside(x, y)) this.tiles[y * this.cols + x] = value; }
}

/** Abre uma trilha de `width` tiles passando pelos pontos (com leve ondulação), limpando árvores e pedras. */
function carveTrail(map: Canvas, points: readonly { x: number; y: number }[], width: number, salt: number) {
  for (let index = 0; index < points.length - 1; index += 1) {
    const from = points[index]!;
    const to = points[index + 1]!;
    const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) * 2);
    for (let step = 0; step <= steps; step += 1) {
      const t = step / steps;
      const wobble = (noise(t * 6 + index * 10, salt, salt) - 0.5) * 3;
      const horizontal = Math.abs(to.x - from.x) >= Math.abs(to.y - from.y);
      const cx = from.x + (to.x - from.x) * t + (horizontal ? 0 : wobble);
      const cy = from.y + (to.y - from.y) * t + (horizontal ? wobble : 0);
      for (let dy = -width; dy <= width; dy += 1) {
        for (let dx = -width; dx <= width; dx += 1) {
          if (Math.hypot(dx, dy) > width / 2 + 0.2) continue;
          const x = Math.round(cx + dx);
          const y = Math.round(cy + dy);
          const current = map.get(x, y);
          if (current === terrain.water) { map.set(x, y, terrain.bridge); continue; }
          if (current !== terrain.gate) map.set(x, y, terrain.trail);
        }
      }
    }
  }
}

export function generateZone(profile: Profile): Zone {
  const { seed } = profile;
  const cols = zoneCols;
  const rows = zoneRows;
  const map = new Canvas(cols, rows);
  const midX = Math.floor(cols / 2);
  const midY = Math.floor(rows / 2);

  // Chão: terreno base com manchas alternativas e enfeites.
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const patch = noise(x * 0.11, y * 0.11, seed);
      const decor = hash2(x, y, seed + 3);
      let tile: number = terrain.grass;
      if (patch > profile.tall) tile = terrain.tall;
      else if (decor > profile.decor) tile = terrain.flowers;
      map.set(x, y, tile);
    }
  }

  // Líquido, de formato irregular.
  profile.liquid.forEach((pool, index) => {
    const reachY = Math.ceil(pool.radius + 3);
    const reachX = Math.ceil(pool.radius * pool.stretch + 3);
    for (let y = Math.floor(pool.y) - reachY; y <= pool.y + reachY; y += 1) {
      for (let x = Math.floor(pool.x) - reachX; x <= pool.x + reachX; x += 1) {
        const wobble = noise(x * 0.25, y * 0.25, seed + 9 + index) * 3.2 - 1.6;
        if (Math.hypot((x - pool.x) / pool.stretch, y - pool.y) < pool.radius + wobble) map.set(x, y, terrain.water);
      }
    }
  });

  // Pedras soltas e bosques.
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      if (map.get(x, y) === terrain.water) continue;
      const edge = Math.min(x, y, cols - 1 - x, rows - 1 - y);
      const border = profile.border + noise(x * 0.2, y * 0.2, seed + 5) * 2.4;
      const grove = noise(x * 0.13 + 40, y * 0.13 + 40, seed + 1);
      const nearCenter = Math.hypot(x - midX, (y - midY) * 1.4) < 9;
      if (edge < border || (grove > profile.grove && !nearCenter)) map.set(x, y, terrain.tree);
      else if (hash2(x, y, seed + 11) > profile.rocks && !nearCenter) map.set(x, y, terrain.rock);
    }
  }

  // Construção, com quintal cercado quando houver.
  const { building, yard } = profile;
  if (yard) {
    for (let y = yard.y; y < yard.y + yard.h; y += 1) {
      for (let x = yard.x; x < yard.x + yard.w; x += 1) {
        const onFence = x === yard.x || y === yard.y || x === yard.x + yard.w - 1 || y === yard.y + yard.h - 1;
        map.set(x, y, onFence ? terrain.fence : terrain.grass);
      }
    }
    // Abertura da cerca, virada para a trilha.
    const gapStart = building.x + Math.floor(building.w / 2) - 1;
    for (let x = gapStart; x <= gapStart + 3; x += 1) map.set(x, yard.y + yard.h - 1, terrain.grass);
  } else {
    for (let y = building.y - 2; y < building.y + building.h + 3; y += 1) {
      for (let x = building.x - 2; x < building.x + building.w + 2; x += 1) {
        if (map.get(x, y) !== terrain.water) map.set(x, y, terrain.grass);
      }
    }
  }
  for (let y = building.y; y < building.y + building.h; y += 1) {
    for (let x = building.x; x < building.x + building.w; x += 1) map.set(x, y, terrain.barn);
  }

  // Portões e trilhas.
  const gates = gateRects(cols, rows, profile.sides);
  for (const gate of gates) {
    const depth = 8;
    const clear: Rect = gate.side === 'n' ? { x: gate.x - 1, y: 0, w: gate.w + 2, h: depth }
      : gate.side === 's' ? { x: gate.x - 1, y: rows - depth, w: gate.w + 2, h: depth }
      : gate.side === 'w' ? { x: 0, y: gate.y - 1, w: depth, h: gate.h + 2 }
      : { x: cols - depth, y: gate.y - 1, w: depth, h: gate.h + 2 };
    for (let y = clear.y; y < clear.y + clear.h; y += 1) {
      for (let x = clear.x; x < clear.x + clear.w; x += 1) {
        const tile = map.get(x, y);
        if (tile === terrain.tree || tile === terrain.rock || tile === terrain.water) map.set(x, y, terrain.grass);
      }
    }
  }
  const trails = profile.trails?.(cols, rows) ?? defaultTrails(cols, rows, gates, building);
  trails.forEach((trail, index) => carveTrail(map, trail.points, trail.width, seed + 21 + index));

  if (profile.pier) {
    const { x, y, length } = profile.pier;
    for (let step = 0; step < length; step += 1) {
      for (let dy = 0; dy < 2; dy += 1) {
        if (map.get(x + step, y + dy) === terrain.water) map.set(x + step, y + dy, terrain.bridge);
      }
    }
  }

  for (const gate of gates) {
    for (let y = gate.y; y < gate.y + gate.h; y += 1) {
      for (let x = gate.x; x < gate.x + gate.w; x += 1) map.set(x, y, terrain.gate);
    }
  }

  // Tiles andáveis que não ligam ao centro viram obstáculo: nada de recantos inalcançáveis.
  const reached = new Uint8Array(cols * rows);
  const queue: number[] = [];
  const startIndex = midY * cols + midX;
  const origin = isWalkableTile(map.tiles[startIndex]!) ? startIndex : nearestWalkable(map, midX, midY);
  queue.push(origin);
  reached[origin] = 1;
  while (queue.length) {
    const index = queue.pop()!;
    const x = index % cols;
    const y = Math.floor(index / cols);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx;
      const ny = y + dy;
      if (!map.inside(nx, ny)) continue;
      const next = ny * cols + nx;
      if (reached[next] || !isWalkableTile(map.tiles[next]!)) continue;
      reached[next] = 1;
      queue.push(next);
    }
  }
  for (let index = 0; index < map.tiles.length; index += 1) {
    if (isWalkableTile(map.tiles[index]!) && !reached[index]) map.tiles[index] = terrain.tree;
  }

  return { cols, rows, tiles: map.tiles, gates, barn: building, fence: profile.fence };
}

function nearestWalkable(map: Canvas, cx: number, cy: number) {
  let best = 0;
  let bestDistance = Infinity;
  for (let index = 0; index < map.tiles.length; index += 1) {
    if (!isWalkableTile(map.tiles[index]!)) continue;
    const distance = Math.hypot((index % map.cols) - cx, Math.floor(index / map.cols) - cy);
    if (distance < bestDistance) { best = index; bestDistance = distance; }
  }
  return best;
}

/** Sem trilhas próprias: cada portão liga ao centro por um caminho com uma dobra, e a construção liga ao centro. */
function defaultTrails(cols: number, rows: number, gates: readonly Gate[], building: Rect) {
  const midX = Math.floor(cols / 2);
  const midY = Math.floor(rows / 2);
  const trails: { points: { x: number; y: number }[]; width: number }[] = gates.map((gate) => {
    const from = { x: gate.x + Math.floor(gate.w / 2), y: gate.y + Math.floor(gate.h / 2) };
    const vertical = gate.side === 'n' || gate.side === 's';
    const mid = vertical ? { x: from.x - 3, y: (from.y + midY) / 2 } : { x: (from.x + midX) / 2, y: from.y + 3 };
    return { points: [from, mid, { x: midX, y: midY }], width: 3 };
  });
  trails.push({
    points: [{ x: building.x + Math.floor(building.w / 2), y: building.y + building.h + 2 }, { x: midX, y: midY }],
    width: 2,
  });
  return trails;
}

/** A Campina: campo aberto com trilhas em cruz, um celeiro cercado, um lago e bosques nas bordas. */
export const campinaProfile: Profile = {
  seed: 7,
  sides: ['n', 's', 'w', 'e'],
  tall: 0.64,
  decor: 0.955,
  liquid: [{ x: 70, y: 40, radius: 7, stretch: 1.25 }],
  grove: 0.66,
  border: 2.4,
  rocks: 0.992,
  building: { x: 18, y: 9, w: 7, h: 4 },
  yard: { x: 14, y: 8, w: 16, h: 11 },
  fence: 'rails',
  trails: (cols, rows) => {
    const midX = Math.floor(cols / 2);
    const midY = Math.floor(rows / 2);
    const horizontalY = midY + 1;
    return [
      { width: 3, points: [
        { x: 1, y: horizontalY }, { x: 20, y: horizontalY + 2 }, { x: 40, y: horizontalY - 2 },
        { x: 60, y: horizontalY + 1 }, { x: 80, y: horizontalY - 1 }, { x: cols - 2, y: horizontalY }] },
      { width: 3, points: [
        { x: midX, y: 1 }, { x: midX - 2, y: 14 }, { x: midX + 2, y: midY }, { x: midX - 1, y: 44 }, { x: midX, y: rows - 2 }] },
      // Ramal da trilha até o portão da cerca do celeiro.
      { width: 2, points: [{ x: 22, y: 19 }, { x: 26, y: 24 }, { x: 34, y: horizontalY + 1 }] },
    ];
  },
};

export const generateCampina = (seed = campinaProfile.seed) => generateZone({ ...campinaProfile, seed });
