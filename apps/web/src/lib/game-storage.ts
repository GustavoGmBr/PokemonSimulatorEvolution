// Onde o jogo guarda saves e preferências.
//
// No pacote do Windows o servidor local grava tudo num banco SQLite (saves/game.db, ao lado do .exe). A interface mantém uma
// cópia em memória, lida uma vez ao abrir, e envia cada alteração ao banco. Se o servidor não responde (npm run dev, build
// hospedado em outro lugar), usa o localStorage do navegador, como antes.
export type GameStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const prefix = 'pokesim-evolution:';
/** Marca no navegador: o que ele já guardava foi enviado ao banco (não envia de novo se o banco for apagado de propósito). */
const migratedKey = `${prefix}migrado-para-banco`;
const headers = { 'content-type': 'application/json', 'x-pokesim': 'app' };

type State = { storage: Record<string, string>; empty: boolean };

let remote = false;
let memory = new Map<string, string>();
const pending = new Map<string, string | null>();
const inFlight = new Set<string>();
let failures = 0;
let retryDelay = 1000;
const savesKey = `${prefix}journey-saves`;

/** O que esta janela mudou nas jornadas e ainda não foi gravado. Só isso é enviado ao banco. */
export type SaveChanges = { changed: string[]; added: string[]; removed: string[] };
type Unsent = { changed: Set<string>; added: Set<string>; removed: Set<string> };
const emptyUnsent = (): Unsent => ({ changed: new Set(), added: new Set(), removed: new Set() });
let unsent = emptyUnsent();

function merge(target: Unsent, changes: SaveChanges) {
  for (const id of changes.changed) target.changed.add(id);
  for (const id of changes.added) { target.added.add(id); target.changed.add(id); target.removed.delete(id); }
  for (const id of changes.removed) { target.removed.add(id); target.changed.delete(id); target.added.delete(id); }
}

const listeners = new Set<() => void>();
/** A última tentativa de gravar falhou e há alterações esperando. */
export const saveFailing = () => failures > 0;
export function watchSaving(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function setFailures(value: number) {
  const changed = (value > 0) !== (failures > 0);
  failures = value;
  if (changed) for (const listener of listeners) listener();
}
const unsaved = () => pending.size > 0 || inFlight.size > 0 || unsent.changed.size > 0 || unsent.removed.size > 0;

function browserStorage(): Storage | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}

function isState(value: unknown): value is State {
  if (typeof value !== 'object' || value === null) return false;
  const { storage } = value as { storage?: unknown };
  return typeof storage === 'object' && storage !== null && Object.values(storage).every((item) => typeof item === 'string');
}

async function fetchState(): Promise<State> {
  const response = await fetch('/api/state', { cache: 'no-store' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const state: unknown = await response.json();
  if (!isState(state)) throw new Error('resposta inesperada');
  return state;
}

function legacyEntries(): Record<string, string> {
  const local = browserStorage();
  const found: Record<string, string> = {};
  if (!local) return found;
  try {
    for (let i = 0; i < local.length; i++) {
      const key = local.key(i);
      const value = key?.startsWith(prefix) && key !== migratedKey ? local.getItem(key) : null;
      if (key && value !== null) found[key] = value;
    }
  } catch { /* sem acesso ao localStorage */ }
  return found;
}

/** Chamado uma vez antes de a interface abrir. */
export async function initGameStorage(): Promise<void> {
  try {
    let state = await fetchState();
    const local = browserStorage();
    if (state.empty && local && local.getItem(migratedKey) === null) {
      const legacy = legacyEntries();
      if (Object.keys(legacy).length > 0) {
        const response = await fetch('/api/import', { method: 'POST', headers, body: JSON.stringify({ storage: legacy }) });
        if (response.ok) { try { local.setItem(migratedKey, new Date().toISOString()); } catch { /* ignora */ } state = await fetchState(); }
      }
    }
    memory = new Map(Object.entries(state.storage));
    remote = true;
    startRefreshOnFocus();
    warnBeforeLeaving();
  } catch {
    remote = false; // sem servidor do jogo: localStorage
  }
}

const wait = () => new Promise((resolve) => setTimeout(resolve, Math.min(30_000, retryDelay * 2 ** Math.min(10, failures - 1))));

async function send(url: string, init: RequestInit) {
  const response = await fetch(url, init);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
}

/** Envia o valor mais recente de uma chave. Em caso de falha, nada é descartado: tenta de novo até conseguir. */
async function flush(key: string): Promise<void> {
  if (inFlight.has(key)) return;
  inFlight.add(key);
  try {
    while (pending.has(key)) {
      const value = pending.get(key)!;
      pending.delete(key);
      const url = `/api/storage/${encodeURIComponent(key)}`;
      try {
        await send(url, value === null ? { method: 'DELETE', headers } : { method: 'PUT', headers, body: JSON.stringify({ value }) });
        setFailures(0);
      } catch {
        if (!pending.has(key)) pending.set(key, value);
        setFailures(failures + 1);
        await wait();
      }
    }
  } finally { inFlight.delete(key); }
}

async function flushSaves(): Promise<void> {
  if (inFlight.has(savesKey)) return;
  inFlight.add(savesKey);
  try {
    while (unsent.changed.size > 0 || unsent.removed.size > 0) {
      const batch = unsent;
      unsent = emptyUnsent();
      try {
        const data = JSON.parse(memory.get(savesKey) ?? '') as { version: number; saves: { id: string }[] };
        await send('/api/saves', { method: 'POST', headers, body: JSON.stringify({
          version: data.version, upsert: data.saves.filter(({ id }) => batch.changed.has(id)), added: [...batch.added], remove: [...batch.removed],
        }) });
        setFailures(0);
      } catch {
        // O que mudou enquanto o envio falhava vale por cima do lote que volta para a fila.
        const newer = unsent;
        unsent = batch;
        merge(unsent, { changed: [...newer.changed], added: [...newer.added], removed: [...newer.removed] });
        setFailures(failures + 1);
        await wait();
      }
    }
  } finally { inFlight.delete(savesKey); }
}

/** Fechar a página com alterações presas faz o navegador pedir confirmação. */
function warnBeforeLeaving() {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
  window.addEventListener('beforeunload', (event) => {
    if (failures > 0 && unsaved()) event.preventDefault();
  });
}

/** Outra aba pode ter gravado: ao voltar para esta, relê o banco (sem sobrescrever o que ainda não foi enviado). */
function startRefreshOnFocus() {
  if (typeof document === 'undefined') return;
  const refresh = async () => {
    if (document.visibilityState !== 'visible' || unsaved()) return;
    try {
      const { storage } = await fetchState();
      const next = new Map(Object.entries(storage));
      const changed = next.size !== memory.size || [...next].some(([key, value]) => memory.get(key) !== value);
      if (changed && !unsaved()) { memory = next; window.dispatchEvent(new Event('storage')); }
    } catch { /* servidor fora do ar: mantém o que há na memória */ }
  };
  document.addEventListener('visibilitychange', () => void refresh());
}

export const gameStorage = {
  getItem(key: string): string | null {
    if (!remote) return browserStorage()?.getItem(key) ?? null;
    return memory.get(key) ?? null;
  },
  setItem(key: string, value: string): void {
    if (!remote) { browserStorage()?.setItem(key, value); return; }
    memory.set(key, value);
    pending.set(key, value);
    void flush(key);
  },
  removeItem(key: string): void {
    if (!remote) { browserStorage()?.removeItem(key); return; }
    memory.delete(key);
    pending.set(key, null);
    void flush(key);
  },
  /** Grava a lista de jornadas informando o que mudou, para uma janela não desfazer o que outra fez. */
  writeSaves(value: string, changes: SaveChanges): void {
    if (!remote) { browserStorage()?.setItem(savesKey, value); return; }
    memory.set(savesKey, value);
    merge(unsent, changes);
    void flushSaves();
  },
} satisfies GameStorage & { writeSaves(value: string, changes: SaveChanges): void };

/** Para os testes: encurta a espera entre as tentativas. */
export function setRetryDelay(ms: number) {
  retryDelay = ms;
}

/** Para os testes e para a tela de opções: o jogo está gravando no banco do servidor? */
export function usingDatabase() {
  return remote;
}
