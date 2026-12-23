// Rysuje widgety i przygotowuje ich wygląd „po dotknięciu”; pamięta, które postanowienie pokazuje który widget
import MCI from '@expo/vector-icons/MaterialCommunityIcons';
import type { JSX } from 'react';
// @ts-expect-error biblioteka nie wystawia tej funkcji w głównym pliku
import { buildWidgetTree } from 'react-native-android-widget/lib/module/api/build-widget-tree';
import Native from '../../modules/widgety';
import { read, write } from '../data/storage';
import { today } from '../domain/dates';
import { isQty, value } from '../domain/goals';
import type { Db } from '../domain/types';
import { themes } from '../ui/kit';
import { active, mark, marked } from './model';
import { popup, sim } from './popup';
import { draw, list, type Box } from './views';
const KEY = 'widgety';
interface Saved { goals: Record<string, string>; shift: number }
const load = (): Saved => { try { return { goals: {}, shift: 0, ...JSON.parse(read(KEY) ?? '{}') }; } catch { return { goals: {}, shift: 0 }; } };
const store = (fn: (s: Saved) => void) => { const s = load(); fn(s); write(KEY, JSON.stringify(s)); };
export const assign = (id: number, goal: string) => store(s => { s.goals[id] = goal; });
export const forget = (id: number) => { store(s => { delete s.goals[id]; }); Native?.forget(id); };
export const nextQuote = (n: number) => store(s => { s.shift = (s.shift + n) % 1000; });
const tree = (x: JSX.Element) => JSON.stringify(buildWidgetTree(x));
interface W extends Box { name: string }

function spec(w: W, db: Db, T: string) {
  const s = load(), id = s.goals[w.id], g = db.goals.find(x => x.id === id && !x.archivedAt), pic = (d: Db, shift = s.shift) => tree(draw(w.name, d, id, w, T, shift)), base = { id: w.id, w: w.width, h: w.height, T, g: '', main: '' };
  if (w.name === 'Lista' && active(db).length) {
    const now = list(db, w, T); let d = db; const heads = [tree(now.head)];
    for (const x of active(db).filter(x => mark(db, x, T) !== 'off' && !marked(db, x, T)).slice(0, 4)) { d = sim(d, x.id, T, isQty(x) ? { v: x.target || 1 } : { s: 'ok' }); heads.push(tree(list(d, w, T).head)); }
    return { ...base, main: tree(now.card), heads, rows: active(db).map(x => ({ g: x.id, m: marked(db, x, T), h: tree(now.row(x)), ...(isQty(x) || mark(db, x, T) === 'off' ? {} : { ok: tree(list(sim(db, x.id, T, { s: 'ok' }), w, T).row(x)), fail: tree(list(sim(db, x.id, T, { s: 'fail' }), w, T).row(x)) }) })) };
  }
  const main = pic(db); if (w.name === 'Mysl') return { ...base, main, alts: { q: [1, 2, 3].map(k => pic(db, s.shift + k)) } };
  if (!g || mark(db, g, T) === 'off') return { ...base, main };
  const v = value(db.entries[g.id]?.[T]) ?? 0, put = (e: { s?: 'ok' | 'fail'; v?: number }) => pic(sim(db, g.id, T, e));
  return { ...base, main, g: g.id, alts: isQty(g) ? (w.name === 'Szybki' ? { add: [1, 2, 3].map(k => put({ v: Math.round((v + k * g.step) * 100) / 100 })) } : {}) : { ok: [put({ s: 'ok' })], fail: [put({ s: 'fail' })] } };
}
const code = (k: keyof typeof MCI.glyphMap) => MCI.glyphMap[k];
const icons = { ok: code('check-bold'), fail: code('close-thick'), party: code('party-popper'), heart: code('heart'), minus: code('minus'), plus: code('plus') };
let queue: Promise<void> = Promise.resolve(), next: Db | null = null, all = false; const must = new Set<number>();
// Kilka zapisów pod rząd daje jedno rysowanie, zawsze z najnowszych danych. force: narysuj wszystkie od nowa także bez zmian
export function refresh(db: Db, force = false): Promise<void> {
  if (!Native) return queue;
  if (force) all = true; if (next) { next = db; return queue; }
  next = db;
  return queue = queue.then(async () => {
    const d = next!, T = today(), l = JSON.parse(Native!.list()) as W[]; next = null; if (all) { all = false; l.forEach(w => must.add(w.id)); }
    Native!.state(JSON.stringify({ theme: themes[d.settings.theme], icons, goals: popup(d, T) }));
    for (const w of l) try { if (await Native!.draw(JSON.stringify(spec(w, d, T)), must.has(w.id))) must.delete(w.id); } catch (e) { console.warn('Widget', w.name, e); }
  }).catch(e => console.warn('Widgety', e));
}
