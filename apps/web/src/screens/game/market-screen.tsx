import { useEffect, useMemo, useState } from 'react';
import { Bell, Coins, Crown, Ghost, Pin, PinOff, RefreshCw, Search, ShoppingBag, Sparkles } from 'lucide-react';
import { getPokemon, normalizeDexSearch, typeLabels } from '@pokesim-evolution/data/pokedex';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { ChangeGame, GameState } from '@/lib/game-state';
import { gradeOf, ivStars } from '@/lib/ivs';
import {
  buyEntry, discounted, marketRefreshMs, marketSlots, msUntilRefresh, needsSync, openMarket, orderPokemon, orderPrice, orderQualities, orderableSpecies,
  pinEntry, pokemonValue, refreshMarket, refreshPriceOf, repriceEntries, salesMultiplier, sellPokemon, type MarketEntry, type OrderQuality,
} from '@/lib/market';
import type { OwnedPokemon } from '@/lib/pokemon-collection';
import { GameSprite, TypeBadge } from './pokedex-media';
import { PokemonSprite, pokemonName } from './pokemon-ui';
import { formatMoney } from './trainer-card';
import '@/styles/shop.css';

const maxStars = 4;
const starFilters = [0, 2, 3, 4] as const;
const generations = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const typeIds = Object.keys(typeLabels);
const minutesLeft = (ms: number) => Math.max(0, Math.ceil(ms / 60_000));

type SellSort = 'value' | 'level' | 'stars' | 'name';
const sellSortLabels: Record<SellSort, string> = { value: 'Maior valor', level: 'Maior nível', stars: 'Mais estrelas', name: 'Nome' };

function StarRow({ count }: { count: number }) {
  return (
    <span className="market-stars" role="img" aria-label={`${count} de ${maxStars} estrelas de IV`} data-stars={count}>
      <strong aria-hidden="true">{count}/{maxStars}</strong>
      <span className="market-star-icons" aria-hidden="true">
        <span>{'★'.repeat(count)}</span><span>{'☆'.repeat(maxStars - count)}</span>
      </span>
    </span>
  );
}

type Props = { game: GameState; change: ChangeGame };

/** Mercado Pokémon: ofertas premium (renovam a cada hora), encomenda de espécies e venda dos Pokémon da coleção. */
export default function MarketScreen({ game, change }: Props) {
  const { money, market } = game.progress;
  const [tab, setTab] = useState<'buy' | 'order' | 'sell'>('buy');
  const [message, setMessage] = useState('As ofertas premium renovam a cada hora. Fixe o que quiser guardar ou encomende a espécie que procura.');
  const [now, setNow] = useState(() => Date.now());

  // Relógio do estoque; ao virar a hora (ou na primeira visita) o estoque é sorteado.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);
  const stale = needsSync(market, now, game.progress);
  useEffect(() => { if (stale) change(openMarket(Date.now())); }, [stale]); // eslint-disable-line react-hooks/exhaustive-deps

  const entries = useMemo(() => repriceEntries(market?.entries ?? []), [market]);
  const available = entries.filter((entry) => entry.available).length;
  const owned = useMemo(() => [
    ...game.collection.team.map((pokemon) => ({ pokemon, inTeam: true })),
    ...game.collection.boxes.flatMap((box) => box.slots).filter((slot): slot is OwnedPokemon => slot !== null).map((pokemon) => ({ pokemon, inTeam: false })),
  ], [game.collection]);

  return (
    <div className="market">
      <div className="shop-tabs" role="tablist" aria-label="Mercado">
        <button type="button" role="tab" aria-selected={tab === 'buy'} onClick={() => setTab('buy')}>
          <ShoppingBag aria-hidden="true" /> Ofertas <span className="shop-badge">{available}</span>
        </button>
        <button type="button" role="tab" aria-selected={tab === 'order'} onClick={() => setTab('order')}>
          <Crown aria-hidden="true" /> Encomendas
        </button>
        <button type="button" role="tab" aria-selected={tab === 'sell'} onClick={() => setTab('sell')}>
          <Coins aria-hidden="true" /> Vender <span className="shop-badge">{owned.filter(({ pokemon }) => !pokemon.favorite).length}</span>
        </button>
      </div>

      {tab === 'buy' && <BuyTab game={game} entries={entries} money={money} now={now} loading={stale && entries.length === 0} change={change} setMessage={setMessage} />}
      {tab === 'order' && <OrderTab game={game} change={change} setMessage={setMessage} />}
      {tab === 'sell' && <SellTab owned={owned} bonus={salesMultiplier(game.progress)} change={change} setMessage={setMessage} />}

      <p role="status" className="game-panel market-message">{message}</p>
    </div>
  );
}

function BuyTab({ game, entries, money, now, loading, change, setMessage }: {
  game: GameState; entries: MarketEntry[]; money: number; now: number; loading: boolean; change: ChangeGame; setMessage: (text: string) => void;
}) {
  const [stars, setStars] = useState(0);
  const [shinyOnly, setShinyOnly] = useState(false);
  const [shadowOnly, setShadowOnly] = useState(false);
  const [type, setType] = useState('');
  const [generation, setGeneration] = useState(0);
  const left = msUntilRefresh(now);
  const refreshPrice = refreshPriceOf(game.progress);
  const filtered = stars > 0 || shinyOnly || shadowOnly || type !== '' || generation > 0;

  const highlights = entries.filter((entry) => entry.available && (entry.shiny || entry.shadow || ivStars(entry.ivs) >= maxStars));
  const visible = entries.filter((entry) => {
    const info = getPokemon(entry.species);
    return ivStars(entry.ivs) >= stars && (!shinyOnly || entry.shiny) && (!shadowOnly || entry.shadow) && (!type || info?.types.includes(type)) && (!generation || info?.generation === generation);
  });

  function act(update: Parameters<ChangeGame>[0], success: string) {
    const problem = change(update);
    setMessage(problem ?? success);
  }

  return (
    <section className="game-panel market-panel" aria-label="Pokémon à venda">
      <div className="market-renew">
        <div className="min-w-0 grow">
          <span>Estoque renova em <b>{minutesLeft(left)} min</b></span>
          <div className="market-meter" role="img" aria-label={`Faltam ${minutesLeft(left)} minutos`}>
            <span style={{ width: `${Math.round(Math.min(1, Math.max(0, left / marketRefreshMs)) * 100)}%` }} />
          </div>
        </div>
        <Button variant="outline" disabled={money < refreshPrice}
          onClick={() => act(refreshMarket(Date.now()), 'Estoque renovado!')}>
          <RefreshCw /> Renovar agora ({formatMoney(refreshPrice)})
        </Button>
      </div>

      {highlights.length > 0 && (
        <p className="market-alert" role="status">
          <Bell aria-hidden="true" /> Destaque no estoque: {highlights.map((entry) => {
            const info = getPokemon(entry.species);
            return `${entry.shadow ? '◆ ' : ''}${entry.shiny ? '✦ ' : ''}${info?.displayName ?? `#${entry.species}`} (${'★'.repeat(ivStars(entry.ivs))})`;
          }).join(', ')}
        </p>
      )}

      <div className="market-filters" aria-label="Filtros">
        <div className="shop-pills" role="group" aria-label="Estrelas de IV">
          {starFilters.map((count) => (
            <button key={count} type="button" aria-pressed={stars === count} onClick={() => setStars(count)}>
              {count === 0 ? 'Todas' : `${count}★${count < maxStars ? '+' : ''}`}
            </button>
          ))}
          <button type="button" aria-pressed={shinyOnly} onClick={() => setShinyOnly((value) => !value)}><Sparkles aria-hidden="true" /> Brilhante</button>
          <button type="button" aria-pressed={shadowOnly} onClick={() => setShadowOnly((value) => !value)}><Ghost aria-hidden="true" /> Shadow</button>
        </div>
        <select className="pc-select" aria-label="Tipo" value={type} onChange={(event) => setType(event.target.value)}>
          <option value="">Todos os tipos</option>
          {typeIds.map((id) => <option key={id} value={id}>{typeLabels[id]}</option>)}
        </select>
        <select className="pc-select" aria-label="Geração" value={generation} onChange={(event) => setGeneration(Number(event.target.value))}>
          <option value={0}>Todas as gerações</option>
          {generations.map((id) => <option key={id} value={id}>Geração {id}</option>)}
        </select>
        {filtered && (
          <Button variant="outline" size="sm" onClick={() => { setStars(0); setShinyOnly(false); setType(''); setGeneration(0); }}>
            Limpar ({visible.length}/{entries.length})
          </Button>
        )}
      </div>

      {loading && <p className="text-sm text-muted-foreground">Preparando o estoque…</p>}
      {!loading && visible.length === 0 && <p className="text-sm text-muted-foreground">Nenhum Pokémon com esses filtros.</p>}
      <ul className="market-grid">
        {visible.map((entry) => {
          const info = getPokemon(entry.species);
          const name = info?.displayName ?? `Espécie ${entry.species}`;
          const count = ivStars(entry.ivs);
          const price = discounted(game.progress, entry.price);
          const missing = price - money;
          return (
            <li key={entry.id} className="market-card" data-grade={gradeOf(entry) ?? undefined} data-sold={!entry.available} data-pinned={entry.favorite}>
              <div className="market-art">
                {info ? <GameSprite sprite={info.sprite} shiny={entry.shiny} shadow={entry.shadow} label={name} className="market-sprite" proportional /> : <span className="market-sprite" />}
                {entry.shadow && <span className="market-tag market-tag-shadow"><Ghost aria-hidden="true" /> Shadow</span>}
                {entry.shiny && <span className="market-tag market-tag-shiny"><Sparkles aria-hidden="true" /> Brilhante</span>}
                {entry.rare && <span className="market-tag market-tag-lock" title="Pokémon raro"><Crown aria-hidden="true" /> Raro</span>}
                {!entry.available && <span className="market-sold">Vendido</span>}
              </div>
              <div className="market-body">
                <h3 className="truncate font-bold">{name}</h3>
                <div className="market-types">{info?.types.map((entryType) => <TypeBadge key={entryType} type={entryType} />)}</div>
                <div className="market-line"><StarRow count={count} /><span className="text-xs text-muted-foreground">Nv 1 · Ger. {info?.generation ?? '—'}</span></div>
                <strong className="market-price">{formatMoney(price)}</strong>
                {entry.available && missing > 0 && <span className="text-xs text-destructive">faltam {formatMoney(missing)}</span>}
              </div>
              <div className="market-actions">
                <Button size="sm" disabled={!entry.available || money < price}
                  onClick={() => act(buyEntry(entry.id, Date.now()), `Você comprou ${name} por ${formatMoney(price)}!`)}>
                  {entry.available ? 'Comprar' : 'Vendido'}
                </Button>
                <Button variant="outline" size="icon-sm" disabled={!entry.available} aria-pressed={entry.favorite}
                  aria-label={entry.favorite ? `Soltar ${name} do estoque` : `Fixar ${name} no estoque`}
                  title={entry.favorite ? 'Fixado: não some na renovação' : 'Fixar para guardar na renovação'}
                  onClick={() => act(pinEntry(entry.id, !entry.favorite, Date.now()), entry.favorite ? `${name} não está mais fixado.` : `${name} fixado: fica no estoque nas renovações.`)}>
                  {entry.favorite ? <PinOff /> : <Pin />}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">
        Ofertas premium chegam no nível 1 com a qualidade garantida: perfeitos (4★), brilhantes, Shadow e, com a pesquisa Colecionador, raros.
        São {marketSlots(game.progress).length} ofertas por hora. Pesquisas do Mercado dão desconto, mais ofertas e renovação mais barata.
      </p>
    </section>
  );
}

const maxOrderRows = 48;

function OrderTab({ game, change, setMessage }: { game: GameState; change: ChangeGame; setMessage: (text: string) => void }) {
  const [quality, setQuality] = useState<OrderQuality>('comum');
  const [text, setText] = useState('');
  const [generation, setGeneration] = useState(0);
  const { money } = game.progress;
  const species = useMemo(() => orderableSpecies(game.progress), [game.progress]);
  const rows = useMemo(() => {
    const needle = normalizeDexSearch(text);
    return species.map((id) => getPokemon(id)).filter((info): info is NonNullable<typeof info> => Boolean(info))
      .filter((info) => (!generation || info.generation === generation) && (!needle || normalizeDexSearch(info.displayName).includes(needle)));
  }, [species, text, generation]);

  return (
    <section className="game-panel market-panel" aria-label="Encomendar Pokémon">
      <p className="text-sm text-muted-foreground">Escolha a espécie e a qualidade: ela chega no nível 1, numa Poké Bola. O preço cresce com a evolução; raros custam mais.</p>
      <div className="market-filters" aria-label="Filtros de encomenda">
        <label className="shop-search">
          <Search aria-hidden="true" />
          <Input type="search" aria-label="Buscar espécie" placeholder="Buscar espécie…" value={text} onChange={(event) => setText(event.target.value)} />
        </label>
        <select className="pc-select" aria-label="Geração" value={generation} onChange={(event) => setGeneration(Number(event.target.value))}>
          <option value={0}>Todas as gerações</option>
          {generations.map((id) => <option key={id} value={id}>Geração {id}</option>)}
        </select>
        <div className="shop-pills" role="group" aria-label="Qualidade">
          {orderQualities.map((entry) => (
            <button key={entry.id} type="button" aria-pressed={quality === entry.id} title={entry.text} onClick={() => setQuality(entry.id)}>{entry.name}</button>
          ))}
        </div>
      </div>
      {rows.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma espécie encontrada.</p>}
      <ul className="market-grid">
        {rows.slice(0, maxOrderRows).map((info) => {
          const price = orderPrice(game.progress, info.id, quality);
          return (
            <li key={info.id} className="market-card">
              <div className="market-art"><GameSprite sprite={info.sprite} label={info.displayName} className="market-sprite" proportional /></div>
              <div className="market-body">
                <h3 className="truncate font-bold">{info.displayName}</h3>
                <div className="market-types">{info.types.map((entryType) => <TypeBadge key={entryType} type={entryType} />)}</div>
                <strong className="market-price">{formatMoney(price)}</strong>
              </div>
              <div className="market-actions">
                <Button size="sm" disabled={money < price}
                  onClick={() => { const problem = change(orderPokemon(info.id, quality)); setMessage(problem ?? `Você encomendou ${info.displayName} por ${formatMoney(price)}!`); }}>Encomendar</Button>
              </div>
            </li>
          );
        })}
      </ul>
      {rows.length > maxOrderRows && <p className="text-xs text-muted-foreground">Mostrando {maxOrderRows} de {rows.length}: busque pelo nome para achar outras.</p>}
    </section>
  );
}

function SellTab({ owned, bonus, change, setMessage }: {
  owned: { pokemon: OwnedPokemon; inTeam: boolean }[]; bonus: number; change: ChangeGame; setMessage: (text: string) => void;
}) {
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [text, setText] = useState('');
  const [sort, setSort] = useState<SellSort>('value');
  const [minStars, setMinStars] = useState(0);
  const [confirming, setConfirming] = useState(false);

  const list = useMemo(() => {
    const needle = normalizeDexSearch(text);
    const by: Record<SellSort, (a: OwnedPokemon, b: OwnedPokemon) => number> = {
      value: (a, b) => pokemonValue(b, bonus) - pokemonValue(a, bonus),
      level: (a, b) => b.level - a.level || pokemonValue(b, bonus) - pokemonValue(a, bonus),
      stars: (a, b) => ivStars(b.ivs) - ivStars(a.ivs) || pokemonValue(b, bonus) - pokemonValue(a, bonus),
      name: (a, b) => pokemonName(a).localeCompare(pokemonName(b), 'pt-BR'),
    };
    return owned
      .filter(({ pokemon }) => ivStars(pokemon.ivs) >= minStars
        && (!needle || normalizeDexSearch(`${pokemonName(pokemon)} ${getPokemon(pokemon.species)?.displayName ?? ''}`).includes(needle)))
      .sort((a, b) => by[sort](a.pokemon, b.pokemon));
  }, [owned, text, sort, minStars, bonus]);

  const chosen = owned.filter(({ pokemon }) => picked.has(pokemon.uid) && !pokemon.favorite);
  const total = chosen.reduce((sum, { pokemon }) => sum + pokemonValue(pokemon, bonus), 0);
  const markable = list.filter(({ pokemon }) => !pokemon.favorite && !pokemon.shiny && ivStars(pokemon.ivs) < 3);

  function toggle(uid: string) {
    setConfirming(false);
    setPicked((current) => {
      const next = new Set(current);
      if (!next.delete(uid)) next.add(uid);
      return next;
    });
  }

  function sell() {
    const problem = change(sellPokemon(chosen.map(({ pokemon }) => pokemon.uid)));
    setConfirming(false);
    if (problem) { setMessage(problem); return; }
    setPicked(new Set());
    setMessage(`Vendeu ${chosen.length} Pokémon por ${formatMoney(total)}!`);
  }

  return (
    <section className="game-panel market-panel" aria-label="Vender Pokémon">
      <div className="market-filters" aria-label="Filtros de venda">
        <label className="shop-search">
          <Search aria-hidden="true" />
          <Input type="search" aria-label="Buscar por nome" placeholder="Buscar por nome…" value={text} onChange={(event) => setText(event.target.value)} />
        </label>
        <select className="pc-select" aria-label="Ordenar" value={sort} onChange={(event) => setSort(event.target.value as SellSort)}>
          {(Object.keys(sellSortLabels) as SellSort[]).map((key) => <option key={key} value={key}>{sellSortLabels[key]}</option>)}
        </select>
        <div className="shop-pills" role="group" aria-label="Estrelas de IV">
          {starFilters.map((count) => (
            <button key={count} type="button" aria-pressed={minStars === count} onClick={() => setMinStars(count)}>
              {count === 0 ? 'Todas' : `${count}★${count < maxStars ? '+' : ''}`}
            </button>
          ))}
        </div>
        <Button variant="outline" size="sm" disabled={markable.length === 0}
          onClick={() => { setConfirming(false); setPicked((current) => new Set([...current, ...markable.map(({ pokemon }) => pokemon.uid)])); }}>
          Marcar a lista (sem ✦ nem 3★+)
        </Button>
        <Button variant="outline" size="sm" disabled={picked.size === 0} onClick={() => { setConfirming(false); setPicked(new Set()); }}>Desmarcar</Button>
      </div>

      {list.length === 0 && <p className="text-sm text-muted-foreground">Nenhum Pokémon com esses filtros.</p>}
      <ul className="market-sellgrid">
        {list.map(({ pokemon, inTeam }) => {
          const on = picked.has(pokemon.uid);
          return (
            <li key={pokemon.uid}>
              <button type="button" className="market-sell" aria-pressed={on} disabled={pokemon.favorite}
                data-grade={gradeOf(pokemon) ?? undefined} onClick={() => toggle(pokemon.uid)}
                title={pokemon.favorite ? 'Favoritos não podem ser vendidos' : undefined}>
                <PokemonSprite pokemon={pokemon} className="market-sell-sprite" />
                <span className="market-sell-name">{pokemon.favorite ? '♥ ' : ''}{pokemon.shiny ? '✦ ' : ''}{pokemonName(pokemon)}</span>
                <span className="market-line"><StarRow count={ivStars(pokemon.ivs)} /><span className="text-xs text-muted-foreground">Nv {pokemon.level}</span></span>
                {inTeam && <span className="market-sell-tag">equipe</span>}
                <strong className="market-price">{formatMoney(pokemonValue(pokemon, bonus))}</strong>
                {on && <span className="market-check" aria-hidden="true">✔</span>}
              </button>
            </li>
          );
        })}
      </ul>

      <div className="market-sellbar">
        <span><b>{chosen.length}</b> {chosen.length === 1 ? 'escolhido' : 'escolhidos'} · <b>{formatMoney(total)}</b></span>
        {confirming ? (
          <div className="pc-confirm" role="alertdialog" aria-label="Confirmar venda">
            <span>Vender {chosen.length} por {formatMoney(total)}? Não dá para desfazer.</span>
            <Button variant="destructive" size="sm" onClick={sell}>Vender</Button>
            <Button variant="outline" size="sm" onClick={() => setConfirming(false)}>Cancelar</Button>
          </div>
        ) : (
          <Button disabled={chosen.length === 0} onClick={() => setConfirming(true)}><Coins /> Vender selecionados</Button>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        Valor = (metade do preço da bola + 10 por nível) × brilhante (×10) × lendário (×3) × IVs (3★ ×1,5; 4★ ×2) × Valorização. Master Bola: 20 por nível.
        Favoritos (♥) não são vendidos e a equipe precisa manter ao menos um Pokémon.
      </p>
    </section>
  );
}
