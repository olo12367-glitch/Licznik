import assert from 'node:assert';
import { test } from 'node:test';
import { blank } from '../domain/backup';
import type { Db, Entries, Goal } from '../domain/types';
import { badge, mark, marked, saved, summary, suits, week } from './model';
const T = '2026-12-23'; // środa
const g = (o: Partial<Goal>): Goal => ({ id: 'g', name: 'x', icon: 'leaf', color: '#22c55e', note: '', kind: 'do', track: 'check', view: 'streak', direction: 'max', period: 'day', target: 0, unit: '', step: 1, weekdays: null, sumGoal: 0, start: '2026-12-13', days: 30, end: null, reminder: null, money: 0, restartAt: null, archivedAt: null, celebrated: 0, ...o });
const db = (goals: Goal[], entries: Record<string, Entries> = {}): Db => ({ ...blank(), goals, entries });
test('stan dnia: tak/nie, limit, cel ilościowy, dzień wolny', () => {
  const y = g({ id: 'y' }), l = g({ id: 'l', kind: 'limit', track: 'limit', target: 2 }), q = g({ id: 'q', track: 'target', target: 8 }), off = g({ id: 'o', weekdays: [0] });
  const m = (e: Record<string, Entries>) => [y, l, q].map(x => mark(db([y, l, q], e), x, T));
  assert.deepEqual(m({}), ['none', 'none', 'none']);
  assert.deepEqual(m({ y: { [T]: { s: 'fail' } }, l: { [T]: { v: 3 } }, q: { [T]: { v: 5 } } }), ['fail', 'fail', 'part']);
  assert.deepEqual(m({ y: { [T]: { s: 'ok' } }, l: { [T]: { v: 0 } }, q: { [T]: { v: 8 } } }), ['ok', 'ok', 'ok']);
  assert.equal(mark(db([off]), off, T), 'off');
});
test('suma i następne: wolne i archiwalne się nie liczą, tydzień z wpisem nie pyta drugi raz', () => {
  const w = g({ id: 'w', track: 'target', period: 'week', target: 150 }), d = db([g({ id: 'a' }), g({ id: 'o', weekdays: [0] }), g({ id: 'z', archivedAt: '2026-12-20' }), w, g({ id: 'b' })], { a: { [T]: { s: 'fail' } }, w: { [T]: { v: 30 } } }), s = summary(d, T);
  assert.deepEqual([s.done, s.all, s.ok, s.next?.id], [2, 3, 0, 'b']); assert.equal(marked(d, w, T), true);
});
test('tydzień, oszczędności, odznaka i dopasowanie', () => {
  const a = g({ id: 'a', kind: 'avoid', track: 'streak', money: 20 }), d = db([a], { a: { '2026-12-21': { s: 'fail' }, [T]: { s: 'ok' } } });
  assert.deepEqual(week(d, T).map(x => x && x.ok), [0, 1, 1, null, null, null, null]);
  assert.equal(saved(d, T), 200); assert.deepEqual([badge(d, T)?.at, badge(d, T)?.left], [7, 5]);
  assert.deepEqual([suits('Wykres', a), suits('Postanowienie', a)], [false, true]);
});
