import { today } from './dates';
import { canPickView, isQty, per, status, value } from './goals';
import type { Db, Entries, Goal } from './types';

export const UNITS = ['min', 'szt.', 'razy', 'l', 'ml', 'szklanki', 'km', 'kroki', 'strony', 'kcal', 'kg', 'zł'];
export const blank = (): Db => ({ version: 2, goals: [], entries: {}, settings: { theme: 'dark', praise: true, dateFormat: 'dmy', currency: 'zł', reminders: true, units: [...UNITS] } });

const DAY = /^\d{4}-\d\d-\d\d$/, HM = /^([01]\d|2[0-3]):[0-5]\d$/;
const isNum = (v: unknown): v is number => typeof v === 'number' && isFinite(v) && v >= 0;
const oneOf = <T extends string>(v: unknown, o: readonly T[], d: T): T => o.includes(v as T) ? v as T : d;
const dayOr = (v: unknown) => typeof v === 'string' && DAY.test(v) ? v : null;

// Czyta dane aplikacji oraz kopie z makiety. Rzuca błąd zamiast wczytać uszkodzone dane.
export function restore(text: string): Db {
  let x: any; try { x = JSON.parse(text); } catch { throw Error('To nie jest poprawny plik JSON.'); }
  if (![1, 2].includes(x?.version) || !Array.isArray(x.goals) || !x.entries || typeof x.entries !== 'object') throw Error('To nie jest kopia tej aplikacji.');
  const db = blank(), S = x.settings ?? {};
  db.settings = {
    theme: oneOf(S.theme, ['dark', 'light'], 'dark'), praise: S.praise !== false, reminders: S.reminders !== false,
    dateFormat: oneOf(S.dateFormat, ['dmy', 'long', 'iso'], 'dmy'), currency: typeof S.currency === 'string' ? S.currency : 'zł',
    units: Array.isArray(S.units) ? S.units.filter((u: unknown) => typeof u === 'string') : [...UNITS],
  };
  if (x.version === 1) db.settings.units = [...new Set([...UNITS, ...db.settings.units])];
  for (const o of x.goals) {
    const track = o?.track === 'dots' ? (o.kind === 'avoid' ? 'streak' : 'check') : o?.track;
    if (typeof o?.name !== 'string' || typeof o.id !== 'string' || !/^\w+$/.test(o.id) || !dayOr(o.start) || !['streak', 'check', 'limit', 'target', 'phone', 'custom'].includes(track)
      || db.entries[o.id] || (isQty({ track }) && !isNum(o.target)) || !/^#[0-9a-f]{6}$/i.test(o.color)) throw Error('Kopia zawiera uszkodzone cele.');
    const period = oneOf(o.period, ['day', 'week', 'month'], 'day');
    const g: Goal = {
      id: o.id, name: o.name, icon: String(o.icon ?? 'leaf'), color: o.color, note: String(o.note ?? ''), kind: oneOf(o.kind, ['avoid', 'do', 'limit'], 'do'), track,
      view: !canPickView(track) ? 'streak' : o.view ? oneOf(o.view, ['streak', 'dots'], 'streak') : o.track === 'dots' || (track === 'custom' && period === 'day') ? 'dots' : 'streak',
      direction: oneOf(o.direction, ['min', 'max'], 'max'), period, target: isNum(o.target) ? o.target : 0, unit: String(o.unit ?? ''), step: isNum(o.step) && o.step > 0 ? o.step : 1,
      weekdays: Array.isArray(o.weekdays) && o.weekdays.length ? o.weekdays.filter((d: unknown) => Number.isInteger(d) && (d as number) >= 0 && (d as number) < 7) : null, sumGoal: isNum(o.sumGoal) ? o.sumGoal : 0,
      ...(dayOr(o.skip) ? { skip: o.skip } : {}), start: o.start, days: Number.isInteger(o.days) && o.days > 0 ? o.days : null, end: dayOr(o.end), reminder: HM.test(o.reminder) ? o.reminder : null, money: isNum(o.money) ? o.money : 0,
      restartAt: dayOr(o.restartAt), archivedAt: dayOr(o.archivedAt), celebrated: isNum(o.celebrated) ? o.celebrated : 0,
    };
    const es: Entries = {};
    for (const [d, e] of Object.entries<any>(x.entries[o.id] ?? {})) {
      if (!DAY.test(d) || !e || (e.v != null && !isNum(e.v)) || (e.s && !['ok', 'fail'].includes(e.s))) throw Error('Kopia zawiera uszkodzone wpisy.');
      es[d] = { ...(e.s && { s: e.s }), ...(e.v != null && { v: e.v }) };
      if (e.apps) es[d].v = (o.apps ?? []).filter((a: any) => a.inTotal && isNum(e.apps[a.id])).reduce((s: number, a: any) => s + e.apps[a.id], 0);
    }
    db.goals.push(g); db.entries[g.id] = es;
  }
  return db;
}
export function csv(db: Db): string {
  const q = (v: unknown) => `"${String(v ?? '').replace(/^([=+@-])/, "'$1").replace(/"/g, '""')}"`;
  const PL = { ok: 'udany', fail: 'nieudany', none: 'brak danych', pending: 'w toku', val: 'wpis', out: 'poza celem' };
  const rows: unknown[][] = [['cel', 'data', 'wynik', 'wartość', 'jednostka', 'cel lub limit', 'okres']];
  for (const g of db.goals) for (const [d, e] of Object.entries(db.entries[g.id] ?? {}).sort(([a], [b]) => a < b ? -1 : 1))
    rows.push([g.name, d, PL[status(g, db.entries[g.id], d, today())], String(value(e) ?? '').replace('.', ','), g.unit, isQty(g) ? g.target : '', { day: 'dzień', week: 'tydzień', month: 'miesiąc' }[per(g)]]);
  return '\ufeff' + rows.map(r => r.map(q).join(';')).join('\r\n');
}
