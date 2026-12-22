// Czysta logika domenowa (bez UI) - do przeniesienia 1:1 do src/domain/*.ts
(function (root) {
  const MILESTONES = [7, 14, 30, 60, 90];
  const pad = n => String(n).padStart(2, '0');
  const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const add = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
  const diff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
  const min = (...a) => a.filter(Boolean).sort()[0];
  const isQty = g => ['limit', 'target', 'custom', 'phone'].includes(g.track);
  const dir = g => g.track === 'target' ? 'min' : g.track === 'custom' ? g.direction : 'max';
  const base = g => g.restartAt || g.start;
  const endDate = g => g.days ? add(base(g), g.days - 1) : g.end || null;
  const total = g => g.days || (g.end ? Math.max(1, diff(base(g), g.end) + 1) : null);
  const lastDay = (g, today) => min(today, endDate(g), g.archivedAt);

  // Wartość dnia: dla telefonu suma aplikacji wliczanych do łącznego limitu
  function value(g, e) {
    if (!e) return null;
    if (g.track === 'phone' && e.apps) {
      const ids = g.apps.filter(a => e.apps[a.id] != null);
      if (ids.length) return ids.filter(a => a.inTotal).reduce((s, a) => s + e.apps[a.id], 0);
    }
    return e.v ?? null;
  }
  // 'ok' | 'fail' | 'none' (brak danych) | 'pending' (dziś, jeszcze trwa) | 'out' (poza celem)
  function status(g, entries, day, today) {
    if (day < g.start || day > lastDay(g, today)) return 'out';
    const e = entries?.[day];
    if (e?.s) return e.s;
    if (isQty(g)) {
      const v = value(g, e);
      if (v == null) return day === today ? 'pending' : 'none';
      if (dir(g) === 'min') return v >= g.target ? 'ok' : day === today ? 'pending' : 'fail';
      const appOver = g.track === 'phone' && g.apps.some(a => a.limit != null && (e.apps?.[a.id] ?? 0) > a.limit);
      return v > g.target || appOver ? 'fail' : 'ok';
    }
    if (day === today) return 'pending';
    return g.track === 'streak' ? 'ok' : 'none'; // licznik "bez..." biegnie sam do potknięcia
  }
  function stats(g, entries, today) {
    let run = 0, longest = 0, ok = 0, fail = 0, missed = 0, done = 0;
    const last = lastDay(g, today);
    for (let d = g.start; d <= last; d = add(d, 1)) {
      if (d === g.restartAt) run = 0;
      const s = status(g, entries, d, today);
      if (s === 'ok') { ok++; run++; if (d >= base(g)) done++; longest = Math.max(longest, run); }
      else if (s === 'fail') { fail++; run = 0; }
      else if (s === 'none') { missed++; run = 0; }
    }
    const n = ok + fail + missed, t = total(g);
    return {
      current: run, longest, ok, fail, missed, done, total: t,
      progress: t ? Math.min(1, done / t) : null,
      rate: n ? ok / n : null,
      saved: g.money ? ok * g.money : 0,
      next: MILESTONES.find(m => m > run) || null,
      finished: !!endDate(g) && (today > endDate(g) || (today === endDate(g) && status(g, entries, today, today) !== 'pending')),
    };
  }
  // Skuteczność w przedziale dla listy celów
  function rate(goals, all, from, to, today) {
    let ok = 0, n = 0;
    for (const g of goals) for (let d = from < g.start ? g.start : from; d <= min(to, today); d = add(d, 1)) {
      const s = status(g, all[g.id], d, today);
      if (s === 'ok') { ok++; n++; } else if (s === 'fail' || s === 'none') n++;
    }
    return { ok, n, rate: n ? ok / n : null };
  }
  const reached = n => MILESTONES.filter(m => m <= n).pop() || 0;

  function csv(db) {
    const q = v => `"${String(v ?? '').replace(/^([=+@-])/, "'$1").replace(/"/g, '""')}"`;
    const rows = [['cel', 'data', 'status', 'wartosc', 'jednostka', 'cel_dzienny']];
    for (const g of db.goals) for (const [d, e] of Object.entries(db.entries[g.id] || {}).sort())
      rows.push([g.name, d, status(g, db.entries[g.id], d, key(new Date())), value(g, e), g.unit, isQty(g) ? g.target : '']);
    return rows.map(r => r.map(q).join(';')).join('\r\n');
  }
  // Weryfikacja kopii zapasowej - rzuca błąd zamiast wczytać uszkodzone dane
  function restore(text, blank) {
    let x; try { x = JSON.parse(text); } catch { throw Error('To nie jest poprawny plik JSON.'); }
    if (x?.version !== 1 || !Array.isArray(x.goals) || typeof x.entries !== 'object' || !x.entries) throw Error('To nie jest kopia tej aplikacji.');
    const day = /^\d{4}-\d\d-\d\d$/, num = v => typeof v === 'number' && isFinite(v) && v >= 0;
    const good = g => g && typeof g.name === 'string' && /^\w+$/.test(g.id) && /^[a-z0-9-]+$/.test(g.icon) && /^#[0-9a-f]{6}$/i.test(g.color)
      && day.test(g.start) && [g.end, g.restartAt, g.archivedAt].every(d => d == null || day.test(d))
      && ['streak', 'check', 'limit', 'target', 'custom', 'phone'].includes(g.track) && (!isQty(g) || num(g.target))
      && (g.days == null || (Number.isInteger(g.days) && g.days > 0)) && Array.isArray(g.apps) && g.apps.every(a => /^\w+$/.test(a.id));
    if (!x.goals.every(good)) throw Error('Kopia zawiera uszkodzone cele.');
    const entries = {};
    for (const g of x.goals) {
      entries[g.id] = {};
      for (const [d, e] of Object.entries(x.entries[g.id] || {})) {
        if (!day.test(d) || !e || (e.v != null && !num(e.v)) || (e.s && !['ok', 'fail'].includes(e.s))
          || Object.values(e.apps || {}).some(v => !num(v))) throw Error('Kopia zawiera uszkodzone wpisy.');
        entries[g.id][d] = e;
      }
    }
    const s = { ...blank.settings, ...x.settings };
    if (!Array.isArray(s.units) || !s.units.every(u => typeof u === 'string')) s.units = blank.settings.units;
    return { version: 1, goals: x.goals, entries, settings: s };
  }
  const L = { MILESTONES, key, parse, add, diff, isQty, dir, base, endDate, total, lastDay, value, status, stats, rate, reached, csv, restore };
  if (typeof module !== 'undefined') module.exports = L; else root.L = L;
})(this);
