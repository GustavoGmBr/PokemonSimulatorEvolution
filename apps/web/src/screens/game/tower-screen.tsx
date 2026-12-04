import { lazy, Suspense, useEffect, useState } from 'react';
import { Swords } from 'lucide-react';
import { defaultArena } from '@pokesim-evolution/data/arenas';
import { Button } from '@/components/ui/button';
import { ItemIcon } from '@/components/item-icon';
import { TrainerSpritePreview } from '@/components/sprite-preview';
import type { ChangeGame, GameState } from '@/lib/game-state';
import type { Opponent } from '@/lib/battle/challenges';
import { speciesName } from '@/lib/battle/session';
import {
  beginFight, buyWithPoints, endRun, fightInfo, memberMaxHp, startRun, startTowerBattle, towerBadges, towerCandidates, towerOf,
  towerOpponent, towerPick, towerShop, towerUnlocked, winsPerBlock,
} from '@/lib/tower';
import { itemName } from '@/lib/training';
import { getTrainerSprite } from '@/lib/trainer-sprites';
import { PokemonPicker } from './pokemon-picker';
import { PokemonMarks, PokemonSprite, pokemonName } from './pokemon-ui';
import '@/styles/shop.css';
import '@/styles/missions.css';
import '@/styles/station.css';

const BattleScreen = lazy(() => import('./battle-screen'));
const wins = (count: number) => `${count} ${count === 1 ? 'vitória' : 'vitórias'}`;
const ailments = { burn: 'Queimado', poison: 'Envenenado', paralysis: 'Paralisado', sleep: 'Dormindo', freeze: 'Congelado' } as const;

export default function TowerScreen({ game, change }: { game: GameState; change: ChangeGame }) {
  const tower = towerOf(game.progress);
  const run = tower.run;
  const [tab, setTab] = useState<'run' | 'shop'>('run');
  const [selected, setSelected] = useState<string[]>([]);
  const [opponent, setOpponent] = useState<Opponent | null>(null);
  const [message, setMessage] = useState('');
  const [quitting, setQuitting] = useState(false);

  // Uma luta marcada no save sem batalha na tela foi interrompida (jogo fechado, F5 ou saída da tela): conta como derrota.
  useEffect(() => {
    if (!game.progress.tower?.run?.fighting) return;
    change(endRun);
    setMessage('A luta anterior foi interrompida antes do fim: contou como derrota e a corrida terminou.');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!towerUnlocked(game.progress)) {
    return <section className="game-panel"><p className="text-sm text-muted-foreground">A Torre de Batalha abre com {towerBadges} insígnias.</p></section>;
  }

  const pool = towerCandidates(game);
  const chosenSpecies = new Set(pool.filter((pokemon) => selected.includes(pokemon.uid)).map((pokemon) => pokemon.species));
  const info = run ? fightInfo(run.wins) : null;
  const next = run ? towerOpponent(run) : null;
  const sprite = next?.sprite ? getTrainerSprite(next.sprite) : undefined;

  function fight() {
    if (!run) return;
    const error = change(beginFight);
    if (error) { setMessage(error); return; }
    setMessage('');
    const snapshot = { ...run, fighting: true };
    setOpponent({ ...towerOpponent(snapshot), start: () => startTowerBattle(snapshot) });
  }

  return (
    <section className="game-panel station">
      <div className="shop-tabs" role="tablist" aria-label="Torre de Batalha">
        <button type="button" role="tab" aria-selected={tab === 'run'} onClick={() => setTab('run')}>Corrida</button>
        <button type="button" role="tab" aria-selected={tab === 'shop'} onClick={() => setTab('shop')}>Loja da Torre</button>
      </div>
      <p className="station-meter">{tower.points.toLocaleString('pt-BR')} PB · recorde de {wins(tower.record)} · {tower.total.toLocaleString('pt-BR')} PB ganhos ao todo</p>
      {message && <p role="status" className="text-sm">{message}</p>}

      {tab === 'shop' && (
        <ul className="mission-grid list-none p-0" aria-label="Loja da Torre">
          {towerShop.map(([item, price]) => (
            <li key={item} className="mission-card">
              <h2><ItemIcon item={item} size={24} /> {itemName(item)}</h2>
              <p className="text-sm text-muted-foreground">{price} PB · na mochila: {game.progress.bag[item] ?? 0}</p>
              <Button variant="outline" disabled={tower.points < price}
                onClick={() => setMessage(change(buyWithPoints(item, 1)) ?? `${itemName(item)} comprado.`)}>Comprar 1</Button>
            </li>
          ))}
        </ul>
      )}

      {tab === 'run' && !run && (
        <>
          <p className="text-sm text-muted-foreground">
            Escolha {towerPick} Pokémon de espécies diferentes, da equipe ou do PC. Os dois lados lutam no nível do bloco (50 a 100), o HP e os
            status continuam entre as lutas e a equipe é curada a cada {winsPerBlock} vitórias. Sem itens, XP ou dinheiro, e ninguém é perdido.
            Uma derrota encerra a corrida; fechar o jogo no meio de uma luta conta como derrota.
          </p>
          <div className="station-row">
            <Button disabled={selected.length !== towerPick} onClick={() => {
              const error = change(startRun(selected));
              setMessage(error ?? '');
              if (!error) setSelected([]);
            }}>Entrar na Torre</Button>
            <span className="text-sm">{selected.length} de {towerPick} escolhidos</span>
          </div>
          <PokemonPicker pool={pool} selected={selected}
            onToggle={(uid) => setSelected((list) => list.includes(uid) ? list.filter((entry) => entry !== uid) : [...list, uid])}
            blocked={(pokemon) => selected.length >= towerPick ? 'A equipe já está completa.' : chosenSpecies.has(pokemon.species) ? 'Espécie repetida.' : null} />
        </>
      )}

      {tab === 'run' && run && info && next && (
        <>
          <p className="text-sm">
            <strong>Luta {info.number}</strong> · bloco {info.block} · nível {info.level} · {info.note}. Vencer rende {info.reward} PB{info.boss ? ' (Chefe da Torre)' : ''}.
            Nesta corrida: {wins(run.wins)} e {run.earned} PB.
          </p>
          <h2 className="game-section-title">Sua equipe</h2>
          <ul className="station-list">
            {run.team.map((member) => {
              const max = memberMaxHp(member, info.level);
              const hp = Math.min(max, member.hp ?? max);
              return (
                <li key={member.pokemon.uid} className="station-member" data-down={hp <= 0 || undefined}>
                  <PokemonSprite pokemon={member.pokemon} className="dex-thumb station-sprite" />
                  <strong>{pokemonName(member.pokemon)} <PokemonMarks pokemon={member.pokemon} /></strong>
                  <progress value={hp} max={max} aria-label={`HP de ${pokemonName(member.pokemon)}`} />
                  <span>{hp <= 0 ? 'Desmaiado' : `${hp} / ${max} HP`}{member.status && hp > 0 ? ` · ${ailments[member.status]}` : ''}</span>
                </li>
              );
            })}
          </ul>
          <div className="flex items-center gap-3">
            {sprite && <TrainerSpritePreview sprite={sprite} />}
            <div>
              <h2 className="game-section-title">{next.title} {next.name}</h2>
              <p className="text-sm">{next.team.map(({ species, level }) => `${speciesName(species)} Nv. ${level}`).join(' · ')}</p>
            </div>
          </div>
          <div className="station-row">
            <Button onClick={fight} disabled={opponent !== null}><Swords /> Lutar</Button>
            {quitting ? (
              <>
                <span className="text-sm">Encerrar a corrida? Os PB ganhos ficam.</span>
                <Button variant="destructive" onClick={() => { setQuitting(false); setMessage(change(endRun) ?? `Corrida encerrada com ${wins(run.wins)}.`); }}>Desistir</Button>
                <Button variant="outline" onClick={() => setQuitting(false)}>Continuar na Torre</Button>
              </>
            ) : <Button variant="outline" onClick={() => setQuitting(true)}>Desistir</Button>}
          </div>
          <p className="text-sm text-muted-foreground">Você pode sair desta tela entre as lutas: a corrida fica salva.</p>
        </>
      )}

      {opponent && (
        <Suspense fallback={<div className="battle-overlay" role="status">Preparando a batalha…</div>}>
          <BattleScreen key={opponent.id} opponent={opponent} game={game} scene={defaultArena} onFinish={(settle) => {
            setMessage(change(settle) ?? '');
            setOpponent(null);
          }} />
        </Suspense>
      )}
    </section>
  );
}
