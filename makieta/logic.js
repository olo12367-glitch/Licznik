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
  const per = g => isQty(g) && g.period || 'day';
  // Okresy rozliczeniowe: dzień, tydzień kalendarzowy (pn-nd) albo miesiąc
  function spans(g, from, last, end) {
    const r = [];
    for (let d = from; d <= last;) {
      let to = d, full = true;
      if (per(g) !== 'day') {
        const x = parse(d), dow = (x.getDay() + 6) % 7, week = per(g) === 'week';
        const stop = week ? add(d, 6 - dow) : key(new Date(x.getFullYear(), x.getMonth() + 1, 0));
        to = min(stop, end, g.restartAt > d && add(g.restartAt, -1));
        full = to === stop && (week ? dow === 0 : x.getDate() === 1);
      }
      r.push({ from: d, to, full }); d = add(to, 1);
    }
    return r;
  }
  function total(g) {
    const e = endDate(g); if (!e) return null;
    if (per(g) === 'day') return Math.max(1, diff(base(g), e) + 1);
    return Math.max(1, spans(g, base(g), e, e).filter(x => x.full || dir(g) === 'max').length);
  }
  const lastDay = (g, today) => min(today, endDate(g), g.archivedAt);

  const value = (g, e) => e?.v ?? null;
  // 'ok' | 'fail' | 'none' (brak danych) | 'pending' (dziś, jeszcze trwa) | 'val' (wpis w tygodniu/miesiącu) | 'out' (poza celem)
  function status(g, entries, day, today) {
    if (day < g.start || day > lastDay(g, today)) return 'out';
    const e = entries?.[day];
    if (per(g) !== 'day') return value(g, e) != null ? 'val' : day === today ? 'pending' : 'none';
    if (e?.s) return e.s;
    if (isQty(g)) {
      const v = value(g, e);
      if (v == null) return day === today ? 'pending' : 'none';
      if (dir(g) === 'min') return v >= g.target ? 'ok' : day === today ? 'pending' : 'fail';
      return v > g.target ? 'fail' : 'ok';
    }
    if (day === today) return 'pending';
    return g.track === 'streak' ? 'ok' : 'none'; // licznik "bez..." biegnie sam do potknięcia
  }
  // Wynik każdego okresu; 'out' = niepełny okres celu ilościowego, którego nie oceniamy
  function units(g, entries, today) {
    const last = lastDay(g, today);
    if (per(g) === 'day') return spans(g, g.start, last).map(u => ({ ...u, at: u.to, sum: value(g, entries?.[u.from]) ?? 0, s: status(g, entries, u.from, today) }));
    return spans(g, g.start, last, min(endDate(g), g.archivedAt)).map(u => {
      let sum = 0, has = false; const at = min(u.to, today), over = today > u.to;
      for (let d = u.from; d <= at; d = add(d, 1)) { const v = value(g, entries?.[d]); if (v != null) { sum += v; has = true; } }
      const s = dir(g) === 'max' ? (sum > g.target ? 'fail' : !over ? 'pending' : has ? 'ok' : 'none')
        : sum >= g.target ? 'ok' : !over ? 'pending' : !u.full ? 'out' : has ? 'fail' : 'none';
      return { ...u, at, sum, s };
    });
  }
  function stats(g, entries, today) {
    let run = 0, runDays = 0, longest = 0, longestDays = 0, ok = 0, fail = 0, missed = 0, done = 0;
    for (const u of units(g, entries, today)) {
      if (u.from === g.restartAt) run = runDays = 0;
      if (u.s === 'ok') {
        ok++; run++; runDays += diff(u.from, u.at) + 1; if (u.from >= base(g)) done++;
        longest = Math.max(longest, run); longestDays = Math.max(longestDays, runDays);
      } else if (u.s === 'fail') { fail++; run = runDays = 0; } else if (u.s === 'none') { missed++; run = runDays = 0; }
    }
    const n = ok + fail + missed, t = total(g), end = endDate(g), dots = g.track === 'dots';
    const mile = dots ? done : runDays; // kropki nie zerują się, więc liczą wszystkie udane dni
    return {
      current: run, longest, ok, fail, missed, done, total: t, mile, bestMile: dots ? ok : longestDays,
      progress: t ? Math.min(1, done / t) : null, rate: n ? ok / n : null, saved: g.money ? ok * g.money : 0,
      next: MILESTONES.find(m => m > mile) || null,
      finished: !!end && (today > end || (today === end && ['ok', 'fail'].includes(status(g, entries, today, today)))),
    };
  }
  // Skuteczność w przedziale; tydzień i miesiąc liczą się w dniu rozliczenia
  function rate(goals, all, from, to, today) {
    let ok = 0, n = 0;
    for (const g of goals) for (const u of units(g, all[g.id], today)) if (u.at >= from && u.at <= to) {
      if (u.s === 'ok') { ok++; n++; } else if (u.s === 'fail' || u.s === 'none') n++;
    }
    return { ok, n, rate: n ? ok / n : null };
  }
  // Dni pokazywane jako kropki: cały cel, a bez limitu lub powyżej 100 dni bieżący miesiąc
  function dotDays(g, today) {
    const t = total(g), whole = t && t <= 100, a = whole ? base(g) : today.slice(0, 8) + '01', x = parse(a);
    return Array.from({ length: whole ? t : new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate() }, (_, i) => add(a, i));
  }
  // Minuty czytelnie: 80 -> 1 h 20 min
  const time = v => { const m = Math.round(v), h = Math.floor(m / 60); return h ? `${h} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`; };
  // Dane z makiety 0.1: czas aplikacji scalany w jedną wartość dnia
  function migrate(db) {
    for (const g of db.goals) {
      if (g.track === 'phone') for (const e of Object.values(db.entries[g.id] || {})) if (e.apps) {
        const on = (g.apps || []).filter(a => a.inTotal && e.apps[a.id] != null); if (on.length) e.v = on.reduce((s, a) => s + e.apps[a.id], 0); delete e.apps;
      }
      delete g.apps; g.period ||= 'day';
    }
    return db;
  }
  const reached = n => MILESTONES.filter(m => m <= n).pop() || 0;

  function csv(db) {
    const q = v => `"${String(v ?? '').replace(/^([=+@-])/, "'$1").replace(/"/g, '""')}"`;
    const rows = [['cel', 'data', 'status', 'wartosc', 'jednostka', 'cel', 'okres']];
    for (const g of db.goals) for (const [d, e] of Object.entries(db.entries[g.id] || {}).sort())
      rows.push([g.name, d, status(g, db.entries[g.id], d, key(new Date())), value(g, e), g.unit, isQty(g) ? g.target : '', per(g)]);
    return rows.map(r => r.map(q).join(';')).join('\r\n');
  }
  // Weryfikacja kopii zapasowej - rzuca błąd zamiast wczytać uszkodzone dane
  function restore(text, blank) {
    let x; try { x = JSON.parse(text); } catch { throw Error('To nie jest poprawny plik JSON.'); }
    if (x?.version !== 1 || !Array.isArray(x.goals) || typeof x.entries !== 'object' || !x.entries) throw Error('To nie jest kopia tej aplikacji.');
    const day = /^\d{4}-\d\d-\d\d$/, num = v => typeof v === 'number' && isFinite(v) && v >= 0;
    const good = g => g && typeof g.name === 'string' && /^\w+$/.test(g.id) && /^[a-z0-9-]+$/.test(g.icon) && /^#[0-9a-f]{6}$/i.test(g.color)
      && day.test(g.start) && [g.end, g.restartAt, g.archivedAt].every(d => d == null || day.test(d))
      && ['streak', 'dots', 'check', 'limit', 'target', 'custom', 'phone'].includes(g.track) && (!isQty(g) || num(g.target))
      && (g.days == null || (Number.isInteger(g.days) && g.days > 0)) && [undefined, 'day', 'week', 'month'].includes(g.period) && (g.apps == null || Array.isArray(g.apps));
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
    return migrate({ version: 1, goals: x.goals, entries, settings: s });
  }
  const L = { MILESTONES, key, parse, add, diff, isQty, dir, base, endDate, total, lastDay, per, units, dotDays, time, migrate, value, status, stats, rate, reached, csv, restore };
  if (typeof module !== 'undefined') module.exports = L; else root.L = L;
})(this);
