import assert from 'node:assert';
import { test } from 'node:test';
import { blank, csv, restore } from './backup';
import { n, time } from './format';
import { dots, owed, score, stats, status, units } from './goals';
import { react } from './praise';
import type { Db, Goal } from './types';
const T = '2026-12-22', ok = { s: 'ok' as const }, no = { s: 'fail' as const };
const g = (o: Partial<Goal> = {}): Goal => ({ id: 'g', name: 'x', icon: 'leaf', color: '#22c55e', note: '', kind: 'do', track: 'check', view: 'streak', direction: 'max', period: 'day', target: 0, unit: '', step: 1, weekdays: null, sumGoal: 0, start: '2026-12-13', days: 30, end: null, reminder: null, money: 0, restartAt: null, archivedAt: null, celebrated: 0, ...o });
test('seria „nie robię” biegnie sama, potknięcie zeruje serię, nie historię', () => {
  const s = stats(g({ track: 'streak' }), { '2026-12-20': no, [T]: ok }, T); assert.deepEqual([s.current, s.longest, s.ok], [2, 7, 9]);
});
test('kropki tak/nie: nic się nie zeruje, brak wpisu jest szary', () => {
  const x = g({ track: 'streak', view: 'dots' }), e = { '2026-12-13': ok, '2026-12-14': no, '2026-12-15': ok };
  assert.deepEqual(score(x, e, T), [2, 30]); assert.equal(status(x, e, '2026-12-16', T), 'none'); assert.deepEqual(dots(x, e, T).slice(0, 4).map(d => d.s), ['ok', 'fail', 'ok', 'none']);
});
test('2 kawy dziennie w kropkach', () => {
  const x = g({ track: 'limit', view: 'dots', target: 2 }), e = { '2026-12-20': { v: 3 }, '2026-12-21': { v: 2 }, [T]: { v: 1 } };
  assert.deepEqual(dots(x, e, T).slice(7, 11).map(d => d.s), ['fail', 'ok', 'ok', 'out']); assert.equal(stats(x, e, T).done, 2);
});
test('własny typ: kropka na tydzień i tydzień w toku', () => {
  const x = g({ track: 'custom', view: 'dots', period: 'week', target: 100, start: '2026-12-07', days: null }), e = { '2026-12-08': { v: 100 }, '2026-12-15': { v: 101 }, '2026-12-21': { v: 20 } };
  assert.deepEqual(dots(x, e, T).map(d => d.s), ['ok', 'fail', 'pending']); assert.deepEqual(units(x, e, T).map(u => u.sum), [100, 101, 20]);
});
test('własny typ: wybrane dni tygodnia nie przerywają serii', () => {
  const x = g({ track: 'custom', direction: 'min', target: 1, weekdays: [0, 2], start: '2026-12-14', days: 14 }), e = { '2026-12-14': { v: 1 }, '2026-12-16': { v: 1 }, '2026-12-21': { v: 2 } }, s = stats(x, e, T);
  assert.deepEqual([s.current, s.total, s.missed, s.sum], [3, 4, 0, 4]); assert.equal(status(x, e, '2026-12-15', T), 'out');
});
test('niepełny pierwszy miesiąc nie jest porażką', () => {
  const x = g({ track: 'target', period: 'month', target: 600, start: '2026-10-20', days: null });
  assert.deepEqual(units(x, { '2026-10-21': { v: 5 }, '2026-11-02': { v: 10 }, '2026-12-01': { v: 600 } }, T).map(u => u.s), ['out', 'fail', 'ok']);
});
test('restart i koniec celu', () => {
  const s = stats(g({ track: 'streak', restartAt: '2026-12-20' }), {}, T); assert.deepEqual([s.current, s.done, s.ok], [2, 2, 9]);
  const f = stats(g({ track: 'streak', days: 7, money: 20 }), {}, T); assert.deepEqual([f.finished, f.saved], [true, 140]);
});
test('gratulacje za 7 dni i wsparcie po potknięciu', () => {
  const x = g({ track: 'streak', start: '2026-12-16' }), a: Db = { ...blank(), goals: [x], entries: { g: {} } };
  assert.match(react(a, { ...a, entries: { g: { [T]: ok } } }, 'g', T, ok, T).win!.title, /^7 dni/);
  const r = react(a, { ...a, entries: { g: { [T]: no } } }, 'g', T, no, T); assert.equal(r.win, null); assert.equal(r.praise!.kind, 'fail');
});
test('kopia: pełny obieg, import z makiety, odrzucenie śmieci', () => {
  const db: Db = { ...blank(), goals: [g({ track: 'custom', target: 3, weekdays: [1], sumGoal: 50 })], entries: { g: { [T]: { v: 2 } } } };
  assert.deepEqual(restore(JSON.stringify(db)), db); assert.match(csv(db), /"x";"2026-12-22"/);
  const m = restore(JSON.stringify({ version: 1, settings: {}, goals: [{ id: 'a', name: 'S', color: '#22c55e', kind: 'avoid', track: 'dots', start: T, days: 30 }], entries: {} })); assert.deepEqual([m.goals[0].track, m.goals[0].view], ['streak', 'dots']);
  for (const bad of ['x', '{}', '{"version":2,"goals":[{}],"entries":{}}']) assert.throws(() => restore(bad));
});
test('limit i cel ilościowy z wersji 1.0.0 wracają do paska, historia zostaje', () => {
  const db: Db = { ...blank(), goals: [g({ id: 'a', track: 'limit', view: 'dots', target: 2 }), g({ id: 'b', kind: 'limit', track: 'check', view: 'dots' })], entries: { a: { [T]: { v: 1 } }, b: {} } }, x = restore(JSON.stringify(db));
  assert.deepEqual(x.goals.map(y => y.view), ['streak', 'dots']); assert.deepEqual(x.entries, db.entries);
});
test('najpierw wczoraj: tylko brakujący dzień, w którym cel obowiązywał', () => {
  const Y = '2026-12-21';
  assert.equal(owed(g(), {}, T), Y); assert.equal(owed(g({ track: 'streak' }), {}, T), Y);
  for (const [x, e] of [[g(), { [Y]: no }], [g({ skip: Y }), {}], [g({ start: T }), {}], [g({ restartAt: T }), {}], [g({ weekdays: [1] }), {}], [g({ track: 'custom', period: 'week' }), {}]] as const) assert.equal(owed(x, e, T), null);
  assert.equal(owed(g({ skip: '2026-12-20' }), {}, T), Y);
});
test('formaty', () => { assert.equal(time(80), '1 h 20 min'); assert.equal(n(12500.5), '12 500,5'); assert.equal(n(1.25), '1,25'); });
