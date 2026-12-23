// Ustawienia -> Widgety: podgląd na prawdziwych danych i dodawanie na pulpit
import { useCallback } from 'react';
import { View } from 'react-native';
import { requestPinWidget, WidgetPreview } from 'react-native-android-widget';
import { say, useStore } from '../data/store';
import { Btn, Card, Txt } from '../ui/kit';
import { active, suits, WIDGETS, type Info } from './model';
import { draw } from './views';
const SIZE: Record<number, number> = { 1: 82, 2: 174, 3: 266, 4: 316 };
function One({ w }: { w: Info }) {
  const { db, day } = useStore(), g = active(db).find(x => suits(w.name, x));
  const render = useCallback((s: { width: number; height: number }) => draw(w.name, db, g?.id, { id: 0, ...s, fontScale: 1 }, day), [w.name, db, g?.id, day]);
  const add = () => requestPinWidget({ widgetName: w.name }).then(ok => { if (!ok) say('Przytrzymaj palec na pulpicie i wybierz Widżety.'); }).catch(() => say('Nie udało się dodać widgetu.'));
  return <Card><Txt b>{w.label}</Txt><Txt dim size={14} style={{ marginBottom: 10 }}>{w.w} × {w.h}. {w.description}</Txt><View style={{ alignItems: 'center' }}><WidgetPreview renderWidget={render} width={SIZE[w.w]} height={SIZE[w.h]} /></View><Btn kind="alt" icon="plus" label="Dodaj na pulpit" on={add} /></Card>;
}
export const Gallery = () => <>{WIDGETS.map(w => <One key={w.name} w={w} />)}</>;
