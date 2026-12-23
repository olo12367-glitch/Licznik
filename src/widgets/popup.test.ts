import assert from 'node:assert';
import { test } from 'node:test';
import { blank } from '../domain/backup';
import type { Db, Entries, Goal } from '../domain/types';
import { popup } from './popup';
const T = '2026-12-23', Y = '2026-12-22', N = '2026-12-24'; // środa
const g = (o: Partial<Goal>): Goal => ({ id: 'g', name: 'x', icon: 'leaf', color: '#22c55e', note: '', kind: 'do', track: 'check', view: 'streak', direction: 'max', period: 'day', target: 0, unit: '', step: 1, weekdays: null, sumGoal: 0, start: '2026-12-13', days: 30, end: null, reminder: null, money: 0, restartAt: null, archivedAt: null, celebrated: 0, ...o });
const db = (goals: Goal[], entries: Record<string, Entries> = {}): Db => ({ ...blank(), goals, entries });
test('okienko: wczoraj pyta tylko, gdy brakuje wpisu, a jutro jest gotowe z góry', () => {
  const a = g({}), full: Entries = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`2026-12-${13 + i}`, { s: 'ok' as const }]));
  const { [Y]: _, ...gap } = full, miss = popup(db([a], { g: gap }), T).g, has = popup(db([a], { g: full }), T).g;
  assert.equal((miss.days[T] as any).late?.d, Y); assert.equal((has.days[T] as any).late, undefined); assert.equal((has.days[N] as any).late?.d, T);
  assert.equal((has.days[T] as any).t[''].ok.length, 2);
});
test('okienko: suma okresu bez dzisiejszego wpisu, dzień wolny i przyciski czasu', () => {
  const w = g({ id: 'w', track: 'target', period: 'week', target: 150, unit: 'min', step: 5 }), off = g({ id: 'o', weekdays: [0] }), p = popup(db([w, off], { w: { '2026-12-21': { v: 40 }, [T]: { v: 25 } } }), T);
  assert.equal((p.w.days[T] as any).rest, 40); assert.equal((p.w.days[T] as any).v, 25); assert.equal((p.w.days[N] as any).rest, 65);
  assert.deepEqual(p.w.chips.map(c => c[1]), [15, 30, 60, 120]); assert.equal((p.o.days[T] as any).off, true);
});
