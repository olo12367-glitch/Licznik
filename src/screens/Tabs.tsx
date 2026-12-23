import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { change, useStore } from '../data/store';
import { add, dm, fmtDate, MONTHS, WD, weekday } from '../domain/dates';
import { days, n, pc } from '../domain/format';
import { MILESTONES, monthStart, rate, stats } from '../domain/goals';
import { Calendar } from '../ui/goal';
import { Area, Avatar, Bar, Btn, Card, Chip, Chips, Empty, Grow, H2, Head, Icon, Page, Row, Seg, Toggle, Txt, useNav, useT } from '../ui/kit';

export function Stats() {
  const { db, day } = useStore(), t = useT(), nav = useNav(), [p, setP] = useState<'w' | 'm' | 'y'>('w'), gs = db.goals.filter(g => !g.archivedAt);
  if (!gs.length) return <Page><Head title="Statystyki" icon="chart-bar" /><Empty text="Statystyki pojawią się po dodaniu celu." /></Page>;
  const now = new Date(), b = p === 'y' ? Array.from({ length: 12 }, (_, i) => { const a = monthStart(now, 11 - i); return { a, z: add(monthStart(now, 10 - i), -1), l: MONTHS[+a.slice(5, 7) - 1].slice(0, 3) }; })
    : Array.from({ length: p === 'w' ? 7 : 30 }, (_, i, k = p === 'w' ? 6 : 29) => { const a = add(day, i - k); return { a, z: a, l: p === 'w' ? WD[weekday(a)] : i % 7 === 1 ? dm(a) : '' }; });
  const all = rate(gs, db.entries, b[0].a, day, day), ss = gs.map(g => stats(g, db.entries[g.id], day)), saved = ss.reduce((a, s) => a + s.saved, 0);
  const T = ({ a, l }: { a: string | number; l: string }) => <Card style={{ flex: 1 }}><Txt b g size={23}>{a}</Txt><Txt dim size={14}>{l}</Txt></Card>;
  return <Page><Head title="Statystyki" icon="chart-bar" /><Seg opts={[['w', 'Tydzień'], ['m', 'Miesiąc'], ['y', 'Rok']]} v={p} on={setP} />
    <Row><T a={pc(all.rate)} l="Skuteczność" /><T a={gs.length} l="Aktywne cele" /></Row><Row><T a={days(Math.max(...ss.map(s => s.bestMile)))} l="Najlepszy wynik" /><T a={all.ok} l="Sukcesy" /></Row>
    <Card><Txt b style={{ marginBottom: 8 }}>Skuteczność w czasie</Txt><Area data={b.map(x => ({ l: x.l, v: rate(gs, db.entries, x.a, x.z, day).rate }))} /></Card>
    {saved ? <Card><Row><Icon name="piggy-bank" color={t.green} /><Grow><Txt>Zaoszczędzone łącznie</Txt></Grow><Txt b g>{n(saved)} {db.settings.currency}</Txt></Row></Card> : null}
    <H2>Każdy cel</H2><Card style={{ paddingVertical: 4 }}>{gs.map(g => { const r = rate([g], db.entries, b[0].a, day, day).rate; return <Pressable key={g.id} accessibilityRole="button" onPress={() => nav.push({ s: 'goal', id: g.id, tab: 's' })}><Row style={{ paddingVertical: 10 }}><Avatar icon={g.icon} color={g.color} /><Grow><Txt>{g.name}</Txt><Bar v={r ?? 0} /></Grow><Txt b>{pc(r)}</Txt></Row></Pressable>; })}</Card></Page>;
}
const GoalPick = ({ v, on, all }: { v?: string; on: (id?: string) => void; all?: boolean }) => { const { db } = useStore(); return <Chips>{all ? <Chip label="Wszystkie cele" sel={!v} on={() => on()} /> : null}{db.goals.map(g => <Chip key={g.id} label={g.name + (g.archivedAt ? ' (archiwum)' : '')} sel={v === g.id} on={() => on(g.id)} />)}</Chips>; };
export function CalendarTab() {
  const { db } = useStore(), [id, setId] = useState<string>(), g = db.goals.find(x => x.id === id) ?? db.goals.find(x => !x.archivedAt) ?? db.goals[0];
  return <Page><Head title="Kalendarz" icon="calendar-month" />{g ? <><GoalPick v={g.id} on={setId} /><View style={{ height: 12 }} /><Calendar g={g} e={db.entries[g.id] ?? {}} /></> : <Empty text="Kalendarz wypełni się po dodaniu celu." />}</Page>;
}
const NAMES: Record<number, [string, string]> = { 7: ['Pierwszy krok', 'Tydzień na plus'], 14: ['Dwa tygodnie', '14 dni konsekwencji'], 30: ['Miesiąc dla siebie', '30 dni wytrwałości'], 60: ['Dwa miesiące', '60 dni zmiany'], 90: ['Trzy miesiące', '90 dni nowego nawyku'] };
export function Awards() {
  const { db, day } = useStore(), t = useT(), [id, setId] = useState<string>(), gs = db.goals.filter(g => !id || g.id === id), best = gs.map(g => ({ g, m: stats(g, db.entries[g.id], day).bestMile })), top = Math.max(0, ...best.map(x => x.m));
  if (!db.goals.length) return <Page><Head title="Osiągnięcia" icon="trophy" /><Empty text="Pierwsze osiągnięcie zdobędziesz po 7 udanych dniach." /></Page>;
  return <Page><Head title="Osiągnięcia" icon="trophy" /><GoalPick all v={id} on={setId} /><View style={{ height: 14 }} />{MILESTONES.map(m => {
    const who = best.filter(x => x.m >= m), ok = who.length > 0, gold = ok && m === 30;
    return <Card key={m}><Row><View style={{ width: 60, height: 60, borderRadius: 30, borderWidth: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: gold ? '#f3c623' : ok ? t.btn : t.card2, borderColor: gold ? '#6b4b00' : ok ? t.onbtn : t.dim }}><Txt b size={22} color={gold ? '#3b2a00' : ok ? t.onbtn : t.dim}>{m}</Txt></View>
      <Grow><Txt b>{NAMES[m][0]}</Txt><Txt dim size={14}>{ok ? who.map(x => x.g.name).join(', ') : NAMES[m][1]}</Txt>{ok ? null : <><Bar v={top / m} /><Txt dim size={14}>{top} / {m} dni</Txt></>}</Grow><Icon name={ok ? 'check-bold' : 'lock'} color={ok ? t.green : t.dim} /></Row></Card>;
  })}</Page>;
}
export function Settings() {
  const { db, day } = useStore(), t = useT(), nav = useNav(), s = db.settings;
  const It = ({ p, i, a, b }: { p: string; i: string; a: string; b: string }) => <Pressable accessibilityRole="button" onPress={() => nav.push({ s: 'sub', page: p })}><Row style={{ minHeight: 60 }}><Icon name={i} /><Grow><Txt>{a}</Txt><Txt dim size={14} lines={1}>{b}</Txt></Grow><Icon name="chevron-right" color={t.dim} /></Row></Pressable>;
  return <Page><Head title="Ustawienia" icon="cog" />
    <Card><Row><Icon name="weather-night" /><Grow><Txt>Ciemny motyw</Txt></Grow><Toggle label="Ciemny motyw" on={s.theme === 'dark'} set={() => change(d => { d.settings.theme = s.theme === 'dark' ? 'light' : 'dark'; })} /></Row></Card>
    <Card><Row><Icon name="party-popper" /><Grow><Txt>Pochwały i konfetti</Txt></Grow><Toggle label="Pochwały i konfetti" on={s.praise} set={() => change(d => { d.settings.praise = !s.praise; })} /></Row></Card>
    <Card style={{ paddingVertical: 4 }}><It p="widgets" i="widgets-outline" a="Widgety" b="Dodaj na pulpit telefonu" /><It p="reminders" i="bell-outline" a="Przypomnienia" b={s.reminders ? 'Włączone' : 'Wyłączone'} /><It p="backup" i="cloud-outline" a="Kopia zapasowa" b="Zapis i przywracanie danych" /><It p="export" i="download" a="Eksport danych" b="CSV i JSON" /><It p="units" i="cube-outline" a="Jednostki i waluta" b={s.units.join(', ')} /><It p="date" i="calendar" a="Format daty" b={fmtDate(day, s.dateFormat)} /><It p="usage" i="cellphone" a="Czas telefonu" b="Skąd wziąć dane" /><It p="archive" i="archive-outline" a="Archiwum" b={`Cele: ${db.goals.filter(g => g.archivedAt).length}`} /><It p="about" i="information-outline" a="O aplikacji" b="Wersja i prywatność" /></Card>
    {db.goals.length ? <Btn kind="bad" label="Usuń wszystkie dane" on={() => { change(d => { d.goals = []; d.entries = {}; }, 'Dane usunięte.'); nav.root('home'); }} /> : null}</Page>;
}
