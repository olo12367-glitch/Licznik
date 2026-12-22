// Wspólne elementy celu: kropki, wybór wyniku, kalendarz
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { getDb, setDay } from '../data/store';
import { add, dm, fmtDate, monthEnd, MONTHS, parse, today, WD, weekday } from '../domain/dates';
import { val } from '../domain/format';
import { dots, per, status, units, value } from '../domain/goals';
import type { Entries, Goal, Status } from '../domain/types';
import { Card, H2, Icon, IconBtn, Row, Txt, useNav, useT } from './kit';
const NAME: Record<Status, string> = { ok: 'udany', fail: 'nieudany', none: 'brak wpisu', pending: 'w toku', val: 'wpis', out: 'poza celem' };
export function Dots({ g, e, big }: { g: Goal; e: Entries; big?: boolean }) {
  const t = useT(), nav = useNav(), T = today(), list = dots(g, e, T), f = getDb().settings.dateFormat;
  if (!big) return <View accessible accessibilityLabel={`Udane: ${list.filter(d => d.s === 'ok').length} z ${list.length}`} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 7, marginBottom: 4 }}>
    {list.map(d => <View key={d.from} style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: d.s === 'ok' ? t.btn : d.s === 'fail' ? t.red : t.track, borderWidth: 2, borderColor: d.now ? t.ink : 'transparent' }} />)}</View>;
  const day = per(g) === 'day';
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{list.map(d => {
    const off = d.s === 'out' || !!g.archivedAt || !day;
    return <View key={d.from} style={{ width: day ? '16.66%' : '25%', padding: 4 }}><Pressable disabled={off} onPress={() => nav.day(g.id, d.from)} accessibilityRole="button" accessibilityLabel={`${fmtDate(d.from, f)}, ${NAME[d.s]}`} style={{ aspectRatio: 1, borderRadius: 99, alignItems: 'center', justifyContent: 'center', backgroundColor: d.s === 'ok' ? t.btn : d.s === 'fail' ? t.red : t.track, borderWidth: 2, borderColor: d.now ? t.ink : 'transparent', opacity: d.s === 'out' && !d.now ? 0.55 : 1 }}>
      <Txt b size={day ? 16 : 13} color={d.s === 'ok' ? t.onbtn : d.s === 'fail' ? t.onred : t.ink}>{day ? +d.from.slice(8) : per(g) === 'week' ? dm(d.from) : MONTHS[+d.from.slice(5, 7) - 1].slice(0, 3)}</Txt></Pressable></View>;
  })}</View>;
}
export function YesNo({ id, day, done }: { id: string; day: string; done?: () => void }) {
  const t = useT(), b = (s: 'ok' | 'fail', icon: string, l: string, bg: string, c: string) =>
    <Pressable accessibilityRole="button" onPress={() => { done?.(); setDay(id, day, { s }); }} style={({ pressed }) => ({ flex: 1, minHeight: 108, borderRadius: 20, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 8, opacity: pressed ? 0.7 : 1 })}><Icon name={icon} size={40} color={c} /><Txt b size={17} c color={c}>{l}</Txt></Pressable>;
  return <Row style={{ marginVertical: 14, alignItems: 'stretch' }}>{b('ok', 'check-bold', 'Udało się', t.btn, t.onbtn)}{b('fail', 'close-thick', 'Nie udało się', t.red, t.onred)}</Row>;
}
export function Calendar({ g, e }: { g: Goal; e: Entries }) {
  const t = useT(), nav = useNav(), T = today(), [m, setM] = useState(T.slice(0, 7) + '-01'), end = monthEnd(m), len = +end.slice(8), q = per(g) !== 'day';
  const move = (n: number) => { const d = parse(m); d.setMonth(d.getMonth() + n); setM(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`); };
  const cell = { width: '14.28%', padding: 3 } as const;
  const us = q ? units(g, e, T).filter(u => u.from <= end && u.to >= m) : [];
  return <>
    <Row style={{ marginBottom: 8, justifyContent: 'space-between' }}><IconBtn icon="chevron-left" label="Poprzedni miesiąc" on={() => move(-1)} /><Txt b size={17}>{MONTHS[+m.slice(5, 7) - 1]} {m.slice(0, 4)}</Txt><IconBtn icon="chevron-right" label="Następny miesiąc" on={() => move(1)} /></Row>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{WD.map(w => <View key={w} style={cell}><Txt dim c size={14}>{w}</Txt></View>)}
      {Array.from({ length: weekday(m) }, (_, i) => <View key={'x' + i} style={cell} />)}
      {Array.from({ length: len }, (_, i) => {
        const d = add(m, i), s = status(g, e, d, T), off = s === 'out' || !!g.archivedAt, v = value(e[d]);
        return <View key={d} style={cell}><Pressable disabled={off} onPress={() => nav.day(g.id, d)} accessibilityRole="button" accessibilityLabel={`${i + 1}, ${NAME[s]}${v != null ? ' ' + val(g, v) : ''}`} style={{ aspectRatio: 1, borderRadius: 99, alignItems: 'center', justifyContent: 'center', borderWidth: 2, backgroundColor: s === 'ok' ? t.btn : s === 'fail' ? t.red : s === 'val' ? t.soft : t.card, borderColor: d === T ? t.ink : s === 'val' ? t.green : s === 'none' ? t.dim : 'transparent', opacity: s === 'out' ? 0.4 : 1 }}><Txt b={s === 'ok' || s === 'fail'} color={s === 'ok' ? t.onbtn : s === 'fail' ? t.onred : t.ink}>{i + 1}</Txt></Pressable></View>;
      })}</View>
    <Row style={{ flexWrap: 'wrap', marginVertical: 12 }}>{(q ? [[t.green, 'Dzień z wpisem']] : [[t.btn, 'Udany'], [t.red, 'Nieudany']]).concat([[t.dim, 'Brak wpisu']]).map(([c, l]) => <Row key={l} style={{ gap: 6 }}><View style={{ width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: c, backgroundColor: l === 'Brak wpisu' ? 'transparent' : c }} /><Txt dim size={14}>{l}</Txt></Row>)}</Row>
    <Txt dim size={14}>Dotknij dnia, aby go uzupełnić lub poprawić.</Txt>
    {us.length ? <><H2>{per(g) === 'week' ? 'Tygodnie' : 'Miesiące'}</H2><Card>{us.map(u => <Row key={u.from} style={{ minHeight: 48, justifyContent: 'space-between' }}><View><Txt>{dm(u.from)} – {dm(u.to)}</Txt><Txt dim size={14}>{u.s === 'out' ? 'niepełny, nie liczy się' : NAME[u.s]}</Txt></View><Txt b g={u.s === 'ok'} r={u.s === 'fail'}>{val(g, u.sum)} / {val(g, g.target)}</Txt></Row>)}</Card></> : null}
  </>;
}
