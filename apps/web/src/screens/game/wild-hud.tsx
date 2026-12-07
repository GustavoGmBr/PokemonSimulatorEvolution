import { useState } from 'react';
import { ChevronDown, ChevronUp, Footprints, Sparkles } from 'lucide-react';
import { getPokemon } from '@pokesim-evolution/data/pokedex';
import { ItemIcon } from '@/components/item-icon';
import { teamCombatants } from '@/lib/battle/session';
import { applyFieldItem, fieldItemsIn, useFieldItem } from '@/lib/field-items';
import type { ChangeGame, GameState } from '@/lib/game-state';
import { isFainted } from '@/lib/pokemon-center';
import { itemName } from '@/lib/training';
import { getWildSpecies } from '@pokesim-evolution/data/wild-species';
import { isRare, type WildBoard } from '@/lib/wild';
import { GameSprite } from './pokedex-media';
import { PokemonSprite, pokemonName } from './pokemon-ui';

const statusNames = { burn: 'Queimado', poison: 'Envenenado', paralysis: 'Paralisado', sleep: 'Dormindo', freeze: 'Congelado' } as const;

/** Lista dos moradores do mapa: as espécies novas (ainda não capturadas) vêm primeiro e ganham um selo. */
export function ResidentsPanel({ board, caught }: { board: WildBoard; caught: ReadonlySet<number> }) {
  const [open, setOpen] = useState(true);
  const residents = board.residents;
  if (!residents?.length) return null;
  const present = new Set(board.encounters.map((encounter) => encounter.species));
  const entries = residents.map((id) => ({ id, entry: getPokemon(id), fresh: !caught.has(id), rare: isRare(getWildSpecies(id) ?? ({ special: false, id } as never)) }))
    .sort((a, b) => Number(b.fresh) - Number(a.fresh) || Number(b.rare) - Number(a.rare) || a.id - b.id);
  const fresh = entries.filter((resident) => resident.fresh).length;
  return (
    <section className="wild-residents" aria-label="Moradores do mapa">
      <button type="button" className="wild-residents-head" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <strong>Moradores</strong>
        <span className="wild-count">{residents.length}</span>
        {fresh > 0 && <span className="wild-new-count"><Sparkles aria-hidden="true" /> {fresh} {fresh === 1 ? 'nova' : 'novas'}</span>}
        {open ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
      </button>
      {open && (
        <ul className="wild-residents-list">
          {entries.map(({ id, entry, fresh: isNew, rare }) => (
            <li key={id} data-new={isNew || undefined} data-rare={rare || undefined} data-present={present.has(id) || undefined}
              title={present.has(id) ? 'Está solto no mapa agora' : 'Ainda vai aparecer ou já foi enfrentado'}>
              {entry?.sprite ? <GameSprite sprite={entry.sprite} className="dex-thumb wild-resident-sprite" /> : <span className="dex-thumb wild-resident-sprite" aria-hidden="true" />}
              <span className="wild-resident-name">{entry?.displayName ?? `Espécie ${id}`}</span>
              {rare && <b className="wild-resident-rare">RARO</b>}
              {isNew && <b className="wild-resident-new">NOVO</b>}
              {present.has(id) && <i className="wild-resident-dot" aria-label="no mapa agora" role="img" />}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * Equipe e itens de cura sempre à mão: escolha um item e clique no Pokémon para usá-lo.
 * Sem item escolhido, clicar em um Pokémon abre a janela da equipe (ordem de entrada na luta).
 */
export function TeamDock({ game, change, disabled, onOpenTeam }: {
  game: GameState; change: ChangeGame; disabled: boolean; onOpenTeam: () => void;
}) {
  const { team } = game.collection;
  const { bag } = game.progress;
  const maxHp = new Map(teamCombatants(team).map((combatant) => [combatant.ref, combatant.stats.hp]));
  const items = fieldItemsIn(bag);
  const [picked, setPicked] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  // Quando o item escolhido acaba, a escolha some junto.
  const item = picked && items.includes(picked) ? picked : null;

  function click(uid: string, name: string) {
    if (!item) { onOpenTeam(); return; }
    setMessage(change(useFieldItem(uid, item)) ?? `Você usou ${itemName(item)} em ${name}.`);
  }

  return (
    <div className="wild-dock">
      {(items.length > 0 || message) && (
        <div className="wild-dock-items" role="group" aria-label="Itens de cura da mochila">
          {items.map((name) => (
            <button key={name} type="button" className="wild-item" aria-pressed={item === name} disabled={disabled}
              title={itemName(name)} onClick={() => { setPicked(item === name ? null : name); setMessage(''); }}>
              <ItemIcon item={name} size={22} /> <span>{itemName(name)}</span> <b>×{bag[name]}</b>
            </button>
          ))}
          {item && !message && <span className="wild-dock-hint">Clique no Pokémon para usar</span>}
          {message && <span role="status" className="wild-dock-hint">{message}</span>}
        </div>
      )}
      <ol className="wild-team" aria-label="Equipe">
        {team.map((pokemon) => {
          const max = maxHp.get(pokemon.uid) ?? 1;
          const hp = Math.min(max, pokemon.hp ?? max);
          const fainted = isFainted(pokemon);
          const name = pokemonName(pokemon);
          const usable = item ? typeof applyFieldItem(item, pokemon) !== 'string' : false;
          const low = !fainted && hp / max <= 0.25;
          return (
            <li key={pokemon.uid}>
              <button type="button" className="wild-member" disabled={disabled || Boolean(item && !usable)} data-fainted={fainted || undefined}
                data-usable={usable || undefined} data-low={low || undefined}
                aria-label={item ? `Usar ${itemName(item)} em ${name}` : `${name}, nível ${pokemon.level}, ${fainted ? 'desmaiado' : `${hp} de ${max} de HP`}. Abrir a equipe`}
                onClick={() => click(pokemon.uid, name)}>
                <PokemonSprite pokemon={pokemon} className="dex-thumb wild-member-sprite" />
                <span className="wild-member-info">
                  <span className="wild-member-name">
                    {name} <small>Nv {pokemon.level}</small>
                    {pokemon.uid === game.collection.companion && <Footprints aria-hidden="true" />}
                  </span>
                  <span className="wild-hp" aria-hidden="true"><i style={{ width: `${(hp / max) * 100}%` }} /></span>
                  <small className="wild-member-state">{fainted ? 'Desmaiado' : `${hp}/${max}`}{pokemon.status && !fainted ? ` · ${statusNames[pokemon.status]}` : ''}</small>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
