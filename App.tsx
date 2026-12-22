import MCI from '@expo/vector-icons/MaterialCommunityIcons';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, KeyboardAvoidingView, Pressable, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { resync, tick, useStore } from './src/data/store';
import { Form } from './src/screens/Form';
import { GoalScreen } from './src/screens/GoalScreen';
import { Home } from './src/screens/Home';
import { DaySheet, Overlay } from './src/screens/Sheets';
import { Sub } from './src/screens/Sub';
import { Awards, CalendarTab, Settings, Stats } from './src/screens/Tabs';
import { Icon, NavCtx, ThemeCtx, themes, Txt, useBack, type Nav, type Route } from './src/ui/kit';

const TABS = [['home', 'home', 'Start'], ['stats', 'chart-bar', 'Statystyki'], ['calendar', 'calendar-month', 'Kalendarz'], ['awards', 'trophy', 'Osiągnięcia'], ['settings', 'cog', 'Ustawienia']] as const;
function Screen({ r }: { r: Route }) {
  switch (r.s) {
    case 'home': return <Home />; case 'stats': return <Stats />; case 'calendar': return <CalendarTab />; case 'awards': return <Awards />; case 'settings': return <Settings />;
    case 'goal': return <GoalScreen id={r.id} tab={r.tab} />; case 'form': return <Form id={r.id} preset={r.preset} />; case 'sub': return <Sub page={r.page} />;
  }
}
function Main() {
  const { db } = useStore(), t = themes[db.settings.theme], ins = useSafeAreaInsets(), [stack, setStack] = useState<Route[]>([{ s: 'home' }]), [sheet, setSheet] = useState<{ id: string; day: string } | null>(null);
  const nav = useMemo<Nav>(() => ({ push: r => setStack(s => [...s, r]), back: () => setStack(s => s.length > 1 ? s.slice(0, -1) : s), root: s => { setSheet(null); setStack([{ s }]); }, day: (id, day) => setSheet({ id, day }) }), []);
  useEffect(() => { resync(); const a = AppState.addEventListener('change', s => { if (s === 'active') tick(); }), i = setInterval(tick, 30000); return () => { a.remove(); clearInterval(i); }; }, []);
  const depth = stack.length, root = stack[0].s, cur = stack[depth - 1], known = 'id' in cur && cur.id && !db.goals.some(g => g.id === cur.id);
  // Rejestrowany raz, żeby ekrany i okienka zamontowane później miały pierwszeństwo
  const at = useRef({ depth, root }); at.current = { depth, root };
  useBack(useCallback(() => { if (at.current.depth > 1) { nav.back(); return true; } if (at.current.root !== 'home') { nav.root('home'); return true; } return false; }, [nav]));
  useEffect(() => { if (known) nav.back(); }, [known, nav]);
  const close = useCallback(() => setSheet(null), []);
  return <ThemeCtx.Provider value={t}><NavCtx.Provider value={nav}><StatusBar style={db.settings.theme === 'dark' ? 'light' : 'dark'} />
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: t.bg }}><View style={{ flex: 1, paddingTop: ins.top, paddingBottom: ins.bottom, paddingLeft: ins.left, paddingRight: ins.right }}><View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>{stack.map((r, i) => <View key={`${i}-${r.s}${'id' in r ? r.id : ''}`} style={{ flex: 1, display: i === depth - 1 ? 'flex' : 'none' }}><Screen r={r} /></View>)}</View>
      {cur.s !== 'form' ? <View accessibilityRole="tablist" style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: t.line, paddingVertical: 4 }}>{TABS.map(([s, icon, l]) => { const on = root === s; return <Pressable key={s} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => nav.root(s)} style={{ flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={26} color={on ? t.green : t.dim} /><Txt lines={1} size={12} b={on} color={on ? t.green : t.dim}>{l}</Txt></Pressable>; })}</View> : null}
      {sheet && db.goals.some(g => g.id === sheet.id) ? <DaySheet key={sheet.id + sheet.day} id={sheet.id} day={sheet.day} close={close} /> : null}
      <Overlay bottom={cur.s === 'form' ? 84 : 78} />
    </View></View></KeyboardAvoidingView></NavCtx.Provider></ThemeCtx.Provider>;
}
export default function App() {
  const [ok, err] = useFonts(MCI.font);
  return <SafeAreaProvider>{ok || err ? <Main /> : <View style={{ flex: 1, backgroundColor: '#070b0a' }} />}</SafeAreaProvider>;
}
