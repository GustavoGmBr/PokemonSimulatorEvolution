import assert from 'node:assert/strict';
import test from 'node:test';
import { createSave, loadSaves, readSaveBackup, restartJourney } from './journey-saves';
import { trainerSprites } from './trainer-sprites';

const sprite = trainerSprites.find((entry) => entry.gender === 'male')?.id ?? 'x';
const draft = { trainer: 'Ash', starter: 'Bulbasaur', trainerSprite: sprite, gender: 'male' } as const;
const stored = (progress: Record<string, unknown>) => {
  const save = createSave(draft as never);
  return JSON.stringify({ version: 1, saves: [{ ...save, progress: { ...save.progress, money: 1000, ...progress } }] });
};
const load = (raw: string) => loadSaves({ getItem: () => raw })[0]!.progress as unknown as Record<string, unknown>;

test('fichas viram dinheiro uma única vez, com aviso', () => {
  const first = load(stored({ casinoChips: 200 }));
  assert.deepEqual([first.money, first.casinoNotice, 'casinoChips' in first], [2000, 1000, false]);
  const again = load(stored({ ...first }));
  assert.deepEqual([again.money, again.casinoNotice], [2000, 1000]);
  const seen = load(stored({ ...first, casinoNotice: undefined }));
  assert.deepEqual([seen.money, seen.casinoNotice], [2000, undefined]);
});

test('aposta em fichas de rodada aberta é devolvida; Pokémon apostado fica', () => {
  assert.equal(load(stored({ casinoChips: 10, casinoRound: { game: 'jack', stake: { chips: 90 } } })).money, 1500);
  const pokemon = load(stored({ casinoChips: 10, casinoRound: { game: 'jack', stake: { chips: 0, uid: 'starter', value: 5000 } } }));
  assert.equal(pokemon.money, 1050);
  assert.equal('casinoRound' in pokemon, false);
});

test('backup antigo importado passa pela mesma conversão', () => {
  const save = createSave(draft as never);
  const raw = JSON.stringify({ format: 'pokemon-simulator-evolution', version: 1, saves: [{ ...save, progress: { ...save.progress, money: 0, casinoChips: 3 } }] });
  assert.equal(readSaveBackup(raw)[0]!.progress!.money, 15);
});

test('Novo Jogo+ guarda PB, recorde e a Estação de Expedição', () => {
  const save = createSave(draft as never);
  const expedition = { research: { mastery: 2, treasure: 0, training: 0 }, waiting: [] };
  const next = restartJourney({ progress: { ...save.progress, cycle: 1, tower: { points: 30, total: 40, record: 12 }, expedition } }, 'Charmander');
  assert.deepEqual(next.progress.tower, { points: 30, total: 40, record: 12 });
  assert.deepEqual(next.progress.expedition, expedition);
});
