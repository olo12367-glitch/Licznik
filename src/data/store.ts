// Jeden magazyn danych: migawka -> zmiana -> zapis -> możliwość cofnięcia
import { useSyncExternalStore } from 'react';
import { blank, restore } from '../domain/backup';
import { today } from '../domain/dates';
import { react, type Praise, type Win } from '../domain/praise';
import type { Db, Entry } from '../domain/types';
import { read, write } from './storage';
import { syncReminders } from './reminders';
import { refresh } from '../widgets/refresh';

const KEY = 'db';
export interface Toast { text: string; undo?: Db; praise?: Praise; id: number }
interface State { db: Db; toast: Toast | null; win: Win | null; day: string }
function load(): Db {
  const raw = read(KEY); if (!raw) return blank();
  try { return restore(raw); } catch { write(`${KEY}.uszkodzone`, raw); return blank(); } // nigdy nie nadpisuj nieczytelnych danych
}
let state: State = { db: load(), toast: null, win: null, day: today() }, seq = 0, timer: ReturnType<typeof setTimeout> | undefined;
const subs = new Set<() => void>();
const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach(f => f()); };
export const useStore = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => state, () => state);
export const getDb = () => state.db;
function commit(db: Db) { write(KEY, JSON.stringify(db)); set({ db }); syncReminders(db); refresh(db); }
export function say(text: string, undo?: Db, praise?: Praise) {
  clearTimeout(timer); set({ toast: { text, undo, praise, id: ++seq } }); timer = setTimeout(() => set({ toast: null }), 5000);
}
export const hideToast = () => { if (state.toast) set({ toast: null }); };
export function change(fn: (db: Db) => void, text?: string) {
  const before = state.db, db: Db = JSON.parse(JSON.stringify(before)); fn(db); commit(db); if (text) say(text, before);
}
export function setDay(id: string, day: string, entry: Entry | null) {
  const before = state.db, db: Db = JSON.parse(JSON.stringify(before)), t = today();
  const es = db.entries[id] ??= {}; if (entry) es[day] = entry; else delete es[day];
  const r = react(before, db, id, day, entry, t); db.goals.find(g => g.id === id)!.celebrated = r.celebrated;
  commit(db); say(entry ? 'Zapisano.' : 'Wpis usunięty.', before, db.settings.praise ? r.praise ?? undefined : undefined);
  if (r.win && db.settings.praise) set({ win: r.win });
}
export function undo() { const u = state.toast?.undo; if (u) { commit(u); set({ toast: null, win: null }); } }
export const closeWin = () => set({ win: null });
export const tick = () => { if (state.day !== today()) { set({ day: today() }); refresh(state.db); } };
export const resync = () => { syncReminders(state.db); refresh(state.db); };
export const uid = () => 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
