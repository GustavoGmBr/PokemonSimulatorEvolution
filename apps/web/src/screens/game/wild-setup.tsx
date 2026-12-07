import { Compass, Lock, Search, Sparkles } from 'lucide-react';
import { getWildMap, wildMaps, type WildMapId } from '@pokesim-evolution/data/wild-maps';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { chanceOfStars, canChooseMap, clampLevels, minWildLevel, residentsRange, newSpeciesWeight, shadowChance, shinyChance, availableMaps, allRegions, mixedRegion,
  rulerSteps, type Standing, type WildBoard, type WildPopulation, type WildSettings } from '@/lib/wild';
import { hordeCharmPrice, type HordeOdds } from '@/lib/horde';
import { useExploreKeys } from '@/lib/controls';
import { gameActions, shortcutLabel } from './game-navigation';
import { TypeBadge } from './pokedex-media';
import { zoneArtUrl, zoneThumbUrl } from '@/lib/zone-art';

export const mapThumbUrl = (map: string) =>
  zoneThumbUrl(map as WildMapId) ?? `${import.meta.env.BASE_URL}recursos/Mapas/${map}.png`;

export const mapImageUrl = (map: string) =>
  zoneArtUrl(map as WildMapId) ?? `${import.meta.env.BASE_URL}recursos/Mapas/${map}.png`;
const number = new Intl.NumberFormat('pt-BR');
/** "1 em 4.096" a partir de uma probabilidade. */
const oneIn = (probability: number) => `1 em ${number.format(Math.round(1 / probability))}`;

function LevelField({ label, value, min, max, onChange }: {
  label: string; value: number; min: number; max: number; onChange: (value: number) => void;
}) {
  const step = (delta: number) => onChange(Math.min(max, Math.max(min, value + delta)));
  return (
    <div className="wild-field" role="group" aria-label={label}>
      <span className="wild-field-label">{label}</span>
      <div className="wild-stepper">
        <Button type="button" variant="outline" size="sm" disabled={value <= min} onClick={() => step(-10)} aria-label={`${label}: menos 10`}>−10</Button>
        <Button type="button" variant="outline" size="sm" disabled={value <= min} onClick={() => step(-1)} aria-label={`${label}: menos 1`}>−</Button>
        <Input type="number" inputMode="numeric" min={min} max={max} value={value} aria-label={label} className="wild-level-input"
          onChange={(event) => { if (event.target.value !== '') onChange(Number(event.target.value)); }} />
        <Button type="button" variant="outline" size="sm" disabled={value >= max} onClick={() => step(1)} aria-label={`${label}: mais 1`}>+</Button>
        <Button type="button" variant="outline" size="sm" disabled={value >= max} onClick={() => step(10)} aria-label={`${label}: mais 10`}>+10</Button>
      </div>
    </div>
  );
}

function Tile({ label, children, note }: { label: React.ReactNode; children: React.ReactNode; note?: React.ReactNode }) {
  return (
    <div className="wild-tile">
      <span className="wild-tile-label">{label}</span>
      <b>{children}</b>
      {note && <small>{note}</small>}
    </div>
  );
}

export type SetupProps = {
  standing: Standing;
  /** Pokémon por mapa conforme o avanço no jogo */
  population: WildPopulation;
  /** Pokédex: espécies capturadas e total */
  dex: { caught: number; total: number };
  horde: HordeOdds | null;
  /** Shiny Charm: se está na mochila e a chance melhorada (nula se nenhuma Pokédex está completa) */
  shiny: { charm: boolean; base: number; boosted: number | null };
  /** Amuleto Shadow: o mesmo, para a chance de Shadow */
  shadow: { charm: boolean; base: number; boosted: number | null };
  /** Nível médio da equipe no Novo Jogo+ (os selvagens nascem nele) */
  teamLevel: number | undefined;
  settings: WildSettings;
  onChange: (settings: WildSettings) => void;
  /** O mapa em andamento (para voltar a ele) e quantos Pokémon ainda faltam nele */
  board: WildBoard | null;
  boardCount: string;
  onSearch: () => void;
  onResume: () => void;
  message: string | null;
};

/** A tela de procura: faixa de nível e bioma, o que esperar do mapa (moradores, chances) e o seu progresso. */
export function WildSetup({ standing, population, dex, horde, shiny, shadow, teamLevel, settings, onChange, board, boardCount, onSearch, onResume, message }: SetupProps) {
  const explore = useExploreKeys();
  const { badges, cap, step } = standing;
  const maps = availableMaps(mixedRegion, step, allRegions);
  const mayChoose = canChooseMap(standing);
  const resumeMap = board ? getWildMap(board.map) : null;
  const dexShare = Math.round((dex.caught / dex.total) * 100);

  function setLevels(minLevel: number, maxLevel: number, edited: 'min' | 'max') {
    const [lo, hi] = edited === 'min'
      ? clampLevels(minLevel, Math.max(minLevel, maxLevel), cap)
      : clampLevels(Math.min(minLevel, maxLevel), maxLevel, cap);
    onChange({ ...settings, minLevel: lo, maxLevel: hi });
  }

  return (
    <div className="wild-setup">
      <div className="wild-setup-inner">
        <header className="wild-setup-header">
          <div>
            <h2>Selvagens</h2>
            <p>Um mapa só, com Pokémon de todas as gerações. Encoste em um Pokémon e aperte {explore.interact} ou Enter para enfrentá-lo.</p>
          </div>
          {board && resumeMap && (
            <Button variant="secondary" onClick={onResume}>
              <Compass aria-hidden="true" /> Voltar ao mapa: {resumeMap.name}
              <span className="wild-count">{boardCount}</span>
            </Button>
          )}
        </header>

        <div className="wild-setup-grid">
          <div className="wild-setup-main">
            <section className="game-panel" aria-labelledby="wild-search-title">
              <h3 id="wild-search-title" className="game-section-title">Procura</h3>
              {teamLevel === undefined ? <>
                <LevelField label="Nível mínimo" value={settings.minLevel} min={minWildLevel} max={cap}
                  onChange={(value) => setLevels(value, settings.maxLevel, 'min')} />
                <LevelField label="Nível máximo" value={settings.maxLevel} min={minWildLevel} max={cap}
                  onChange={(value) => setLevels(settings.minLevel, value, 'max')} />
                <p className="wild-note">Os níveis vão de {minWildLevel} até o máximo liberado ({cap}) e valem para todos os Pokémon do mapa.</p>
              </> : <p className="wild-note">Novos selvagens aparecem no nível médio da equipe: <b>{teamLevel}</b>.</p>}

              <div className="wild-field-label" id="wild-map-label">Bioma</div>
              <div className="wild-map-grid" role="radiogroup" aria-labelledby="wild-map-label">
                <button type="button" role="radio" aria-checked={settings.map === null} className="wild-choice wild-map-choice"
                  onClick={() => onChange({ ...settings, map: null })}>
                  <strong>Sorteado</strong>
                  <span>Um dos {maps.length} biomas possíveis</span>
                </button>
                {wildMaps.map((entry) => {
                  const available = maps.includes(entry.id);
                  const disabled = !mayChoose || !available;
                  return (
                    <button key={entry.id} type="button" role="radio" aria-checked={settings.map === entry.id} disabled={disabled}
                      className="wild-choice wild-map-choice" title={entry.description}
                      onClick={() => onChange({ ...settings, map: entry.id as WildMapId })}>
                      <span className="wild-map-thumb" aria-hidden="true" style={{ backgroundImage: `url("${mapThumbUrl(entry.id)}")` }} />
                      <strong>{!mayChoose && <Lock aria-hidden="true" />}{entry.name}</strong>
                      <span className="flex gap-1">{entry.types.map((type) => <TypeBadge key={type} type={type} />)}</span>
                      {mayChoose && !available && <span>Sem Pokémon ainda</span>}
                    </button>
                  );
                })}
              </div>
              {!mayChoose && (
                <p className="wild-note"><Lock aria-hidden="true" /> Escolher o bioma será liberado ao vencer o primeiro Campeão. Por enquanto ele é sempre sorteado.</p>
              )}

              <Button className="wild-search-button" size="lg" onClick={onSearch}>
                <Search aria-hidden="true" /> Procurar selvagens <kbd className="game-key">{shortcutLabel(gameActions.confirm.key)}</kbd>
              </Button>
              {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
            </section>
          </div>

          <aside className="wild-setup-side">
            <section className="game-panel" aria-labelledby="wild-residents-title">
              <h3 id="wild-residents-title" className="game-section-title">Moradores do mapa</h3>
              <p className="wild-note">
                Cada mapa novo sorteia de {residentsRange.min} a {residentsRange.max} espécies que moram nele, e só elas nascem ali.
                Espécies que você ainda não capturou têm {newSpeciesWeight}× mais chance de ser sorteadas. Se o mapa não tem o que você procura, procure outro.
              </p>
              <div className="wild-dex" role="img" aria-label={`Pokédex: ${dex.caught} de ${dex.total} espécies capturadas`}>
                <div className="wild-dex-bar"><i style={{ width: `${dexShare}%` }} /></div>
                <span>Pokédex: <b>{number.format(dex.caught)}</b> de {number.format(dex.total)}</span>
              </div>
            </section>

            <section className="game-panel" aria-labelledby="wild-odds-title">
              <h3 id="wild-odds-title" className="game-section-title">Chances</h3>
              <div className="wild-tiles">
                <Tile label={<><Sparkles aria-hidden="true" /> Brilhante</>}
                  note={shiny.charm ? `Amuleto Brilhante: ${shiny.boosted ? oneIn(shiny.boosted) : 'só vale nas gerações com a Pokédex toda capturada'}` : shiny.base > shinyChance ? 'com a Pesquisa brilhante' : undefined}>
                  {oneIn(shiny.base)}
                </Tile>
                <Tile label={<><span className="shadow-mark">◆</span> Shadow</>}
                  note={shadow.charm ? `Amuleto Shadow: ${shadow.boosted ? oneIn(shadow.boosted) : 'só vale nas gerações com a Pokédex toda capturada'}` : shadow.base > shadowChance ? 'com a Pesquisa das sombras' : 'sempre com IVs perfeitos'}>
                  {oneIn(shadow.base)}
                </Tile>
                <Tile label={<span className="wild-stars" data-stars="3">★★★ IVs excelentes</span>}>≈ {oneIn(chanceOfStars(3))}</Tile>
                <Tile label={<span className="wild-stars" data-stars="4">★★★★ IVs perfeitos</span>}>≈ {oneIn(chanceOfStars(4))}</Tile>
                <Tile label="Hordas" note={horde ? `${horde.minSize} a ${horde.maxSize} Pokémon` : `compre o Amuleto de Horda na Loja por ₽ ${number.format(hordeCharmPrice)}`}>
                  {horde ? `${Math.round(horde.chance * 100)}% dos encontros` : 'desativadas'}
                </Tile>
              </div>
            </section>

            <section className="game-panel" aria-labelledby="wild-progress-title">
              <h3 id="wild-progress-title" className="game-section-title">Seu progresso</h3>
              <div className="wild-tiles">
                {teamLevel === undefined && <Tile label="Nível máximo liberado" note="sobe a cada passo da régua de progresso">{cap}</Tile>}
                <Tile label="Pokémon por mapa" note={`${population.min === population.max ? population.max : `${population.min}–${population.max}`} ao mesmo tempo · sobe a cada passo da régua`}>
                  {population.total}
                </Tile>
                <Tile label="Régua de progresso" note="4 passos por região: ginásios, Elite dos 4 e campeão">{step}/{rulerSteps}</Tile>
                <Tile label="Insígnias">{Math.min(badges, 8)}/8</Tile>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
