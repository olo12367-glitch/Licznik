// Wejścia z pulpitu: wpisy z widgetów, wybór postanowienia i zapasowe okienko (główne rysuje moduł Androida)
import MCI from '@expo/vector-icons/MaterialCommunityIcons';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AppRegistry, BackHandler, KeyboardAvoidingView, View } from 'react-native';
import { registerWidgetConfigurationScreen, registerWidgetTaskHandler } from 'react-native-android-widget';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Native from '../../modules/widgety';
import { remindersDone } from '../data/reminders';
import { drain, getDb, hideToast, useStore } from '../data/store';
import { today } from '../domain/dates';
import { status } from '../domain/goals';
import { DaySheet, Overlay, Sheet } from '../screens/Sheets';
import { Btn, Page, Pick, ThemeCtx, themes, Txt } from '../ui/kit';
import { active, suits, WIDGETS } from './model';
import { assign, forget, refresh } from './refresh';

// Dotknięcie przy działającej aplikacji przychodzi jako sygnał, przy zamkniętej jako zadanie w tle; wpisy czekają w kolejce modułu
Native?.addListener('wpis', drain);
// React Native gubi część zadań przy zimnym starcie, więc każdy start sam odbiera wpisy i sprawdza wszystkie widgety
if (!drain()) refresh(getDb());
registerWidgetTaskHandler(async ({ widgetInfo, widgetAction }) => {
  if (widgetAction === 'WIDGET_DELETED') return forget(widgetInfo.widgetId);
  drain(); await refresh(getDb(), widgetAction !== 'WIDGET_CLICK'); await remindersDone();
});

function Shell({ children, clear }: { children: ReactNode; clear?: boolean }) {
  const { db } = useStore(), t = themes[db.settings.theme], [ok, err] = useFonts(MCI.font), ins = useSafeAreaInsets();
  return <ThemeCtx.Provider value={t}><StatusBar style={clear || db.settings.theme === 'dark' ? 'light' : 'dark'} /><KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: clear ? 'transparent' : t.bg }}>
    <View style={{ flex: 1, paddingTop: ins.top, paddingBottom: ins.bottom }}>{ok || err ? children : null}</View></KeyboardAvoidingView></ThemeCtx.Provider>;
}
function Goals({ name, on }: { name: string; on: (id: string) => void }) {
  const { db } = useStore(), l = active(db).filter(g => suits(name, g));
  return <><Txt b size={22} style={{ marginBottom: 4 }}>Które postanowienie?</Txt><Txt dim style={{ marginBottom: 14 }}>Widget: {WIDGETS.find(x => x.name === name)?.label}</Txt>
    {l.map(g => <Pick key={g.id} icon={g.icon} title={g.name} on={() => on(g.id)} />)}{l.length ? null : <Txt>{active(db).length ? 'Ten widget potrzebuje postanowienia z ilością lub czasem.' : 'Najpierw dodaj postanowienie w aplikacji.'}</Txt>}</>;
}
registerWidgetConfigurationScreen(({ widgetInfo, setResult }) => <SafeAreaProvider><Shell><Page>
  <Goals name={widgetInfo.widgetName} on={id => { assign(widgetInfo.widgetId, id); refresh(getDb()).then(() => setResult('ok')); }} /><Btn kind="alt" label="Anuluj" on={() => setResult('cancel')} /></Page></Shell></SafeAreaProvider>);

function Ask({ path }: { path: string }) {
  const { db, toast, win } = useStore(), [open, setOpen] = useState(true), close = useCallback(() => setOpen(false), []);
  const [kind, a, b] = path.replace('dlasiebie://', '').split('/'), g = kind === 'wpis' ? db.goals.find(x => x.id === a && !x.archivedAt) : undefined, T = today();
  // Po zapisie pochwała zostaje na chwilę nad pulpitem, potem okienko znika samo
  useEffect(() => { if (open) return; if (!toast && !win) return BackHandler.exitApp(); if (win) return; const t = setTimeout(hideToast, 2600); return () => clearTimeout(t); }, [open, toast, win]);
  return <>{!open ? <Overlay bottom={24} /> : kind === 'widget' ? <Sheet close={close} center><Goals name={a} on={id => { assign(+b, id); refresh(getDb()); close(); }} /><Btn kind="alt" label="Anuluj" on={close} /></Sheet>
    : g && status(g, db.entries[g.id], T, T) !== 'out' ? <DaySheet id={g.id} day={T} close={close} center /> : <Sheet close={close} center><Txt b size={22}>{g?.name ?? 'Brak postanowienia'}</Txt><Txt style={{ marginTop: 8 }}>{g ? 'Dzisiaj wolne, nic nie trzeba zapisywać.' : 'To postanowienie zostało usunięte lub jest w archiwum.'}</Txt><Btn label="Zamknij" on={close} /></Sheet>}</>;
}
AppRegistry.registerComponent('Quick', () => ({ path }: { path?: string }) => <SafeAreaProvider><Shell clear><Ask path={path ?? ''} /></Shell></SafeAreaProvider>);
