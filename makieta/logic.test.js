const test = require('node:test'), a = require('node:assert'), L = require('./logic.js');
const T = '2026-12-22', g = o => ({ id: 'g', name: 'x', icon: 'leaf', color: '#22c55e', start: '2026-12-13', days: 30, end: null, track: 'check', period: 'day', ...o });
test('licznik biegnie sam, potknięcie zeruje serię, ale nie historię', () => {
  let s = L.stats(g({ track: 'streak' }), { [T]: { s: 'ok' } }, T); a.equal(s.current, 10); a.equal(s.ok, 10);
  s = L.stats(g({ track: 'streak' }), { '2026-12-20': { s: 'fail' } }, T); a.equal(s.current, 1); a.equal(s.longest, 7); a.equal(s.ok, 8);
});
test('odhaczanie: brak wpisu przerywa serię, dzisiejszy brak nie', () => {
  const s = L.stats(g(), { '2026-12-19': { s: 'ok' }, '2026-12-20': { s: 'ok' }, '2026-12-21': { s: 'ok' } }, T); a.equal(s.current, 3); a.equal(s.missed, 6);
});
test('limit i cel ilościowy', () => {
  const l = g({ track: 'limit', target: 60 }), t = g({ track: 'target', target: 30 });
  a.equal(L.status(l, { [T]: { v: 60 } }, T, T), 'ok'); a.equal(L.status(l, { [T]: { v: 61 } }, T, T), 'fail');
  a.equal(L.status(t, { [T]: { v: 10 } }, T, T), 'pending'); a.equal(L.status(t, { '2026-12-21': { v: 10 } }, '2026-12-21', T), 'fail');
});
test('kropki: niepowodzenie niczego nie zeruje, brak wpisu to brak danych', () => {
  const e = { '2026-12-13': { s: 'ok' }, '2026-12-14': { s: 'fail' }, '2026-12-15': { s: 'ok' } }, d = g({ track: 'dots' }), s = L.stats(d, e, T);
  a.equal(s.done, 2); a.equal(s.total, 30); a.equal(s.mile, 2); a.equal(L.status(d, e, '2026-12-16', T), 'none'); a.equal(L.dotDays(d, T).length, 30); a.equal(L.dotDays(g({ track: 'dots', days: null }), T).length, 31);
});
test('limit tygodniowy: suma, przekroczenie, tydzień w toku', () => {
  const w = g({ track: 'custom', direction: 'max', period: 'week', target: 100, start: '2026-12-07', days: null });
  const u = L.units(w, { '2026-12-08': { v: 60 }, '2026-12-10': { v: 40 }, '2026-12-15': { v: 101 }, '2026-12-21': { v: 20 } }, T);
  a.deepEqual(u.map(x => x.s), ['ok', 'fail', 'pending']); a.deepEqual(u.map(x => x.sum), [100, 101, 20]);
});
test('cel miesięczny: niepełny pierwszy miesiąc nie jest porażką', () => {
  const m = g({ track: 'target', period: 'month', target: 600, start: '2026-10-20', days: null });
  a.deepEqual(L.units(m, { '2026-10-21': { v: 5 }, '2026-11-02': { v: 10 }, '2026-12-01': { v: 600 } }, T).map(x => x.s), ['out', 'fail', 'ok']);
});
test('czas i migracja aplikacji telefonu', () => {
  a.equal(L.time(80), '1 h 20 min'); a.equal(L.time(45), '45 min'); a.equal(L.time(1200), '20 h');
  const db = L.migrate({ goals: [{ id: 'p', track: 'phone', apps: [{ id: 'a', inTotal: true }, { id: 'b', inTotal: true }, { id: 'c', inTotal: false }] }], entries: { p: { [T]: { apps: { a: 10, b: 5, c: 90 } } } } }); a.equal(db.entries.p[T].v, 15);
});
test('restart: nowa seria i postęp, stara historia zostaje', () => {
  const s = L.stats(g({ track: 'streak', restartAt: '2026-12-20' }), {}, T); a.equal(s.current, 2); a.equal(s.done, 2); a.equal(s.ok, 9); a.equal(s.longest, 7);
});
test('koniec celu i oszczędności', () => {
  const s = L.stats(g({ track: 'streak', days: 7, money: 20 }), {}, T); a.equal(s.ok, 7); a.equal(s.finished, true); a.equal(s.saved, 140);
});
test('zmiana czasu nie gubi dnia', () => { a.equal(L.add('2026-10-25', 1), '2026-10-26'); a.equal(L.diff('2026-03-28', '2026-03-30'), 2); });
test('kopia zapasowa: pełny obieg i odrzucenie śmieci', () => {
  const blank = { settings: { units: ['min'] } }, db = { version: 1, goals: [g()], entries: { g: { [T]: { s: 'ok' } } }, settings: { units: ['l'] } };
  a.deepEqual(L.restore(JSON.stringify(db), blank), db); a.throws(() => L.restore('{}', blank)); a.throws(() => L.restore('x', blank));
});
