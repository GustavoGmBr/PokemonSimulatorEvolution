import assert from 'node:assert/strict';
import test from 'node:test';
import { sheetRow, sheetRowsOf } from './sprite-fit';

test('o Dreepy usa a ordem de linhas dele; as demais espécies, a padrão', () => {
  const rows = sheetRowsOf('DREEPY');
  // frente, esquerda, direita, costas → linhas 0, 2, 3, 1 da folha
  assert.deepEqual([0, 1, 2, 3].map((facing) => sheetRow(rows, facing)), [0, 2, 3, 1]);
  assert.equal(sheetRowsOf('PIKACHU'), undefined);
  assert.deepEqual([0, 1, 2, 3].map((facing) => sheetRow(undefined, facing)), [0, 1, 2, 3]);
});
