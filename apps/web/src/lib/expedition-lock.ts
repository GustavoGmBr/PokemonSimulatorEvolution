// Quem está em expedição e o que essa pessoa não pode fazer com ele. Fica à parte para a coleção e a batalha poderem usar
// sem depender das regras completas das expedições.
import type { GameState } from './game-state';
import { boxPokemon } from './pokemon-collection';

type Progress = { expedition?: { active?: { members: readonly string[] } } };

export const awayUids = (progress: Progress): Set<string> => new Set(progress.expedition?.active?.members ?? []);

export const awayMessage = 'Esse Pokémon está em expedição: espere o grupo voltar (ou cancele na Estação de Expedição).';

/**
 * Confere uma mudança do jogo: quem está em expedição continua no PC, com a mesma espécie. Devolve a mensagem de recusa ou o
 * estado a gravar. Se a equipe inteira foi perdida (Morte Permanente), quem precisou assumir a equipe sai da expedição.
 */
export function guardExpedition(before: GameState, after: GameState): GameState | string {
  const away = awayUids(before.progress);
  const active = after.progress.expedition?.active;
  // Novo Jogo+ troca a coleção inteira.
  if (!away.size || !active || after.progress.cycle !== before.progress.cycle) return after;
  const boxed = new Map(boxPokemon(after.collection).map(({ pokemon }) => [pokemon.uid, pokemon]));
  const previous = new Map(boxPokemon(before.collection).map(({ pokemon }) => [pokemon.uid, pokemon]));
  const moved = [...away].filter((uid) => {
    const old = previous.get(uid);
    if (!old || !active.members.includes(uid)) return false;
    const now = boxed.get(uid);
    return !now || now.species !== old.species || now.form !== old.form;
  });
  if (!moved.length) return after;
  const survivors = new Set(after.collection.team.map((pokemon) => pokemon.uid));
  const wiped = before.collection.team.every((pokemon) => !survivors.has(pokemon.uid));
  if (!wiped || !moved.every((uid) => survivors.has(uid))) return awayMessage;
  return { ...after, progress: { ...after.progress, expedition: { ...after.progress.expedition!, active: { ...active, members: active.members.filter((uid) => !moved.includes(uid)) } } } };
}
