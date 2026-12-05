import { ArrowDown, ArrowUp, Footprints } from 'lucide-react';
import { useState } from 'react';
import { ItemIcon } from '@/components/item-icon';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { teamCombatants } from '@/lib/battle/session';
import { applyFieldItem, fieldItemsIn, useFieldItem } from '@/lib/field-items';
import type { ChangeGame, GameState } from '@/lib/game-state';
import { leadOf, shiftTeamMember } from '@/lib/pokemon-collection';
import { isFainted } from '@/lib/pokemon-center';
import { itemName } from '@/lib/training';
import { PokemonSprite, pokemonName } from './pokemon-ui';

const statusNames = { burn: 'Queimado', poison: 'Envenenado', paralysis: 'Paralisado', sleep: 'Dormindo', freeze: 'Congelado' } as const;

/** Equipe na tela de selvagens: HP atual de cada Pokémon, a ordem em que eles entram na luta e os itens de cura. */
export default function WildTeamDialog({ game, change, open, onOpenChange }: {
  game: GameState; change: ChangeGame; open: boolean; onOpenChange: (open: boolean) => void;
}) {
  const { team } = game.collection;
  const lead = leadOf(game.collection);
  const maxHp = new Map(teamCombatants(team).map((combatant) => [combatant.ref, combatant.stats.hp]));
  const { bag } = game.progress;
  const items = fieldItemsIn(bag);
  const [picked, setPicked] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  // Quando o item escolhido acaba, a escolha some junto.
  const item = picked && items.includes(picked) ? picked : null;

  function use(uid: string, name: string) {
    if (!item) return;
    const used = item;
    setMessage(change(useFieldItem(uid, used)) ?? `Você usou ${itemName(used)} em ${name}.`);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Sua equipe</DialogTitle>
          <DialogDescription>Quem está em cima entra primeiro. Para curar, escolha um item e clique em Usar no Pokémon.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-1">
          {items.length ? <div className="flex flex-wrap gap-1" role="group" aria-label="Itens de cura da mochila">
            {items.map((name) => (
              <Button key={name} size="sm" variant={item === name ? 'default' : 'outline'} aria-pressed={item === name}
                onClick={() => { setPicked(item === name ? null : name); setMessage(''); }}>
                <ItemIcon item={name} size={22} /> {itemName(name)} ×{bag[name]}
              </Button>
            ))}
          </div> : <p className="text-sm text-muted-foreground">Não há itens de cura na mochila. Compre na Loja.</p>}
          <p role="status" className="min-h-5 text-sm">{message}</p>
        </div>
        <ol className="grid gap-2" aria-label="Ordem da equipe">
          {team.map((pokemon, index) => {
            const max = maxHp.get(pokemon.uid) ?? 1;
            const hp = Math.min(max, pokemon.hp ?? max);
            const fainted = isFainted(pokemon);
            const name = pokemonName(pokemon);
            return (
              <li key={pokemon.uid} className="flex items-center gap-2 rounded-lg border p-2" data-fainted={fainted || undefined}>
                <span className="w-5 text-center text-sm font-bold text-muted-foreground" aria-hidden="true">{index + 1}</span>
                <PokemonSprite pokemon={pokemon} className={`dex-thumb team-row-sprite${fainted ? ' opacity-50 grayscale' : ''}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <strong className="truncate">{name}</strong>
                    <span className="text-xs text-muted-foreground">Nv {pokemon.level}</span>
                    {pokemon.uid === lead?.uid && <span className="rounded bg-primary px-1.5 py-0.5 text-[0.65rem] font-bold text-primary-foreground">Abre a luta</span>}
                    {pokemon.uid === game.collection.companion && <Footprints className="size-3.5 text-muted-foreground" aria-label="Companheiro" role="img" />}
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={`HP de ${name}: ${hp} de ${max}`}>
                    <div className="h-full bg-primary" style={{ width: `${(hp / max) * 100}%`, opacity: fainted ? 0.35 : 1 }} />
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {fainted ? 'Desmaiado' : `${hp}/${max} HP`}{pokemon.status && !fainted ? ` · ${statusNames[pokemon.status]}` : ''}
                  </p>
                </div>
                <div className="flex gap-1">
                  {item && <Button size="sm" disabled={typeof applyFieldItem(item, pokemon) === 'string'} aria-label={`Usar ${itemName(item)} em ${name}`}
                    onClick={() => use(pokemon.uid, name)}>Usar</Button>}
                  <Button size="icon" variant="outline" aria-label={`Subir ${name}`} disabled={index === 0}
                    onClick={() => change((state) => ({ ...state, collection: shiftTeamMember(state.collection, pokemon.uid, -1) }))}><ArrowUp aria-hidden="true" /></Button>
                  <Button size="icon" variant="outline" aria-label={`Descer ${name}`} disabled={index === team.length - 1}
                    onClick={() => change((state) => ({ ...state, collection: shiftTeamMember(state.collection, pokemon.uid, 1) }))}><ArrowDown aria-hidden="true" /></Button>
                </div>
              </li>
            );
          })}
        </ol>
      </DialogContent>
    </Dialog>
  );
}
