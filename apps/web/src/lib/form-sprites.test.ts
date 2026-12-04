import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const sprites: Record<string, string> = read('./form-sprites.json');
const forms: Record<string, { name: string }[]> = read('../../../../packages/data/catalog/training.json').forms;

test('toda forma do catálogo tem uma folha de overworld mapeada', () => {
  const names = Object.values(forms).flat().map(({ name }) => name);
  assert.equal(names.length, 136);
  assert.deepEqual(names.filter((name) => !sprites[name]), []);
  assert.deepEqual(Object.keys(sprites).filter((name) => !names.includes(name)), []);
});

test('as folhas das formas não se repetem e têm nome de arquivo válido', () => {
  const files = Object.values(sprites);
  assert.equal(new Set(files.map((file) => file.toLowerCase())).size, files.length);
  for (const file of files) assert.match(file, /^[A-Z0-9]+(_[A-Za-z0-9]+)*(_[a-z0-9]+(-[a-z0-9]+)*)?$/, file);
});

test('as folhas em alta resolução existem no pacote, em versão normal e brilhante', () => {
  const hd: string[] = read('./hd-form-sheets.json');
  const files = new Set(Object.values(sprites));
  assert.equal(hd.length, 124);
  for (const name of hd) {
    assert.ok(files.has(name), name);
    for (const folder of ['Pokemons', 'Shinys']) assert.ok(existsSync(new URL(`../../public/formas/${folder}/${name}.png`, import.meta.url)), `${folder}/${name}`);
  }
});
