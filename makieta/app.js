{
const KEY = '30dni.v1', $ = (s, r = document) => r.querySelector(s), app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const today = () => L.key(new Date()), uid = () => 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const clone = x => JSON.parse(JSON.stringify(x));
const ICONS = 'smoking-off dumbbell book-open-variant water heart cellphone walk run bike meditation sleep food-apple candy-off glass-mug-off leaf piggy-bank music brush broom account-heart pill school'.split(' ');
const COLORS = { zielony: '#22c55e', niebieski: '#3b9cff', fioletowy: '#a36bff', pomarańczowy: '#ff9f1c', czerwony: '#f0523d', różowy: '#f472b6' };
const KINDS = { avoid: ['cancel', 'Nie robię czegoś', 'Unikam'], do: ['check-bold', 'Robię coś', 'Wykonuję'], limit: ['speedometer', 'Pilnuję limitu', 'Ograniczam'] };
const TRACKS = {
  streak: ['calendar-clock', 'Licznik dni', 'Biegnie sam, aż zgłosisz potknięcie'], check: ['calendar-check', 'Codzienne odhaczanie', 'Np. czytanie, trening'],
  limit: ['gauge', 'Limit dzienny', 'Np. maks. 2 kawy'], target: ['target', 'Cel ilościowy', 'Np. 30 minut spaceru'],
  phone: ['cellphone', 'Czas telefonu', 'Limit łączny i dla aplikacji'], custom: ['tune', 'Własny typ', 'Twoja jednostka i zasada'] };
const BY_KIND = { avoid: ['streak', 'check', 'custom'], do: ['check', 'target', 'custom'], limit: ['limit', 'phone', 'custom'] };
const BLANK = { version: 1, goals: [], entries: {}, settings: { theme: 'dark', dateFormat: 'dmy', currency: 'zł', reminders: true, units: ['min', 'szt.', 'l', 'km', 'godz.', 'strony'] } };

function seed() {
  const db = clone(BLANK), t = today(), ago = n => L.add(t, -n);
  const mk = (id, o) => { db.goals.push({ id, note: '', end: null, days: 30, reminder: null, apps: [], money: 0, unit: '', target: 0, step: 1, restartAt: null, archivedAt: null, celebrated: 0, ...o }); db.entries[id] = {}; return db.entries[id]; };
  mk('s1', { name: 'Bez papierosów', icon: 'smoking-off', color: '#f0523d', kind: 'avoid', track: 'streak', start: ago(18), money: 18, celebrated: 7, note: 'Dla zdrowia i lepszej kondycji.' })[ago(12)] = { s: 'fail' };
  const p = mk('s2', { name: 'Media społecznościowe', icon: 'cellphone', color: '#3b9cff', kind: 'limit', track: 'phone', unit: 'min', target: 60, step: 5, start: ago(13), celebrated: 7, apps: [{ id: 'a1', name: 'Instagram', limit: 40, inTotal: true }, { id: 'a2', name: 'Facebook', limit: null, inTotal: true }] });
  [30, 28, 35, 45, 22, 38, 30, 20, 33, 26, 31, 18, 27, 25].forEach((v, i) => p[ago(13 - i)] = { apps: { a1: v, a2: 17 } });
  const c = mk('s3', { name: 'Ćwiczenia', icon: 'dumbbell', color: '#a36bff', kind: 'do', track: 'check', start: ago(9), reminder: '18:00' });
  [9, 8, 7, 5, 4, 3, 2, 1].forEach(n => c[ago(n)] = { s: 'ok' });
  const w = mk('s4', { name: 'Spacer', icon: 'walk', color: '#ff9f1c', kind: 'do', track: 'target', unit: 'min', target: 30, step: 5, days: 60, start: ago(6) });
  [35, 40, 20, 30, 45, 32, 15].forEach((v, i) => w[ago(6 - i)] = { v });
  db.sample = true; return db;
}
let db, storageOk = true;
try { const s = localStorage.getItem(KEY); db = s ? JSON.parse(s) : seed(); } catch { db = seed(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); storageOk = true; } catch { storageOk = false; } };

let stack = [{ s: 'home' }], draft = null, sheet = null, win = null, toast = null, toastT, order = false, ui = { period: 'week', month: today().slice(0, 7), goal: null, hist: 'week' };
const cur = () => stack[stack.length - 1], goal = id => db.goals.find(g => g.id === id), ent = g => db.entries[g.id] || {};
const active = () => db.goals.filter(g => !g.archivedAt), st = g => L.stats(g, ent(g), today()), stat = (g, d) => L.status(g, ent(g), d, today());
const MON = 'stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia'.split(' ');
const MONN = 'Styczeń Luty Marzec Kwiecień Maj Czerwiec Lipiec Sierpień Wrzesień Październik Listopad Grudzień'.split(' ');
const WD = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'];
const fd = k => { const [y, m, d] = k.split('-'); return { dmy: `${d}.${m}.${y}`, iso: k, long: `${+d} ${MON[m - 1]} ${y}` }[db.settings.dateFormat]; };
const n = v => Number(v).toLocaleString('pl-PL', { maximumFractionDigits: 2 }), pc = v => v == null ? '–' : Math.round(v * 100) + '%';
const days = x => `${x} ${x === 1 ? 'dzień' : 'dni'}`, money = v => `${n(v)} ${esc(db.settings.currency)}`;
const num = s => { const v = parseFloat(String(s).replace(',', '.')); return isFinite(v) && v >= 0 ? v : null; };
const I = (i, c = '') => `<span class="mdi mdi-${i} ${c}" aria-hidden="true"></span>`;
const B = (a, html, cls = 'btn', x = '') => `<button type="button" class="${cls}" data-a="${a}" ${x}>${html}</button>`;
const bar = (v, over) => `<div class="bar ${over ? 'over' : ''}"><i style="width:${Math.max(0, Math.min(100, v * 100))}%"></i></div>`;
const ic = g => `<span class="ic" style="--c:${g.color}">${I(g.icon)}</span>`;
const head = (t, i, extra = '') => `<div class="top">${i ? I(i) : B('back', I('arrow-left'), 'ib', 'aria-label="Wstecz"')}<h1>${t}</h1>${extra}</div>`;
const sw = (a, on, label, x = '') => B(a, '', 'sw ' + (on ? 'y' : ''), `role="switch" aria-checked="${!!on}" aria-label="${esc(label)}" ${x}`);
const seg = (a, opts, v) => `<div class="chips eq" style="margin-bottom:14px">${opts.map(([k, l]) => B(a, l, 'chip ' + (k === v ? 'on' : ''), `data-v="${k}" aria-pressed="${k === v}"`)).join('')}</div>`;
const empty = t => `<div class="card" style="text-align:center;padding:32px 16px">${I('leaf', 'g')}<p style="margin:10px 0">${t}</p>${B('new', 'Dodaj cel')}</div>`;

const V = {
  home() {
    const gs = active(), done = gs.filter(g => stat(g, today()) === 'ok').length;
    return `<div class="top">${I('leaf')}<div style="flex:1"><h1>Dla siebie</h1><small>Małe kroki. Duża zmiana.</small></div>${gs.length > 1 ? B('order', I(order ? 'check' : 'swap-vertical'), 'ib', `aria-label="${order ? 'Zakończ zmianę kolejności' : 'Zmień kolejność'}"`) : ''}</div>
    ${gs.length ? `<div style="margin-bottom:16px"><div class="row sp"><b>Dzisiaj</b><b class="g">${done} / ${gs.length}</b></div>${bar(done / gs.length)}</div>` : empty('Nie masz jeszcze żadnego celu.')}
    ${gs.map((g, i) => {
      const s = st(g), t = stat(g, today()), q = L.isQty(g), v = L.value(g, ent(g)[today()]) ?? 0, id = `data-id="${g.id}"`;
      return `<div class="card goal">${ic(g)}<button type="button" class="body" data-a="open" ${id}><b>${esc(g.name)}</b>
        <div class="big ${q && t === 'fail' ? 'r' : ''}">${q ? `${n(v)} / ${n(g.target)} ${esc(g.unit)}` : days(s.current)}</div>
        ${q ? bar(g.target ? v / g.target : v ? 1 : 0, t === 'fail') + `<small>Seria: ${days(s.current)}</small><br>` : ''}
        ${s.total ? (q ? '' : bar(s.progress)) + `<small>Całość: ${s.done} / ${s.total} dni</small>` : `<small>Bez limitu · udane: ${s.ok}</small>`}
        ${s.finished ? '<br><small class="g">Cel zakończony, możesz go zarchiwizować</small>' : ''}</button>
        ${order ? `<div>${B('up', I('arrow-up'), 'ib', id + (i ? '' : ' disabled') + ' aria-label="W górę"')}${B('down', I('arrow-down'), 'ib', id + (i < gs.length - 1 ? '' : ' disabled') + ' aria-label="W dół"')}</div>`
          : t === 'out' ? '' : B('tick', I(t === 'ok' ? 'check-bold' : t === 'fail' ? 'close-thick' : q ? 'plus' : 'check'), 'tick ' + t, id + ` aria-label="Dzisiaj: ${esc(g.name)}"`)}</div>`;
    }).join('')}<div style="height:64px"></div>`;
  },
  form() {
    const d = draft, q = L.isQty(d), title = d.id ? 'Edytuj cel' : 'Nowy cel', err = d.err ? `<p class="err" role="alert">${d.err}</p>` : '';
    const inp = (k, l, x = '') => `<label for="f-${k}">${l}</label><input class="f" id="f-${k}" data-f="${k}" value="${esc(d[k])}" ${x}>`;
    if (d.step1) return head(title) + inp('name', 'Nazwa celu', 'placeholder="Np. Bez słodyczy" maxlength="60"') + `
      <label>Rodzaj celu</label><div class="chips eq">${Object.entries(KINDS).map(([k, [i, a, b]]) => B('kind', `${I(i)}<br><b>${a}</b><br><small>${b}</small>`, 'chip ' + (d.kind === k ? 'on' : ''), `data-v="${k}" aria-pressed="${d.kind === k}" style="flex:1 1 28%;padding:12px 4px"`)).join('')}</div>
      <label>Sposób monitorowania</label>${BY_KIND[d.kind].map(k => B('track', `${I(TRACKS[k][0])}<span><b>${TRACKS[k][1]}</b><small>${TRACKS[k][2]}</small></span>${I(d.track === k ? 'radiobox-marked' : 'radiobox-blank', 'g')}`, 'pick ' + (d.track === k ? 'on' : ''), `data-v="${k}" aria-pressed="${d.track === k}"`)).join('')}
      ${q ? `${d.track === 'custom' ? `<label>Zasada</label>${seg('dir', [['min', 'Co najmniej'], ['max', 'Nie więcej niż']], d.direction)}` : ''}
        ${inp('target', d.track === 'phone' ? 'Łączny limit (min)' : L.dir(d) === 'min' ? 'Cel na dzień' : 'Limit na dzień', 'inputmode="decimal"')}
        ${d.track === 'phone' ? '' : inp('unit', 'Jednostka', 'maxlength="12"') + `<div class="chips" style="margin-top:8px">${db.settings.units.map(u => B('unit', esc(u), 'chip ' + (d.unit === u ? 'on' : ''), `data-v="${esc(u)}"`)).join('')}</div>`}` : ''}
      ${d.track === 'phone' ? `<label>Aplikacje</label>${d.apps.map((a, i) => `<div class="card"><div class="row"><input class="f" id="ap-n${i}" data-ap="name" data-i="${i}" value="${esc(a.name)}" placeholder="Nazwa aplikacji" aria-label="Nazwa aplikacji">${B('apdel', I('close'), 'ib', `data-i="${i}" aria-label="Usuń aplikację"`)}</div>
        <div class="row" style="margin-top:8px"><small class="x">Własny limit (min)</small><input class="f" style="width:110px" id="ap-l${i}" data-ap="limit" data-i="${i}" value="${esc(a.limit)}" inputmode="decimal" placeholder="brak" aria-label="Własny limit aplikacji"></div>
        <div class="row" style="margin-top:8px"><small class="x">Wliczaj do łącznego limitu</small>${sw('apinc', a.inTotal, 'Wliczaj do łącznego limitu', `data-i="${i}"`)}</div></div>`).join('')}${B('apadd', I('plus') + 'Dodaj aplikację', 'btn alt')}` : ''}
      ${err}${B('next', 'Dalej')}`;
    return head(title) + `<label>Czas trwania</label><div class="chips eq">${[['7', '7 dni'], ['30', '30 dni'], ['60', '60 dni'], ['90', '90 dni'], ['0', 'Bez limitu'], ['date', 'Do daty']].map(([k, l]) => B('dur', l, 'chip ' + (d.dur === k ? 'on' : ''), `data-v="${k}" aria-pressed="${d.dur === k}" style="flex:1 1 30%"`)).join('')}</div>
      ${inp('start', 'Data rozpoczęcia', `type="date" max="${today()}"`)}${d.dur === 'date' ? inp('end', 'Data zakończenia', 'type="date"') : ''}
      <label>Ikona</label><div class="chips">${ICONS.map(i => B('icon', I(i), 'chip ' + (d.icon === i ? 'on' : ''), `data-v="${i}" aria-label="Ikona ${i}" aria-pressed="${d.icon === i}" style="color:${d.color}"`)).join('')}</div>
      <label>Kolor</label><div class="chips">${Object.entries(COLORS).map(([l, c]) => B('color', d.color === c ? I('check-bold') : '', 'ib', `data-v="${c}" aria-label="${l}" aria-pressed="${d.color === c}" style="background:${c};border-radius:50%;color:#000"`)).join('')}</div>
      <label>Przypomnienie</label><div class="card row">${I('bell-outline')}<input class="f" id="f-time" data-f="time" type="time" value="${esc(d.time)}" aria-label="Godzina przypomnienia">${sw('rem', d.rem, 'Przypomnienie')}</div>
      ${inp('money', `Oszczędność za udany dzień (${esc(db.settings.currency)}, opcjonalnie)`, 'inputmode="decimal" placeholder="Np. 18 za niekupioną paczkę"')}
      <label for="f-note">Notatka (opcjonalnie)</label><textarea class="f" id="f-note" data-f="note" maxlength="500" placeholder="Twój opis lub motywacja...">${esc(d.note)}</textarea>
      ${err}${B('saveGoal', d.id ? 'Zapisz zmiany' : 'Dodaj cel')}`;
  },
  goal() {
    const g = goal(cur().id), s = st(g), tab = cur().tab || 'p', q = L.isQty(g), e = ent(g)[today()], v = L.value(g, e) ?? 0, t = stat(g, today());
    let h = `<div class="top">${B('back', I('arrow-left'), 'ib', 'aria-label="Wstecz"')}<span style="flex:1"></span>${B('edit', I('pencil-outline'), 'ib', 'aria-label="Edytuj"')}${B('menu', I('dots-vertical'), 'ib', 'aria-label="Więcej opcji"')}</div>
      <div class="row" style="margin-bottom:12px">${ic(g)}<h1>${esc(g.name)}</h1></div>
      <div class="tabs">${[['p', 'Postęp'], ['k', 'Kalendarz'], ['s', 'Statystyki']].map(([k, l]) => B('tab', l, tab === k ? 'a' : '', `data-v="${k}" aria-pressed="${tab === k}"`)).join('')}</div>`;
    if (tab === 'k') return h + calendar(g);
    if (tab === 's') return h + rows(s, g) + hist(g);
    const left = g.target - v;
    h += `<div style="text-align:center;margin-bottom:16px">${q ? `<div class="big ${t === 'fail' ? 'r' : ''}" style="font-size:42px">${n(v)} / ${n(g.target)} ${esc(g.unit)}</div><p>${t === 'fail' && left >= 0 ? 'Przekroczony limit aplikacji' : left > 0 ? `Pozostało: ${n(left)} ${esc(g.unit)}` : left === 0 || L.dir(g) === 'min' ? 'Osiągnięto' : `Przekroczono o ${n(-left)} ${esc(g.unit)}`}</p>${bar(g.target ? v / g.target : v ? 1 : 0, t === 'fail')}`
      : `<div class="big" style="font-size:46px">${days(s.current)}</div><p class="dim">Aktualna seria</p>`}</div>`;
    if (g.track === 'phone') h += `<h2>Czas w aplikacjach</h2><div class="card">${g.apps.map(a => { const x = e?.apps?.[a.id] ?? 0, m = a.limit ?? g.target; return `<div class="row sp"><span>${esc(a.name)}</span><b>${n(x)}${a.limit != null ? ' / ' + n(a.limit) : ''} min</b></div>${bar(m ? x / m : 0, a.limit != null && x > a.limit)}`; }).join('') || '<small>Brak aplikacji. Dodaj je w edycji celu.</small>'}</div>${B('go', I('information-outline') + 'Automatyczny pomiar', 'btn alt', 'data-v="usage" style="margin-bottom:12px"')}`;
    h += `<div class="card"><div class="row sp"><b>Postęp całkowity</b><b class="g">${s.total ? pc(s.progress) : 'bez limitu'}</b></div>${s.total ? bar(s.progress) + `<small>${s.done} / ${s.total} dni · koniec ${fd(L.endDate(g))}</small>` : `<small>Udane dni: ${s.ok}</small>`}</div>
      <div class="grid"><div class="card">${I('trophy', 'g')}<b>${s.next ? days(s.next) : '90+ dni'}</b><small>${s.next ? 'Następny kamień' : 'Wszystkie zdobyte'}</small></div><div class="card">${I('flash', 'g')}<b>${s.next ? days(s.next - s.current) : days(s.current)}</b><small>${s.next ? 'Brakuje do kamienia' : 'Aktualna seria'}</small></div></div>
      ${g.money ? `<div class="card row">${I('piggy-bank', 'g')}<span class="x">Zaoszczędzone</span><b class="g" style="font-size:22px">${money(s.saved)}</b></div>` : ''}
      ${g.note ? `<div class="card"><small>Notatka</small><p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(g.note)}</p></div>` : ''}`;
    if (g.archivedAt) return h + `<p class="dim">W archiwum od ${fd(g.archivedAt)}.</p>` + B('unarch', 'Przywróć cel');
    if (t === 'out') return h + '<p class="g">Cel zakończony. Świetna robota!</p>' + B('arch', 'Przenieś do archiwum');
    return h + (q ? B('day', 'Wpisz dzisiejszą wartość', 'btn', `data-id="${g.id}" data-d="${today()}"`)
      : (t === 'ok' ? B('day', I('check-bold') + 'Dziś zaliczone, zmień', 'btn alt', `data-id="${g.id}" data-d="${today()}"`) : B('tick', I('check-bold') + 'Zaznacz dzisiejszy dzień', 'btn', `data-id="${g.id}"`)) + (t !== 'fail' ? B('slip', 'Zgłoś potknięcie', 'btn bad', `data-id="${g.id}"`) : ''));
  },
  calendar() {
    const gs = active().length ? active() : db.goals; if (!gs.length) return head('Kalendarz', 'calendar-month') + empty('Kalendarz wypełni się po dodaniu celu.');
    const g = goal(ui.goal) || gs[0];
    return head('Kalendarz', 'calendar-month') + calendar(g) + `<label for="cg">Pokaż cel</label><select class="f" id="cg" data-c="goal">${db.goals.map(x => `<option value="${x.id}" ${x === g ? 'selected' : ''}>${esc(x.name)}${x.archivedAt ? ' (archiwum)' : ''}</option>`).join('')}</select>`;
  },
  stats() {
    const gs = active(); if (!gs.length) return head('Statystyki', 'chart-bar') + empty('Statystyki pojawią się po dodaniu celu.');
    const t = today(), b = buckets(ui.period), from = b[0].from, all = gs.map(g => [g, st(g)]), saved = all.reduce((a, [, s]) => a + s.saved, 0);
    return head('Statystyki', 'chart-bar') + seg('period', [['week', 'Tydzień'], ['month', 'Miesiąc'], ['year', 'Rok']], ui.period) + `<h2>Wszystkie cele</h2><div class="grid">
      ${[[pc(L.rate(gs, db.entries, from, t, t).rate), 'Skuteczność'], [gs.length, 'Aktywne cele'], [days(Math.max(...all.map(x => x[1].longest))), 'Najdłuższa seria'], [L.rate(gs, db.entries, from, t, t).ok, 'Udane dni celów']].map(([a, l]) => `<div class="card"><b class="g">${a}</b><small>${l}</small></div>`).join('')}</div>
      <div class="card">${area(b.map(x => ({ l: x.l, v: L.rate(gs, db.entries, x.from, x.to, t).rate })))}</div>
      ${saved ? `<div class="card row">${I('piggy-bank', 'g')}<span class="x">Zaoszczędzone łącznie</span><b class="g">${money(saved)}</b></div>` : ''}
      <h2>Każdy cel</h2><div class="card list">${gs.map(g => { const r = L.rate([g], db.entries, from, t, t).rate; return `<button type="button" class="row" data-a="open" data-id="${g.id}" data-v="s">${ic(g)}<span class="x">${esc(g.name)}${bar(r ?? 0)}</span><b>${pc(r)}</b></button>`; }).join('')}</div>`;
  },
  awards() {
    if (!db.goals.length) return head('Osiągnięcia', 'trophy') + empty('Pierwsze osiągnięcie zdobędziesz po 7 dniach serii.');
    const g = goal(ui.award), gs = g ? [g] : db.goals, N = { 7: ['Pierwszy krok', 'tydzień na plus'], 14: ['Dwa tygodnie', '14 dni konsekwencji'], 30: ['Miesiąc dla siebie', '30 dni wytrwałości'], 60: ['Dwa miesiące', '60 dni zmiany'], 90: ['Trzy miesiące', '90 dni nowego nawyku'] };
    const best = Math.max(...gs.map(x => st(x).longest));
    return head('Osiągnięcia', 'trophy') + `<select class="f" id="ag" data-c="award" aria-label="Cel" style="margin-bottom:14px"><option value="">Wszystkie cele</option>${db.goals.map(x => `<option value="${x.id}" ${x === g ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
      ${L.MILESTONES.map(m => { const who = gs.filter(x => st(x).longest >= m); return `<div class="card row"><span class="medal ${who.length ? m === 30 ? 'y gold' : 'y' : ''}">${m}</span><div class="x"><b>${N[m][0]}</b><br><small>${who.length ? esc(who.map(x => x.name).join(', ')) : N[m][1]}</small>${who.length ? '' : bar(best / m) + `<small>${best} / ${m} dni</small>`}</div>${I(who.length ? 'check-bold' : 'lock', who.length ? 'g' : 'dim')}</div>`; }).join('')}`;
  },
  settings() {
    const s = db.settings, it = (v, i, a, b) => B('go', `${I(i)}<span class="x">${a}<br><small>${b}</small></span>${I('chevron-right')}`, 'row', `data-v="${v}"`);
    return head('Ustawienia', 'cog') + `<div class="card row">${I('weather-night')}<span class="x">Ciemny motyw</span>${sw('theme', s.theme === 'dark', 'Ciemny motyw')}</div><div class="card list">
      ${it('reminders', 'bell-outline', 'Przypomnienia', s.reminders ? 'Włączone' : 'Wyłączone')}${it('backup', 'cloud-outline', 'Kopia zapasowa', 'Zapis i przywracanie danych')}${it('export', 'download', 'Eksport danych', 'CSV / JSON')}
      ${it('units', 'cube-outline', 'Jednostki i waluta', esc(s.units.join(', ')))}${it('date', 'calendar', 'Format daty', fd(today()))}${it('usage', 'cellphone', 'Pomiar czasu telefonu', 'Uprawnienia i zasady')}${it('archive', 'archive-outline', 'Archiwum', `Cele: ${db.goals.filter(g => g.archivedAt).length}`)}${it('about', 'information-outline', 'O aplikacji', 'Makieta 0.1')}</div>
      ${storageOk ? '' : '<p class="err">Przeglądarka blokuje zapis. Dane znikną po zamknięciu strony.</p>'}
      ${db.sample ? `<p class="dim">Widzisz przykładowe cele.</p>${B('wipe', 'Usuń przykłady i zacznij od zera', 'btn alt')}` : B('wipe', 'Usuń wszystkie dane', 'btn bad')}`;
  },
  reminders() {
    const s = db.settings, gs = active();
    return head('Przypomnienia') + `<div class="card row">${I('bell-outline')}<span class="x">Wszystkie przypomnienia</span>${sw('remall', s.reminders, 'Wszystkie przypomnienia')}</div>
      <div class="card list">${gs.map(g => `<div class="row"><span class="x">${esc(g.name)}</span><input class="f" style="width:120px" type="time" id="r-${g.id}" data-r="${g.id}" value="${g.reminder || '20:00'}" aria-label="Godzina: ${esc(g.name)}">${sw('remg', g.reminder, g.name, `data-id="${g.id}"`)}</div>`).join('') || 'Brak celów.'}</div><p class="dim">W makiecie przypomnienie pojawia się na ekranie, gdy strona jest otwarta. W aplikacji będzie to powiadomienie Androida, także przy zamkniętej aplikacji.</p>`;
  },
  backup: () => head('Kopia zapasowa') + `<h2>Zapis</h2><p class="dim">Kopia zawiera wszystkie cele, historię i ustawienia.</p>${out('json')}<h2>Przywracanie</h2><p class="dim">Zastąpi obecne dane. Od razu po wczytaniu możesz to cofnąć.</p><label for="imp">Wklej kopię</label><textarea class="f" id="imp"></textarea>${B('restore', 'Przywróć z tekstu')}<label for="file">albo wybierz plik</label><input class="f" type="file" id="file" accept=".json,application/json">`,
  export: () => head('Eksport danych') + `<h2>CSV</h2><p class="dim">Zapisane wpisy dzienne, do Excela lub Arkuszy.</p>${out('csv')}<h2>JSON</h2><p class="dim">Pełne dane, takie same jak w kopii zapasowej.</p>${out('json')}`,
  units: () => head('Jednostki i waluta') + `<div class="card list">${db.settings.units.map((u, i) => `<div class="row"><span class="x">${esc(u)}</span>${B('unitdel', I('close'), 'ib', `data-i="${i}" aria-label="Usuń ${esc(u)}"`)}</div>`).join('') || 'Brak jednostek.'}</div><label for="nu">Nowa jednostka</label><input class="f" id="nu" maxlength="12" placeholder="Np. kcal">${B('unitadd', 'Dodaj jednostkę')}<label>Waluta</label>${seg('cur', ['zł', '€', '$', '£'].map(x => [x, x]), db.settings.currency)}`,
  date: () => head('Format daty') + [['dmy', '22.12.2026'], ['long', '22 grudnia 2026'], ['iso', '2026-12-22']].map(([k, l]) => B('fmt', `<span>${l}</span>${I(db.settings.dateFormat === k ? 'radiobox-marked' : 'radiobox-blank', 'g')}`, 'pick ' + (db.settings.dateFormat === k ? 'on' : ''), `data-v="${k}"`)).join(''),
  usage: () => head('Pomiar czasu telefonu') + `<div class="card"><b>Teraz: wpisywanie ręczne</b><p class="dim">Przeglądarka nie ma dostępu do czasu innych aplikacji. Czas odczytasz w Ustawieniach telefonu, w sekcji Cyfrowa równowaga.</p></div><div class="card"><b>W aplikacji: Android UsageStats</b><p class="dim">Potrzebna jest jedna zgoda: „Dostęp do danych o użyciu”. Android nie pokazuje jej w zwykłym okienku. Aplikacja otworzy właściwy ekran ustawień, a Ty włączysz przełącznik.</p></div>
    <div class="card"><b>Co odczytamy</b><p class="dim">Tylko nazwy aplikacji i czas ich użycia. Bez treści i wiadomości. Dane zostają w telefonie.</p></div><div class="card"><b>Bez zgody</b><p class="dim">Wszystko działa dalej, tylko czas wpisujesz ręcznie. Zgodę możesz cofnąć w każdej chwili.</p></div>`,
  archive: () => head('Archiwum') + (db.goals.filter(g => g.archivedAt).map(g => `<div class="card row">${ic(g)}<button type="button" class="x" data-a="open" data-id="${g.id}"><b>${esc(g.name)}</b><br><small>Udane: ${days(st(g).ok)}</small></button>${B('unarch', I('restore'), 'ib', `data-id="${g.id}" aria-label="Przywróć ${esc(g.name)}"`)}</div>`).join('') || '<p class="dim">Archiwum jest puste.</p>'),
  about: () => head('O aplikacji') + '<div class="card"><b>30 Dni dla Siebie</b><p class="dim">Działająca makieta, wersja 0.1. Bez konta i bez wysyłania danych. Wpisy są zapisywane tylko w tej przeglądarce.</p></div>',
};
const out = t => B('copy', I('content-copy') + 'Kopiuj ' + t.toUpperCase(), 'btn', `data-v="${t}"`) + (self === top ? B('dl', I('download') + 'Pobierz plik ' + t.toUpperCase(), 'btn alt', `data-v="${t}"`) : '');
const dump = t => t === 'csv' ? L.csv(db) : JSON.stringify({ version: 1, goals: db.goals, entries: db.entries, settings: db.settings }, null, 1);
const rows = (s, g) => `<div class="card list">${[['Aktualna seria', days(s.current)], ['Najdłuższa seria', days(s.longest)], ['Łącznie udane dni', s.ok], ['Nieudane dni', s.fail], ['Dni bez danych', s.missed], ['Skuteczność', pc(s.rate)], ['Realizacja celu', s.total ? pc(s.progress) : 'bez limitu'], ...(g.money ? [['Zaoszczędzone', money(s.saved)]] : [])].map(([a, b]) => `<div class="row sp"><span>${a}</span><b>${b}</b></div>`).join('')}</div>`;
function calendar(g) {
  const [y, m] = ui.month.split('-').map(Number), first = L.key(new Date(y, m - 1, 1)), off = (L.parse(first).getDay() + 6) % 7, len = new Date(y, m, 0).getDate();
  return `<div class="row sp" style="margin-bottom:10px">${B('mon', I('chevron-left'), 'ib', 'data-v="-1" aria-label="Poprzedni miesiąc"')}<b>${MONN[m - 1]} ${y}</b>${B('mon', I('chevron-right'), 'ib', 'data-v="1" aria-label="Następny miesiąc"')}</div>
    <div class="cal">${WD.map(w => `<small>${w}</small>`).join('')}${'<span></span>'.repeat(off)}${Array.from({ length: len }, (_, i) => { const d = L.add(first, i), s = stat(g, d), N = { ok: 'udany', fail: 'nieudany', none: 'brak danych', pending: 'dziś', out: 'poza celem' }; return B('day', i + 1, `d ${s} ${d === today() ? 'now' : ''}`, `data-id="${g.id}" data-d="${d}" aria-label="${i + 1}, ${N[s]}" ${s === 'out' || g.archivedAt ? 'disabled' : ''}`); }).join('')}</div>
    <div class="leg"><small><i style="background:var(--btn);border-color:var(--btn)"></i>Udany</small><small><i style="background:var(--red);border-color:var(--red)"></i>Nieudany</small><small><i></i>Brak danych</small></div><p class="dim">Dotknij dnia, aby go uzupełnić lub poprawić.</p>`;
}
function buckets(p) {
  const t = today(), r = [];
  if (p === 'year' || p === 'months') for (let i = p === 'year' ? 11 : 5, d = new Date(); i >= 0; i--) { const a = new Date(d.getFullYear(), d.getMonth() - i, 1); r.push({ from: L.key(a), to: L.key(new Date(a.getFullYear(), a.getMonth() + 1, 0)), l: MONN[a.getMonth()].slice(0, 3) }); }
  else if (p === 'weeks') { const mon = L.add(t, -((new Date().getDay() + 6) % 7)); for (let i = 7; i >= 0; i--) { const a = L.add(mon, -7 * i); r.push({ from: a, to: L.add(a, 6), l: a.slice(8) + '.' + a.slice(5, 7) }); } }
  else for (let i = p === 'week' ? 6 : 29; i >= 0; i--) { const a = L.add(t, -i); r.push({ from: a, to: a, l: p === 'week' ? WD[(L.parse(a).getDay() + 6) % 7] : i % 7 === 1 ? a.slice(8) + '.' + a.slice(5, 7) : '' }); }
  return r;
}
function area(p) {
  const X = i => 38 + i * 282 / (p.length - 1), Y = v => 140 - v * 125, pts = p.map((q, i) => q.v == null ? null : [X(i), Y(q.v)]).filter(Boolean);
  return `<svg viewBox="0 0 335 165" width="100%" role="img" aria-label="Skuteczność w czasie">${[0, .5, 1].map(v => `<path d="M38 ${Y(v)}H325" stroke="var(--line)"/><text x="32" y="${Y(v) + 4}" text-anchor="end">${v * 100}%</text>`).join('')}
    ${pts.length > 1 ? `<path d="M${pts[0][0]} 140L${pts.map(a => a.join(' ')).join('L')}L${pts.at(-1)[0]} 140Z" fill="var(--btn)" opacity=".25"/><path d="M${pts.map(a => a.join(' ')).join('L')}" fill="none" stroke="var(--green)" stroke-width="2.5"/>` : ''}
    ${p.length < 13 || pts.length === 1 ? pts.map(a => `<circle cx="${a[0]}" cy="${a[1]}" r="4" fill="var(--green)"/>`).join('') : ''}${p.map((q, i) => q.l ? `<text x="${X(i)}" y="160" text-anchor="middle">${q.l}</text>` : '').join('')}</svg>`;
}
function bars(p, max, line, fmt) {
  const w = 325 / p.length, Y = v => 128 - v / max * 105;
  return `<svg viewBox="0 0 335 150" width="100%" role="img" aria-label="Wykres słupkowy">${p.map((q, i) => `${q.v != null ? `<rect x="${5 + i * w + w * .18}" width="${w * .64}" y="${Y(q.v)}" height="${Math.max(2, 128 - Y(q.v))}" rx="3" fill="${q.bad ? 'var(--red)' : 'var(--btn)'}"/>${p.length < 9 ? `<text x="${5 + (i + .5) * w}" y="${Y(q.v) - 5}" text-anchor="middle">${fmt(q.v)}</text>` : ''}` : ''}<text x="${5 + (i + .5) * w}" y="146" text-anchor="middle">${q.l}</text>`).join('')}${line != null ? `<path d="M5 ${Y(line)}H330" stroke="var(--ink)" stroke-dasharray="4 4"/>` : ''}</svg>`;
}
function hist(g) {
  const t = today(), b = buckets(ui.hist === 'week' ? 'weeks' : 'months').map(x => ({ l: x.l, v: L.rate([g], db.entries, x.from, x.to, t).rate }));
  let h = '';
  if (L.isQty(g)) { const p = Array.from({ length: 7 }, (_, i) => { const d = L.add(t, i - 6); return { l: WD[(L.parse(d).getDay() + 6) % 7], v: L.value(g, ent(g)[d]), bad: stat(g, d) === 'fail' }; }); h = `<h2>Ostatnie 7 dni (${esc(g.unit)})</h2><div class="card">${bars(p, Math.max(g.target, 1, ...p.map(x => x.v || 0)), g.target, n)}<small>Linia przerywana: ${n(g.target)} ${esc(g.unit)}</small></div>`; }
  return h + `<h2>Skuteczność</h2>${seg('hist', [['week', 'Tygodnie'], ['month', 'Miesiące']], ui.hist)}<div class="card">${bars(b, 1, null, pc)}</div>`;
}
function sheetHtml() {
  if (sheet.type === 'menu') { const g = goal(cur().id); return `<h1 style="margin-bottom:12px">${esc(g.name)}</h1>${g.archivedAt ? B('unarch', 'Przywróć z archiwum', 'btn alt') : B('restart', I('restart') + 'Zacznij licznik od nowa', 'btn alt') + B('arch', I('archive-outline') + 'Archiwizuj', 'btn alt')}${B('del', I('delete-outline') + 'Usuń cel i historię', 'btn bad')}${B('close', 'Anuluj', 'btn alt')}`; }
  const g = goal(sheet.id), q = L.isQty(g), u = esc(g.unit);
  return `<h1>${esc(g.name)}</h1><p class="dim">${sheet.d === today() ? 'Dzisiaj, ' : ''}${fd(sheet.d)}</p>${q ? (g.track === 'phone' && g.apps.length ? g.apps.map(a => `<label for="s-${a.id}">${esc(a.name)} (min)</label><input class="f" id="s-${a.id}" data-s="${a.id}" inputmode="decimal" value="${esc(sheet.apps[a.id])}" placeholder="0">`).join('')
    : `<div class="num">${B('inc', I('minus'), '', 'data-v="-1" aria-label="Mniej"')}<input class="f" id="sv" data-s="v" inputmode="decimal" value="${esc(sheet.v)}" aria-label="Wartość (${u})">${B('inc', I('plus'), '', 'data-v="1" aria-label="Więcej"')}</div><p class="dim" style="text-align:center">${L.dir(g) === 'min' ? 'Cel' : 'Limit'}: ${n(g.target)} ${u}</p>`) + (sheet.err ? `<p class="err" role="alert">${sheet.err}</p>` : '') + B('saveDay', 'Zapisz')
    : B('mark', I('check-bold') + 'Udany dzień', 'btn', 'data-v="ok"') + B('mark', I('close-thick') + (g.kind === 'avoid' ? 'Potknięcie' : 'Nie udało się'), 'btn bad', 'data-v="fail"')}${ent(g)[sheet.d] ? B('mark', g.track === 'streak' && sheet.d !== today() ? 'Cofnij oznaczenie (liczy się jako udany)' : 'Wyczyść wpis', 'btn alt', 'data-v=""') : ''}${B('close', 'Anuluj', 'btn alt')}`;
}
let lastView = '';
function render() {
  const c = cur(), id = c.s + (c.id || '') + (c.tab || '') + (c.s === 'form' ? draft.step1 : ''), y = id === lastView ? $('main')?.scrollTop : 0, sy = $('.sheet')?.scrollTop, f = document.activeElement?.id; lastView = id;
  document.documentElement.classList.toggle('light', db.settings.theme === 'light');
  const root = stack[0].s, showNav = c.s !== 'form';
  app.innerHTML = `<main>${V[c.s]()}</main>${c.s === 'home' && !order && active().length ? B('new', I('plus'), 'fab', 'aria-label="Dodaj cel"') : ''}
    ${showNav ? `<nav>${[['home', 'home', 'Start'], ['stats', 'chart-bar', 'Statystyki'], ['calendar', 'calendar-month', 'Kalendarz'], ['awards', 'trophy', 'Osiągnięcia'], ['settings', 'cog', 'Ustawienia']].map(([s, i, l]) => B('nav', I(i) + l, root === s ? 'a' : '', `data-v="${s}" ${root === s ? 'aria-current="page"' : ''}`)).join('')}</nav>` : ''}
    ${sheet ? `<div class="shade"><div class="sheet" role="dialog" aria-modal="true">${sheetHtml()}</div></div>` : ''}
    ${win ? `<div class="win" role="dialog" aria-modal="true">${Array.from({ length: 22 }, (_, i) => `<i class="k" style="left:${i * 47 % 100}%;animation-delay:-${i * 7 % 35 / 10}s;background:${Object.values(COLORS)[i % 6]}"></i>`).join('')}${I('trophy', 'cup')}<h1>Gratulacje!</h1><p style="font-size:30px;font-weight:700;overflow-wrap:anywhere">${win.title}</p><p style="margin:12px 0 24px">${win.sub}</p>${B('winok', I('check-bold') + 'Super!')}${B('share', I('share-variant') + 'Udostępnij', 'btn alt')}</div>` : ''}
    ${toast ? `<div class="toast" role="status"><span>${toast.m}</span>${toast.undo ? B('undo', 'Cofnij', '') : ''}</div>` : ''}`;
  $('main').scrollTop = y || 0; if (sheet && sy) $('.sheet').scrollTop = sy; if (f) document.getElementById(f)?.focus({ preventScroll: true });
}
const say = (m, undo, ms = 5000) => { toast = { m, undo }; clearTimeout(toastT); toastT = setTimeout(() => { toast = null; $('.toast')?.remove(); }, ms); };
// Każda zmiana danych: migawka -> zmiana -> zapis -> możliwość cofnięcia
const change = (m, fn) => { const before = JSON.stringify(db); fn(); save(); say(m, before); };
function setDay(g, d, e, m) {
  const was = st(g);
  change(m, () => {
    const all = db.entries[g.id] ||= {}; if (e) all[d] = e; else delete all[d];
    const s = st(g), r = L.reached(s.current), full = s.total && s.done >= s.total && was.done < s.total;
    if (full || (r > (g.celebrated || 0) && s.current > was.current)) win = { title: full ? `Cel „${esc(g.name)}” ukończony!` : `${days(s.current)}: ${esc(g.name)}`, sub: full ? `Udane dni: ${s.done} z ${s.total}. Świetna robota!` : `Kamień milowy: ${r} dni. Świetna robota!`, text: `${g.name}: ${days(s.current)} serii. 30 Dni dla Siebie` };
    g.celebrated = r;
  });
}
const copy = async (t, m) => { try { await navigator.clipboard.writeText(t); say(m); } catch { say('Przeglądarka zablokowała kopiowanie.'); } render(); };
const openDay = (g, d) => { const e = ent(g)[d]; sheet = { type: 'day', id: g.id, d, v: L.value(g, e) ?? 0, apps: { ...e?.apps } }; };
function doRestore(t) { try { const x = L.restore(t, BLANK); change('Dane przywrócone.', () => { db = x; }); stack = [{ s: 'home' }]; } catch (e) { say(esc(e.message)); } render(); }
const A = {
  nav: d => { stack = [{ s: d.v }]; order = false; }, back: () => { if (cur().s === 'form' && !draft.step1) { draft.step1 = true; draft.err = ''; } else if (stack.length > 1) stack.pop(); }, go: d => stack.push({ s: d.v }),
  open: d => { ui.month = today().slice(0, 7); stack.push({ s: 'goal', id: d.id, tab: d.v }); }, tab: d => { cur().tab = d.v; }, order: () => { order = !order; },
  up: d => move(d.id, -1), down: d => move(d.id, 1),
  tick: d => { const g = goal(d.id); if (L.isQty(g) || stat(g, today()) !== 'pending') openDay(g, today()); else setDay(g, today(), { s: 'ok' }, 'Dzień zaliczony.'); },
  slip: d => setDay(goal(d.id), today(), { s: 'fail' }, 'Potknięcie zapisane. Historia zostaje.'), day: d => openDay(goal(d.id), d.d), close: () => { sheet = null; }, menu: () => { sheet = { type: 'menu' }; },
  mark: d => { const s = sheet; sheet = null; setDay(goal(s.id), s.d, d.v ? { s: d.v } : null, d.v ? 'Zapisano.' : 'Wpis usunięty.'); },
  inc: d => { sheet.v = Math.max(0, +((num(sheet.v) ?? 0) + d.v * (goal(sheet.id).step || 1)).toFixed(2)); },
  saveDay: () => {
    const g = goal(sheet.id), s = sheet; let e;
    if (g.track === 'phone' && g.apps.length) { const apps = {}; for (const a of g.apps) { const r = String(s.apps[a.id] ?? '').trim(); if (!r) continue; const v = num(r); if (v == null) { s.err = 'Wpisz liczbę minut.'; return; } apps[a.id] = v; } if (!Object.keys(apps).length) { s.err = 'Wpisz czas przynajmniej jednej aplikacji.'; return; } e = { apps }; }
    else { const v = num(s.v); if (v == null) { s.err = 'Wpisz liczbę.'; return; } e = { v }; }
    sheet = null; setDay(g, s.d, e, 'Zapisano.');
  },
  new: () => { draft = { step1: true, name: '', kind: 'avoid', track: 'streak', direction: 'max', target: '', unit: 'min', apps: [], dur: '30', start: today(), end: '', icon: 'leaf', color: '#22c55e', rem: false, time: '20:00', money: '', note: '' }; stack.push({ s: 'form' }); },
  edit: () => { const g = goal(cur().id); draft = { ...clone(g), step1: true, direction: g.direction || 'max', target: g.target || '', money: g.money || '', dur: g.days ? String(g.days) : g.end ? 'date' : '0', rem: !!g.reminder, time: g.reminder || '20:00', end: g.end || '' }; stack.push({ s: 'form' }); },
  kind: d => { draft.kind = d.v; if (!BY_KIND[d.v].includes(draft.track)) draft.track = BY_KIND[d.v][0]; draft.direction = d.v === 'do' ? 'min' : 'max'; }, track: d => { draft.track = d.v; if (d.v === 'phone' && !draft.apps.length) A.apadd(); },
  dir: d => { draft.direction = d.v; }, unit: d => { draft.unit = d.v; }, dur: d => { draft.dur = d.v; }, icon: d => { draft.icon = d.v; }, color: d => { draft.color = d.v; }, rem: () => { draft.rem = !draft.rem; },
  apadd: () => { draft.apps.push({ id: uid(), name: '', limit: null, inTotal: true }); }, apdel: d => { draft.apps.splice(d.i, 1); }, apinc: d => { draft.apps[d.i].inTotal = !draft.apps[d.i].inTotal; },
  next: () => {
    const d = draft; d.err = !d.name.trim() ? 'Podaj nazwę celu.' : L.isQty(d) && (num(d.target) == null || (L.dir(d) === 'min' && !num(d.target))) ? 'Podaj wartość dzienną (liczbę).' : L.isQty(d) && d.track !== 'phone' && !d.unit.trim() ? 'Podaj jednostkę.' : d.track === 'phone' && d.apps.some(a => !a.name.trim()) ? 'Podaj nazwę każdej aplikacji.' : d.track === 'phone' && d.apps.some(a => a.limit != null && a.limit !== '' && num(a.limit) == null) ? 'Limit aplikacji musi być liczbą.' : '';
    if (!d.err) d.step1 = false;
  },
  saveGoal: () => {
    const d = draft; d.err = !d.start || d.start > today() ? 'Data rozpoczęcia nie może być w przyszłości.' : d.dur === 'date' && (!d.end || d.end < d.start) ? 'Data zakończenia musi być po rozpoczęciu.' : d.rem && !d.time ? 'Podaj godzinę przypomnienia.' : String(d.money).trim() && num(d.money) == null ? 'Oszczędność musi być liczbą.' : ''; if (d.err) return;
    const old = d.id && goal(d.id), q = L.isQty(d), target = q ? num(d.target) : 0, g = { id: d.id || uid(), name: d.name.trim(), kind: d.kind, track: d.track, direction: d.direction, target, unit: d.track === 'phone' ? 'min' : q ? d.unit.trim() : '', step: target >= 20 ? 5 : target > 0 && target < 3 ? .5 : 1,
      apps: d.track === 'phone' ? d.apps.map(a => ({ ...a, name: a.name.trim(), limit: a.limit == null || a.limit === '' ? null : num(a.limit) })) : [], days: +d.dur || null, end: d.dur === 'date' ? d.end : null, start: d.start, icon: d.icon, color: d.color, reminder: d.rem ? d.time : null, money: num(d.money) || 0, note: d.note.trim(),
      restartAt: old?.restartAt > d.start ? old.restartAt : null, archivedAt: old?.archivedAt || null, celebrated: old?.celebrated || 0 };
    change(old ? 'Zmiany zapisane.' : 'Cel dodany.', () => { if (old) db.goals[db.goals.indexOf(old)] = g; else { db.goals.push(g); db.entries[g.id] = {}; } g.celebrated = L.reached(st(g).current); }); stack.pop();
  },
  restart: () => { sheet = null; const g = goal(cur().id); change('Licznik zaczyna od nowa. Historia zostaje.', () => { g.restartAt = today() > g.start ? today() : null; g.celebrated = 0; if (g.end && g.end < today()) g.end = null; const e = ent(g)[today()]; if (e?.s) delete ent(g)[today()]; }); },
  arch: () => { sheet = null; const g = goal(cur().id); change('Cel w archiwum.', () => { g.archivedAt = today(); }); stack = [stack[0]]; }, unarch: d => { sheet = null; const g = goal(d.id || cur().id); change('Cel przywrócony.', () => { g.archivedAt = null; }); },
  del: () => { sheet = null; const id = cur().id; change('Cel usunięty.', () => { db.goals = db.goals.filter(g => g.id !== id); delete db.entries[id]; }); stack = [stack[0]]; },
  undo: () => { db = JSON.parse(toast.undo); save(); toast = win = null; if (cur().id && !goal(cur().id)) stack = [stack[0]]; },
  mon: d => { const [y, m] = ui.month.split('-').map(Number); ui.month = L.key(new Date(y, m - 1 + +d.v, 1)).slice(0, 7); }, period: d => { ui.period = d.v; }, hist: d => { ui.hist = d.v; },
  theme: () => { db.settings.theme = db.settings.theme === 'dark' ? 'light' : 'dark'; save(); }, fmt: d => { db.settings.dateFormat = d.v; save(); }, cur: d => { db.settings.currency = d.v; save(); }, remall: () => { db.settings.reminders = !db.settings.reminders; save(); },
  remg: d => { const g = goal(d.id); g.reminder = g.reminder ? null : document.getElementById('r-' + g.id).value || '20:00'; save(); }, unitdel: d => change('Jednostka usunięta.', () => { db.settings.units.splice(d.i, 1); }),
  unitadd: () => { const u = $('#nu').value.trim(); if (!u) say('Wpisz nazwę jednostki.'); else if (db.settings.units.includes(u)) say('Taka jednostka już jest.'); else { db.settings.units.push(u); save(); } },
  copy: d => copy(dump(d.v), 'Skopiowano.'), restore: () => doRestore($('#imp').value), wipe: () => { change('Dane usunięte.', () => { db = { ...clone(BLANK), settings: db.settings }; }); stack = [{ s: 'home' }]; },
  dl: d => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([d.v === 'csv' ? '\ufeff' : '', dump(d.v)])); a.download = `30dni-${today()}.${d.v}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e3); },
  winok: () => { win = null; }, share: async () => { const t = win.text; try { await navigator.share({ text: t }); } catch (e) { if (e.name !== 'AbortError') await copy(t, 'Skopiowano tekst do wklejenia.'); } },
};
function move(id, by) { const a = active(), i = a.findIndex(g => g.id === id), o = a[i + by]; if (!o) return; const x = db.goals.indexOf(a[i]), y = db.goals.indexOf(o); [db.goals[x], db.goals[y]] = [db.goals[y], db.goals[x]]; save(); }
app.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { if (['new', 'edit', 'next'].includes(b.dataset.a)) toast = null; A[b.dataset.a](b.dataset); render(); } else if (e.target.classList.contains('shade')) { sheet = null; render(); } });
app.addEventListener('input', e => { const t = e.target, d = t.dataset; if (d.f) draft[d.f] = t.value; else if (d.ap) draft.apps[d.i][d.ap] = t.value; else if (d.s === 'v') sheet.v = t.value; else if (d.s) sheet.apps[d.s] = t.value; });
app.addEventListener('change', async e => { const t = e.target, d = t.dataset; if (d.c) { ui[d.c] = t.value; render(); } else if (d.r) { const g = goal(d.r); if (g.reminder && t.value) { g.reminder = t.value; save(); } } else if (t.id === 'file' && t.files[0]) doRestore(await t.files[0].text()); });
addEventListener('keydown', e => { if (e.key === 'Escape') { if (win) win = null; else if (sheet) sheet = null; else A.back(); render(); } });
// Przypomnienia (tylko przy otwartej stronie) i przejście przez północ
const shown = {}; let day = today();
setInterval(() => {
  if (day !== today()) { day = today(); if (!sheet && cur().s !== 'form') render(); }
  const d = new Date(), hm = d.toTimeString().slice(0, 5); if (!db.settings.reminders) return;
  const due = active().filter(g => g.reminder === hm && shown[g.id] !== day + hm && stat(g, day) === 'pending'); if (!due.length) return;
  due.forEach(g => { shown[g.id] = day + hm; }); say('Przypomnienie: ' + esc(due.map(g => g.name).join(', ')), null, 20000); $('.toast')?.remove(); app.insertAdjacentHTML('beforeend', `<div class="toast" role="status"><span>${toast.m}</span></div>`);
}, 5000);
const hot = self.claude?.hot, start = s => { if (s?.stack) ({ stack, draft, ui } = s); if (cur().id && !goal(cur().id)) stack = [{ s: 'home' }]; save(); render(); };
hot?.snapshot(() => ({ stack, draft, ui })); hot?.ready ? hot.ready(start) : start(hot?.data);
}
