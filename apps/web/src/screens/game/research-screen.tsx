import { useState } from 'react';
import { Check, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ChangeGame, GameState } from '@/lib/game-state';
import {
  buyResearch, challengeDone, challengeText, challengeValue, maxLevelOf, nextLevel, researches, researchLevel, researchTypes, type ResearchType,
} from '@/lib/research';
import { formatMoney } from './trainer-card';
import '@/styles/shop.css';
import '@/styles/missions.css';
import '@/styles/station.css';

export default function ResearchScreen({ game, change }: { game: GameState; change: ChangeGame }) {
  const [type, setType] = useState<ResearchType>('batalha');
  const [message, setMessage] = useState('');
  const { progress } = game;

  return (
    <section className="game-panel station">
      <div className="shop-tabs" role="tablist" aria-label="Tipos de pesquisa">
        {researchTypes.map((entry) => {
          const list = researches.filter((research) => research.type === entry.id);
          const done = list.reduce((sum, research) => sum + researchLevel(progress, research.id), 0);
          const total = list.reduce((sum, research) => sum + maxLevelOf(research), 0);
          return (
            <button key={entry.id} type="button" role="tab" aria-selected={type === entry.id} onClick={() => { setType(entry.id); setMessage(''); }}>
              {entry.name} <small>{done}/{total}</small>
            </button>
          );
        })}
      </div>
      <p className="text-sm text-muted-foreground">
        Os bônus são permanentes. Os níveis liberados só custam dinheiro; os extras abrem quando o desafio é cumprido.
        {type === 'expedicao' && ' Valem para as expedições enviadas depois da compra.'}
      </p>
      {message && <p role="status" className="text-sm">{message}</p>}

      <div className="mission-grid">
        {researches.filter((research) => research.type === type).map((research) => {
          const level = researchLevel(progress, research.id);
          const next = nextLevel(research, level);
          const locked = !!next?.challenge && !challengeDone(progress, next.challenge);
          return (
            <article key={research.id} className="mission-card" aria-labelledby={`research-${research.id}`} data-ready={next && !locked && progress.money >= next.cost ? true : undefined}>
              <h2 id={`research-${research.id}`}>{research.name}</h2>
              <p className="text-sm">{research.description}</p>
              <ol className="research-levels" aria-label={`Nível ${level} de ${maxLevelOf(research)}`}>
                {Array.from({ length: maxLevelOf(research) }, (_, index) => {
                  const extra = research.extra[index - research.costs.length];
                  const state = index < level ? 'done' : extra && !challengeDone(progress, extra[1]) ? 'locked' : 'open';
                  return <li key={index} data-state={state} data-extra={extra ? true : undefined} title={extra ? `Nível ${index + 1}: ${challengeText(extra[1])}` : `Nível ${index + 1}`}>{index + 1}</li>;
                })}
              </ol>
              <p className="mission-level">Nível {level} de {maxLevelOf(research)} · {research.costs.length} liberados + {research.extra.length} extras</p>
              <p className="text-sm">Agora: <strong>{level || research.id === 'drops' ? research.bonus(level) : 'sem bônus'}</strong>{next && <> · próximo: <strong>{research.bonus(level + 1)}</strong></>}</p>
              {next?.challenge && (
                <div className="research-challenge" data-done={!locked || undefined}>
                  <span>{locked ? <Lock aria-hidden="true" /> : <Check aria-hidden="true" />}{challengeText(next.challenge)} ({challengeValue(progress, next.challenge)}/{next.challenge[1]})</span>
                  <progress aria-label="Andamento do desafio" value={challengeValue(progress, next.challenge)} max={next.challenge[1]} />
                </div>
              )}
              <Button disabled={!next || locked || progress.money < next.cost}
                onClick={() => setMessage(change(buyResearch(research.id)) ?? `${research.name}: nível ${level + 1}.`)}>
                {!next ? 'Completa' : locked ? `Travado · ${formatMoney(next.cost)}` : `Pesquisar · ${formatMoney(next.cost)}`}
              </Button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
