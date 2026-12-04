// Torre de Batalha: sequência sem fim de lutas 3 contra 3, niveladas por bloco, que paga Pontos de Batalha (PB).
// Regras puras sobre o estado do jogo; a tela fica em screens/game/tower-screen.tsx.
import { battleMoves, getBattleSpecies } from '@pokesim-evolution/data/battle-data';
import { wildSpecies, type WildSpecies } from '@pokesim-evolution/data/wild-species';
import type { GameState, GameUpdate } from './game-state';
import { perfectIvs, rollIvs, type Ivs, statKeys } from './ivs';
import { boxPokemon, type OwnedPokemon } from './pokemon-collection';
import { createBattle, type BattleState, type Combatant, type TrainerInfo } from './battle/engine';
import { expForLevel } from './battle/experience';
import { levelUpMoves } from './battle/pokemon';
import { normalForms, teamCombatants, trainerCombatant } from './battle/session';
import { npc, seeded, type Opponent } from './battle/challenges';
import { recordSimple } from './missions';
import type { WildEncounter } from './wild';
import { towerBadges, towerUnlocked } from './tower-unlock';
export { towerBadges, towerUnlocked };
import { itemLimit } from './shop';
import { itemName } from './training';
import { awayUids } from './expedition-lock';

import { emptyTower, towerPick, type TowerMember, type TowerRun, type TowerState } from './tower-save';
export { emptyTower, towerPick, type TowerMember, type TowerRun, type TowerState };

export const winsPerBlock = 7;

const blocks = [
  { level: 50, perWin: 1, bossBonus: 5, skill: 1, note: 'Espécies iniciais e intermediárias' },
  { level: 60, perWin: 2, bossBonus: 5, skill: 2, note: 'Evoluídas' },
  { level: 70, perWin: 3, bossBonus: 5, skill: 3, note: 'Evoluídas fortes, IA melhor' },
  { level: 80, perWin: 4, bossBonus: 10, skill: 3, note: 'IVs 3★' },
  { level: 90, perWin: 5, bossBonus: 10, skill: 3, note: 'IVs 4★, lendários nos Chefes' },
  { level: 100, perWin: 5, bossBonus: 10, skill: 3, note: 'IVs 4★, lendários nos Chefes' },
] as const;

export const towerShop: readonly (readonly [item: string, price: number])[] = [
  ['exp-candy-p', 1],
  ...['iv-hp', 'iv-attack', 'iv-defense', 'iv-special-attack', 'iv-special-defense', 'iv-speed'].map((id) => [id, 2] as const),
  ['exp-candy-m', 3], ['rare-candy', 4], ['exp-candy-g', 8], ['exp-candy-gg', 22], ['master-ball', 60], ['shiny-stone', 300],
];

export const towerOf = (progress: { tower?: TowerState }) => progress.tower ?? emptyTower();

/** Dados da próxima luta de quem já tem `wins` vitórias seguidas. */
export function fightInfo(wins: number) {
  const number = wins + 1;
  const block = Math.floor(wins / winsPerBlock) + 1;
  const rules = blocks[Math.min(block, blocks.length) - 1]!;
  const boss = number % winsPerBlock === 0;
  return { number, block, boss, level: rules.level, skill: Math.min(3, rules.skill + (boss ? 1 : 0)) as TrainerInfo['skill'],
    reward: rules.perWin + (boss ? rules.bossBonus : 0), note: rules.note, tier: Math.min(block, blocks.length) };
}

// ---------- adversários ----------

const candidates = wildSpecies.filter((entry) => getBattleSpecies(entry.id));
const evolves = new Set(wildSpecies.flatMap((entry) => entry.pre));
const total = (id: number) => Object.values(getBattleSpecies(id)!.baseStats).reduce((sum, value) => sum + value, 0);
const regular = (test: (entry: WildSpecies) => boolean) => candidates.filter((entry) => !entry.special && test(entry));
const final = (minimum: number) => regular((entry) => !evolves.has(entry.id) && total(entry.id) >= minimum);
const young = regular((entry) => evolves.has(entry.id));
const pools = {
  regular: [young, regular((entry) => entry.pre.length > 0), final(480), final(480), final(500), final(500)],
  boss: [young.filter((entry) => total(entry.id) >= 390), regular((entry) => entry.pre.length > 0 && total(entry.id) >= 480), final(520), final(530), final(530), final(530)],
};
const legends = candidates.filter((entry) => entry.special && total(entry.id) >= 570);

function opponentIvs(tier: number, random: () => number): Ivs {
  if (tier >= 5) return perfectIvs();
  if (tier < 4) return rollIvs(random);
  // 3★: cada IV entre 26 e 30.
  return Object.fromEntries(statKeys.map((key) => [key, 26 + Math.floor(random() * 5)])) as Ivs;
}

/** Os 3 adversários da próxima luta: fixos para a mesma corrida e número de vitórias. */
export function towerFoes(seed: number, wins: number): WildEncounter[] {
  const info = fightInfo(wins);
  const random = seeded((Math.imul(seed | 0, 2654435761) ^ (wins + 1) * 40503) >>> 0);
  const used = new Set<number>();
  const draw = (pool: readonly WildSpecies[]) => {
    const open = pool.filter((entry) => !used.has(entry.id));
    const entry = open[Math.floor(random() * open.length)]!;
    used.add(entry.id);
    return entry.id;
  };
  return Array.from({ length: towerPick }, (_, index) => {
    const pool = info.boss && info.tier >= 5 && index > 0 ? legends : pools[info.boss ? 'boss' : 'regular'][info.tier - 1]!;
    const species = draw(pool);
    return { id: `torre:${info.number}:${index}`, species, level: info.level, shiny: false, ivs: opponentIvs(info.tier, random) };
  });
}

/** Nome, aparência e equipe do próximo adversário. */
export function towerOpponent(run: Pick<TowerRun, 'seed' | 'wins'>): Opponent {
  const info = fightInfo(run.wins);
  const who = npc(seeded((run.seed ^ (run.wins + 7) * 2246822519) >>> 0));
  return {
    id: `torre:${run.seed}:${info.number}`, mode: 'torre', name: who.name, sprite: who.sprite,
    title: info.boss ? 'Chefe da Torre' : who.title, team: towerFoes(run.seed, run.wins), skill: info.skill, reward: 0,
  };
}

// ---------- combatentes ----------

/** O Pokémon da corrida no nível do bloco: mesmos IVs, golpes, forma e brilho; não ganha XP. */
function towerCombatant(member: TowerMember, level: number): Combatant {
  const species = getBattleSpecies(member.pokemon.species)!;
  const scaled: OwnedPokemon = { ...member.pokemon, level, exp: expForLevel(species.growthRate, level), pendingMoves: undefined };
  const combatant = teamCombatants([scaled], undefined, true)[0]!;
  combatant.hp = Math.min(combatant.stats.hp, member.hp ?? combatant.stats.hp);
  combatant.status = member.status ?? null;
  combatant.capped = true;
  return combatant;
}

export const memberMaxHp = (member: TowerMember, level: number) => towerCombatant({ pokemon: member.pokemon }, level).stats.hp;

/** Monta a próxima luta da corrida (batalha de treinador: sem fuga, captura nem XP). */
export function startTowerBattle(run: TowerRun) {
  const info = fightInfo(run.wins);
  const opponent = towerOpponent(run);
  return createBattle({
    player: run.team.map((member) => towerCombatant(member, info.level)),
    foe: opponent.team.map((entry, index) => trainerCombatant(entry, run.seed + run.wins + index)),
    seed: Math.floor(Math.random() * 2 ** 31), kind: 'trainer',
    trainer: { name: opponent.name, title: opponent.title, skill: opponent.skill, lastSwitch: -3, bag: [] },
  });
}

// ---------- corrida ----------

const withTower = (state: GameState, tower: TowerState): GameState => ({ ...state, progress: { ...state.progress, tower } });

/** Pokémon que podem entrar na Torre: equipe e PC, menos quem está em expedição. */
export function towerCandidates(game: GameState): OwnedPokemon[] {
  const away = awayUids(game.progress);
  return [...game.collection.team, ...boxPokemon(game.collection).map(({ pokemon }) => pokemon)].filter((pokemon) => !away.has(pokemon.uid));
}

export function startRun(uids: readonly string[], seed = Math.floor(Math.random() * 0x7fff_ffff)): GameUpdate {
  return (state) => {
    if (!towerUnlocked(state.progress)) return `A Torre de Batalha abre com ${towerBadges} insígnias.`;
    const tower = towerOf(state.progress);
    if (tower.run) return 'Já há uma corrida em andamento.';
    const available = new Map(towerCandidates(state).map((pokemon) => [pokemon.uid, pokemon]));
    const chosen = [...new Set(uids)].flatMap((uid) => available.get(uid) ?? []);
    if (uids.length !== towerPick || chosen.length !== towerPick) return `Escolha ${towerPick} Pokémon disponíveis.`;
    if (new Set(chosen.map((pokemon) => pokemon.species)).size !== towerPick) return 'Não repita espécies.';
    // Cópia no momento da entrada: o que acontecer na coleção depois não muda a corrida.
    const team = chosen.map((pokemon): TowerMember => {
      const { hp: _hp, status: _status, pendingMoves: _pending, ...rest } = pokemon;
      const moves = pokemon.moves ?? levelUpMoves(getBattleSpecies(pokemon.species)!, pokemon.level, battleMoves).map(({ name }) => name);
      return { pokemon: { ...rest, moves } };
    });
    return withTower(state, { ...tower, run: { seed, wins: 0, earned: 0, fighting: false, team } });
  };
}

/** Marca no save que uma luta começou: se o jogo fechar no meio, ela conta como derrota. */
export const beginFight: GameUpdate = (state) => {
  const tower = towerOf(state.progress);
  if (!tower.run) return 'Não há corrida em andamento.';
  if (tower.run.fighting) return 'Já há uma luta em andamento.';
  return withTower(state, { ...tower, run: { ...tower.run, fighting: true } });
};

/** Encerra a corrida (derrota, desistência ou luta interrompida). Recorde e PB ficam. */
export const endRun: GameUpdate = (state) => {
  const { run: _run, ...tower } = towerOf(state.progress);
  return withTower(state, tower);
};

/** Grava o resultado da luta marcada por `beginFight`. */
export function finishFight(battle: BattleState): GameUpdate {
  return (state) => {
    const tower = towerOf(state.progress);
    const run = tower.run;
    if (!run?.fighting) return 'Não há luta da Torre em andamento.';
    if (battle.result !== 'win') return endRun(state);
    const info = fightInfo(run.wins);
    const wins = run.wins + 1;
    const fought = new Map(normalForms(battle).player.team.map((c) => [c.ref, c]));
    const team = run.team.map(({ pokemon }): TowerMember => {
      const combatant = fought.get(pokemon.uid);
      // Fim de bloco: a equipe é curada.
      return info.boss || !combatant ? { pokemon } : { pokemon, hp: Math.max(0, combatant.hp), status: combatant.hp > 0 ? combatant.status : null };
    });
    const next = withTower(state, {
      points: tower.points + info.reward, total: tower.total + info.reward, record: Math.max(tower.record, wins),
      run: { ...run, wins, earned: run.earned + info.reward, fighting: false, team },
    });
    const counted = recordSimple(next, 'tower');
    return info.boss ? recordSimple(counted, 'towerBoss') : counted;
  };
}

export function buyWithPoints(item: string, quantity: number): GameUpdate {
  return (state) => {
    const price = towerShop.find(([name]) => name === item)?.[1];
    if (price === undefined || !Number.isSafeInteger(quantity) || quantity < 1) return 'Compra inválida.';
    const tower = towerOf(state.progress);
    const owned = state.progress.bag[item] ?? 0;
    if (owned + quantity > itemLimit(item)) return `${itemName(item)}: máximo de ${itemLimit(item)} na mochila.`;
    if (price * quantity > tower.points) return 'Pontos de Batalha insuficientes.';
    return { ...state, progress: { ...state.progress, bag: { ...state.progress.bag, [item]: owned + quantity }, tower: { ...tower, points: tower.points - price * quantity } } };
  };
}
