import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { change, useStore } from '../data/store';
import { cnt, days, n, PER, val } from '../domain/format';
import { doneToday, isQty, per, score, stats, status, unitAt, value } from '../domain/goals';
import { cheer } from '../domain/praise';
import type { Goal } from '../domain/types';
import { Dots } from '../ui/goal';
import { Avatar, Bar, Card, Grow, H2, Icon, IconBtn, Page, Pick, Row, Txt, useNav, useT } from '../ui/kit';
import { PRESETS } from './presets';

const nb = '\u00a0'; // liczba i jednostka zostają w jednej linii
export function Home() {
  const { db, day } = useStore(), t = useT(), nav = useNav(), [order, setOrder] = useState(false);
  const gs = db.goals.filter(g => !g.archivedAt), done = gs.filter(g => doneToday(g, db.entries[g.id], day)).length;
  const move = (g: Goal, by: number) => { const o = gs[gs.indexOf(g) + by]; change(d => { const i = d.goals.findIndex(x => x.id === g.id), j = d.goals.findIndex(x => x.id === o.id); [d.goals[i], d.goals[j]] = [d.goals[j], d.goals[i]]; }); };
  return <View style={{ flex: 1 }}><Page bottom={100}>
    <Row style={{ minHeight: 48, marginBottom: 14 }}><Icon name="leaf" size={30} color={t.green} /><Grow><Txt b size={26}>Dla siebie</Txt><Txt dim size={14}>{cheer(done, gs.length)}</Txt></Grow>{gs.length > 1 ? <IconBtn icon={order ? 'check' : 'swap-vertical'} label={order ? 'Zakończ zmianę kolejności' : 'Zmień kolejność'} on={() => setOrder(!order)} /> : null}</Row>
    {gs.length ? <View style={{ marginBottom: 14 }}><Row style={{ justifyContent: 'space-between' }}><Txt b>Dzisiaj</Txt><Txt b g>{done} / {gs.length}</Txt></Row><Bar v={done / gs.length} /></View>
      : <><H2>Od czego zaczynasz?</H2>{PRESETS.map(p => <Pick key={p.name} icon={p.icon} title={p.name} sub={p.sub} on={() => nav.push({ s: 'form', preset: p.name })} />)}<Pick icon="plus" title="Własny cel" sub="Wszystko ustawiasz samodzielnie" on={() => nav.push({ s: 'form' })} /></>}
    {gs.map((g, i) => {
      const e = db.entries[g.id] ?? {}, s = stats(g, e, day), st = status(g, e, day, day), q = isQty(g), p = per(g), u = unitAt(g, e, day, day), bad = q && u?.s === 'fail', v = p === 'day' ? value(e[day]) ?? 0 : u?.sum ?? 0;
      const k = q ? (bad ? 'fail' : doneToday(g, e, day) ? 'ok' : '') : st === 'ok' || st === 'fail' ? st : '', isDots = g.view === 'dots', [a, b] = isDots ? score(g, e, day) : [0, 0];
      return <Card key={g.id} style={{ padding: 0 }}><Row style={{ alignItems: 'flex-start', paddingRight: 14, gap: 4 }}>
        <Pressable accessibilityRole="button" onPress={() => nav.push({ s: 'goal', id: g.id })} style={{ flex: 1, flexDirection: 'row', gap: 12, padding: 14, paddingRight: 8 }}><Avatar icon={g.icon} color={g.color} /><Grow>
          <Txt b size={17}>{g.name}</Txt>
          {q ? <Txt b size={27} g={!bad} r={bad}>{val(g, v).replace(/ /g, nb)}<Txt dim size={17}>  /{nb}{val(g, g.target).replace(/ /g, nb)}</Txt></Txt> : <Txt b size={27} g>{isDots ? `${a} / ${b} dni` : days(s.current)}</Txt>}
          {q && (p !== 'day' || !isDots) ? <Bar v={g.target ? v / g.target : v ? 1 : 0} bad={bad} /> : null}
          {q && p !== 'day' ? <Txt dim size={14}>{PER[p][1]}, dziś {val(g, value(e[day]) ?? 0)}</Txt> : null}
          {isDots ? <><Dots g={g} e={e} />{q || !s.total ? <Txt dim size={14}>{q ? `Udane: ${a} / ${b} ${PER[p][2]}` : 'Bieżący miesiąc'}</Txt> : null}</>
            : <>{!q && s.total ? <Bar v={s.progress!} /> : null}<Txt dim size={14}>{q ? `Seria: ${cnt(g, s.current)}` : s.total ? `Całość: ${s.done} / ${s.total} dni` : `Bez limitu, udane: ${s.ok}`}</Txt></>}
          {g.sumGoal ? <><Bar v={s.sum / g.sumGoal} /><Txt dim size={14}>Razem: {val(g, s.sum)} / {val(g, g.sumGoal)}</Txt></> : null}
          {s.finished ? <Txt g size={14}>Cel zakończony, możesz go zarchiwizować</Txt> : st === 'out' ? <Txt dim size={14}>Dzisiaj wolne</Txt> : null}</Grow></Pressable>
        <View style={{ paddingTop: 14 }}>{order ? <><IconBtn icon="arrow-up" label={`${g.name} w górę`} disabled={!i} on={() => move(g, -1)} /><IconBtn icon="arrow-down" label={`${g.name} w dół`} disabled={i === gs.length - 1} on={() => move(g, 1)} /></>
          : st === 'out' ? null : <Pressable accessibilityRole="button" accessibilityLabel={`${q ? 'Wpisz wartość' : 'Jak poszło dzisiaj'}: ${g.name}`} onPress={() => nav.day(g.id, day)} style={{ width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: k === 'ok' ? t.btn : k === 'fail' ? t.red : t.line, backgroundColor: k === 'ok' ? t.btn : 'transparent' }}><Icon size={30} name={k === 'ok' ? 'check-bold' : k === 'fail' ? 'close-thick' : q ? 'plus' : 'help'} color={k === 'ok' ? t.onbtn : k === 'fail' ? t.red : t.dim} /></Pressable>}</View>
      </Row></Card>;
    })}</Page>
    {!order && gs.length ? <Pressable accessibilityRole="button" accessibilityLabel="Dodaj cel" onPress={() => nav.push({ s: 'form' })} style={{ position: 'absolute', right: 18, bottom: 18, width: 64, height: 64, borderRadius: 20, backgroundColor: t.btn, alignItems: 'center', justifyContent: 'center', elevation: 6 }}><Icon name="plus" size={34} color={t.onbtn} /></Pressable> : null}</View>;
}
