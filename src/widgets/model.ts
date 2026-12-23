// Co widgety pokazują: czysta logika bez rysowania i zapisu
import { add, weekday } from '../domain/dates';
import { dir, isQty, per, stats, status, unitAt, value } from '../domain/goals';
import type { Db, Goal } from '../domain/types';
import LIST from './list.json';
export type Mark = 'ok' | 'fail' | 'part' | 'none' | 'off'; // off = dzisiaj wolne lub cel zakończony
export interface Info { name: string; label: string; description: string; w: number; h: number; goal?: string }
export const WIDGETS: Info[] = LIST;
export const active = (db: Db) => db.goals.filter(g => !g.archivedAt);
export const suits = (name: string, g: Goal) => WIDGETS.find(x => x.name === name)?.goal !== 'qty' || isQty(g);
export function mark(db: Db, g: Goal, T: string): Mark {
  const es = db.entries[g.id], st = status(g, es, T, T), v = value(es?.[T]); if (st === 'out') return 'off';
  const u = unitAt(g, es, T, T);
  if (u?.s === 'fail' || st === 'fail') return 'fail';
  if (u?.s === 'ok' || st === 'ok') return 'ok';
  if (v == null || !v && dir(g) === 'min') return 'none';
  return dir(g) === 'min' ? 'part' : 'ok';
}
// Zaznaczony = jest dzisiejsza odpowiedź; dzienny cel „co najmniej” dopiero po dobiciu do celu
export const marked = (db: Db, g: Goal, T: string) => { const m = mark(db, g, T); return m === 'ok' || m === 'fail' || (m === 'part' && per(g) !== 'day'); };
export function summary(db: Db, T: string) {
  const all = active(db).filter(g => mark(db, g, T) !== 'off'), left = all.filter(g => !marked(db, g, T));
  return { all: all.length, done: all.length - left.length, ok: all.filter(g => mark(db, g, T) === 'ok').length, next: left[0] ?? null };
}
export function week(db: Db, T: string) {
  const mon = add(T, -weekday(T));
  return Array.from({ length: 7 }, (_, i) => {
    const d = add(mon, i); if (d > T) return null;
    if (d === T) { const s = summary(db, T); return { ok: s.ok, all: s.all }; }
    let ok = 0, all = 0;
    for (const g of active(db)) { const s = status(g, db.entries[g.id], d, T); if (s === 'out') continue; all++; if (s === 'ok' || s === 'val') ok++; }
    return { ok, all };
  });
}
export const last7 = (db: Db, g: Goal, T: string) => Array.from({ length: 7 }, (_, i) => value(db.entries[g.id]?.[add(T, i - 6)]) ?? 0);
export const saved = (db: Db, T: string) => active(db).reduce((a, g) => a + stats(g, db.entries[g.id], T).saved, 0);
export function badge(db: Db, T: string) {
  const r = active(db).map(g => { const s = stats(g, db.entries[g.id], T); return { g, at: s.next, left: (s.next ?? 0) - s.mile, fin: s.finished }; }).filter(x => x.at && !x.fin);
  return r.sort((a, b) => a.left - b.left)[0] ?? null;
}
export const QUOTES = ['Małe kroki, duża zmiana.', 'Nie musi być idealnie. Wystarczy iść dalej.', 'Dziś liczy się tylko dzisiaj.', 'Potknięcie to nie koniec drogi.', 'Każdy dzień to nowa szansa.', 'Robisz to dla siebie.', 'Spokojnie, krok po kroku.', 'Wytrwałość wygrywa z pośpiechem.'];
export const quoteAt = (T: string, shift: number) => QUOTES[(+T.slice(8) + shift) % QUOTES.length];
