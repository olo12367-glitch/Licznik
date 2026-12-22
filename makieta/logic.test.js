const test = require('node:test'), a = require('node:assert'), L = require('./logic.js');
const T = '2026-12-22', g = o => ({ id: 'g', name: 'x', icon: 'leaf', color: '#22c55e', start: '2026-12-13', days: 30, end: null, track: 'check', apps: [], ...o });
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
test('telefon: limit łączny i osobne limity', () => {
  const p = g({ track: 'phone', target: 60, apps: [{ id: 'a', limit: 20, inTotal: true }, { id: 'b', limit: null, inTotal: false }] });
  a.equal(L.value(p, { apps: { a: 10, b: 90 } }), 10); a.equal(L.status(p, { [T]: { apps: { a: 10, b: 90 } } }, T, T), 'ok');
  a.equal(L.status(p, { [T]: { apps: { a: 25 } } }, T, T), 'fail');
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
