// Itens de cura usados no mapa de selvagens, fora de batalha: o HP e o status ficam salvos entre as lutas.
import { HEAL_EFFECTS, STATUS_CURES, applyHealItem, applyStatusCure } from './battle/items';
import { teamCombatants } from './battle/session';
import type { GameState, GameUpdate } from './game-state';
import { updatePokemon, type OwnedPokemon } from './pokemon-collection';
import { itemName } from './training';

export const isFieldItem = (name: string) => Object.hasOwn(HEAL_EFFECTS, name) || Object.hasOwn(STATUS_CURES, name);

/** Os itens de cura que há na mochila, na ordem das tabelas de efeito. */
export const fieldItemsIn = (bag: GameState['progress']['bag']) =>
  [...new Set([...Object.keys(HEAL_EFFECTS), ...Object.keys(STATUS_CURES)])].filter((name) => (bag[name] ?? 0) > 0);

/** O Pokémon depois do item, ou o motivo de o item não servir nele. */
export function applyFieldItem(item: string, pokemon: OwnedPokemon): OwnedPokemon | string {
  if (!isFieldItem(item)) return 'Este item não pode ser usado no mapa.';
  const max = teamCombatants([pokemon])[0]!.stats.hp;
  const hp = Math.max(0, Math.min(max, pokemon.hp ?? max));
  const heal = Object.hasOwn(HEAL_EFFECTS, item) ? applyHealItem(item, hp, max) : null;
  const cure = Object.hasOwn(STATUS_CURES, item) ? applyStatusCure(item, pokemon.status ?? null, false, hp <= 0) : null;
  if (!heal?.ok && !cure?.ok) {
    if (heal && !heal.ok && (hp <= 0 || !cure)) return heal.reason;
    return !heal && cure && !cure.ok ? cure.reason : 'Não surtiria efeito.';
  }
  const { hp: _hp, ...rest } = pokemon;
  const newHp = heal?.ok ? heal.newHp : hp;
  // Quem é reanimado volta sem problema de status.
  const status = cure?.ok && cure.status ? null : hp <= 0 ? null : pokemon.status ?? null;
  return { ...rest, ...(newHp < max ? { hp: newHp } : {}), status };
}

export function useFieldItem(uid: string, item: string): GameUpdate {
  return (game) => {
    const pokemon = game.collection.team.find((member) => member.uid === uid);
    if (!pokemon) return 'Pokémon não encontrado na equipe.';
    const quantity = game.progress.bag[item] ?? 0;
    if (!quantity) return `Você não tem ${itemName(item)}.`;
    const next = applyFieldItem(item, pokemon);
    if (typeof next === 'string') return next;
    const bag = { ...game.progress.bag, [item]: quantity - 1 };
    if (!bag[item]) delete bag[item];
    return { ...game, collection: updatePokemon(game.collection, uid, () => next), progress: { ...game.progress, bag } };
  };
}
