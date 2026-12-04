import { useEffect, useMemo, useState } from 'react';
import { typeLabels } from '@pokesim-evolution/data/pokedex';
import { Button } from '@/components/ui/button';
import { ItemIcon } from '@/components/item-icon';
import type { ChangeGame, GameState } from '@/lib/game-state';
import {
  autoPick, buyResearch, cancelExpedition, catchChance, catchSlots, checkGroup, collectExpedition, destinations, destinationUnlocked,
  expeditionBadges, expeditionOf, expeditionPool, expeditionUnlocked, firepower, getDestination, hardUnlocked, matchesType, rareChance,
  receiveWaiting, regionBonus, requiredLevel, requiredPower, researches, startExpedition, awayUids, type Collected, type Destination,
} from '@/lib/expedition';
import type { OwnedPokemon } from '@/lib/pokemon-collection';
import { itemName } from '@/lib/training';
import { PokemonPicker } from './pokemon-picker';
import { PokemonMarks, PokemonSprite, pokemonName } from './pokemon-ui';
import { formatMoney } from './trainer-card';
import '@/styles/shop.css';
import '@/styles/missions.css';
import '@/styles/station.css';

type Props = { game: GameState; change: ChangeGame };

const specialNames: Record<string, string> = { essence: 'Essência de IV', stone: 'Pedra de evolução' };
const label = (item: string) => specialNames[item] ?? itemName(item);
const percentText = (value: number) => `${Math.round(value * 100)}%`;

function clock(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

const requirements = (destination: Destination, hard: boolean) => [
  requiredLevel(destination, hard) > 1 ? `nível ${requiredLevel(destination, hard)}+` : 'qualquer nível',
  destination.type ? `${destination.type.count} de ${typeLabels[destination.type.id]}` : 'qualquer tipo',
  `poder ${requiredPower(destination, hard).toLocaleString('pt-BR')}`,
].join(' · ');

const lockText = (destination: Destination) => destination.kantoChampion ? 'Vença o campeão de Kanto.' : `Requer ${destination.badges} insígnias.`;

function Arrivals({ pokemon }: { pokemon: readonly OwnedPokemon[] }) {
  return (
    <ul className="station-list">
      {pokemon.map((entry) => (
        <li key={entry.uid} className="station-member" data-rare={entry.shadow ? 'shadow' : entry.shiny ? 'shiny' : undefined}>
          <PokemonSprite pokemon={entry} className="dex-thumb station-sprite" />
          <strong>{pokemonName(entry)} <PokemonMarks pokemon={entry} /></strong>
          <span>Nv {entry.level}{entry.shadow ? ' · Shadow!' : ''}{entry.shiny ? ' · Brilhante!' : ''}</span>
        </li>
      ))}
    </ul>
  );
}

function Report({ report, onClose }: { report: Collected; onClose: () => void }) {
  return (
    <div className="mission-card" role="status">
      <h2>Saque de {getDestination(report.destination)?.name}{report.hard ? ' (difícil)' : ''} · {report.percent}%</h2>
      <p className="text-sm">{formatMoney(report.money)}{report.xp > 0 ? ` · ${report.xp.toLocaleString('pt-BR')} XP para o grupo` : ''}</p>
      <ul className="mission-reward" aria-label="Itens">
        {report.items.map(([item, quantity]) => <li key={item} className="mission-item"><ItemIcon item={item} size={20} />{quantity}× {itemName(item)}</li>)}
      </ul>
      {report.sold.map((entry) => <p key={entry.item} className="text-sm">{entry.quantity}× {itemName(entry.item)} não couberam na mochila e viraram {formatMoney(entry.money)}.</p>)}
      {report.pokemon.length > 0 && <><p className="text-sm font-bold">Pokémon que voltaram com o grupo:</p><Arrivals pokemon={report.pokemon} /></>}
      {report.waiting > 0 && <p className="text-sm">{report.waiting} Pokémon esperam vaga no PC aqui na Estação.</p>}
      <Button variant="outline" className="w-fit" onClick={onClose}>Fechar</Button>
    </div>
  );
}

export default function ExpeditionScreen({ game, change }: Props) {
  const expedition = expeditionOf(game.progress);
  const [now, setNow] = useState(Date.now);
  const [tab, setTab] = useState<'destinations' | 'research'>('destinations');
  const [destinationId, setDestinationId] = useState(expedition.last?.destination ?? 'vale');
  const [hard, setHard] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [report, setReport] = useState<Collected | null>(null);
  const [message, setMessage] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const active = expedition.active;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const pool = expeditionPool(game);
  const powers = useMemo(() => new Map(pool.map((pokemon) => [pokemon.uid, firepower(pokemon)])), [game.collection]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!expeditionUnlocked(game.progress)) {
    return <section className="game-panel"><p className="text-sm text-muted-foreground">A Estação de Expedição abre com {expeditionBadges} insígnia.</p></section>;
  }

  const destination = getDestination(destinationId) ?? destinations[0]!;
  const open = destinationUnlocked(game.progress, destination);
  const useHard = hard && hardUnlocked(game.progress);
  const picked = selected.filter((uid) => powers.has(uid));
  const check = checkGroup(game, destination, useHard, picked);
  const bonus = regionBonus(game.progress);
  const away = awayUids(game.progress);
  const members = pool.filter((pokemon) => away.has(pokemon.uid));
  const level = requiredLevel(destination, useHard);

  function collect() {
    const result = collectExpedition(game, Date.now());
    if (typeof result === 'string') { setMessage(result); return; }
    // A mesma conta é refeita sobre o estado mais recente; o saque já estava sorteado, então o relatório confere.
    const error = change((state) => { const fresh = collectExpedition(state); return typeof fresh === 'string' ? fresh : fresh.state; });
    if (error) { setMessage(error); return; }
    setMessage('');
    setReport(result.report);
  }

  function send(uids: string[], id = destination.id, difficulty = useHard) {
    const error = change(startExpedition(id, difficulty, uids));
    setMessage(error ?? 'O grupo partiu.');
    if (!error) { setSelected([]); setReport(null); }
  }

  const repeat = expedition.last;

  return (
    <section className="game-panel station">
      <div className="shop-tabs" role="tablist" aria-label="Estação de Expedição">
        <button type="button" role="tab" aria-selected={tab === 'destinations'} onClick={() => setTab('destinations')}>Expedições</button>
        <button type="button" role="tab" aria-selected={tab === 'research'} onClick={() => setTab('research')}>Pesquisas</button>
      </div>
      {message && <p role="status" className="text-sm">{message}</p>}
      {report && <Report report={report} onClose={() => setReport(null)} />}

      {expedition.waiting.length > 0 && (
        <div className="mission-card">
          <h2>Esperando vaga no PC ({expedition.waiting.length})</h2>
          <Arrivals pokemon={expedition.waiting} />
          <Button variant="outline" className="w-fit" onClick={() => setMessage(change(receiveWaiting) ?? 'Pokémon recebidos.')}>Receber</Button>
        </div>
      )}

      {tab === 'research' && (
        <div className="mission-grid">
          {researches.map((research) => {
            const current = expedition.research[research.id];
            const cost = research.costs[current];
            return (
              <article key={research.id} className="mission-card">
                <h2>{research.name}</h2>
                <p className="mission-level">Nível {current} de {research.costs.length}</p>
                <p className="text-sm">{research.effect}.</p>
                <Button disabled={cost === undefined || game.progress.money < cost}
                  onClick={() => setMessage(change(buyResearch(research.id)) ?? `${research.name}: nível ${current + 1}.`)}>
                  {cost === undefined ? 'Completa' : `Pesquisar · ${formatMoney(cost)}`}
                </Button>
              </article>
            );
          })}
        </div>
      )}

      {tab === 'destinations' && active && (() => {
        const target = getDestination(active.destination)!;
        const ready = now >= active.endsAt;
        return (
          <div className="mission-card" data-ready={ready || undefined}>
            <h2>{target.name}{active.hard ? ' (difícil)' : ''}</h2>
            <progress aria-label="Andamento da expedição" value={Math.min(now, active.endsAt) - active.startedAt} max={active.endsAt - active.startedAt} />
            <p className="station-meter">{ready ? 'O grupo voltou!' : `Volta em ${clock(active.endsAt - now)}`} · saque de {active.loot.percent}%</p>
            <ul className="station-list">
              {members.map((pokemon) => (
                <li key={pokemon.uid} className="station-member">
                  <PokemonSprite pokemon={pokemon} className="dex-thumb station-sprite" />
                  <strong>{pokemonName(pokemon)}</strong><span>Nv {pokemon.level}</span>
                </li>
              ))}
            </ul>
            <div className="station-row">
              <Button disabled={!ready} onClick={collect}>Coletar saque</Button>
              {!ready && (cancelling ? (
                <>
                  <span className="text-sm">Cancelar traz o grupo de volta sem recompensa.</span>
                  <Button variant="destructive" onClick={() => { setCancelling(false); setMessage(change(cancelExpedition) ?? 'Expedição cancelada.'); }}>Cancelar expedição</Button>
                  <Button variant="outline" onClick={() => setCancelling(false)}>Manter</Button>
                </>
              ) : <Button variant="outline" onClick={() => setCancelling(true)}>Cancelar</Button>)}
            </div>
          </div>
        );
      })()}

      {tab === 'destinations' && !active && (
        <>
          <p className="text-sm text-muted-foreground">
            Uma expedição por vez, com Pokémon do PC. O tempo conta mesmo com o jogo fechado. Regiões concluídas: {bonus.done} (saque ×{bonus.multiplier.toLocaleString('pt-BR')}, espécies até a região {bonus.maxRegion}).
          </p>
          {repeat && getDestination(repeat.destination) && (
            <Button variant="outline" className="w-fit" onClick={() => send(repeat.members, repeat.destination, repeat.hard)}>
              Repetir: {getDestination(repeat.destination)!.name}{repeat.hard ? ' (difícil)' : ''} com {repeat.members.length} Pokémon
            </Button>
          )}
          <div className="mission-grid">
            {destinations.map((entry) => {
              const unlocked = destinationUnlocked(game.progress, entry);
              return (
                <article key={entry.id} className="mission-card" data-ready={(entry.id === destination.id && unlocked) || undefined} data-done={!unlocked || undefined}>
                  <h2>{entry.name}</h2>
                  <p className="mission-level">{entry.minutes} min · até {entry.max} Pokémon</p>
                  <p className="text-sm">{requirements(entry, useHard)}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatMoney(entry.money)} · {entry.items.map(([item, quantity]) => `${quantity}× ${label(item)}`).join(', ')} · raro: {entry.rare.quantity}× {label(entry.rare.item)} ({percentText(rareChance(entry, expedition.research))})
                    {entry.shadow ? ' · brilhantes e Shadows' : entry.shiny ? ' · brilhantes' : ''}
                  </p>
                  <Button variant="outline" disabled={!unlocked} aria-pressed={entry.id === destination.id}
                    onClick={() => { setDestinationId(entry.id); setSelected([]); }}>{unlocked ? 'Escolher' : lockText(entry)}</Button>
                </article>
              );
            })}
          </div>

          {open && (
            <div className="grid gap-3">
              <h2 className="game-section-title">Grupo para {destination.name}</h2>
              <p className="text-sm text-muted-foreground">
                {requirements(destination, useHard)}. Pokémon novos: até {catchSlots(game.progress, destination)} {catchSlots(game.progress, destination) === 1 ? 'vaga' : 'vagas'}, {percentText(catchChance(destination.minutes))} cada com saque de 100%.
              </p>
              <div className="station-row">
                {hardUnlocked(game.progress) && (
                  <label className="station-check"><input type="checkbox" checked={hard} onChange={(event) => { setHard(event.target.checked); setSelected([]); }} /> Modo difícil</label>
                )}
                <Button variant="outline" onClick={() => setSelected(autoPick(game, destination, useHard))}>Escolher automaticamente</Button>
                <Button variant="outline" disabled={!picked.length} onClick={() => setSelected([])}>Limpar</Button>
                <Button disabled={check.problem !== null} onClick={() => send(picked)}>Enviar grupo</Button>
              </div>
              <p className="station-meter" aria-live="polite">
                {picked.length} de {destination.max} · poder {check.power.toLocaleString('pt-BR')} de {requiredPower(destination, useHard).toLocaleString('pt-BR')} · saque de {check.percent}%
                {destination.type ? ` · ${typeLabels[destination.type.id]}: ${check.typed} de ${destination.type.count}` : ''}
              </p>
              {picked.length > 0 && check.problem && <p className="text-sm text-destructive">{check.problem}</p>}
              <PokemonPicker pool={pool} selected={picked}
                onToggle={(uid) => setSelected((list) => list.includes(uid) ? list.filter((entry) => entry !== uid) : [...list, uid])}
                blocked={(pokemon) => pokemon.level < level ? `Requer nível ${level}.` : picked.length >= destination.max ? 'O grupo está completo.' : null}
                detail={(pokemon) => `poder ${powers.get(pokemon.uid)}${destination.type && matchesType(pokemon, destination) ? ` · ${typeLabels[destination.type.id]}` : ''}`} />
            </div>
          )}
        </>
      )}
    </section>
  );
}
