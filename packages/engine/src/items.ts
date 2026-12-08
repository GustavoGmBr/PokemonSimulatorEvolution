// Itens de cura usados no meio da luta, sem pausar: cada grupo tem a própria recarga.
import { AILMENT_NAMES, type Ailment } from './effects.ts';
import { note, type Arena } from './arena.ts';
import { dropForm } from './forms.ts';

export type Curable = Ailment | 'confusion';
export type ItemId = 'potion' | 'super-potion' | 'hyper-potion' | 'max-potion' | 'full-restore' | 'max-revive' | 'antidote' | 'paralyze-heal' | 'awakening' | 'burn-heal' | 'ice-heal' | 'full-heal' | 'revive';
export type ItemKind = 'potion' | 'cure' | 'revive';
/** Atalhos que escolhem o item sozinhos. */
export type ItemShortcut = 'auto-potion' | 'auto-cure';

export type Item = {
  id: ItemId; label: string; kind: ItemKind;
  /** parte do HP máximo que a poção ou o Reviver devolve */
  share?: number;
  /** efeitos que o remédio tira */
  cures?: readonly Curable[];
  /** por quantos segundos esses efeitos não voltam */
  guard?: number;
  /** quantos há no começo da luta */
  stock: number;
};

const every: readonly Curable[] = ['poison', 'paralysis', 'sleep', 'burn', 'freeze', 'confusion'];

export const ITEMS: readonly Item[] = [
  { id: 'potion', label: 'Poção', kind: 'potion', share: 0.25, stock: 5 },
  { id: 'super-potion', label: 'Super Poção', kind: 'potion', share: 0.45, stock: 3 },
  { id: 'hyper-potion', label: 'Hyper Poção', kind: 'potion', share: 0.7, stock: 2 },
  { id: 'max-potion', label: 'Max Poção', kind: 'potion', share: 1, stock: 1 },
  { id: 'full-restore', label: 'Restauração Total', kind: 'potion', share: 1, cures: ['poison', 'paralysis', 'sleep', 'burn', 'freeze', 'confusion'], guard: 3, stock: 1 },
  // Os remédios de um efeito só protegem por mais tempo que o que cura tudo.
  { id: 'antidote', label: 'Antídoto', kind: 'cure', cures: ['poison'], guard: 6, stock: 3 },
  { id: 'paralyze-heal', label: 'Anti-paralisia', kind: 'cure', cures: ['paralysis'], guard: 6, stock: 3 },
  { id: 'awakening', label: 'Despertador', kind: 'cure', cures: ['sleep'], guard: 6, stock: 3 },
  { id: 'burn-heal', label: 'Anti-queimadura', kind: 'cure', cures: ['burn'], guard: 6, stock: 3 },
  { id: 'ice-heal', label: 'Descongelante', kind: 'cure', cures: ['freeze'], guard: 6, stock: 3 },
  { id: 'full-heal', label: 'Cura Total', kind: 'cure', cures: every, guard: 3, stock: 2 },
  { id: 'revive', label: 'Reviver', kind: 'revive', share: 0.5, stock: 2 },
  { id: 'max-revive', label: 'Max Reviver', kind: 'revive', share: 1, stock: 1 },
];

export const ITEM_COOLDOWN: Record<ItemKind, number> = { potion: 12, cure: 6, revive: 20 };

export const newBag = (): Record<ItemId, number> => Object.fromEntries(ITEMS.map((item) => [item.id, item.stock])) as Record<ItemId, number>;

/** Os efeitos que o Pokémon em campo tem agora e que algum remédio tira. */
function afflictions(arena: Arena): Curable[] {
  const { ailment, lasting, timers } = arena.player.effects;
  const status = ailment?.kind ?? lasting;
  return [...(status ? [status] : []), ...(lasting && lasting !== status ? [lasting] : []), ...((timers.confusion ?? 0) > 0 ? ['confusion' as const] : [])];
}

/** O item que o atalho usaria: a menor poção que enche o que falta, ou o remédio certo antes da Cura Total. */
export function bestItem(arena: Arena, kind: ItemKind): Item | null {
  const options = ITEMS.filter((item) => item.kind === kind && arena.bag[item.id] > 0);
  if (kind === 'potion') {
    const missing = 1 - arena.player.hp / arena.player.maxHp;
    return options.find((item) => item.share! >= missing - 1e-9) ?? options.at(-1) ?? null;
  }
  const having = afflictions(arena);
  return options.find((item) => having.some((effect) => item.cures!.includes(effect))) ?? null;
}

/** Quem o Reviver levantaria: o primeiro caído do banco. */
export const fallen = (arena: Arena) => arena.team.find((member, index) => index !== arena.current && member.body.hp <= 0) ?? null;

function revive(arena: Arena, item: Item) {
  const { player } = arena;
  if (arena.itemWait.revive > 0) { note(arena, player, `Item em ${Math.ceil(arena.itemWait.revive)}s`, 'info'); return; }
  if (arena.bag[item.id] <= 0) { note(arena, player, 'Sem Reviver', 'info'); return; }
  const member = fallen(arena);
  if (!member) { note(arena, player, 'Ninguém caído no banco', 'info'); return; }
  dropForm(member);
  member.body.effects.lasting = null;
  member.body.effects.ailment = null;
  member.body.hp = Math.max(1, Math.floor(member.body.maxHp * item.share!));
  note(arena, player, `${member.body.name || 'Pokémon'} reviveu!`, 'good');
  arena.bag[item.id] -= 1;
  arena.itemWait.revive = ITEM_COOLDOWN.revive;
}

/** `which` é um item ou um atalho. Não gasta nada se não fizer efeito. */
export function useItem(arena: Arena, which: ItemId | ItemShortcut) {
  const { player } = arena;
  if (arena.outcome) return;
  // O Reviver serve inclusive enquanto o próximo está entrando no lugar de quem caiu.
  if (which === 'revive' || which === 'max-revive') {
    // O atalho do Reviver usa o Max quando o comum acabou.
    const id = which === 'revive' && arena.bag.revive <= 0 && arena.bag['max-revive'] > 0 ? 'max-revive' : which;
    revive(arena, ITEMS.find((one) => one.id === id)!);
    return;
  }
  if (player.hp <= 0) return;
  const auto = which === 'auto-potion' ? 'potion' : which === 'auto-cure' ? 'cure' : null;
  const item = auto ? bestItem(arena, auto) : ITEMS.find((one) => one.id === which) ?? null;
  const kind = item?.kind ?? auto ?? 'cure';
  const fail = (text: string) => note(arena, player, text, 'info');
  if (arena.itemWait[kind] > 0) { fail(`Item em ${Math.ceil(arena.itemWait[kind])}s`); return; }
  if (!item || arena.bag[item.id] <= 0) { fail(kind === 'cure' ? 'Sem remédio para isso' : 'Sem poções'); return; }

  const gained = item.kind === 'potion' ? Math.min(player.maxHp - player.hp, Math.floor(player.maxHp * item.share!)) : 0;
  const healed = item.cures ? afflictions(arena).filter((effect) => item.cures!.includes(effect)) : [];
  if (gained <= 0 && !healed.length) { fail(item.kind === 'potion' ? 'HP cheio' : 'Sem esse efeito'); return; }
  if (gained > 0) {
    player.hp += gained;
    note(arena, player, `${item.label} +${gained}`, 'good');
  }
  if (item.cures) {
    const { ailment, lasting } = player.effects;
    if (ailment && item.cures.includes(ailment.kind)) player.effects.ailment = null;
    if (lasting && item.cures.includes(lasting)) player.effects.lasting = null;
    if (item.cures.includes('confusion')) delete player.effects.timers.confusion;
    for (const effect of item.cures) player.effects.guard[effect] = item.guard!;
    const what = healed.map((effect) => (effect === 'confusion' ? 'Confusão' : AILMENT_NAMES[effect].replace('!', '')));
    if (what.length) note(arena, player, `Curado: ${what.join(', ')}`, 'good');
  }
  arena.bag[item.id] -= 1;
  arena.itemWait[item.kind] = ITEM_COOLDOWN[item.kind];
}

export function itemsTurn(arena: Arena, dt: number) {
  for (const kind of ['potion', 'cure', 'revive'] as const) arena.itemWait[kind] = Math.max(0, arena.itemWait[kind] - dt);
}
