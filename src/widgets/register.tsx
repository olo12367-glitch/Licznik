// Wejścia z pulpitu: kliknięcia w tle, wybór postanowienia i okienko z pytaniem
import MCI from '@expo/vector-icons/MaterialCommunityIcons';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AppRegistry, BackHandler, KeyboardAvoidingView, View } from 'react-native';
import { registerWidgetConfigurationScreen, registerWidgetTaskHandler } from 'react-native-android-widget';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { remindersDone } from '../data/reminders';
import { getDb, hideToast, setDay, useStore } from '../data/store';
import { today } from '../domain/dates';
import { status, value } from '../domain/goals';
import { DaySheet, Overlay, Sheet } from '../screens/Sheets';
import { Btn, Page, Pick, ThemeCtx, themes, Txt } from '../ui/kit';
import { active, suits, WIDGETS } from './model';
import { assign, forget, nextQuote, picture, refresh } from './refresh';

registerWidgetTaskHandler(async ({ widgetInfo, widgetAction, clickAction, clickActionData, renderWidget }) => {
  if (widgetAction === 'WIDGET_DELETED') return forget(widgetInfo.widgetId);
  if (widgetAction !== 'WIDGET_CLICK') return renderWidget(picture(widgetInfo, getDb()));
  const T = today(), id = String(clickActionData?.id ?? ''), g = getDb().goals.find(x => x.id === id && !x.archivedAt);
  if (clickAction === 'QUOTE') nextQuote();
  else if (g && status(g, getDb().entries[id], T, T) !== 'out') {
    if (clickAction === 'SET') setDay(id, T, { s: clickActionData?.s === 'ok' ? 'ok' : 'fail' });
    else if (clickAction === 'ADD') setDay(id, T, { v: Math.round(((value(getDb().entries[id]?.[T]) ?? 0) + g.step) * 100) / 100 });
  }
  // Android może zamknąć proces zaraz po zadaniu, więc czekamy na obrazki i przypomnienia
  await refresh(getDb()); await remindersDone(); await new Promise(r => setTimeout(r, 200));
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
registerWidgetConfigurationScreen(({ widgetInfo, renderWidget, setResult }) => <SafeAreaProvider><Shell><Page>
  <Goals name={widgetInfo.widgetName} on={id => { assign(widgetInfo.widgetId, id); renderWidget(picture(widgetInfo, getDb())); setResult('ok'); }} /><Btn kind="alt" label="Anuluj" on={() => setResult('cancel')} /></Page></Shell></SafeAreaProvider>);

function Ask({ path }: { path: string }) {
  const { db, toast, win } = useStore(), [open, setOpen] = useState(true), close = useCallback(() => setOpen(false), []);
  const [kind, a, b] = path.replace('dlasiebie://', '').split('/'), g = kind === 'wpis' ? db.goals.find(x => x.id === a && !x.archivedAt) : undefined, T = today();
  // Po zapisie pochwała zostaje na chwilę nad pulpitem, potem okienko znika samo
  useEffect(() => { if (open) return; if (!toast && !win) return BackHandler.exitApp(); if (win) return; const t = setTimeout(hideToast, 2600); return () => clearTimeout(t); }, [open, toast, win]);
  return <>{!open ? <Overlay bottom={24} /> : kind === 'widget' ? <Sheet close={close} center><Goals name={a} on={id => { assign(+b, id); refresh(getDb()); close(); }} /><Btn kind="alt" label="Anuluj" on={close} /></Sheet>
    : g && status(g, db.entries[g.id], T, T) !== 'out' ? <DaySheet id={g.id} day={T} close={close} center /> : <Sheet close={close} center><Txt b size={22}>{g?.name ?? 'Brak postanowienia'}</Txt><Txt style={{ marginTop: 8 }}>{g ? 'Dzisiaj wolne, nic nie trzeba zapisywać.' : 'To postanowienie zostało usunięte lub jest w archiwum.'}</Txt><Btn label="Zamknij" on={close} /></Sheet>}</>;
}
AppRegistry.registerComponent('Quick', () => ({ path }: { path?: string }) => <SafeAreaProvider><Shell clear><Ask path={path ?? ''} /></Shell></SafeAreaProvider>);
