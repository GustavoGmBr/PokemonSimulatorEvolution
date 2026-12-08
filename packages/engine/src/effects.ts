// Efeitos que duram um tempo (status, buffs, debuffs e proteções). Tempos em segundos.
import type { Attacker, MoveData } from './damage.ts';

export type StatKey = 'atk' | 'def' | 'spa' | 'spd' | 'spe' | 'acc' | 'eva';
/** Só um destes por vez. */
export type Ailment = 'burn' | 'poison' | 'paralysis' | 'sleep' | 'freeze';
export type TimerKey =
  | 'confusion' | 'infatuation' | 'trap' | 'root' | 'seed' | 'curse' | 'flinch' | 'yawn' | 'wish'
  | 'protect' | 'endure' | 'taunt' | 'encore' | 'flee' | 'web' | 'perish' | 'reflect' | 'lightScreen' | 'safeguard' | 'mist' | 'focus' | 'regen' | 'substitute';

/** Buffs e debuffs duram bem mais que os outros efeitos. */
export const STAGE_TIME = 20;
export const AILMENT_TIME: Record<Ailment, number> = { burn: 10, poison: 10, paralysis: 8, sleep: 4, freeze: 3 };
export const TIMER_TIME: Record<TimerKey, number> = {
  confusion: 6, infatuation: 6, trap: 5, root: 6, seed: 10, curse: 10, flinch: 0.4, yawn: 3, wish: 4,
  protect: 2, endure: 3, taunt: 15, encore: 6, flee: 5, web: 0.3, perish: 10, reflect: 18, lightScreen: 18, safeguard: 18, mist: 18, focus: 18, regen: 12, substitute: 18,
};

/** Clima e terreno reforçam em 50% os golpes dos seus tipos. */
export const FIELD_TIME = 30;
export const FIELD_BOOST = 1.5;
export const DISABLE_TIME = 15;
export type FieldKind = 'weather' | 'terrain';
export const FIELDS: Record<string, { kind: FieldKind; types: readonly string[]; label: string }> = {
  'sunny-day': { kind: 'weather', types: ['fire'], label: 'SOL' },
  'rain-dance': { kind: 'weather', types: ['water'], label: 'CHUVA' },
  sandstorm: { kind: 'weather', types: ['rock', 'ground', 'steel'], label: 'AREIA' },
  hail: { kind: 'weather', types: ['ice'], label: 'GRANIZO' },
  snowscape: { kind: 'weather', types: ['ice'], label: 'NEVE' },
  'electric-terrain': { kind: 'terrain', types: ['electric'], label: 'T.ELÉTRICO' },
  'grassy-terrain': { kind: 'terrain', types: ['grass'], label: 'T.PLANTA' },
  'misty-terrain': { kind: 'terrain', types: ['fairy'], label: 'T.FADA' },
  'psychic-terrain': { kind: 'terrain', types: ['psychic'], label: 'T.PSÍQUICO' },
};

export type Effects = {
  stages: Partial<Record<StatKey, { value: number; left: number }>>;
  ailment: { kind: Ailment; left: number; /** veneno do Toxic: piora a cada segundo */ bad: boolean; ticks: number } | null;
  /** queimadura, veneno ou paralisia que ficam no Pokémon depois da luta, até um remédio */
  lasting: 'burn' | 'poison' | 'paralysis' | null;
  timers: Partial<Record<TimerKey, number>>;
  /** HP que o substituto ainda aguenta */
  decoy: number;
  /** golpe de escudo em uso, para o castigo em quem encosta */
  shield: string;
  /** relógio do dano e da cura por segundo */
  pulse: number;
  /** golpe travado pelo Disable */
  disabled: { name: string; label: string; left: number } | null;
  /** clima e terreno que reforçam este Pokémon */
  fields: Partial<Record<FieldKind, { move: string; left: number }>>;
  /** efeitos que não pegam por um tempo, depois de um remédio */
  guard: Partial<Record<Ailment | 'confusion', number>>;
};

export const newEffects = (): Effects => ({ stages: {}, ailment: null, lasting: null, timers: {}, decoy: 0, shield: '', pulse: 0, disabled: null, fields: {}, guard: {} });

type Bearer = { effects: Effects };

export const has = (who: Bearer, key: TimerKey) => (who.effects.timers[key] ?? 0) > 0;
export const stageOf = (who: Bearer, stat: StatKey) => who.effects.stages[stat]?.value ?? 0;
export const stageMultiplier = (stage: number) => (stage >= 0 ? (2 + stage) / 2 : 2 / (2 - stage));
const accuracyMultiplier = (stage: number) => (stage >= 0 ? (3 + stage) / 3 : 3 / (3 - stage));

/** Chance de acertar, de 0 a 1: só cai com precisão baixada ou esquiva aumentada. */
export const hitChance = (attacker: Bearer, defender: Bearer) =>
  Math.min(1, accuracyMultiplier(Math.max(-6, Math.min(6, stageOf(attacker, 'acc') - stageOf(defender, 'eva')))));

/** Dormindo, congelado ou recuando: não anda nem ataca. */
export const helpless = (who: Bearer) => who.effects.ailment?.kind === 'sleep' || who.effects.ailment?.kind === 'freeze' || has(who, 'flinch');

/** Por que o golpe não pode ser usado agora, ou nada. */
export function blocked(who: Bearer, move: { name: string; category: string }): string | null {
  if (has(who, 'encore')) return 'Bloqueado pelo Encore';
  if (has(who, 'taunt') && move.category === 'status') return 'Provocado: sem status';
  if (who.effects.disabled?.name === move.name) return 'Golpe desativado';
  return null;
}

/** Multiplicador de clima e terreno para um golpe deste tipo. */
export const fieldBoost = (who: Bearer, type: string) => Object.values(who.effects.fields)
  .reduce((total, field) => total * (FIELDS[field.move]!.types.includes(type) ? FIELD_BOOST : 1), 1);

/** Quanto do passo normal o Pokémon consegue andar. Paralisia deixa na metade. */
export function walkFactor(who: Bearer): number {
  if (helpless(who) || has(who, 'trap') || has(who, 'root')) return 0;
  const speed = Math.max(0.5, Math.min(1.5, stageMultiplier(stageOf(who, 'spe'))));
  return speed * (who.effects.ailment?.kind === 'paralysis' ? 0.5 : 1) * (has(who, 'web') ? 0.5 : 1);
}

/** Os atributos já com buffs e debuffs. */
export function boosted<T extends Attacker & Bearer>(who: T): T {
  const stats = { ...who.stats };
  for (const key of ['atk', 'def', 'spa', 'spd'] as const) stats[key] = Math.max(1, Math.floor(stats[key] * stageMultiplier(stageOf(who, key))));
  return { ...who, stats };
}

const statNames: Record<string, StatKey> = {
  attack: 'atk', defense: 'def', 'special-attack': 'spa', 'special-defense': 'spd', speed: 'spe', accuracy: 'acc', evasion: 'eva',
};
export const STAT_LABELS: Record<StatKey, string> = {
  atk: 'Ataque', def: 'Defesa', spa: 'Atq. Esp.', spd: 'Def. Esp.', spe: 'Velocidade', acc: 'Precisão', eva: 'Esquiva',
};

/** Soma estágios (de -6 a +6) e reinicia o tempo. Devolve o aviso, ou nada se não mudou. */
export function changeStages(who: Bearer, changes: NonNullable<MoveData['statChanges']>, fromFoe: boolean): string[] {
  const notes: string[] = [];
  for (const { stat, change } of changes) {
    const key = statNames[stat];
    if (!key || (fromFoe && change < 0 && has(who, 'mist'))) continue;
    const value = Math.max(-6, Math.min(6, stageOf(who, key) + change));
    if (value === 0) delete who.effects.stages[key];
    else who.effects.stages[key] = { value, left: STAGE_TIME };
    notes.push(`${STAT_LABELS[key]} ${change > 0 ? '+' : ''}${change}`);
  }
  return notes;
}

const immune: Record<Ailment, readonly string[]> = {
  burn: ['fire'], poison: ['poison', 'steel'], paralysis: ['electric'], sleep: [], freeze: ['ice'],
};
export const AILMENT_NAMES: Record<Ailment, string> = {
  burn: 'Queimou!', poison: 'Envenenado!', paralysis: 'Paralisado!', sleep: 'Dormiu!', freeze: 'Congelou!',
};

/** Aplica um status do catálogo. Devolve o aviso, ou nada se não pegou. */
export function afflict(who: Bearer & Attacker, ailment: string, moveName: string, random: () => number): string | null {
  if ((who.effects.guard[ailment as Ailment] ?? 0) > 0) return null;
  if (ailment in AILMENT_TIME) {
    const kind = ailment as Ailment;
    if (who.effects.ailment || has(who, 'safeguard') || who.types.some((type) => immune[kind].includes(type))) return null;
    who.effects.ailment = { kind, left: AILMENT_TIME[kind], bad: moveName === 'toxic', ticks: 0 };
    if (kind === 'burn' || kind === 'poison' || kind === 'paralysis') who.effects.lasting = kind;
    return AILMENT_NAMES[kind];
  }
  // Tri Attack: um dos três, ao acaso.
  if (ailment === 'unknown' && moveName === 'tri-attack') return afflict(who, ['burn', 'paralysis', 'freeze'][Math.floor(random() * 3)]!, moveName, random);
  const timers: Record<string, [TimerKey, string]> = {
    confusion: ['confusion', 'Confuso!'], infatuation: ['infatuation', 'Apaixonado!'], trap: ['trap', 'Preso!'],
    'leech-seed': ['seed', 'Semeado!'], yawn: ['yawn', 'Sonolento...'],
  };
  const entry = timers[ailment];
  if (!entry || has(who, entry[0]) || has(who, 'safeguard')) return null;
  if (ailment === 'leech-seed' && who.types.includes('grass')) return null;
  who.effects.timers[entry[0]] = TIMER_TIME[entry[0]];
  return entry[1];
}

export const start = (who: Bearer, key: TimerKey) => { who.effects.timers[key] = TIMER_TIME[key]; };

export const cure = (who: Bearer) => {
  who.effects.ailment = null;
  who.effects.lasting = null;
  for (const key of ['confusion', 'infatuation', 'trap', 'seed', 'curse', 'yawn'] as const) delete who.effects.timers[key];
};

export type Badge = { label: string; tone: 'good' | 'bad'; left: number };

const timerLabels: Partial<Record<TimerKey, [string, 'good' | 'bad']>> = {
  confusion: ['CONF', 'bad'], infatuation: ['AMOR', 'bad'], trap: ['PRESO', 'bad'], root: ['FIXO', 'bad'], seed: ['SEMENTE', 'bad'],
  curse: ['MALDIÇÃO', 'bad'], yawn: ['SONO...', 'bad'], protect: ['PROTEGIDO', 'good'], endure: ['RESISTE', 'good'], reflect: ['REFLECT', 'good'],
  lightScreen: ['L.SCREEN', 'good'], safeguard: ['SAFEGUARD', 'good'], mist: ['MIST', 'good'], focus: ['FOCO', 'good'], regen: ['REGEN', 'good'],
  substitute: ['SUBSTITUTO', 'good'], wish: ['DESEJO', 'good'], taunt: ['PROVOCADO', 'bad'], encore: ['ENCORE', 'bad'], flee: ['FUGINDO', 'bad'],
  web: ['TEIA', 'bad'], perish: ['CANÇÃO', 'bad'],
};
const ailmentLabels: Record<Ailment, string> = { burn: 'QUEI', poison: 'VEN', paralysis: 'PAR', sleep: 'SONO', freeze: 'GELO' };
const shortStats: Record<StatKey, string> = { atk: 'ATQ', def: 'DEF', spa: 'ATQ.E', spd: 'DEF.E', spe: 'VEL', acc: 'PREC', eva: 'ESQ' };

/** O que está ativo, para a tela mostrar sobre o Pokémon. */
export function badgesOf(who: Bearer): Badge[] {
  const { ailment, stages, timers } = who.effects;
  const badges: Badge[] = ailment ? [{ label: ailmentLabels[ailment.kind], tone: 'bad', left: ailment.left }] : [];
  // A marca que vai sair da luta junto, depois que o efeito da arena passou.
  const { lasting } = who.effects;
  if (!ailment && lasting) badges.push({ label: ailmentLabels[lasting], tone: 'bad', left: 0 });
  for (const [key, left] of Object.entries(timers)) {
    const entry = timerLabels[key as TimerKey];
    if (entry && left > 0) badges.push({ label: entry[0], tone: entry[1], left });
  }
  const { disabled, fields, guard } = who.effects;
  const protectedFor = Object.entries(guard);
  if (protectedFor.length > 2) badges.push({ label: 'IMUNE', tone: 'good', left: Math.max(...protectedFor.map(([, left]) => left)) });
  else for (const [key, left] of protectedFor) badges.push({ label: `IMUNE ${key === 'confusion' ? 'CONF' : ailmentLabels[key as Ailment]}`, tone: 'good', left });
  if (disabled) badges.push({ label: `SEM ${disabled.label}`, tone: 'bad', left: disabled.left });
  for (const field of Object.values(fields)) badges.push({ label: FIELDS[field.move]!.label, tone: 'good', left: field.left });
  for (const [key, stage] of Object.entries(stages)) {
    badges.push({ label: `${shortStats[key as StatKey]}${stage.value > 0 ? '+' : ''}${stage.value}`, tone: stage.value > 0 ? 'good' : 'bad', left: stage.left });
  }
  return badges;
}
