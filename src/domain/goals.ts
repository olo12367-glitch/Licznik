// Czysta logika: statusy, serie, kropki, statystyki. Nic tu nie zapisujemy ani nie rysujemy.
import { add, diff, earliest, key, monthEnd, parse, weekday } from './dates';
import type { Db, Entries, Entry, Goal, Period, Status, Track } from './types';

export const MILESTONES = [7, 14, 30, 60, 90];
export const isQty = (g: Pick<Goal, 'track'>) => g.track !== 'streak' && g.track !== 'check';
// Limit, cel ilościowy i czas telefonu zawsze mają pasek i serię; kropki tylko w tak/nie i we własnym typie
export const canPickView = (t: Track) => t === 'streak' || t === 'check' || t === 'custom';
export const dir = (g: Pick<Goal, 'track' | 'direction'>) => g.track === 'target' ? 'min' : g.track === 'custom' ? g.direction : 'max';
export const per = (g: Pick<Goal, 'track' | 'period'>): Period => isQty(g) ? g.period : 'day';
export const base = (g: Goal) => g.restartAt || g.start;
export const endDate = (g: Goal) => g.days ? add(base(g), g.days - 1) : g.end;
export const lastDay = (g: Goal, today: string) => earliest(today, endDate(g), g.archivedAt);
export const isOn = (g: Goal, d: string) => per(g) !== 'day' || !g.weekdays?.length || g.weekdays.includes(weekday(d));
export const value = (e?: Entry) => e?.v ?? null;

interface Span { from: string; to: string; full: boolean }
export interface Unit extends Span { at: string; sum: number; s: Status }

// Okresy rozliczeniowe: dzień, tydzień (pn-nd) albo miesiąc kalendarzowy
function spans(g: Goal, from: string, last: string, end: string | null): Span[] {
  const r: Span[] = [], p = per(g);
  for (let d = from; d <= last;) {
    let to = d, full = true;
    if (p !== 'day') {
      const stop = p === 'week' ? add(d, 6 - weekday(d)) : monthEnd(d);
      to = earliest(stop, end, !!g.restartAt && g.restartAt > d && add(g.restartAt, -1));
      full = to === stop && (p === 'week' ? weekday(d) === 0 : parse(d).getDate() === 1);
    }
    if (isOn(g, d)) r.push({ from: d, to, full });
    d = add(to, 1);
  }
  return r;
}
export function total(g: Goal): number | null {
  const e = endDate(g); if (!e) return null;
  return Math.max(1, spans(g, base(g), e, e).filter(x => x.full || dir(g) === 'max').length);
}
export function status(g: Goal, entries: Entries | undefined, day: string, today: string): Status {
  if (day < g.start || day > lastDay(g, today) || !isOn(g, day)) return 'out';
  const e = entries?.[day], v = value(e);
  if (per(g) !== 'day') return v != null ? 'val' : day === today ? 'pending' : 'none';
  if (isQty(g)) {
    if (v == null) return day === today ? 'pending' : 'none';
    if (dir(g) === 'min') return v >= g.target ? 'ok' : day === today ? 'pending' : 'fail';
    return v > g.target ? 'fail' : 'ok';
  }
  if (e?.s) return e.s;
  if (day === today) return 'pending';
  return g.track === 'streak' && g.view === 'streak' ? 'ok' : 'none'; // seria „nie robię” biegnie sama
}
// 'out' = niepełny okres celu „co najmniej”, którego nie oceniamy
export function units(g: Goal, entries: Entries | undefined, today: string): Unit[] {
  const last = lastDay(g, today);
  if (per(g) === 'day') return spans(g, g.start, last, null).map(u => ({ ...u, at: u.to, sum: value(entries?.[u.from]) ?? 0, s: status(g, entries, u.from, today) }));
  return spans(g, g.start, last, earliest(endDate(g), g.archivedAt) ?? null).map(u => {
    let sum = 0, has = false; const at = earliest(u.to, today), over = today > u.to;
    for (let d = u.from; d <= at; d = add(d, 1)) { const v = value(entries?.[d]); if (v != null) { sum += v; has = true; } }
    const s: Status = dir(g) === 'max' ? (sum > g.target ? 'fail' : !over ? 'pending' : has ? 'ok' : 'none')
      : sum >= g.target ? 'ok' : !over ? 'pending' : !u.full ? 'out' : has ? 'fail' : 'none';
    return { ...u, at, sum, s };
  });
}
export function stats(g: Goal, entries: Entries | undefined, today: string) {
  let run = 0, runDays = 0, longest = 0, longestDays = 0, ok = 0, fail = 0, missed = 0, done = 0, reset = !g.restartAt;
  for (const u of units(g, entries, today)) {
    if (!reset && u.from >= g.restartAt!) { run = runDays = 0; reset = true; }
    if (u.s === 'ok') {
      ok++; run++; runDays += diff(u.from, u.at) + 1; if (u.from >= base(g)) done++;
      longest = Math.max(longest, run); longestDays = Math.max(longestDays, runDays);
    } else if (u.s === 'fail') { fail++; run = runDays = 0; } else if (u.s === 'none') { missed++; run = runDays = 0; }
  }
  if (!reset) run = runDays = 0;
  const n = ok + fail + missed, t = total(g), end = endDate(g), dots = g.view === 'dots', k = per(g) === 'week' ? 7 : per(g) === 'month' ? 30 : 1;
  const mile = dots ? done * k : runDays; // kropki się nie zerują: liczą się wszystkie udane dni
  const vals = Object.entries(entries ?? {}).filter(([d, e]) => d >= base(g) && e.v != null).map(([, e]) => e.v!), sum = vals.reduce((a, b) => a + b, 0);
  return {
    current: run, longest, ok, fail, missed, done, total: t, mile, bestMile: dots ? ok * k : longestDays,
    progress: t ? Math.min(1, done / t) : null, rate: n ? ok / n : null, saved: ok * g.money,
    next: MILESTONES.find(m => m > mile) ?? null,
    sum, avg: vals.length ? sum / vals.length : 0, max: vals.length ? Math.max(...vals) : 0, min: vals.length ? Math.min(...vals) : 0,
    finished: !!end && (today > end || (today === end && ['ok', 'fail'].includes(status(g, entries, today, today)))),
  };
}
export type Stats = ReturnType<typeof stats>;
// Tydzień i miesiąc liczą się w dniu rozliczenia
export function rate(goals: Goal[], all: Db['entries'], from: string, to: string, today: string) {
  let ok = 0, n = 0;
  for (const g of goals) for (const u of units(g, all[g.id], today)) if (u.at >= from && u.at <= to) {
    if (u.s === 'ok') { ok++; n++; } else if (u.s === 'fail' || u.s === 'none') n++;
  }
  return { ok, n, rate: n ? ok / n : null };
}
export interface Dot { from: string; to: string; s: Status; now: boolean }
// Jedna kropka = jeden dzień, tydzień lub miesiąc. Bez limitu (lub powyżej 100): bieżący miesiąc albo ostatnie 12 okresów.
export function dots(g: Goal, entries: Entries | undefined, today: string): Dot[] {
  const t = total(g), whole = !!t && t <= 100, end = endDate(g), p = per(g);
  const list = whole ? spans(g, base(g), end!, end) : p === 'day' ? spans(g, today.slice(0, 8) + '01', monthEnd(today), null) : units(g, entries, today).slice(-12);
  const known = new Map(units(g, entries, today).map(u => [u.from, u.s]));
  return list.map(u => ({ from: u.from, to: u.to, s: known.get(u.from) ?? 'out', now: u.from <= today && u.to >= today }));
}
export function score(g: Goal, entries: Entries | undefined, today: string): [number, number] {
  const s = stats(g, entries, today); if (s.total) return [s.done, s.total];
  const d = dots(g, entries, today); return [d.filter(x => x.s === 'ok').length, d.length];
}
export const unitAt = (g: Goal, entries: Entries | undefined, day: string, today: string) => units(g, entries, today).find(u => u.from <= day && u.to >= day);
export function doneToday(g: Goal, entries: Entries | undefined, today: string) {
  const u = unitAt(g, entries, today, today); if (!u) return false;
  return u.s === 'ok' || (per(g) !== 'day' && dir(g) === 'max' && u.s !== 'fail' && status(g, entries, today, today) === 'val');
}
// Wczorajszy dzień bez wpisu, o który pytamy przed dzisiejszym
export function owed(g: Goal, entries: Entries | undefined, today: string): string | null {
  const y = add(today, -1);
  return per(g) === 'day' && y >= base(g) && g.skip !== y && !entries?.[y] && status(g, entries, y, today) !== 'out' ? y : null;
}
export const reached = (n: number) => MILESTONES.filter(m => m <= n).pop() ?? 0;
export const monthStart = (d: Date, back: number) => key(new Date(d.getFullYear(), d.getMonth() - back, 1));
