import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { allowReminders } from '../data/reminders';
import { change, getDb, say, uid } from '../data/store';
import { add, fmtDate, today, WD } from '../domain/dates';
import { n, num, time } from '../domain/format';
import { dir, isQty, reached, stats } from '../domain/goals';
import type { Goal, Kind, Track, View as GoalView } from '../domain/types';
import { pickDate, pickTime } from '../ui/dates';
import { Btn, Card, Chip, Chips, Field, Grow, Head, Icon, Label, Page, Pick, Row, Seg, Toggle, Txt, useBack, useNav, useT } from '../ui/kit';
import { COLORS, ICONS, PRESETS } from './presets';

const KINDS: [Kind, string, string][] = [['avoid', 'cancel', 'Nie robię czegoś'], ['do', 'check-bold', 'Robię coś'], ['limit', 'speedometer', 'Pilnuję limitu']];
const TRACKS: Record<Track, [string, string, string]> = {
  streak: ['check-circle-outline', 'Udało się lub nie', 'Codziennie jedno pytanie'], check: ['check-circle-outline', 'Udało się lub nie', 'Codziennie jedno pytanie'],
  limit: ['gauge', 'Wpisuję ilość', 'Np. ile kaw było danego dnia'], target: ['target', 'Cel ilościowy', 'Np. 30 minut spaceru'], phone: ['cellphone', 'Czas telefonu', 'Np. media społecznościowe, łącznie'], custom: ['tune', 'Własny typ', 'Jednostka, zasada, okres i dni tygodnia'],
};
const BY: Record<Kind, Track[]> = { avoid: ['streak', 'custom'], do: ['check', 'target', 'custom'], limit: ['limit', 'check', 'phone', 'custom'] };
// Przy limicie „udało się lub nie” to zawsze kropki, bez dodatkowego pytania
const viewFor = (kind: Kind, track: Track): GoalView => track === 'custom' || (kind === 'limit' && track === 'check') ? 'dots' : 'streak';
const subFor = (kind: Kind, track: Track) => kind === 'limit' && track === 'check' ? 'Kropka za każdy dzień, bez wpisywania ilości' : TRACKS[track][2];
const str = (v: number) => v ? String(v).replace('.', ',') : '';
type Draft = Omit<Goal, 'target' | 'step' | 'money' | 'sumGoal'> & { target: string; th: string; tm: string; step: string; money: string; sum: string; dur: string; other: boolean; wd: boolean };
function init(id?: string, preset?: string): Draft {
  const g: Goal = { id: '', name: '', icon: 'leaf', color: '#22c55e', note: '', kind: 'avoid', track: 'streak', view: 'streak', direction: 'max', period: 'day', target: 0, unit: 'min', step: 0, weekdays: null, sumGoal: 0, start: today(), days: 30, end: null, reminder: null, money: 0, restartAt: null, archivedAt: null, celebrated: 0, ...PRESETS.find(p => p.name === preset), ...getDb().goals.find(x => x.id === id) };
  const mins = g.unit === 'min';
  return { ...g, unit: g.unit || 'min', target: mins ? '' : str(g.target), th: mins ? str(Math.floor(g.target / 60)) : '', tm: mins ? str(g.target % 60) : '', step: str(g.step), money: str(g.money), sum: str(mins ? g.sumGoal / 60 : g.sumGoal), dur: g.days ? String(g.days) : g.end ? 'date' : '0', other: isQty(g) && !!g.unit && !getDb().settings.units.includes(g.unit), wd: !!g.weekdays };
}
export function Form({ id, preset }: { id?: string; preset?: string }) {
  const nav = useNav(), t = useT(), S = getDb().settings, [d, setD] = useState(() => init(id, preset)), [step, setStep] = useState(1), [err, setErr] = useState('');
  const up = (p: Partial<Draft>) => { setD(x => ({ ...x, ...p })); setErr(''); };
  const back = useCallback(() => { if (step === 2) { setStep(1); setErr(''); } else nav.back(); return true; }, [step, nav]); useBack(back);
  const q = isQty(d), custom = d.track === 'custom', mins = d.track === 'phone' || (!d.other && d.unit === 'min'), min = dir(d) === 'min';
  const target = () => { if (!mins) return num(d.target); const h = num(d.th || '0'), m = num(d.tm || '0'); return h == null || m == null || !(d.th + d.tm).trim() ? null : Math.round(h * 60 + m); };
  const v = q ? target() : 0, opt = (s: string) => !s.trim() ? 0 : num(s);
  const next = () => {
    const e = !d.name.trim() ? 'Podaj nazwę celu.' : q && (v == null || (min && !v)) ? 'Podaj wartość (liczbę).' : q && d.track !== 'phone' && !d.unit.trim() ? 'Podaj jednostkę.'
      : custom && (opt(d.step) == null || opt(d.sum) == null) ? 'Krok i cel łączny muszą być liczbami.' : custom && d.period === 'day' && d.wd && !d.weekdays?.length ? 'Wybierz przynajmniej jeden dzień tygodnia.' : '';
    if (e) setErr(e); else setStep(2);
  };
  const save = () => {
    const e = d.dur === 'date' && (!d.end || d.end < d.start) ? 'Data zakończenia musi być po rozpoczęciu.' : opt(d.money) == null ? 'Oszczędność musi być liczbą.' : ''; if (e) return setErr(e);
    const old = getDb().goals.find(x => x.id === id), { th, tm, sum, dur, other, wd, ...r } = d, T = v ?? 0;
    const g: Goal = { ...r, id: old?.id ?? uid(), name: d.name.trim(), note: d.note.trim(), target: q ? T : 0, unit: !q ? '' : mins ? 'min' : d.unit.trim(), period: q ? d.period : 'day', step: (custom && opt(d.step)) || (mins ? 5 : T >= 1000 ? 500 : T >= 100 ? 10 : T > 20 ? 5 : T > 0 && !Number.isInteger(T) ? 0.5 : 1),
      weekdays: custom && d.period === 'day' && wd ? [...d.weekdays!].sort() : null, sumGoal: custom ? (opt(sum) ?? 0) * (mins ? 60 : 1) : 0, days: +dur || null, end: dur === 'date' ? d.end : null, money: opt(d.money) ?? 0, restartAt: old?.restartAt && old.restartAt > d.start ? old.restartAt : null };
    change(db => {
      if (old) db.goals[db.goals.findIndex(x => x.id === old.id)] = g; else { db.goals.push(g); db.entries[g.id] = {}; }
      g.celebrated = reached(stats(g, db.entries[g.id], today()).mile);
    }, old ? 'Zmiany zapisane.' : 'Cel dodany.');
    nav.back();
  };
  const toggleRem = async () => { if (d.reminder) return up({ reminder: null }); if (await allowReminders()) up({ reminder: '20:00' }); else say('Zezwól na powiadomienia w ustawieniach Androida.'); };
  const title = id ? 'Edytuj cel' : 'Nowy cel', E = err ? <Txt r b style={{ marginTop: 10 }}>{err}</Txt> : null;
  if (step === 1) return <Page key="1"><Head title={title} />
    <Field label="Nazwa celu" value={d.name} onChangeText={name => up({ name })} placeholder="Np. Bez słodyczy" maxLength={60} />
    <Label>Rodzaj celu</Label><Row style={{ gap: 8, alignItems: 'stretch' }}>{KINDS.map(([k, i, l]) => <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: d.kind === k }} onPress={() => up({ kind: k, track: BY[k][0], direction: k === 'do' ? 'min' : 'max', view: viewFor(k, BY[k][0]) })} style={{ flex: 1, alignItems: 'center', gap: 6, paddingVertical: 14, paddingHorizontal: 4, borderRadius: 14, borderWidth: 2, borderColor: d.kind === k ? t.green : t.line, backgroundColor: d.kind === k ? t.soft : t.card }}><Icon name={i} /><Txt b c size={15}>{l}</Txt></Pressable>)}</Row>
    <Label>Sposób monitorowania</Label>{BY[d.kind].map(k => <Pick key={k} icon={TRACKS[k][0]} title={TRACKS[k][1]} sub={subFor(d.kind, k)} sel={d.track === k} on={() => { if (k !== d.track) up({ track: k, view: viewFor(d.kind, k) }); }} />)}
    {q ? <>
      {custom ? <><Label>Zasada</Label><Seg opts={[['min', 'Co najmniej'], ['max', 'Nie więcej niż']]} v={d.direction} on={direction => up({ direction })} /></> : null}
      <Label>{min ? 'Cel na' : 'Limit na'}</Label><Seg opts={[['day', 'Dzień'], ['week', 'Tydzień'], ['month', 'Miesiąc']]} v={d.period} on={period => up({ period })} />
      {d.track !== 'phone' ? <><Label>Jednostka</Label><Chips>{S.units.map(u => <Chip key={u} label={u === 'min' ? 'czas (h i min)' : u} sel={!d.other && d.unit === u} on={() => up({ unit: u, other: false })} />)}<Chip label="inna" sel={d.other} on={() => up({ other: true, unit: '' })} /></Chips>{d.other ? <Field label="Nazwa jednostki" value={d.unit} onChangeText={unit => up({ unit })} maxLength={12} placeholder="Np. pompki" /> : null}</> : null}
      {mins ? <><Label>{min ? 'Ile czasu' : 'Najwyżej ile czasu'}</Label><Row><Grow><Field accessibilityLabel="Godziny" value={d.th} onChangeText={th => up({ th })} keyboardType="number-pad" placeholder="0" /></Grow><Txt>godz.</Txt><Grow><Field accessibilityLabel="Minuty" value={d.tm} onChangeText={tm => up({ tm })} keyboardType="number-pad" placeholder="0" /></Grow><Txt>min</Txt></Row></>
        : <Field label={min ? 'Ile' : 'Najwyżej ile'} value={d.target} onChangeText={x => up({ target: x })} keyboardType="decimal-pad" placeholder="0" />}
      {v && d.period !== 'day' ? <Txt g size={14} style={{ marginTop: 8 }}>To średnio {mins ? time(v / (d.period === 'week' ? 7 : 30)) : `${n(v / (d.period === 'week' ? 7 : 30))} ${d.unit}`} dziennie. Wpisy zsumują się same.</Txt> : null}
      {custom ? <>
        {d.period === 'day' ? <><Label>W które dni</Label><Seg opts={[['all', 'Codziennie'], ['some', 'Wybrane dni']]} v={d.wd ? 'some' : 'all'} on={x => up({ wd: x === 'some' })} />{d.wd ? <Row style={{ gap: 5 }}>{WD.map((w, i) => { const on = !!d.weekdays?.includes(i); return <Chip key={w} label={w} sel={on} style={{ flex: 1, minWidth: 0, paddingHorizontal: 0 }} on={() => up({ weekdays: on ? d.weekdays!.filter(x => x !== i) : [...(d.weekdays ?? []), i] })} />; })}</Row> : null}</> : null}
        <Field label={`Jedno dotknięcie „+” dodaje (${mins ? 'min' : d.unit || 'jednostki'}, opcjonalnie)`} value={d.step} onChangeText={x => up({ step: x })} keyboardType="decimal-pad" placeholder="Dobierze się samo" />
        <Field label={`Cel łączny (${mins ? 'godz.' : d.unit || 'jednostki'}, opcjonalnie)`} value={d.sum} onChangeText={sum => up({ sum })} keyboardType="decimal-pad" placeholder="Np. 500 przez cały okres" />
      </> : null}</> : null}
    {custom || (!q && d.kind !== 'limit') ? <><Label>Jak liczyć wynik</Label>
    <Pick icon="dots-grid" title="Kropki" sub={`Zielona lub czerwona za każdy ${q && d.period !== 'day' ? (d.period === 'week' ? 'tydzień' : 'miesiąc') : 'dzień'}, nic się nie zeruje`} sel={d.view === 'dots'} on={() => up({ view: 'dots' })} />
    <Pick icon="fire" title="Seria" sub="Potknięcie zeruje licznik do 0" sel={d.view === 'streak'} on={() => up({ view: 'streak' })} /></> : null}
    {E}<Btn label="Dalej" on={next} /></Page>;
  return <Page key="2"><Head title={title} back={back} />
    <Label>Czas trwania</Label><Chips>{[['7', '7 dni'], ['30', '30 dni'], ['60', '60 dni'], ['90', '90 dni'], ['0', 'Bez limitu'], ['date', 'Do daty']].map(([k, l]) => <Chip key={k} label={l} sel={d.dur === k} style={{ flexGrow: 1, flexBasis: '30%' }} on={() => up({ dur: k, ...(k === 'date' && !d.end && { end: add(d.start, 29) }) })} />)}</Chips>
    <Label>Data rozpoczęcia</Label><Btn kind="alt" icon="calendar" label={fmtDate(d.start, S.dateFormat)} style={{ marginTop: 0 }} on={() => pickDate(d.start, start => up({ start }), { max: today() })} />
    {d.dur === 'date' && d.end ? <><Label>Data zakończenia</Label><Btn kind="alt" icon="calendar" label={fmtDate(d.end, S.dateFormat)} style={{ marginTop: 0 }} on={() => pickDate(d.end!, end => up({ end }), { min: d.start })} /></> : null}
    <Label>Ikona</Label><Chips>{ICONS.map(i => <Chip key={i} icon={i} sel={d.icon === i} color={d.color} on={() => up({ icon: i })} />)}</Chips>
    <Label>Kolor</Label><Row style={{ flexWrap: 'wrap', gap: 10 }}>{COLORS.map(([l, c]) => <Pressable key={c} accessibilityRole="radio" accessibilityLabel={l} accessibilityState={{ checked: d.color === c }} onPress={() => up({ color: c })} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c, alignItems: 'center', justifyContent: 'center' }}>{d.color === c ? <Icon name="check-bold" color="#000" /> : null}</Pressable>)}</Row>
    <Label>Przypomnienie</Label><Card><Row><Icon name="bell-outline" /><Grow>{d.reminder ? <Btn kind="alt" label={d.reminder} style={{ marginTop: 0, minHeight: 48 }} on={() => pickTime(d.reminder!, reminder => up({ reminder }))} /> : <Txt dim>Wyłączone</Txt>}</Grow><Toggle on={!!d.reminder} set={toggleRem} label="Przypomnienie" /></Row></Card>
    <Field label={`Oszczędność za udany ${q && d.period !== 'day' ? (d.period === 'week' ? 'tydzień' : 'miesiąc') : 'dzień'} (${S.currency}, opcjonalnie)`} value={d.money} onChangeText={money => up({ money })} keyboardType="decimal-pad" placeholder="Np. 18 za niekupioną paczkę" />
    <Field label="Notatka (opcjonalnie)" value={d.note} onChangeText={note => up({ note })} multiline maxLength={500} placeholder="Twój opis lub motywacja" style={{ minHeight: 90, textAlignVertical: 'top' }} />
    <View>{E}</View><Btn label={id ? 'Zapisz zmiany' : 'Dodaj cel'} on={save} /></Page>;
}
