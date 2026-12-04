// Formato salvo da Torre de Batalha e a leitura segura dele (sem as regras, para o carregamento inicial ficar leve).
import { readPokemon, type OwnedPokemon } from './pokemon-collection';

export const towerPick = 3;
type Ailment = NonNullable<OwnedPokemon['status']>;

export type TowerMember = { pokemon: OwnedPokemon; hp?: number; status?: Ailment | null };
export type TowerRun = { seed: number; wins: number; earned: number; fighting: boolean; team: TowerMember[] };
export type TowerState = { points: number; total: number; record: number; run?: TowerRun };

export const emptyTower = (): TowerState => ({ points: 0, total: 0, record: 0 });

// ---------- leitura do save ----------

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const count = (value: unknown) => (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0);
const statuses = ['burn', 'poison', 'paralysis', 'sleep', 'freeze'];

function readRun(value: unknown): TowerRun | undefined {
  if (!isRecord(value) || !Array.isArray(value.team) || value.team.length !== towerPick) return;
  const team = value.team.flatMap((entry: unknown): TowerMember[] => {
    if (!isRecord(entry)) return [];
    const pokemon = readPokemon(entry.pokemon);
    if (!pokemon) return [];
    // Corrida salva com um G-Max permanente: o HP guardado incluía os 50% a mais.
    const boosted = isRecord(entry.pokemon) && typeof entry.pokemon.form === 'string' && entry.pokemon.form.endsWith('-gmax');
    return [{ pokemon, ...(typeof entry.hp === 'number' ? { hp: boosted ? Math.ceil(count(entry.hp) / 1.5) : count(entry.hp) } : {}),
      ...(statuses.includes(String(entry.status)) ? { status: entry.status as Ailment } : {}) }];
  });
  if (team.length !== towerPick || team.every((member) => member.hp === 0)) return;
  return { seed: count(value.seed), wins: count(value.wins), earned: count(value.earned), fighting: value.fighting === true, team };
}

export function readTower(value: unknown): TowerState | undefined {
  if (!isRecord(value)) return;
  const run = readRun(value.run);
  return { points: count(value.points), total: count(value.total), record: count(value.record), ...(run ? { run } : {}) };
}
