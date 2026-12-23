import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, ScrollView, Share, View } from 'react-native';
import { change, closeWin, getDb, hideToast, setDay, undo, useStore } from '../data/store';
import { fmtDate, today } from '../domain/dates';
import { num, time, val } from '../domain/format';
import { dir, isQty, owed, per, unitAt, value } from '../domain/goals';
import { YesNo } from '../ui/goal';
import { Btn, Chip, Field, Grow, Icon, Row, Txt, useBack, useT } from '../ui/kit';
import { COLORS } from './presets';

export function Sheet({ children, close, center }: { children: ReactNode; close: () => void; center?: boolean }) {
  const t = useT(); useBack(useCallback(() => { close(); return true; }, [close])); useEffect(hideToast, []);
  return <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: center ? 'center' : 'flex-end', padding: center ? 16 : 0, zIndex: 5 }}><Pressable accessibilityLabel="Zamknij" onPress={close} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000b' }} />
    <View style={{ maxHeight: '92%', backgroundColor: t.bg, borderTopLeftRadius: 26, borderTopRightRadius: 26, borderBottomLeftRadius: center ? 26 : 0, borderBottomRightRadius: center ? 26 : 0, overflow: 'hidden', borderWidth: 1, borderColor: t.line }}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 18 }}>{children}</ScrollView></View></View>;
}
// Jeśli wczoraj nie ma wpisu, najpierw pyta o wczoraj, potem przechodzi do dzisiaj
export function DaySheet({ id, day, close, center }: { id: string; day: string; close: () => void; center?: boolean }) {
  const db = getDb(), T = today(), [y, setY] = useState(() => day === T ? owed(db.goals.find(x => x.id === id)!, db.entries[id], T) : null);
  return <DayForm key={y ?? day} id={id} day={y ?? day} close={close} center={center} next={y ? () => setY(null) : undefined} />;
}
function DayForm({ id, day, close, center, next }: { id: string; day: string; close: () => void; center?: boolean; next?: () => void }) {
  const t = useT(), db = getDb(), g = db.goals.find(x => x.id === id)!, e = db.entries[id] ?? {}, old = value(e[day]) ?? 0, [v, setV] = useState(old ? String(old).replace('.', ',') : '0'), [err, setErr] = useState('');
  const q = isQty(g), T = today(), x = num(v) ?? 0, p = per(g), all = p === 'day' ? x : (unitAt(g, e, day, T)?.sum ?? 0) - old + x, over = dir(g) === 'max' && all > g.target;
  const put = (n: number) => { setErr(''); setV(String(Math.max(0, Math.round(n * 100) / 100)).replace('.', ',')); };
  const save = () => { const n = num(v); if (n == null) return setErr('Wpisz liczbę.'); (next ?? close)(); setDay(id, day, { v: n }); };
  const sq = (icon: string, l: string, by: number) => <Pressable accessibilityRole="button" accessibilityLabel={l} onPress={() => put(x + by)} style={({ pressed }) => ({ width: 72, height: 72, borderRadius: 20, backgroundColor: t.card2, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}><Icon name={icon} size={32} /></Pressable>;
  const quick = g.unit === 'min' ? [15, 30, 60, 120] : [2, 5, 10].map(k => k * g.step);
  return <Sheet close={close} center={center}><Txt b size={24}>{g.name}</Txt><Txt dim>{day === T ? 'Dzisiaj, ' : next ? 'Wczoraj, ' : ''}{fmtDate(day, db.settings.dateFormat)}</Txt>{next && q ? <Txt b c size={18} style={{ marginTop: 14 }}>Jak Ci poszło wczoraj?</Txt> : null}
    {q ? <><Row style={{ marginVertical: 14 }}>{sq('minus', 'Mniej', -g.step)}<Grow><Field accessibilityLabel={`Wartość, ${g.unit}`} value={v} onChangeText={s => { setErr(''); setV(s); }} selectTextOnFocus keyboardType="decimal-pad" style={{ minHeight: 72, textAlign: 'center', fontSize: 34, fontWeight: '700', color: t.green }} /></Grow>{sq('plus', 'Więcej', g.step)}</Row>
      <Row style={{ gap: 8 }}>{quick.map(k => <Chip key={k} label={'+' + (g.unit === 'min' ? time(k) : String(k).replace('.', ','))} on={() => put(x + k)} style={{ flex: 1, paddingHorizontal: 2 }} />)}</Row>
      <Txt c style={{ marginTop: 14 }}>Tego dnia: <Txt b>{val(g, x)}</Txt></Txt><Txt c>{p === 'day' ? (dir(g) === 'min' ? 'Cel: ' : 'Limit: ') : p === 'week' ? 'Cały tydzień: ' : 'Cały miesiąc: '}<Txt b r={over} g={!over}>{p === 'day' ? '' : `${val(g, all)} / `}{val(g, g.target)}</Txt></Txt>
      {err ? <Txt r b c>{err}</Txt> : null}<Btn label="Zapisz" on={save} /></>
      : <><Txt b c size={18} style={{ marginTop: 14 }}>{day === T ? 'Jak poszło dzisiaj?' : next ? 'Jak Ci poszło wczoraj?' : 'Jak poszło tego dnia?'}</Txt><YesNo id={id} day={day} done={next ?? close} /></>}
    {e[day] ? <Btn kind="alt" label={g.track === 'streak' && g.view === 'streak' && day !== T ? 'Cofnij oznaczenie (liczy się jako udany)' : 'Wyczyść wpis'} on={() => { close(); setDay(id, day, null); }} /> : null}{next ? <Btn kind="alt" label="Pomiń, przejdź do dzisiaj" on={() => { change(d => { d.goals.find(x => x.id === id)!.skip = day; }); next(); }} /> : <Btn kind="alt" label="Anuluj" on={close} />}</Sheet>;
}
function Confetti({ h, count }: { h: number; count: number }) {
  const v = useRef(new Animated.Value(0)).current, [ok, setOk] = useState(true);
  useEffect(() => { let a: Animated.CompositeAnimation | undefined, live = true; AccessibilityInfo.isReduceMotionEnabled().then(r => { if (!live) return; if (r) return setOk(false); a = Animated.loop(Animated.timing(v, { toValue: 1, duration: 3500, easing: Easing.linear, useNativeDriver: true })); a.start(); }); return () => { live = false; a?.stop(); }; }, [v]);
  if (!ok) return null;
  return <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' }}>{Array.from({ length: count }, (_, i) => { const off = (i * 37 % 100) / 100, y = Animated.modulo(Animated.add(v, off), 1); return <Animated.View key={i} style={{ position: 'absolute', left: `${i * 47 % 100}%`, width: 9, height: 15, borderRadius: 2, backgroundColor: COLORS[i % 6][1], transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [-20, h] }) }, { rotate: y.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '600deg'] }) }] }} />; })}</View>;
}
export function Overlay({ bottom }: { bottom: number }) {
  const { toast, win, db } = useStore(), t = useT(), slide = useRef(new Animated.Value(0)).current, id = toast?.id;
  useEffect(() => { slide.setValue(0); Animated.spring(slide, { toValue: 1, useNativeDriver: true, bounciness: 6 }).start(); }, [id, slide]);
  useBack(useCallback(() => { if (!win) return false; closeWin(); return true; }, [win]));
  const p = db.settings.praise ? toast?.praise : undefined, undoBtn = (c: string) => toast?.undo ? <Pressable accessibilityRole="button" onPress={undo} style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 12 }}><Txt b color={c}>Cofnij</Txt></Pressable> : null;
  return <>
    {win ? <View accessibilityViewIsModal style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 8, backgroundColor: '#06331b', justifyContent: 'center', padding: 24 }}><Confetti h={1000} count={26} />
      <View style={{ alignItems: 'center', gap: 10, marginBottom: 20 }}><Icon name="trophy" size={130} color="#ffd43b" /><Txt b c size={38} color="#fff">{win.head}</Txt><Txt b c size={28} color="#fff">{win.title}</Txt><Txt c color="#fff">{win.sub}</Txt></View>
      <Btn icon="check-bold" label="Super!" on={closeWin} /><Btn kind="alt" icon="share-variant" label="Udostępnij" on={() => { Share.share({ message: win.share }).catch(() => {}); }} /></View> : null}
    {toast && p && !win ? <Animated.View accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 12, right: 12, top: 12, zIndex: 9, borderRadius: 22, overflow: 'hidden', backgroundColor: p.kind === 'ok' ? t.btn : t.card2, borderWidth: 1, borderColor: p.kind === 'ok' ? t.btn : t.line, elevation: 8, transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [-140, 0] }) }] }}>
      {p.kind === 'ok' ? <Confetti h={130} count={18} /> : null}<Row style={{ minHeight: 92, padding: 14 }}><Icon name={p.kind === 'fail' ? 'heart' : 'party-popper'} size={42} color={p.kind === 'ok' ? t.onbtn : t.ink} /><Grow><Txt b size={21} color={p.kind === 'ok' ? t.onbtn : t.ink}>{p.head}</Txt><Txt color={p.kind === 'ok' ? t.onbtn : t.ink}>{p.text}</Txt></Grow>{undoBtn(p.kind === 'ok' ? t.onbtn : t.ink)}</Row></Animated.View>
      : toast ? <View accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 12, right: 12, bottom: win ? 24 : bottom, zIndex: 9, backgroundColor: t.ink, borderRadius: 16, minHeight: 56, paddingLeft: 16, paddingRight: 6, flexDirection: 'row', alignItems: 'center', elevation: 8 }}><Txt color={t.bg} style={{ flex: 1 }}>{toast.text}</Txt>{undoBtn(t.bg)}</View> : null}
  </>;
}
