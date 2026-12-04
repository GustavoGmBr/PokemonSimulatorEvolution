import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { OwnedPokemon } from '@/lib/pokemon-collection';
import { describePokemon, PokemonMarks, PokemonSprite, pokemonName, speciesName } from './pokemon-ui';
import '@/styles/station.css';

const pageSize = 90;

/** Lista para escolher vários Pokémon (Torre de Batalha e Expedições). `blocked` diz por que um deles não pode ser marcado. */
export function PokemonPicker({ pool, selected, onToggle, blocked, detail }: {
  pool: readonly OwnedPokemon[]; selected: readonly string[]; onToggle: (uid: string) => void;
  blocked?: (pokemon: OwnedPokemon) => string | null; detail?: (pokemon: OwnedPokemon) => string;
}) {
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(pageSize);
  const text = query.trim().toLocaleLowerCase('pt-BR');
  const chosen = new Set(selected);
  const matches = pool
    .filter((pokemon) => !text || `${pokemonName(pokemon)} ${speciesName(pokemon)}`.toLocaleLowerCase('pt-BR').includes(text))
    .sort((a, b) => Number(chosen.has(b.uid)) - Number(chosen.has(a.uid)) || Number(!!blocked?.(a)) - Number(!!blocked?.(b)) || b.level - a.level);

  return (
    <div className="grid gap-2">
      <Input className="station-search" type="search" placeholder="Buscar por nome…" aria-label="Buscar Pokémon" value={query}
        onChange={(event) => { setQuery(event.target.value); setLimit(pageSize); }} />
      {matches.length === 0 && <p className="text-sm text-muted-foreground">Nenhum Pokémon encontrado.</p>}
      <ul className="station-picker">
        {matches.slice(0, limit).map((pokemon) => {
          const reason = chosen.has(pokemon.uid) ? null : blocked?.(pokemon) ?? null;
          return (
            <li key={pokemon.uid}>
              <button type="button" className="station-pick" aria-pressed={chosen.has(pokemon.uid)} disabled={reason !== null}
                aria-label={`${describePokemon(pokemon)}${reason ? `. ${reason}` : ''}`} title={reason ?? undefined} onClick={() => onToggle(pokemon.uid)}>
                <PokemonSprite pokemon={pokemon} className="dex-thumb station-sprite" />
                <span className="min-w-0"><strong>{pokemonName(pokemon)}</strong><small>Nv {pokemon.level}{detail ? ` · ${detail(pokemon)}` : ''}</small></span>
                <span className="station-marks"><PokemonMarks pokemon={pokemon} /></span>
              </button>
            </li>
          );
        })}
      </ul>
      {matches.length > limit && <Button variant="outline" className="w-fit" onClick={() => setLimit(limit + pageSize)}>Mostrar mais ({matches.length - limit})</Button>}
    </div>
  );
}
