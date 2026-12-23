import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { change, useStore } from '../data/store';
import { add, dm, fmtDate, MONTHS, today, WD, weekday } from '../domain/dates';
import { cnt, days, n, pc, PER, val } from '../domain/format';
import { owed, dir, endDate, isQty, monthStart, per, rate, score, stats, status, unitAt, units, value } from '../domain/goals';
import type { Entries, Goal } from '../domain/types';
import { Calendar, Dots, YesNo } from '../ui/goal';
import { Avatar, Bar, Bars, Btn, Card, Grow, H2, Icon, IconBtn, Page, Row, Seg, Txt, useNav, useT } from '../ui/kit';
import { Sheet } from './Sheets';
const Line = ({ a, b }: { a: string; b: string | number }) => { const t = useT(); return <Row style={{ minHeight: 46, justifyContent: 'space-between', borderBottomWidth: 1, borderColor: t.line }}><Txt style={{ flexShrink: 1 }}>{a}</Txt><Txt b>{b}</Txt></Row>; };
const Tile = ({ icon, a, b }: { icon: string; a: string; b: string }) => { const t = useT(); return <Card style={{ flex: 1 }}><Icon name={icon} color={t.green} /><Txt b size={21}>{a}</Txt><Txt dim size={14}>{b}</Txt></Card>; };

export function GoalScreen({ id, tab: first = 'p' }: { id: string; tab?: 'p' | 'k' | 's' }) {
  const { db, day } = useStore(), t = useT(), nav = useNav(), [tab, setTab] = useState(first), [menu, setMenu] = useState(false), g = db.goals.find(x => x.id === id);
  if (!g) return null;
  const e = db.entries[id] ?? {}, s = stats(g, e, day), q = isQty(g), p = per(g), u = unitAt(g, e, day, day), v = p === 'day' ? value(e[day]) ?? 0 : u?.sum ?? 0, st = status(g, e, day, day), bad = q && u?.s === 'fail', left = g.target - v, isDots = g.view === 'dots', [a, b] = isDots ? score(g, e, day) : [0, 0], money = (x: number) => `${n(x)} ${db.settings.currency}`;
  const archive = (at: string | null) => { setMenu(false); change(d => { d.goals.find(x => x.id === id)!.archivedAt = at; }, at ? 'Cel w archiwum.' : 'Cel przywrócony.'); if (at) nav.back(); };
  const restart = () => { setMenu(false); change(d => { const x = d.goals.find(y => y.id === id)!; x.restartAt = day > x.start ? day : null; x.celebrated = 0; if (x.end && x.end < day) x.end = null; if (!q) delete d.entries[id][day]; }, 'Licznik zaczyna od nowa. Historia zostaje.'); };
  const remove = () => { setMenu(false); change(d => { d.goals = d.goals.filter(x => x.id !== id); delete d.entries[id]; }, 'Cel usunięty.'); nav.back(); };
  return <View style={{ flex: 1 }}><Page>
    <Row style={{ justifyContent: 'space-between', gap: 0 }}><IconBtn icon="arrow-left" label="Wstecz" on={nav.back} /><Row style={{ gap: 0 }}><IconBtn icon="pencil-outline" label="Edytuj" on={() => nav.push({ s: 'form', id })} /><IconBtn icon="dots-vertical" label="Więcej opcji" on={() => setMenu(true)} /></Row></Row>
    <Row style={{ marginBottom: 10 }}><Avatar icon={g.icon} color={g.color} /><Txt b size={26} style={{ flex: 1 }}>{g.name}</Txt></Row>
    <Row style={{ gap: 0, borderBottomWidth: 1, borderColor: t.line, marginBottom: 16 }}>{([['p', 'Postęp'], ['k', 'Kalendarz'], ['s', 'Statystyki']] as const).map(([k, l]) => <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} onPress={() => setTab(k)} style={{ flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderColor: tab === k ? t.green : 'transparent' }}><Txt b={tab === k} g={tab === k} dim={tab !== k}>{l}</Txt></Pressable>)}</Row>
    {tab === 'k' ? <Calendar g={g} e={e} /> : tab === 's' ? <>
      <Card style={{ paddingVertical: 4 }}>{isDots ? <Line a="Wynik" b={`${a} / ${b} ${PER[p][2]}`} /> : <Line a="Aktualna seria" b={cnt(g, s.current)} />}<Line a="Najdłuższa seria" b={cnt(g, s.longest)} /><Line a="Łącznie udane" b={cnt(g, s.ok)} /><Line a="Nieudane" b={cnt(g, s.fail)} /><Line a="Bez wpisu" b={cnt(g, s.missed)} /><Line a="Skuteczność" b={pc(s.rate)} /><Line a="Realizacja celu" b={s.total ? pc(s.progress) : 'bez limitu'} />
        {g.track === 'custom' ? <><Line a="Suma wpisów" b={val(g, s.sum)} /><Line a="Średnio na wpis" b={val(g, s.avg)} /><Line a="Najwięcej w dniu" b={val(g, s.max)} /><Line a="Najmniej w dniu" b={val(g, s.min)} /></> : null}{g.money ? <Line a="Zaoszczędzone" b={money(s.saved)} /> : null}</Card><History g={g} e={e} /></>
    : <>
      <View style={{ alignItems: 'center', marginBottom: 16 }}>{q ? <><Txt dim>{PER[p][1]}</Txt><Txt b c size={38} g={!bad} r={bad}>{val(g, v)}<Txt dim size={22}>  / {val(g, g.target)}</Txt></Txt><Txt>{left > 0 ? `Pozostało: ${val(g, left)}` : left === 0 || dir(g) === 'min' ? 'Osiągnięto' : `Przekroczono o ${val(g, -left)}`}</Txt>{p !== 'day' || !isDots ? <View style={{ alignSelf: 'stretch' }}><Bar v={g.target ? v / g.target : v ? 1 : 0} bad={bad} /></View> : null}</>
        : isDots ? <><Txt b g size={46}>{a} / {b}</Txt><Txt dim>udanych dni{s.total ? '' : ' w tym miesiącu'}</Txt></> : <><Txt b g size={46}>{days(s.current)}</Txt><Txt dim>Aktualna seria</Txt></>}</View>
      {isDots ? <Card><Row style={{ justifyContent: 'space-between', marginBottom: 8 }}><Txt b>Kropki</Txt><Txt b g>{a} / {b} {PER[p][2]}</Txt></Row><Dots g={g} e={e} big /><Row style={{ flexWrap: 'wrap', marginTop: 10 }}><Txt g size={14}>Udane: {s.ok}</Txt><Txt r size={14}>Nieudane: {s.fail}</Txt><Txt dim size={14}>Bez wpisu: {s.missed}</Txt></Row></Card>
        : <Card><Row style={{ justifyContent: 'space-between' }}><Txt b>Postęp całkowity</Txt><Txt b g>{s.total ? pc(s.progress) : 'bez limitu'}</Txt></Row>{s.total ? <><Bar v={s.progress!} /><Txt dim size={14}>{s.done} / {cnt(g, s.total)}, koniec {fmtDate(endDate(g)!, db.settings.dateFormat)}</Txt></> : <Txt dim size={14}>Udane: {cnt(g, s.ok)}</Txt>}</Card>}
      {g.sumGoal ? <Card><Row style={{ justifyContent: 'space-between' }}><Txt b>Cel łączny</Txt><Txt b g>{pc(Math.min(1, s.sum / g.sumGoal))}</Txt></Row><Bar v={s.sum / g.sumGoal} /><Txt dim size={14}>{val(g, s.sum)} / {val(g, g.sumGoal)}</Txt></Card> : null}
      {g.track === 'phone' ? <Btn kind="alt" icon="information-outline" label="Skąd wziąć czas?" on={() => nav.push({ s: 'sub', page: 'usage' })} style={{ marginTop: 0, marginBottom: 12 }} /> : null}
      <Row style={{ alignItems: 'stretch' }}><Tile icon="trophy" a={s.next ? days(s.next) : '90+ dni'} b={s.next ? 'Następny kamień' : 'Wszystkie zdobyte'} /><Tile icon="flash" a={days(s.next ? s.next - s.mile : s.mile)} b={s.next ? 'Brakuje do kamienia' : 'Twój wynik'} /></Row>
      {g.money ? <Card><Row><Icon name="piggy-bank" color={t.green} /><Grow><Txt>Zaoszczędzone</Txt></Grow><Txt b g size={22}>{money(s.saved)}</Txt></Row></Card> : null}
      {g.note ? <Card><Txt dim size={14}>Notatka</Txt><Txt>{g.note}</Txt></Card> : null}
      {g.archivedAt ? <><Txt dim>W archiwum od {fmtDate(g.archivedAt, db.settings.dateFormat)}.</Txt><Btn label="Przywróć cel" on={() => archive(null)} /></>
        : st === 'out' ? (s.finished ? <><Txt g>Cel zakończony. Świetna robota!</Txt><Btn label="Przenieś do archiwum" on={() => archive(day)} /></> : <Txt dim c>Dzisiaj wolne od tego celu.</Txt>)
        : q ? <Btn label="Wpisz dzisiejszą wartość" on={() => nav.day(id, day)} />
        : st === 'pending' && owed(g, db.entries[id], day) ? <Btn label="Zapisz, jak poszło" on={() => nav.day(id, day)} />
        : st === 'pending' ? <><Txt b c size={18}>Jak poszło dzisiaj?</Txt><YesNo id={id} day={day} /></> : <Btn kind="alt" icon={st === 'ok' ? 'check-bold' : 'close-thick'} label={st === 'ok' ? 'Dziś się udało, zmień' : 'Dziś się nie udało, zmień'} on={() => nav.day(id, day)} />}
    </>}</Page>
    {menu ? <Sheet close={() => setMenu(false)}><Txt b size={24}>{g.name}</Txt>{g.archivedAt ? <Btn kind="alt" label="Przywróć z archiwum" on={() => archive(null)} /> : <><Btn kind="alt" icon="restart" label="Zacznij licznik od nowa" on={restart} /><Btn kind="alt" icon="archive-outline" label="Archiwizuj" on={() => archive(day)} /></>}<Btn kind="bad" icon="delete-outline" label="Usuń cel i historię" on={remove} /><Btn kind="alt" label="Anuluj" on={() => setMenu(false)} /></Sheet> : null}</View>;
}
function History({ g, e }: { g: Goal; e: Entries }) {
  const [h, setH] = useState<'w' | 'm'>('w'), T = today(), p = per(g), now = new Date();
  const mon = add(T, -weekday(T)), eff = h === 'w' ? Array.from({ length: 8 }, (_, i) => { const a = add(mon, -7 * (7 - i)); return { l: dm(a), v: rate([g], { [g.id]: e }, a, add(a, 6), T).rate }; })
    : Array.from({ length: 6 }, (_, i) => { const a = monthStart(now, 5 - i); return { l: MONTHS[+a.slice(5, 7) - 1].slice(0, 3), v: rate([g], { [g.id]: e }, a, add(monthStart(now, 4 - i), -1), T).rate }; });
  const vals = p === 'day' ? Array.from({ length: 7 }, (_, i) => { const d = add(T, i - 6); return { l: WD[weekday(d)], v: value(e[d]), bad: status(g, e, d, T) === 'fail' }; }) : units(g, e, T).slice(-6).map(u => ({ l: p === 'week' ? dm(u.from) : MONTHS[+u.from.slice(5, 7) - 1].slice(0, 3), v: u.sum, bad: u.s === 'fail' }));
  return <>{isQty(g) ? <><H2>{p === 'day' ? 'Ostatnie 7 dni' : p === 'week' ? 'Ostatnie tygodnie' : 'Ostatnie miesiące'}</H2><Card><Bars data={vals} line={g.target} fmt={v => g.unit === 'min' ? val(g, v) : n(v)} /><Txt dim size={14} style={{ marginTop: 8 }}>Linia przerywana: {val(g, g.target)}</Txt></Card></> : null}
    <H2>Skuteczność</H2><Seg opts={[['w', 'Tygodnie'], ['m', 'Miesiące']]} v={h} on={setH} /><Card><Bars data={eff.map(x => ({ ...x, v: x.v }))} max={1} fmt={pc} /></Card></>;
}
