// Apoio aos testes das regras: um jogo em andamento montado a partir de um save novo.
import { createSave } from './journey-saves';
import type { GameState } from './game-state';
import { addPokemon, createPokemon, type OwnedPokemon } from './pokemon-collection';
import { perfectIvs } from './ivs';
import { legacyLevelCapOf } from './wild';

export function newGame(badges = 8): GameState {
  const save = createSave({ trainer: 'Teste', starter: 'Bulbasaur', trainerSprite: 'x', gender: 'male' } as never);
  // Como um save de antes da régua única: o teto de nível que as insígnias já davam fica como piso.
  return { progress: { ...save.progress, badges, ruler: { floor: legacyLevelCapOf({ badges }) } }, collection: save.collection, wild: null };
}

/** Acrescenta Pokémon direto no PC e devolve os identificadores. */
export function withBoxed(game: GameState, species: readonly number[], level = 60, prefix = 'p'): { game: GameState; uids: string[] } {
  let collection = game.collection;
  const filler: OwnedPokemon[] = [];
  while (collection.team.length + filler.length < 6) filler.push(createPokemon(19, { uid: `time-${collection.team.length + filler.length}`, level: 5 }));
  for (const pokemon of filler) { const next = addPokemon(collection, pokemon); if (typeof next === 'string') throw new Error(next); collection = next; }
  const uids = species.map((id, index) => {
    const uid = `${prefix}-${index}`;
    const next = addPokemon(collection, createPokemon(id, { uid, level, ivs: perfectIvs() }));
    if (typeof next === 'string') throw new Error(next);
    collection = next;
    return uid;
  });
  return { game: { ...game, collection }, uids };
}

export const apply = (game: GameState, update: (state: GameState) => GameState | string): GameState => {
  const next = update(game);
  if (typeof next === 'string') throw new Error(next);
  return next;
};
