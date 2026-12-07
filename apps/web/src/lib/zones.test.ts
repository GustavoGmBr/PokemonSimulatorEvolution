import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { canStand, startSpot } from './wild-world';
import { generateCampina, isWalkableTile, terrain } from './zone-gen';
import { colsOf, gateAt, gatesOf, gridOf, isRemade, neighborOf, rowsOf, worldLayout, zoneOf } from './zones';

test('a Campina é gerada sempre igual e no tamanho 96 x 56', () => {
  const a = generateCampina(7);
  const b = generateCampina(7);
  assert.deepEqual(a.tiles, b.tiles);
  assert.equal(a.cols, 96);
  assert.equal(a.rows, 56);
  assert.equal(colsOf('campina'), 96);
  assert.equal(rowsOf('campina'), 56);
  assert.ok(isRemade('campina') && isRemade('floresta'));
  assert.equal(createHash('md5').update(a.tiles).digest('hex'), 'e99f79ad3cb7a95745c38f107d6f9d13', 'a Campina não mudou com a generalização');
});

test('todo o chão andável da Campina se liga ao ponto de partida e aos quatro portões', () => {
  const zone = generateCampina();
  const start = startSpot('campina');
  assert.ok(canStand('campina', start.x, start.y));
  const seen = new Set<number>([Math.floor(start.y) * zone.cols + Math.floor(start.x)]);
  const stack = [...seen];
  while (stack.length) {
    const index = stack.pop()!;
    const x = index % zone.cols;
    const y = Math.floor(index / zone.cols);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= zone.cols || ny >= zone.rows) continue;
      const next = ny * zone.cols + nx;
      if (seen.has(next) || !isWalkableTile(zone.tiles[next]!)) continue;
      seen.add(next);
      stack.push(next);
    }
  }
  let walkable = 0;
  for (const tile of zone.tiles) if (isWalkableTile(tile)) walkable += 1;
  assert.equal(seen.size, walkable, 'não sobra chão inalcançável');
  assert.ok(walkable > zone.tiles.length * 0.4, 'a zona tem bastante espaço para andar');
  for (const gate of gatesOf('campina')) {
    assert.ok(seen.has(gate.y * zone.cols + gate.x), `o portão ${gate.side} é alcançável`);
    assert.equal(zone.tiles[gate.y * zone.cols + gate.x], terrain.gate);
  }
});

test('a grade tem lago (líquido) e o celeiro e as árvores bloqueiam', () => {
  const grid = gridOf('campina');
  assert.equal(grid.walkable.length, 56);
  assert.ok(grid.walkable.every((row) => row.length === 96));
  assert.ok(grid.swim.some((row) => row.includes('1')), 'há água');
  const zone = generateCampina();
  const barn = zone.barn!;
  assert.equal(grid.walkable[barn.y + 1]![barn.x + 1], '0');
});

test('portões: o ponto no portão é reconhecido e cada lado liga à zona vizinha do desenho', () => {
  const gate = gatesOf('campina').find((entry) => entry.side === 'e')!;
  assert.equal(gateAt('campina', gate.x + 0.5, gate.y + 1)?.side, 'e');
  assert.equal(gateAt('campina', 48, 28), null);
  assert.equal(neighborOf('campina', 'w'), 'floresta');
  assert.equal(neighborOf('campina', 'e'), 'litoral');
  assert.equal(neighborOf('campina', 'n'), 'santuario');
  assert.equal(neighborOf('campina', 's'), 'pantano');
  assert.equal(neighborOf('pico', 'n'), null);
  assert.equal(new Set(worldLayout.flat()).size, 9);
});

test('as nove zonas: tamanho, espaço para andar, portões só onde há vizinha e tudo alcançável', () => {
  for (const id of worldLayout.flat()) {
    assert.equal(colsOf(id), 96, id);
    assert.equal(rowsOf(id), 56, id);
    const zone = zoneOf(id)!;
    const expected = (['n', 's', 'w', 'e'] as const).filter((side) => neighborOf(id, side)).sort();
    assert.deepEqual(gatesOf(id).map((gate) => gate.side).sort(), expected, `portões de ${id}`);
    const start = startSpot(id);
    assert.ok(canStand(id, start.x, start.y), `partida de ${id}`);
    const seen = new Set<number>([Math.floor(start.y) * zone.cols + Math.floor(start.x)]);
    const stack = [...seen];
    while (stack.length) {
      const index = stack.pop()!;
      const x = index % zone.cols;
      const y = Math.floor(index / zone.cols);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= zone.cols || ny >= zone.rows) continue;
        const next = ny * zone.cols + nx;
        if (seen.has(next) || !isWalkableTile(zone.tiles[next]!)) continue;
        seen.add(next);
        stack.push(next);
      }
    }
    let walkable = 0;
    for (const tile of zone.tiles) if (isWalkableTile(tile)) walkable += 1;
    assert.equal(seen.size, walkable, `sem recantos inalcançáveis em ${id}`);
    assert.ok(walkable > zone.tiles.length * 0.3, `${id} tem espaço (${walkable})`);
    for (const gate of gatesOf(id)) assert.ok(seen.has(gate.y * zone.cols + gate.x), `portão ${gate.side} de ${id} alcançável`);
  }
});
