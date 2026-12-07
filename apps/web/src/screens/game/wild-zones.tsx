import { RefreshCw } from 'lucide-react';
import { getWildMap, type WildMapId } from '@pokesim-evolution/data/wild-maps';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { GameState } from '@/lib/game-state';
import { worldOf } from '@/lib/world';
import { worldLayout } from '@/lib/zones';
import { zoneThumbUrl } from '@/lib/zone-art';
import { TypeBadge } from './pokedex-media';

type Props = {
  game: GameState; open: boolean; onOpenChange: (open: boolean) => void;
  onTeleport: (to: WildMapId) => void; onRenew: () => void;
  /** Pokémon especiais soltos na zona atual (renovar faz eles sumirem). */ specials: number;
};

/** Menu de zonas: o desenho 3 × 3 do mundo, com teleporte para as zonas já visitadas e a renovação da zona atual. */
export function WildZonesDialog({ game, open, onOpenChange, onTeleport, onRenew, specials }: Props) {
  const world = worldOf(game.progress);
  const current = game.wild;
  const caught = new Set(game.progress.caughtSpecies);
  const boardOf = (map: WildMapId) => (current?.map === map ? current : world.zones[map]);
  const fresh = (map: WildMapId) => (boardOf(map)?.residents ?? []).filter((id) => !caught.has(id)).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Zonas</DialogTitle>
          <DialogDescription>Teleporte para uma zona que você já visitou. As outras se abrem andando até o portão.</DialogDescription>
        </DialogHeader>
        <div className="wild-zones">
          {worldLayout.flat().map((map) => {
            const info = getWildMap(map);
            const visited = world.visited.includes(map) || current?.map === map;
            const here = current?.map === map;
            return (
              <button key={map} type="button" className="wild-zone" data-here={here} disabled={!visited || here} onClick={() => onTeleport(map)}
                aria-label={here ? `${info.name}, zona atual` : visited ? `Ir para ${info.name}` : `${info.name}, ainda não visitada`}>
                <span className="wild-zone-art" style={visited ? { backgroundImage: `url("${zoneThumbUrl(map)}")` } : undefined} aria-hidden="true" />
                <strong>{visited ? info.name : '???'}</strong>
                {visited ? (
                  <>
                    <span className="flex gap-1">{info.types.map((type) => <TypeBadge key={type} type={type} />)}</span>
                    <small>{here ? 'Você está aqui' : boardOf(map) ? `${fresh(map)} moradores novos` : 'Zona nova'}</small>
                  </>
                ) : <small>Ainda não visitada</small>}
              </button>
            );
          })}
        </div>
        {current && (
          <div className="wild-zones-renew">
            <Button variant={specials > 0 ? 'destructive' : 'secondary'} onClick={onRenew}><RefreshCw aria-hidden="true" /> Renovar esta zona</Button>
            <p>{specials > 0
              ? `Há ${specials === 1 ? 'um Pokémon especial solto' : `${specials} Pokémon especiais soltos`} aqui; renovar faz todos eles sumirem.`
              : 'Sorteia moradores e Pokémon novos para a zona atual, com o mesmo bioma e níveis.'}</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

