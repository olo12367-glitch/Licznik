// Odświeża wszystkie widgety po każdym zapisie; pamięta, które postanowienie pokazuje który widget
import { requestWidgetUpdate, type WidgetInfo } from 'react-native-android-widget';
import { read, write } from '../data/storage';
import { today } from '../domain/dates';
import type { Db } from '../domain/types';
import { WIDGETS } from './model';
import { draw } from './views';
const KEY = 'widgety';
interface Saved { goals: Record<string, string>; shift: number }
const load = (): Saved => { try { return { goals: {}, shift: 0, ...JSON.parse(read(KEY) ?? '{}') }; } catch { return { goals: {}, shift: 0 }; } };
const store = (fn: (s: Saved) => void) => { const s = load(); fn(s); write(KEY, JSON.stringify(s)); };
export const goalOf = (id: number): string | undefined => load().goals[id];
export const assign = (id: number, goal: string) => store(s => { s.goals[id] = goal; });
export const forget = (id: number) => store(s => { delete s.goals[id]; });
export const nextQuote = () => store(s => { s.shift = (s.shift + 1) % 1000; });
export const picture = (i: WidgetInfo, db: Db) => { const s = load(); return draw(i.widgetName, db, s.goals[i.widgetId], { id: i.widgetId, width: i.width, height: i.height, fontScale: i.screenInfo?.fontScale || 1 }, today(), s.shift); };
let queue: Promise<unknown> = Promise.resolve();
export const refresh = (db: Db) => queue = queue.then(() => Promise.all(WIDGETS.map(w => requestWidgetUpdate({ widgetName: w.name, renderWidget: i => picture(i, db) })))).catch(e => console.warn('Widgety', e));
