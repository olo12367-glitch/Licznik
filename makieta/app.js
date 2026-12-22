{
const KEY = '30dni.v1', $ = (s, r = document) => r.querySelector(s), app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const today = () => L.key(new Date()), uid = () => 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const clone = x => JSON.parse(JSON.stringify(x));
const ICONS = 'smoking-off dumbbell book-open-variant water heart cellphone walk run bike meditation sleep food-apple candy-off glass-mug-off leaf piggy-bank television-play music brush broom account-heart pill school'.split(' ');
const COLORS = { zielony: '#22c55e', niebieski: '#3b9cff', fioletowy: '#a36bff', pomarańczowy: '#ff9f1c', czerwony: '#f0523d', różowy: '#f472b6' };
const KINDS = { avoid: ['cancel', 'Nie robię czegoś', 'Unikam'], do: ['check-bold', 'Robię coś', 'Wykonuję'], limit: ['speedometer', 'Pilnuję limitu', 'Ograniczam'] };
const TRACKS = {
  streak: ['fire', 'Seria dni', 'Potknięcie zeruje licznik do 0'], check: ['fire', 'Seria dni', 'Opuszczony dzień zeruje licznik do 0'],
  dots: ['dots-grid', 'Kropki', 'Zielona lub czerwona za każdy dzień, nic się nie zeruje'],
  limit: ['gauge', 'Limit', 'Np. maks. 2 kawy dziennie'], target: ['target', 'Cel ilościowy', 'Np. 150 minut spaceru w tygodniu'],
  phone: ['cellphone', 'Czas telefonu', 'Np. media społecznościowe, łącznie'], custom: ['tune', 'Własny typ', 'Twoja jednostka, zasada i okres'] };
const BY_KIND = { avoid: ['streak', 'dots', 'custom'], do: ['check', 'dots', 'target', 'custom'], limit: ['limit', 'phone', 'custom'] };
const BLANK = { version: 1, goals: [], entries: {}, settings: { theme: 'dark', praise: true, dateFormat: 'dmy', currency: 'zł', reminders: true, units: ['min', 'szt.', 'l', 'km', 'godz.', 'strony'] } };

function seed() {
  const db = clone(BLANK), t = today(), ago = n => L.add(t, -n);
  const mk = (id, o) => { db.goals.push({ id, note: '', end: null, days: 30, reminder: null, money: 0, unit: '', target: 0, step: 1, period: 'day', restartAt: null, archivedAt: null, celebrated: 0, ...o }); return db.entries[id] = {}; };
  mk('s1', { name: 'Bez papierosów', icon: 'smoking-off', color: '#f0523d', kind: 'avoid', track: 'streak', start: ago(18), money: 18, celebrated: 7, note: 'Dla zdrowia i lepszej kondycji.' })[ago(12)] = { s: 'fail' };
  const c = mk('s5', { name: 'Bez słodyczy', icon: 'candy-off', color: '#f472b6', kind: 'avoid', track: 'dots', start: ago(16), celebrated: 7, reminder: '20:00' });
  for (let i = 16; i > 0; i--) if (i !== 6) c[ago(i)] = { s: [13, 9, 4].includes(i) ? 'fail' : 'ok' };
  const p = mk('s2', { name: 'Media społecznościowe', icon: 'cellphone', color: '#3b9cff', kind: 'limit', track: 'phone', unit: 'min', target: 60, step: 5, start: ago(13), celebrated: 7 });
  [47, 45, 52, 75, 39, 55, 47, 37, 50, 43, 48, 35, 44, 42].forEach((v, i) => p[ago(13 - i)] = { v });
  const w = mk('s4', { name: 'Spacer', icon: 'walk', color: '#ff9f1c', kind: 'do', track: 'target', unit: 'min', period: 'week', target: 150, step: 5, days: 60, start: ago(27) });
  for (let i = 27; i > 0; i--) if (i % 3) w[ago(i)] = { v: 25 + i % 4 * 10 };
  const f = mk('s6', { name: 'Seriale', icon: 'television-play', color: '#a36bff', kind: 'limit', track: 'custom', direction: 'max', unit: 'min', period: 'month', target: 1200, step: 5, days: null, start: ago(40) });
  for (let i = 40; i > 0; i--) if (i % 2) f[ago(i)] = { v: 40 + i % 3 * 20 };
  db.sample = 2; return db;
}
let db, storageOk = true;
try { const s = localStorage.getItem(KEY); db = s ? L.migrate(JSON.parse(s)) : seed(); } catch { db = seed(); }
// Przykłady z makiety 0.1: dołóż nowe rodzaje celów, nie ruszając zapisanych
if (db.sample === true) { const x = seed(); for (const g of x.goals) if (!db.goals.some(o => o.id === g.id)) { db.goals.push(g); db.entries[g.id] = x.entries[g.id]; } db.sample = 2; }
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
// Odmiana i jednostki okresów
const pl = (x, a, b, c) => `${x} ${x === 1 ? a : x % 10 > 1 && x % 10 < 5 && !(x % 100 > 11 && x % 100 < 15) ? b : c}`;
const PER = { day: ['Dzień', 'dziennie', 'Dzisiaj'], week: ['Tydzień', 'tygodniowo', 'Ten tydzień'], month: ['Miesiąc', 'miesięcznie', 'Ten miesiąc'] };
const cnt = (g, x) => ({ day: days(x), week: pl(x, 'tydzień', 'tygodnie', 'tygodni'), month: pl(x, 'miesiąc', 'miesiące', 'miesięcy') })[L.per(g)];
const val = (g, v) => g.unit === 'min' ? L.time(v) : `${n(v)} ${esc(g.unit)}`;
const bin = g => !L.isQty(g), now = g => L.units(g, ent(g), today()).at(-1);
// Czy dzisiejszy dzień jest „odhaczony” na ekranie Start
const doneToday = g => { const u = now(g), t = stat(g, today()); return !u ? false : L.per(g) === 'day' ? t === 'ok' : u.s === 'ok' || (L.dir(g) === 'max' && u.s !== 'fail' && t === 'val'); };
const yesno = (g, x) => `<div class="yn">${B('mark', I('check-bold') + '<span>Udało się</span>', 'yes', x + 'data-v="ok"')}${B('mark', I('close-thick') + '<span>Nie udało się</span>', 'no', x + 'data-v="fail"')}</div>`;
function dots(g, big) {
  const D = L.dotDays(g, today()), N = { ok: 'udany', fail: 'nieudany', none: 'brak wpisu', pending: 'dziś', out: 'poza celem' };
  const cell = d => { const s = stat(g, d), c = `dot ${s} ${d === today() ? 'now' : ''}`; return big ? B('day', +d.slice(8), c, `data-id="${g.id}" data-d="${d}" aria-label="${fd(d)}, ${N[s]}" ${s === 'out' || g.archivedAt ? 'disabled' : ''}`) : `<i class="${c}"></i>`; };
  return `<span class="dots ${big ? 'bigd' : ''}">${D.map(cell).join('')}</span>`;
}
const dotScore = (g, s) => { if (s.total) return [s.done, s.total]; const D = L.dotDays(g, today()); return [D.filter(d => stat(g, d) === 'ok').length, D.length]; };
// Pochwały: losowane bez powtórki, dobrane do sytuacji
const PRAISE = {
  ok: ['Tak trzymaj!', 'Dobrze Ci idzie!', 'Brawo!', 'Świetna robota!', 'Kolejny krok za Tobą!', 'Oby tak dalej!', 'Jest moc!', 'Super dzień!', 'Pięknie!', 'Konsekwencja działa!'],
  back: ['Wracasz do gry!', 'I o to chodzi!', 'Nowy start, brawo!'], record: ['Nowy rekord!', 'Najlepsza seria w historii!'],
  all: ['Komplet na dziś!', 'Wszystko zrobione!', 'Dzień na szóstkę!'], fail: ['Jutro nowy dzień.', 'Zdarza się. Działasz dalej.', 'Jeden dzień niczego nie przekreśla.', 'Dobrze, że to zapisujesz.'],
  win: ['Gratulacje!', 'Niesamowite!', 'Wielkie brawa!', 'Ale wynik!'] };
const lastP = {}; const praise = k => { const o = PRAISE[k].filter(x => x !== lastP[k]); return lastP[k] = o[Math.random() * o.length | 0]; };
const cheer = (x, all) => x === 0 ? 'Małe kroki. Duża zmiana.' : x === all ? 'Komplet na dziś! Tak trzymaj!' : x * 2 >= all ? 'Dobrze Ci idzie, już ponad połowa!' : 'Dobry początek!';
const head = (t, i, extra = '') => `<div class="top">${i ? I(i) : B('back', I('arrow-left'), 'ib', 'aria-label="Wstecz"')}<h1>${t}</h1>${extra}</div>`;
const sw = (a, on, label, x = '') => B(a, '', 'sw ' + (on ? 'y' : ''), `role="switch" aria-checked="${!!on}" aria-label="${esc(label)}" ${x}`);
const seg = (a, opts, v) => `<div class="chips eq" style="margin-bottom:14px">${opts.map(([k, l]) => B(a, l, 'chip ' + (k === v ? 'on' : ''), `data-v="${k}" aria-pressed="${k === v}"`)).join('')}</div>`;
const empty = t => `<div class="card" style="text-align:center;padding:32px 16px">${I('leaf', 'g')}<p style="margin:10px 0">${t}</p>${B('new', 'Dodaj cel')}</div>`;

const V = {
  home() {
    const gs = active(), done = gs.filter(doneToday).length;
    return `<div class="top">${I('leaf')}<div style="flex:1"><h1>Dla siebie</h1><small>${cheer(done, gs.length)}</small></div>${gs.length > 1 ? B('order', I(order ? 'check' : 'swap-vertical'), 'ib', `aria-label="${order ? 'Zakończ zmianę kolejności' : 'Zmień kolejność'}"`) : ''}</div>
    ${gs.length ? `<div style="margin-bottom:16px"><div class="row sp"><b>Dzisiaj</b><b class="g">${done} / ${gs.length}</b></div>${bar(done / gs.length)}</div>` : empty('Nie masz jeszcze żadnego celu.')}
    ${gs.map((g, i) => {
      const s = st(g), t = stat(g, today()), q = L.isQty(g), u = now(g), id = `data-id="${g.id}"`, p = L.per(g), bad = q && u?.s === 'fail', v = p === 'day' ? L.value(g, ent(g)[today()]) ?? 0 : u?.sum ?? 0;
      const k = q ? (bad ? 'fail' : doneToday(g) ? 'ok' : 'pending') : t; let body;
      if (g.track === 'dots') { const [a, b] = dotScore(g, s); body = `<div class="big">${a} / ${b} dni</div>${dots(g)}${s.total ? '' : '<small>Bieżący miesiąc</small>'}`; }
      else if (q) body = `<div class="big ${bad ? 'r' : ''}">${val(g, v)}<span class="of"> / ${val(g, g.target)}</span></div>${bar(g.target ? v / g.target : v ? 1 : 0, bad)}<small>${p === 'day' ? '' : `${PER[p][2]}, dziś ${val(g, L.value(g, ent(g)[today()]) ?? 0)}<br>`}Seria: ${cnt(g, s.current)}</small>`;
      else body = `<div class="big">${days(s.current)}</div>${s.total ? bar(s.progress) + `<small>Całość: ${s.done} / ${s.total} dni</small>` : `<small>Bez limitu, udane: ${s.ok}</small>`}`;
      return `<div class="card goal">${ic(g)}<button type="button" class="body" data-a="open" ${id}><b>${esc(g.name)}</b>${body}${s.finished ? '<br><small class="g">Cel zakończony, możesz go zarchiwizować</small>' : ''}</button>
        ${order ? `<div>${B('up', I('arrow-up'), 'ib', id + (i ? '' : ' disabled') + ' aria-label="W górę"')}${B('down', I('arrow-down'), 'ib', id + (i < gs.length - 1 ? '' : ' disabled') + ' aria-label="W dół"')}</div>`
          : t === 'out' ? '' : B('tick', I(k === 'ok' ? 'check-bold' : k === 'fail' ? 'close-thick' : q ? 'plus' : 'help'), 'tick ' + k, id + ` aria-label="${q ? 'Wpisz wartość' : 'Jak poszło dzisiaj'}: ${esc(g.name)}"`)}</div>`;
    }).join('')}<div style="height:64px"></div>`;
  },
  form() {
    const d = draft, q = L.isQty(d), title = d.id ? 'Edytuj cel' : 'Nowy cel', err = d.err ? `<p class="err" role="alert">${d.err}</p>` : '';
    const inp = (k, l, x = '') => `<label for="f-${k}">${l}</label><input class="f" id="f-${k}" data-f="${k}" value="${esc(d[k])}" ${x}>`;
    if (d.step1) return head(title) + inp('name', 'Nazwa celu', 'placeholder="Np. Bez słodyczy" maxlength="60"') + `
      <label>Rodzaj celu</label><div class="chips eq">${Object.entries(KINDS).map(([k, [i, a, b]]) => B('kind', `${I(i)}<br><b>${a}</b><br><small>${b}</small>`, 'chip ' + (d.kind === k ? 'on' : ''), `data-v="${k}" aria-pressed="${d.kind === k}" style="flex:1 1 28%;padding:12px 4px"`)).join('')}</div>
      <label>Sposób monitorowania</label>${[...BY_KIND[d.kind], ...(BY_KIND[d.kind].includes(d.track) ? [] : [d.track])].map(k => B('track', `${I(TRACKS[k][0])}<span><b>${TRACKS[k][1]}</b><small>${TRACKS[k][2]}</small></span>${I(d.track === k ? 'radiobox-marked' : 'radiobox-blank', 'g')}`, 'pick ' + (d.track === k ? 'on' : ''), `data-v="${k}" aria-pressed="${d.track === k}"`)).join('')}
      ${q ? `${d.track === 'custom' ? `<label>Zasada</label>${seg('dir', [['min', 'Co najmniej'], ['max', 'Nie więcej niż']], d.direction)}` : ''}
        <label>${L.dir(d) === 'min' ? 'Cel na' : 'Limit na'}</label>${seg('per', Object.entries(PER).map(([k, x]) => [k, x[0]]), d.period)}
        ${d.track === 'phone' ? '' : `<label>Jednostka</label><div class="chips">${db.settings.units.map(u => B('unit', u === 'min' ? 'czas (h i min)' : esc(u), 'chip ' + (!d.other && d.unit === u ? 'on' : ''), `data-v="${esc(u)}"`)).join('')}${B('other', 'inna', 'chip ' + (d.other ? 'on' : ''))}</div>${d.other ? inp('unit', 'Nazwa jednostki', 'maxlength="12" placeholder="Np. kcal"') : ''}`}
        ${hm(d) ? `<label for="f-th">${L.dir(d) === 'min' ? 'Ile czasu' : 'Najwyżej ile czasu'}</label><div class="row"><input class="f" id="f-th" data-f="th" value="${esc(d.th)}" inputmode="numeric" placeholder="0" aria-label="Godziny"><span class="u">godz.</span><input class="f" id="f-tm" data-f="tm" value="${esc(d.tm)}" inputmode="numeric" placeholder="0" aria-label="Minuty"><span class="u">min</span></div>` : inp('target', L.dir(d) === 'min' ? 'Ile' : 'Najwyżej ile', 'inputmode="decimal"')}
        <p class="g" id="hint" style="margin-top:8px">${hint(d)}</p>` : ''}
      ${err}${B('next', 'Dalej')}`;
    return head(title) + `<label>Czas trwania</label><div class="chips eq">${[['7', '7 dni'], ['30', '30 dni'], ['60', '60 dni'], ['90', '90 dni'], ['0', 'Bez limitu'], ['date', 'Do daty']].map(([k, l]) => B('dur', l, 'chip ' + (d.dur === k ? 'on' : ''), `data-v="${k}" aria-pressed="${d.dur === k}" style="flex:1 1 30%"`)).join('')}</div>
      ${inp('start', 'Data rozpoczęcia', `type="date" max="${today()}"`)}${d.dur === 'date' ? inp('end', 'Data zakończenia', 'type="date"') : ''}
      <label>Ikona</label><div class="chips">${ICONS.map(i => B('icon', I(i), 'chip ' + (d.icon === i ? 'on' : ''), `data-v="${i}" aria-label="Ikona ${i}" aria-pressed="${d.icon === i}" style="color:${d.color}"`)).join('')}</div>
      <label>Kolor</label><div class="chips">${Object.entries(COLORS).map(([l, c]) => B('color', d.color === c ? I('check-bold') : '', 'ib', `data-v="${c}" aria-label="${l}" aria-pressed="${d.color === c}" style="background:${c};border-radius:50%;color:#000"`)).join('')}</div>
      <label>Przypomnienie</label><div class="card row">${I('bell-outline')}<input class="f" id="f-time" data-f="time" type="time" value="${esc(d.time)}" aria-label="Godzina przypomnienia">${sw('rem', d.rem, 'Przypomnienie')}</div>
      ${inp('money', `Oszczędność za udany ${PER[L.per(d)][0].toLowerCase()} (${esc(db.settings.currency)}, opcjonalnie)`, 'inputmode="decimal" placeholder="Np. 18 za niekupioną paczkę"')}
      <label for="f-note">Notatka (opcjonalnie)</label><textarea class="f" id="f-note" data-f="note" maxlength="500" placeholder="Twój opis lub motywacja...">${esc(d.note)}</textarea>
      ${err}${B('saveGoal', d.id ? 'Zapisz zmiany' : 'Dodaj cel')}`;
  },
  goal() {
    const g = goal(cur().id), s = st(g), tab = cur().tab || 'p', q = L.isQty(g), p = L.per(g), u = now(g), v = p === 'day' ? L.value(g, ent(g)[today()]) ?? 0 : u?.sum ?? 0, t = stat(g, today()), bad = q && u?.s === 'fail';
    let h = `<div class="top">${B('back', I('arrow-left'), 'ib', 'aria-label="Wstecz"')}<span style="flex:1"></span>${B('edit', I('pencil-outline'), 'ib', 'aria-label="Edytuj"')}${B('menu', I('dots-vertical'), 'ib', 'aria-label="Więcej opcji"')}</div>
      <div class="row" style="margin-bottom:12px">${ic(g)}<h1>${esc(g.name)}</h1></div>
      <div class="tabs">${[['p', 'Postęp'], ['k', 'Kalendarz'], ['s', 'Statystyki']].map(([k, l]) => B('tab', l, tab === k ? 'a' : '', `data-v="${k}" aria-pressed="${tab === k}"`)).join('')}</div>`;
    if (tab === 'k') return h + calendar(g);
    if (tab === 's') return h + rows(s, g) + hist(g);
    const left = g.target - v, isDots = g.track === 'dots', sc = isDots && dotScore(g, s);
    h += `<div style="text-align:center;margin-bottom:16px">${q ? `<p class="dim">${PER[p][2]}</p><div class="big ${bad ? 'r' : ''}" style="font-size:38px">${val(g, v)}<span class="of"> / ${val(g, g.target)}</span></div><p>${left > 0 ? `Pozostało: ${val(g, left)}` : left === 0 || L.dir(g) === 'min' ? 'Osiągnięto' : `Przekroczono o ${val(g, -left)}`}</p>${bar(g.target ? v / g.target : v ? 1 : 0, bad)}`
      : isDots ? `<div class="big" style="font-size:46px">${sc[0]} / ${sc[1]}</div><p class="dim">udanych dni${s.total ? '' : ' w tym miesiącu'}</p>` : `<div class="big" style="font-size:46px">${days(s.current)}</div><p class="dim">Aktualna seria</p>`}</div>`;
    if (isDots) h += `<div class="card">${dots(g, true)}<div class="leg" style="margin-bottom:0"><small><i style="background:var(--btn);border-color:var(--btn)"></i>Udane: ${s.ok}</small><small><i style="background:var(--red);border-color:var(--red)"></i>Nieudane: ${s.fail}</small><small><i></i>Bez wpisu: ${s.missed}</small></div></div>`;
    if (g.track === 'phone') h += B('go', I('information-outline') + 'Automatyczny pomiar', 'btn alt', 'data-v="usage" style="margin-bottom:12px"');
    if (!isDots) h += `<div class="card"><div class="row sp"><b>Postęp całkowity</b><b class="g">${s.total ? pc(s.progress) : 'bez limitu'}</b></div>${s.total ? bar(s.progress) + `<small>${s.done} / ${cnt(g, s.total)}, koniec ${fd(L.endDate(g))}</small>` : `<small>Udane: ${cnt(g, s.ok)}</small>`}</div>`;
    h += `<div class="grid"><div class="card">${I('trophy', 'g')}<b>${s.next ? days(s.next) : '90+ dni'}</b><small>${s.next ? 'Następny kamień' : 'Wszystkie zdobyte'}</small></div><div class="card">${I('flash', 'g')}<b>${s.next ? days(s.next - s.mile) : days(s.mile)}</b><small>${s.next ? 'Brakuje do kamienia' : isDots ? 'Udane dni' : 'Aktualna seria'}</small></div></div>
      ${g.money ? `<div class="card row">${I('piggy-bank', 'g')}<span class="x">Zaoszczędzone</span><b class="g" style="font-size:22px">${money(s.saved)}</b></div>` : ''}
      ${g.note ? `<div class="card"><small>Notatka</small><p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(g.note)}</p></div>` : ''}`;
    if (g.archivedAt) return h + `<p class="dim">W archiwum od ${fd(g.archivedAt)}.</p>` + B('unarch', 'Przywróć cel');
    if (t === 'out') return h + '<p class="g">Cel zakończony. Świetna robota!</p>' + B('arch', 'Przenieś do archiwum');
    const at = `data-id="${g.id}" data-d="${today()}" `;
    if (q) return h + B('day', 'Wpisz dzisiejszą wartość', 'btn', at);
    return h + (t === 'pending' ? '<h2 style="text-align:center">Jak poszło dzisiaj?</h2>' + yesno(g, at) : B('day', (t === 'ok' ? I('check-bold') + 'Dziś się udało, zmień' : I('close-thick') + 'Dziś się nie udało, zmień'), 'btn alt', at));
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
      ${[[pc(L.rate(gs, db.entries, from, t, t).rate), 'Skuteczność'], [gs.length, 'Aktywne cele'], [days(Math.max(...all.map(x => x[1].bestMile))), 'Najlepszy wynik'], [L.rate(gs, db.entries, from, t, t).ok, 'Sukcesy']].map(([a, l]) => `<div class="card"><b class="g">${a}</b><small>${l}</small></div>`).join('')}</div>
      <div class="card">${area(b.map(x => ({ l: x.l, v: L.rate(gs, db.entries, x.from, x.to, t).rate })))}</div>
      ${saved ? `<div class="card row">${I('piggy-bank', 'g')}<span class="x">Zaoszczędzone łącznie</span><b class="g">${money(saved)}</b></div>` : ''}
      <h2>Każdy cel</h2><div class="card list">${gs.map(g => { const r = L.rate([g], db.entries, from, t, t).rate; return `<button type="button" class="row" data-a="open" data-id="${g.id}" data-v="s">${ic(g)}<span class="x">${esc(g.name)}${bar(r ?? 0)}</span><b>${pc(r)}</b></button>`; }).join('')}</div>`;
  },
  awards() {
    if (!db.goals.length) return head('Osiągnięcia', 'trophy') + empty('Pierwsze osiągnięcie zdobędziesz po 7 dniach serii.');
    const g = goal(ui.award), gs = g ? [g] : db.goals, N = { 7: ['Pierwszy krok', 'tydzień na plus'], 14: ['Dwa tygodnie', '14 dni konsekwencji'], 30: ['Miesiąc dla siebie', '30 dni wytrwałości'], 60: ['Dwa miesiące', '60 dni zmiany'], 90: ['Trzy miesiące', '90 dni nowego nawyku'] };
    const best = Math.max(...gs.map(x => st(x).bestMile));
    return head('Osiągnięcia', 'trophy') + `<select class="f" id="ag" data-c="award" aria-label="Cel" style="margin-bottom:14px"><option value="">Wszystkie cele</option>${db.goals.map(x => `<option value="${x.id}" ${x === g ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
      ${L.MILESTONES.map(m => { const who = gs.filter(x => st(x).bestMile >= m); return `<div class="card row"><span class="medal ${who.length ? m === 30 ? 'y gold' : 'y' : ''}">${m}</span><div class="x"><b>${N[m][0]}</b><br><small>${who.length ? esc(who.map(x => x.name).join(', ')) : N[m][1]}</small>${who.length ? '' : bar(best / m) + `<small>${best} / ${m} dni</small>`}</div>${I(who.length ? 'check-bold' : 'lock', who.length ? 'g' : 'dim')}</div>`; }).join('')}`;
  },
  settings() {
    const s = db.settings, it = (v, i, a, b) => B('go', `${I(i)}<span class="x">${a}<br><small>${b}</small></span>${I('chevron-right')}`, 'row', `data-v="${v}"`);
    return head('Ustawienia', 'cog') + `<div class="card row">${I('weather-night')}<span class="x">Ciemny motyw</span>${sw('theme', s.theme === 'dark', 'Ciemny motyw')}</div><div class="card row">${I('party-popper')}<span class="x">Pochwały i konfetti</span>${sw('praise', s.praise !== false, 'Pochwały i konfetti')}</div><div class="card list">
      ${it('reminders', 'bell-outline', 'Przypomnienia', s.reminders ? 'Włączone' : 'Wyłączone')}${it('backup', 'cloud-outline', 'Kopia zapasowa', 'Zapis i przywracanie danych')}${it('export', 'download', 'Eksport danych', 'CSV / JSON')}
      ${it('units', 'cube-outline', 'Jednostki i waluta', esc(s.units.join(', ')))}${it('date', 'calendar', 'Format daty', fd(today()))}${it('usage', 'cellphone', 'Pomiar czasu telefonu', 'Uprawnienia i zasady')}${it('archive', 'archive-outline', 'Archiwum', `Cele: ${db.goals.filter(g => g.archivedAt).length}`)}${it('about', 'information-outline', 'O aplikacji', 'Makieta 0.2')}</div>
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
    <div class="card"><b>Co odczytamy</b><p class="dim">Łączny czas w wybranych aplikacjach, pokazany jako jedna suma. Bez treści i wiadomości. Dane zostają w telefonie.</p></div><div class="card"><b>Bez zgody</b><p class="dim">Wszystko działa dalej, tylko czas wpisujesz ręcznie. Zgodę możesz cofnąć w każdej chwili.</p></div>`,
  archive: () => head('Archiwum') + (db.goals.filter(g => g.archivedAt).map(g => `<div class="card row">${ic(g)}<button type="button" class="x" data-a="open" data-id="${g.id}"><b>${esc(g.name)}</b><br><small>Udane: ${cnt(g, st(g).ok)}</small></button>${B('unarch', I('restore'), 'ib', `data-id="${g.id}" aria-label="Przywróć ${esc(g.name)}"`)}</div>`).join('') || '<p class="dim">Archiwum jest puste.</p>'),
  about: () => head('O aplikacji') + '<div class="card"><b>30 Dni dla Siebie</b><p class="dim">Działająca makieta, wersja 0.2. Bez konta i bez wysyłania danych. Wpisy są zapisywane tylko w tej przeglądarce.</p></div>',
};
// Czas podaje się w godzinach i minutach, zapis zawsze w minutach
const hm = d => d.track === 'phone' || (!d.other && d.unit === 'min');
const targetOf = d => { if (!hm(d)) return num(d.target); const h = num(d.th || 0), m = num(d.tm || 0); return h == null || m == null || !(String(d.th) + d.tm).trim() ? null : Math.round(h * 60 + m); };
const hint = d => { const v = targetOf(d); if (!v || d.period === 'day') return ''; const x = v / (d.period === 'week' ? 7 : 30); return `To średnio ${hm(d) ? L.time(x) : `${n(x)} ${esc(d.unit)}`} dziennie. Wpisy zsumują się same.`; };
const out = t => B('copy', I('content-copy') + 'Kopiuj ' + t.toUpperCase(), 'btn', `data-v="${t}"`) + (self === top ? B('dl', I('download') + 'Pobierz plik ' + t.toUpperCase(), 'btn alt', `data-v="${t}"`) : '');
const dump = t => t === 'csv' ? L.csv(db) : JSON.stringify({ version: 1, goals: db.goals, entries: db.entries, settings: db.settings }, null, 1);
const rows = (s, g) => `<div class="card list">${[...(g.track === 'dots' ? [['Wynik', dotScore(g, s).join(' / ') + ' dni']] : [['Aktualna seria', cnt(g, s.current)]]), ['Najdłuższa seria', cnt(g, s.longest)], ['Łącznie udane', cnt(g, s.ok)], ['Nieudane', cnt(g, s.fail)], ['Bez danych', cnt(g, s.missed)], ['Skuteczność', pc(s.rate)], ['Realizacja celu', s.total ? pc(s.progress) : 'bez limitu'], ...(g.money ? [['Zaoszczędzone', money(s.saved)]] : [])].map(([a, b]) => `<div class="row sp"><span>${a}</span><b>${b}</b></div>`).join('')}</div>`;
function calendar(g) {
  const qp = L.per(g) !== 'day', [y, m] = ui.month.split('-').map(Number), first = L.key(new Date(y, m - 1, 1)), off = (L.parse(first).getDay() + 6) % 7, len = new Date(y, m, 0).getDate();
  return `<div class="row sp" style="margin-bottom:10px">${B('mon', I('chevron-left'), 'ib', 'data-v="-1" aria-label="Poprzedni miesiąc"')}<b>${MONN[m - 1]} ${y}</b>${B('mon', I('chevron-right'), 'ib', 'data-v="1" aria-label="Następny miesiąc"')}</div>
    <div class="cal">${WD.map(w => `<small>${w}</small>`).join('')}${'<span></span>'.repeat(off)}${Array.from({ length: len }, (_, i) => { const d = L.add(first, i), s = stat(g, d), N = { ok: 'udany', fail: 'nieudany', none: 'brak danych', pending: 'dziś', out: 'poza celem', val: 'wpis ' + val(g, L.value(g, ent(g)[d]) ?? 0) }; return B('day', i + 1, `d ${s} ${d === today() ? 'now' : ''}`, `data-id="${g.id}" data-d="${d}" aria-label="${i + 1}, ${N[s]}" ${s === 'out' || g.archivedAt ? 'disabled' : ''}`); }).join('')}</div>
    <div class="leg">${qp ? '<small><i style="background:var(--soft);border-color:var(--green)"></i>Dzień z wpisem</small>' : '<small><i style="background:var(--btn);border-color:var(--btn)"></i>Udany</small><small><i style="background:var(--red);border-color:var(--red)"></i>Nieudany</small>'}<small><i></i>Brak danych</small></div><p class="dim">Dotknij dnia, aby go uzupełnić lub poprawić.</p>${qp ? `<h2>${L.per(g) === 'week' ? 'Tygodnie' : 'Miesiące'}</h2><div class="card list">${L.units(g, ent(g), today()).filter(u => u.from.slice(0, 7) <= ui.month && u.to.slice(0, 7) >= ui.month).map(u => `<div class="row sp"><span>${u.from.slice(8)}.${u.from.slice(5, 7)} – ${u.to.slice(8)}.${u.to.slice(5, 7)}<br><small>${{ ok: 'udany', fail: 'nieudany', none: 'brak danych', pending: 'w toku', out: 'niepełny, nie liczy się' }[u.s]}</small></span><b class="${u.s === 'fail' ? 'r' : u.s === 'ok' ? 'g' : ''}">${val(g, u.sum)} / ${val(g, g.target)}</b></div>`).join('') || 'Brak danych w tym miesiącu.'}</div>` : ''}`;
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
  if (L.per(g) !== 'day') { const wk = L.per(g) === 'week', p = L.units(g, ent(g), t).slice(wk ? -6 : -4).map(u => ({ l: wk ? u.from.slice(8) + '.' + u.from.slice(5, 7) : MONN[+u.from.slice(5, 7) - 1].slice(0, 3), v: u.sum, bad: u.s === 'fail' })); h = `<h2>Ostatnie ${wk ? 'tygodnie' : 'miesiące'}</h2><div class="card">${bars(p, Math.max(g.target, 1, ...p.map(x => x.v)), g.target, v => g.unit === 'min' ? L.time(v) : n(v))}<small>Linia przerywana: ${val(g, g.target)}</small></div>`; }
  else if (L.isQty(g)) { const p = Array.from({ length: 7 }, (_, i) => { const d = L.add(t, i - 6); return { l: WD[(L.parse(d).getDay() + 6) % 7], v: L.value(g, ent(g)[d]), bad: stat(g, d) === 'fail' }; }); h = `<h2>Ostatnie 7 dni (${esc(g.unit)})</h2><div class="card">${bars(p, Math.max(g.target, 1, ...p.map(x => x.v || 0)), g.target, n)}<small>Linia przerywana: ${val(g, g.target)}</small></div>`; }
  return h + `<h2>Skuteczność</h2>${seg('hist', [['week', 'Tygodnie'], ['month', 'Miesiące']], ui.hist)}<div class="card">${bars(b, 1, null, pc)}</div>`;
}
function sheetHtml() {
  if (sheet.type === 'menu') { const g = goal(cur().id); return `<h1 style="margin-bottom:12px">${esc(g.name)}</h1>${g.archivedAt ? B('unarch', 'Przywróć z archiwum', 'btn alt') : B('restart', I('restart') + 'Zacznij licznik od nowa', 'btn alt') + B('arch', I('archive-outline') + 'Archiwizuj', 'btn alt')}${B('del', I('delete-outline') + 'Usuń cel i historię', 'btn bad')}${B('close', 'Anuluj', 'btn alt')}`; }
  const g = goal(sheet.id), q = L.isQty(g), isMin = g.unit === 'min', t = sheet.d === today();
  return `<h1>${esc(g.name)}</h1><p class="dim">${t ? 'Dzisiaj, ' : ''}${fd(sheet.d)}</p>${q ? `<div class="num">${B('inc', I('minus'), '', 'data-v="-1" aria-label="Mniej"')}<input class="f" id="sv" data-s="v" inputmode="decimal" value="${esc(sheet.v)}" aria-label="Wartość, ${esc(g.unit)}">${B('inc', I('plus'), '', 'data-v="1" aria-label="Więcej"')}</div>
    ${isMin ? `<div class="chips eq">${[15, 30, 60, 120].map(x => B('plus', '+' + L.time(x), 'chip', `data-v="${x}"`)).join('')}</div>` : ''}<p id="sum" style="text-align:center;margin-top:12px">${sumText()}</p>` + (sheet.err ? `<p class="err" role="alert">${sheet.err}</p>` : '') + B('saveDay', 'Zapisz')
    : `<h2 style="text-align:center">${t ? 'Jak poszło dzisiaj?' : 'Jak poszło tego dnia?'}</h2>` + yesno(g, '')}${ent(g)[sheet.d] ? B('mark', g.track === 'streak' && !t ? 'Cofnij oznaczenie (liczy się jako udany)' : 'Wyczyść wpis', 'btn alt', 'data-v=""') : ''}${B('close', 'Anuluj', 'btn alt')}`;
}
// Podsumowanie na żywo w okienku dnia, z przeliczeniem na godziny
function sumText() {
  const g = goal(sheet.id), v = num(sheet.v) ?? 0, p = L.per(g), u = L.units(g, ent(g), today()).find(x => x.from <= sheet.d && x.to >= sheet.d);
  const all = p === 'day' ? v : (u?.sum ?? 0) - (L.value(g, ent(g)[sheet.d]) ?? 0) + v;
  return `Tego dnia: <b>${val(g, v)}</b><br>${p === 'day' ? (L.dir(g) === 'min' ? 'Cel' : 'Limit') : p === 'week' ? 'Cały tydzień' : 'Cały miesiąc'}: <b class="${L.dir(g) === 'max' && all > g.target ? 'r' : 'g'}">${p === 'day' ? '' : val(g, all) + ' / '}${val(g, g.target)}</b>`;
}
let lastView = '';
function render() {
  const c = cur(), id = c.s + (c.id || '') + (c.tab || '') + (c.s === 'form' ? draft.step1 : ''), y = id === lastView ? $('main')?.scrollTop : 0, sy = $('.sheet')?.scrollTop, f = document.activeElement?.id; lastView = id;
  document.documentElement.classList.toggle('light', db.settings.theme === 'light');
  const root = stack[0].s, showNav = c.s !== 'form';
  app.innerHTML = `<main>${V[c.s]()}</main>${c.s === 'home' && !order && active().length ? B('new', I('plus'), 'fab', 'aria-label="Dodaj cel"') : ''}
    ${showNav ? `<nav>${[['home', 'home', 'Start'], ['stats', 'chart-bar', 'Statystyki'], ['calendar', 'calendar-month', 'Kalendarz'], ['awards', 'trophy', 'Osiągnięcia'], ['settings', 'cog', 'Ustawienia']].map(([s, i, l]) => B('nav', I(i) + l, root === s ? 'a' : '', `data-v="${s}" ${root === s ? 'aria-current="page"' : ''}`)).join('')}</nav>` : ''}
    ${sheet ? `<div class="shade"><div class="sheet" role="dialog" aria-modal="true">${sheetHtml()}</div></div>` : ''}
    ${win ? `<div class="win" role="dialog" aria-modal="true">${Array.from({ length: 22 }, (_, i) => `<i class="k" style="left:${i * 47 % 100}%;animation-delay:-${i * 7 % 35 / 10}s;background:${Object.values(COLORS)[i % 6]}"></i>`).join('')}${I('trophy', 'cup')}<h1>${win.h}</h1><p style="font-size:30px;font-weight:700;overflow-wrap:anywhere">${win.title}</p><p style="margin:12px 0 24px">${win.sub}</p>${B('winok', I('check-bold') + 'Super!')}${B('share', I('share-variant') + 'Udostępnij', 'btn alt')}</div>` : ''}
    ${toast?.praise && !win ? `<div class="praise ${toast.praise.k} ${toast.praise.seen ? 'still' : ''}" role="status">${toast.praise.k === 'ok' ? Array.from({ length: 14 }, (_, i) => `<i class="k" style="left:${i * 37 % 100}%;animation-delay:-${i * 5 % 12 / 10}s;background:${Object.values(COLORS)[i % 6]}"></i>`).join('') : ''}${I(toast.praise.k === 'fail' ? 'heart' : 'party-popper')}<div class="x"><b>${toast.praise.h}</b><span>${toast.praise.t}</span></div>${B('undo', 'Cofnij', '')}</div>` : toast ? `<div class="toast" role="status"><span>${toast.m}</span>${toast.undo ? B('undo', 'Cofnij', '') : ''}</div>` : ''}`;
  if (toast?.praise) toast.praise.seen = true;
  $('main').scrollTop = y || 0; if (sheet && sy) $('.sheet').scrollTop = sy; if (f) document.getElementById(f)?.focus({ preventScroll: true });
}
const say = (m, undo, ms = 5000) => { toast = { m, undo }; clearTimeout(toastT); toastT = setTimeout(() => { toast = null; document.querySelectorAll('.toast,.praise').forEach(x => x.remove()); }, ms); };
// Każda zmiana danych: migawka -> zmiana -> zapis -> możliwość cofnięcia
const change = (m, fn) => { const before = JSON.stringify(db); fn(); save(); say(m, before); };
function setDay(g, d, e, m) {
  const was = st(g), before = doneToday(g), hadFail = d === today() && was.current === 0 && was.fail > 0;
  let p = null;
  change(m, () => {
    const all = db.entries[g.id] ||= {}; if (e) all[d] = e; else delete all[d];
    const s = st(g), r = L.reached(s.mile), isDots = g.track === 'dots', u = L.units(g, all, today()).find(x => x.from <= d && x.to >= d);
    const up = s.done > was.done, half = s.total >= 10 ? Math.ceil(s.total / 2) : 0, name = esc(g.name);
    if (e && s.done > 0 && ((s.finished && !was.finished) || (s.total && s.done >= s.total && was.done < s.total)))
      win = { h: praise('win'), title: `${name}: ${s.done} / ${cnt(g, s.total)}`, sub: s.done >= s.total ? 'Cel ukończony w całości. Świetna robota!' : 'Cel zakończony. Każdy udany dzień się liczy!' };
    else if (r > (g.celebrated || 0) && s.mile > was.mile) win = { h: praise('win'), title: `${days(r)}: ${name}`, sub: { 7: 'Pierwszy tydzień za Tobą. Tak trzymaj!', 14: 'Dwa tygodnie. Dobrze Ci idzie!', 30: 'Cały miesiąc dla siebie. Świetna robota!', 60: 'Dwa miesiące. To już nawyk!', 90: 'Trzy miesiące. Wielka zmiana!' }[r] };
    else if (up && half && s.done >= half && was.done < half) win = { h: 'Połowa drogi!', title: `${name}: ${s.done} / ${cnt(g, s.total)}`, sub: 'Druga połowa jest Twoja. Oby tak dalej!' };
    if (win) win.text = `${g.name}: ${s.done} udanych. 30 Dni dla Siebie`;
    g.celebrated = r;
    const gs = active(), ok = e && (u?.s === 'ok' || (d === today() && doneToday(g))), score = isDots ? `${dotScore(g, s).join(' / ')} dni` : L.per(g) !== 'day' ? `${PER[L.per(g)][2]}: ${val(g, u?.sum ?? 0)} / ${val(g, g.target)}` : `Seria: ${cnt(g, s.current)}`;
    if (e && u?.s === 'fail') p = { k: 'fail', h: praise('fail'), t: s.ok ? `Udane do tej pory: ${cnt(g, s.ok)}. Zostają w historii.` : 'Każdy dzień to nowa szansa.' };
    else if (ok) { const full = d === today() && !before && gs.length > 1 && gs.every(doneToday); p = { k: 'ok', h: praise(full ? 'all' : !isDots && s.current > was.longest && was.longest > 0 ? 'record' : hadFail ? 'back' : 'ok'), t: full ? `Wszystkie cele: ${gs.length} / ${gs.length}` : score }; }
    else if (e && L.isQty(g) && L.dir(g) === 'min') p = { k: 'part', h: 'Dobry krok!', t: `Zostało ${val(g, Math.max(0, g.target - (u?.sum ?? 0)))}` };
  });
  if (p && db.settings.praise !== false) { toast.praise = p; }
}
const copy = async (t, m) => { try { await navigator.clipboard.writeText(t); say(m); } catch { say('Przeglądarka zablokowała kopiowanie.'); } render(); };
const openDay = (g, d) => { const e = ent(g)[d]; sheet = { type: 'day', id: g.id, d, v: L.value(g, e) ?? 0 }; };
function doRestore(t) { try { const x = L.restore(t, BLANK); change('Dane przywrócone.', () => { db = x; }); stack = [{ s: 'home' }]; } catch (e) { say(esc(e.message)); } render(); }
const A = {
  nav: d => { stack = [{ s: d.v }]; order = false; }, back: () => { if (cur().s === 'form' && !draft.step1) { draft.step1 = true; draft.err = ''; } else if (stack.length > 1) stack.pop(); }, go: d => stack.push({ s: d.v }),
  open: d => { ui.month = today().slice(0, 7); stack.push({ s: 'goal', id: d.id, tab: d.v }); }, tab: d => { cur().tab = d.v; }, order: () => { order = !order; },
  up: d => move(d.id, -1), down: d => move(d.id, 1),
  tick: d => openDay(goal(d.id), today()), day: d => openDay(goal(d.id), d.d),  close: () => { sheet = null; }, menu: () => { sheet = { type: 'menu' }; },
  mark: d => { const g = goal(d.id || sheet.id), day = d.d || sheet.d; sheet = null; setDay(g, day, d.v ? { s: d.v } : null, d.v ? 'Zapisano.' : 'Wpis usunięty.'); },
  plus: d => { sheet.v = (num(sheet.v) ?? 0) + +d.v; }, praise: () => { db.settings.praise = db.settings.praise === false; save(); },
  inc: d => { sheet.v = Math.max(0, +((num(sheet.v) ?? 0) + d.v * (goal(sheet.id).step || 1)).toFixed(2)); },
  saveDay: () => {
    const g = goal(sheet.id), s = sheet, v = num(s.v); if (v == null) { s.err = 'Wpisz liczbę.'; return; } const e = { v };
    sheet = null; setDay(g, s.d, e, 'Zapisano.');
  },
  new: () => { draft = { step1: true, name: '', kind: 'avoid', track: 'streak', direction: 'max', period: 'day', target: '', th: '', tm: '', unit: 'min', other: false, dur: '30', start: today(), end: '', icon: 'leaf', color: '#22c55e', rem: false, time: '20:00', money: '', note: '' }; stack.push({ s: 'form' }); },
  edit: () => { const g = goal(cur().id); draft = { ...clone(g), step1: true, direction: g.direction || 'max', period: g.period || 'day', other: L.isQty(g) && !db.settings.units.includes(g.unit), unit: g.unit || 'min', target: g.target || '', th: Math.floor(g.target / 60) || '', tm: g.target % 60 || '', money: g.money || '', dur: g.days ? String(g.days) : g.end ? 'date' : '0', rem: !!g.reminder, time: g.reminder || '20:00', end: g.end || '' }; stack.push({ s: 'form' }); },
  kind: d => { draft.kind = d.v; if (!BY_KIND[d.v].includes(draft.track)) draft.track = BY_KIND[d.v][0]; draft.direction = d.v === 'do' ? 'min' : 'max'; }, track: d => { draft.track = d.v; },
  dir: d => { draft.direction = d.v; }, unit: d => { draft.unit = d.v; draft.other = false; }, dur: d => { draft.dur = d.v; }, icon: d => { draft.icon = d.v; }, color: d => { draft.color = d.v; }, rem: () => { draft.rem = !draft.rem; },
  per: d => { draft.period = d.v; }, other: () => { draft.other = true; draft.unit = ''; },
  next: () => {
    const d = draft, v = L.isQty(d) ? targetOf(d) : 1; d.err = !d.name.trim() ? 'Podaj nazwę celu.' : v == null || (L.dir(d) === 'min' && !v) ? 'Podaj wartość (liczbę).' : L.isQty(d) && d.track !== 'phone' && !d.unit.trim() ? 'Podaj jednostkę.' : '';
    if (!d.err) d.step1 = false;
  },
  saveGoal: () => {
    const d = draft; d.err = !d.start || d.start > today() ? 'Data rozpoczęcia nie może być w przyszłości.' : d.dur === 'date' && (!d.end || d.end < d.start) ? 'Data zakończenia musi być po rozpoczęciu.' : d.rem && !d.time ? 'Podaj godzinę przypomnienia.' : String(d.money).trim() && num(d.money) == null ? 'Oszczędność musi być liczbą.' : ''; if (d.err) return;
    const old = d.id && goal(d.id), q = L.isQty(d), target = q ? targetOf(d) : 0, g = { id: d.id || uid(), name: d.name.trim(), kind: d.kind, track: d.track, direction: d.direction, target, unit: d.track === 'phone' ? 'min' : q ? d.unit.trim() : '', period: q ? d.period : 'day', step: target >= 20 ? 5 : target > 0 && target < 3 ? .5 : 1,
      days: +d.dur || null, end: d.dur === 'date' ? d.end : null, start: d.start, icon: d.icon, color: d.color, reminder: d.rem ? d.time : null, money: num(d.money) || 0, note: d.note.trim(),
      restartAt: old?.restartAt > d.start ? old.restartAt : null, archivedAt: old?.archivedAt || null, celebrated: old?.celebrated || 0 };
    change(old ? 'Zmiany zapisane.' : 'Cel dodany.', () => { if (old) db.goals[db.goals.indexOf(old)] = g; else { db.goals.push(g); db.entries[g.id] = {}; } g.celebrated = L.reached(st(g).mile); }); stack.pop();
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
app.addEventListener('input', e => { const t = e.target, d = t.dataset; if (d.f) draft[d.f] = t.value; else if (d.s) { sheet.v = t.value; $('#sum').innerHTML = sumText(); } if (d.f && $('#hint')) $('#hint').innerHTML = hint(draft); });
app.addEventListener('change', async e => { const t = e.target, d = t.dataset; if (d.c) { ui[d.c] = t.value; render(); } else if (d.r) { const g = goal(d.r); if (g.reminder && t.value) { g.reminder = t.value; save(); } } else if (t.id === 'file' && t.files[0]) doRestore(await t.files[0].text()); });
addEventListener('keydown', e => { if (e.key === 'Escape') { if (win) win = null; else if (sheet) sheet = null; else A.back(); render(); } });
// Przypomnienia (tylko przy otwartej stronie) i przejście przez północ
const shown = {}; let day = today();
setInterval(() => {
  if (day !== today()) { day = today(); if (!sheet && cur().s !== 'form') render(); }
  const d = new Date(), hm = d.toTimeString().slice(0, 5); if (!db.settings.reminders) return;
  const due = active().filter(g => g.reminder === hm && shown[g.id] !== day + hm && stat(g, day) === 'pending'); if (!due.length) return;
  due.forEach(g => { shown[g.id] = day + hm; }); say('Przypomnienie: ' + esc(due.map(g => g.name).join(', ')), null, 20000); document.querySelectorAll('.toast,.praise').forEach(x => x.remove()); app.insertAdjacentHTML('beforeend', `<div class="toast" role="status"><span>${toast.m}</span></div>`);
}, 5000);
const hot = self.claude?.hot, start = s => { if (s?.stack) ({ stack, draft, ui } = s); if (cur().id && !goal(cur().id)) stack = [{ s: 'home' }]; save(); render(); };
hot?.snapshot(() => ({ stack, draft, ui })); hot?.ready ? hot.ready(start) : start(hot?.data);
}
