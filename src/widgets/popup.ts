// Dane dla okienka Androida: wszystko policzone z góry, na dzisiaj i na jutro (po północy okienko też działa od razu)
import { add, fmtDate } from '../domain/dates';
import { time } from '../domain/format';
import { dir, isQty, owed, per, status, unitAt, value } from '../domain/goals';
import { react } from '../domain/praise';
import type { Db, Entry, Goal } from '../domain/types';
import { active } from './model';
type Two = [string, string];
export const sim = (db: Db, id: string, day: string, e: Entry): Db => ({ ...db, entries: { ...db.entries, [id]: { ...db.entries[id], [day]: e } } });
function praise(db: Db, g: Goal, T: string, rest: number) {
  const say = (e: Entry): Two | undefined => { const r = react(db, sim(db, g.id, T, e), g.id, T, e, T); return r.win ? [r.win.head, r.win.title] : r.praise ? [r.praise.head, r.praise.text] : undefined; };
  if (!isQty(g)) return { ok: say({ s: 'ok' }), fail: say({ s: 'fail' }) };
  return dir(g) === 'max' ? { ok: say({ v: 0 }), fail: say({ v: g.target + 1 }) } : { ok: say({ v: Math.max(0, g.target - rest) }) };
}
function day(db: Db, g: Goal, T: string) {
  const es = db.entries[g.id], e = es?.[T], f = db.settings.dateFormat; if (status(g, es, T, T) === 'out') return { off: true };
  const rest = per(g) === 'day' ? 0 : (unitAt(g, es, T, T)?.sum ?? 0) - (value(e) ?? 0), y = owed(g, es, T), past = (ok: boolean): Entry => !isQty(g) ? { s: ok ? 'ok' : 'fail' } : { v: dir(g) === 'max' ? (ok ? 0 : g.target + 1) : ok ? g.target : 0 };
  return { l: `Dzisiaj, ${fmtDate(T, f)}`, ...e, rest, ...(y ? { late: { d: y, l: `Wczoraj, ${fmtDate(y, f)}` } } : {}),
    ...(db.settings.praise ? { t: { '': praise(db, g, T, rest), ...(y ? { ok: praise(sim(db, g.id, y, past(true)), g, T, rest), fail: praise(sim(db, g.id, y, past(false)), g, T, rest) } : {}) } } : {}) };
}
export function popup(db: Db, T: string) {
  return Object.fromEntries(active(db).map(g => [g.id, { n: g.name, q: isQty(g), unit: g.unit, step: g.step, dir: dir(g), per: per(g), target: g.target,
    chips: (g.unit === 'min' ? [15, 30, 60, 120] : [2, 5, 10].map(k => k * g.step)).map(k => ['+' + (g.unit === 'min' ? time(k) : String(k).replace('.', ',')), k]),
    days: Object.fromEntries([T, add(T, 1)].map(d => [d, day(db, g, d)])) }]));
}
