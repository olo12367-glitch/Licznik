// Wygląd widgetów. Android dostaje z tego obrazek i pola do kliknięcia, więc bez hooków i stanu.
import MCI from '@expo/vector-icons/MaterialCommunityIcons';
import { FlexWidget, IconWidget, ListWidget, OverlapWidget, SvgWidget, TextWidget, type ClickActionProps, type FlexWidgetStyle, type HexColor, type TextWidgetStyle } from 'react-native-android-widget';
import type { JSX } from 'react';
import { WD, weekday } from '../domain/dates';
import { days, n, pc, time, val } from '../domain/format';
import { dir, dots, isQty, owed, per, score, stats, unitAt, value } from '../domain/goals';
import type { Db, Goal } from '../domain/types';
import { themes } from '../ui/kit';
import { active, badge, last7, mark, quoteAt, saved, summary, week, WIDGETS, type Mark } from './model';
export interface Box { id: number; width: number; height: number; fontScale: number }
type El = JSX.Element | null | false;
const BASE: Record<string, [number, number]> = { '1x1': [82, 82], '2x1': [174, 82], '2x2': [174, 174], '4x1': [358, 82], '4x2': [358, 174] };
export const ask = (g: Goal): ClickActionProps => ({ clickAction: 'OPEN_URI', clickActionData: { uri: `dlasiebie://wpis/${g.id}` }, accessibilityLabel: `${g.name}: zapisz wynik` });

interface Parts { card: JSX.Element; head: JSX.Element; row: (g: Goal) => JSX.Element }
export const draw = (name: string, db: Db, goalId: string | undefined, box: Box, T: string, shift = 0) => paint(name, db, goalId, box, T, shift) as JSX.Element;
// Lista w częściach (tło, nagłówek, wiersze), każda na pełną szerokość, żeby launcher skalował je razem
export const list = (db: Db, box: Box, T: string) => paint('części', db, undefined, box, T, 0) as Parts;
function paint(name: string, db: Db, goalId: string | undefined, box: Box, T: string, shift: number): JSX.Element | Parts {
  const parts = name === 'części', info = WIDGETS.find(x => x.name === (parts ? 'Lista' : name))!, t = themes[db.settings.theme], C = (c: string) => c as HexColor;
  const { width: W, height: H } = box, b0 = BASE[`${info.w}x${info.h}`], k = b0 ? Math.max(0.7, Math.min(1.5, W / b0[0], H / b0[1])) : W / 358, S = (x: number) => x * k;
  const Tx = (text: string, size: number, o: { c?: string; b?: boolean; lines?: number } & Omit<TextWidgetStyle, 'color'> = {}) => { const { c, b, lines = 1, ...st } = o; return <TextWidget text={text} allowFontScaling={false} maxLines={lines} truncate="END" style={{ fontSize: S(size), color: C(c ?? t.ink), fontWeight: b ? '700' : '400', ...st }} />; };
  const Ic = (icon: string, size: number, c: string) => <IconWidget font="MaterialCommunityIcons" icon={String.fromCodePoint(MCI.glyphMap[(icon in MCI.glyphMap ? icon : 'leaf') as keyof typeof MCI.glyphMap] as number)} size={S(size) / box.fontScale} style={{ color: C(c) }} />;
  const Fx = (st: FlexWidgetStyle, kids: El[], click: ClickActionProps = {}) => <FlexWidget style={st} {...click}>{kids}</FlexWidget>;
  const row = (kids: El[], st: FlexWidgetStyle = {}, click?: ClickActionProps) => Fx({ flexDirection: 'row', alignItems: 'center', ...st }, kids, click);
  const col = (kids: El[], st: FlexWidgetStyle = {}, click?: ClickActionProps) => Fx({ flexDirection: 'column', ...st }, kids, click);
  const sp = (w: number, h = 1) => <FlexWidget style={{ width: S(w), height: S(h) }} />;
  const svg = (w: number, h: number, body: string) => <SvgWidget svg={`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`} style={{ width: S(w), height: S(h) }} />;
  const card = (kids: El[], st: FlexWidgetStyle = {}, click?: ClickActionProps) => Fx({ width: 'match_parent', height: 'match_parent', backgroundColor: C(t.card), borderColor: C(t.line), borderWidth: 1, borderRadius: 22, ...st }, kids, click);
  const mid: FlexWidgetStyle = { flexDirection: 'column', alignItems: 'center', justifyContent: 'center' };
  const bar = (w: number, p: number, bad = false) => svg(w, 7, `<rect width="${w}" height="7" rx="3.5" fill="${t.track}"/>${p > 0 ? `<rect width="${Math.max(7, Math.min(1, p) * w)}" height="7" rx="3.5" fill="${bad ? t.red : t.btn}"/>` : ''}`);
  const ring = (size: number, p: number, inner: El, bad = false) => { const r = size / 2 - 5, c = 2 * Math.PI * r, q = Math.min(1, p) * c, a = `cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="7"`; return <OverlapWidget style={{ width: S(size), height: S(size) }}>{[svg(size, size, `<circle ${a} stroke="${t.track}"/>${p > 0 ? `<circle ${a} stroke="${bad ? t.red : t.btn}" stroke-linecap="round" stroke-dasharray="${q} ${c * 2}" transform="rotate(-90 ${size / 2} ${size / 2})"/>` : ''}`), Fx({ ...mid, width: S(size), height: S(size) }, [inner])]}</OverlapWidget>; };
  const inner = W / k - 27; // szerokość treści w jednostkach makiety, bez odstępów i ramki
  const btn = (icon: string, m: 'ok' | 'fail' | '', click: ClickActionProps, w = 44) => Fx({ width: S(w), height: S(44), alignItems: 'center', justifyContent: 'center', borderRadius: S(13), borderWidth: 2, borderColor: C(m === 'ok' ? t.btn : m === 'fail' ? t.red : t.dim), backgroundColor: C(m === 'ok' ? t.btn : m === 'fail' ? t.red : t.card2) }, [Ic(icon, 24, m === 'ok' ? t.onbtn : m === 'fail' ? t.onred : t.ink)], click);
  // Bez wczorajszego wpisu szybkie przyciski otwierają okienko, bo ono pyta najpierw o wczoraj
  const late = (g: Goal) => !!owed(g, E(g), T);
  const set = (g: Goal, s: 'ok' | 'fail'): ClickActionProps => late(g) ? ask(g) : ({ clickAction: 'SET', clickActionData: { id: g.id, s }, accessibilityLabel: `${g.name}: ${s === 'ok' ? 'udało się' : 'nie udało się'}` });
  const yes = (g: Goal, m: Mark) => btn('check-bold', m === 'ok' ? 'ok' : '', set(g, 'ok')), no = (g: Goal, m: Mark) => btn('close-thick', m === 'fail' ? 'fail' : '', set(g, 'fail'));
  const E = (g: Goal) => db.entries[g.id], now = (g: Goal) => { const u = unitAt(g, E(g), T, T); return per(g) === 'day' ? value(E(g)?.[T]) ?? 0 : u?.sum ?? 0; };
  const part = (g: Goal) => g.target ? now(g) / g.target : now(g) ? 1 : 0, over = (g: Goal) => unitAt(g, E(g), T, T)?.s === 'fail';
  const amount = (g: Goal) => g.unit === 'min' ? `${time(now(g))} / ${time(g.target)}` : `${n(now(g))} / ${n(g.target)} ${g.unit}`, fit = (s: string, size: number, w: number) => Math.min(size, w / s.length / 0.56);
  const line = (g: Goal) => { if (mark(db, g, T) === 'off') return 'Dzisiaj wolne'; if (isQty(g)) return `${amount(g)}${per(g) === 'week' ? ', tydzień' : per(g) === 'month' ? ', miesiąc' : ''}`; if (g.view === 'dots') return `Udane: ${score(g, E(g), T).join(' / ')} dni`; return `Seria: ${days(stats(g, E(g), T).current)}`; };
  const said = (m: Mark) => m === 'ok' ? row([Ic('check-circle', 15, t.green), sp(4), Tx('Dziś udane', 13, { c: t.green })]) : m === 'fail' ? row([Ic('close-circle', 15, t.red), sp(4), Tx('Dziś nieudane', 13, { c: t.red })]) : Tx(m === 'off' ? 'Dzisiaj wolne' : 'Dotknij, by zapisać', 13, { c: t.dim });
  const title = (g: Goal) => row([Ic(g.icon, 22, g.color), sp(7), col([Tx(g.name, 15, { b: true })])], { width: 'match_parent', justifyContent: 'center' });
  const mark2 = (m: Mark, size: number) => Ic(m === 'ok' ? 'check-circle' : m === 'fail' ? 'close-circle' : m === 'part' ? 'circle-half-full' : m === 'off' ? 'minus-circle-outline' : 'circle-outline', size, m === 'ok' ? t.green : m === 'fail' ? t.red : t.dim);
  const dotGrid = (g: Goal) => { const l = dots(g, E(g), T), cols = l.length > 40 ? 15 : l.length > 12 ? 10 : 6, w = 146, c = w / cols, rows = Math.ceil(l.length / cols), h = Math.ceil(rows * c), r = Math.min(8, c / 2 - 1.6); return svg(w, h, l.map((d, i) => { const x = (i % cols + 0.5) * c, y = (Math.floor(i / cols) + 0.5) * c; return `${d.now ? `<circle cx="${x}" cy="${y}" r="${r + 1.5}" fill="${t.ink}"/>` : ''}<circle cx="${x}" cy="${y}" r="${d.now ? r - 0.6 : r}" fill="${d.s === 'ok' ? t.btn : d.s === 'fail' ? t.red : t.track}"/>`; }).join('')); };
  const dotCard = (g: Goal) => { const [a, b] = score(g, E(g), T), p = per(g); return card([title(g), Tx(`${a} / ${b} ${p === 'week' ? 'tyg.' : p === 'month' ? 'mies.' : 'dni'}`, 20, { b: true, c: t.green }), sp(1, 4), dotGrid(g), sp(1, 4), said(mark(db, g, T))], { ...mid, paddingHorizontal: S(10) }, ask(g)); };
  const app: ClickActionProps = { clickAction: 'OPEN_APP' }, sum = summary(db, T);

  const lista = (): Parts => ({
    card: card([]),
    head: row([Ic('leaf', 22, t.green), sp(9), Fx({ width: S(220) }, [Tx('Moje postanowienia', 16, { b: true })]), Fx({ width: S(79), alignItems: 'flex-end' }, [Tx(`${sum.done} / ${sum.all}`, 19, { b: true, c: t.green })])], { width: W, height: S(46), paddingLeft: S(14) }, { ...app, accessibilityLabel: `Zaznaczone: ${sum.done} z ${sum.all}` }),
    row: x => {
      const w = 330, m = mark(db, x, T), q = isQty(x), bw = m === 'off' ? 0 : q ? 44 : 96, u = q ? btn(m === 'ok' ? 'check-bold' : m === 'fail' ? 'close-thick' : 'plus', m === 'ok' || m === 'fail' ? m : '', { ...ask(x) }) : row([no(x, m), sp(8), yes(x, m)]);
      return col([Fx({ width: S(w), height: 1, backgroundColor: C(t.line) }, []), row([row([Ic(x.icon, 23, x.color), sp(10), col([Tx(x.name, 15, { b: true }), Tx(line(x), 13, { c: m === 'fail' ? t.red : t.dim })], { width: S(w - bw - 45) })], { width: S(w - bw - 6), height: S(59) }, ask(x)), sp(6), m === 'off' ? null : u], { width: S(w), height: S(59) })], { width: W, paddingLeft: S(14) });
    },
  });
  if (!parts && !active(db).length) return card([Ic('leaf', info.w === 1 ? 26 : 28, t.green), info.w > 1 && Tx('Dodaj pierwsze postanowienie', 14, { lines: 2, textAlign: 'center' })], { ...mid, padding: S(8) }, { ...app, accessibilityLabel: 'Otwórz aplikację' });
  const g = db.goals.find(x => x.id === goalId && !x.archivedAt);
  if (info.goal && !g) return card([Ic('gesture-tap', 28, t.green), info.w > 1 && Tx('Wybierz postanowienie', 14, { lines: 2, textAlign: 'center' })], { ...mid, padding: S(8) }, { clickAction: 'OPEN_URI', clickActionData: { uri: `dlasiebie://widget/${name}/${box.id}` }, accessibilityLabel: 'Wybierz postanowienie' });
  const nextClick: ClickActionProps = sum.next ? { ...ask(sum.next) } : app;

  if (parts) return lista();
  switch (name) {
    case 'Postanowienie': {
      const m = mark(db, g!, T);
      if (isQty(g!)) return card([title(g!), Tx(amount(g!), fit(amount(g!), 19, 150), { b: true, c: over(g!) ? t.red : t.green }), sp(1, 4), ring(78, part(g!), Tx(pc(part(g!)), 16, { b: true }), over(g!)), per(g!) !== 'day' && Tx(per(g!) === 'week' ? 'Ten tydzień' : 'Ten miesiąc', 13, { c: t.dim })], { ...mid, paddingHorizontal: S(10) }, ask(g!));
      if (g!.view === 'dots') { const [a, b] = score(g!, E(g!), T), big = `${a} / ${b} dni`; return card([title(g!), Tx(big, fit(big, 28, 150), { b: true, c: m === 'fail' ? t.red : t.green }), Tx('udane dni', 13, { c: t.dim }), sp(1, 5), bar(142, b ? a / b : 0), sp(1, 5), said(m)], { ...mid, paddingHorizontal: S(10) }, ask(g!)); }
      const s = stats(g!, E(g!), T);
      return card([title(g!), Tx(days(s.current), 32, { b: true, c: m === 'fail' ? t.red : t.green }), Tx(s.total ? `Całość: ${s.done} / ${s.total} dni` : `Rekord: ${days(s.longest)}`, 13, { c: t.dim }), sp(1, 5), s.total ? bar(142, s.progress!) : null, sp(1, 5), said(m)], { ...mid, paddingHorizontal: S(10) }, ask(g!));
    }
    case 'Kropki': return dotCard(g!);
    case 'Maly': {
      const m = mark(db, g!, T); if (isQty(g!)) return card([ring(60, part(g!), Ic(g!.icon, 24, g!.color), over(g!))], mid, ask(g!));
      return card([Ic(g!.icon, 27, g!.color), Tx(g!.view === 'dots' ? score(g!, E(g!), T).join('/') : days(stats(g!, E(g!), T).current), 16, { b: true, c: m === 'fail' ? t.red : m === 'ok' ? t.green : t.ink })], { ...mid, borderWidth: 2, borderColor: C(m === 'ok' ? t.btn : m === 'fail' ? t.red : t.line) }, ask(g!));
    }
    case 'Suma': return card([ring(62, sum.all ? sum.done / sum.all : 0, Tx(`${sum.done}/${sum.all}`, 16, { b: true }))], mid, { ...nextClick, accessibilityLabel: `Zaznaczone dzisiaj: ${sum.done} z ${sum.all}` });
    case 'Szybki': {
      const m = mark(db, g!, T), off = m === 'off', q = isQty(g!), bw = q ? 56 : 96, left = inner - (off ? 0 : bw + 6);
      return card([col([Ic(g!.icon, 25, g!.color), q ? Tx(amount(g!), 14, { b: true, lines: 2, c: over(g!) ? t.red : t.ink }) : Tx(off ? 'Wolne' : g!.view === 'dots' ? score(g!, E(g!), T).join('/') : days(stats(g!, E(g!), T).current), 14, { c: t.dim })], { width: S(left), height: 'match_parent', justifyContent: 'center', alignItems: q ? 'flex-start' : 'center' }, ask(g!)), sp(6),
        !off && (q ? Fx({ width: S(56), height: S(52), borderRadius: S(14), backgroundColor: C(t.btn), alignItems: 'center', justifyContent: 'center' }, [Tx(`+${n(g!.step)}`, 17, { b: true, c: t.onbtn })], late(g!) ? ask(g!) : { clickAction: 'ADD', clickActionData: { id: g!.id }, accessibilityLabel: `${g!.name}: dodaj ${n(g!.step)}` }) : row([no(g!, m), sp(8), yes(g!, m)]))], { flexDirection: 'row', alignItems: 'center', paddingHorizontal: S(12) });
    }
    case 'Oszczednosci': return card([Ic('piggy-bank', 30, '#ffb020'), sp(10), col([Tx(`${n(Math.round(saved(db, T)))} ${db.settings.currency}`, 20, { b: true, c: t.green }), Tx('zaoszczędzone', 13, { c: t.dim })], { width: S(inner - 40) })], { flexDirection: 'row', alignItems: 'center', paddingHorizontal: S(12) }, { ...app, accessibilityLabel: 'Oszczędności' });
    case 'Odznaka': { const b = badge(db, T); return card([Ic('trophy', 30, '#ffb020'), sp(10), col([Tx(b ? `Za ${days(b.left)}` : 'Komplet odznak', 16, { b: true }), Tx(b ? `${days(b.at!)}: ${b.g.name}` : 'Brawo!', 13, { c: t.dim })], { width: S(inner - 40) })], { flexDirection: 'row', alignItems: 'center', paddingHorizontal: S(12) }, b ? ask(b.g) : app); }
    case 'Jeszcze': {
      const x = g!, m = mark(db, x, T), off = m === 'off', q = isQty(x), bw = off ? 0 : q ? 84 : 98, sub = !q && (m === 'ok' || m === 'fail') ? `Dziś ${m === 'ok' ? 'udane' : 'nieudane'}. ${line(x)}` : line(x);
      return card([row([Ic(x.icon, 28, x.color), sp(10), col([Tx(x.name, 16, { b: true }), Tx(sub, 13, { c: m === 'fail' ? t.red : m === 'ok' ? t.green : t.dim })], { width: S(inner - bw - 48) })], { width: S(inner - bw - 6), height: 'match_parent' }, ask(x)), sp(4),
        off ? null : q ? Fx({ width: S(84), height: S(46), borderRadius: S(13), backgroundColor: C(t.btn), alignItems: 'center', justifyContent: 'center' }, [Tx('Wpisz', 16, { b: true, c: t.onbtn })], ask(x)) : row([no(x, m), sp(8), yes(x, m)])], { flexDirection: 'row', alignItems: 'center', paddingHorizontal: S(12) });
    }
    case 'Pasek': { const a = active(db), l = a.slice(0, a.length > 8 ? 7 : 8), cw = (W / k - 12) / (l.length + (a.length > 8 ? 1 : 0)); return card([...l.map(x => col([Ic(x.icon, 25, x.color), sp(1, 5), mark2(mark(db, x, T), 19)], { width: S(cw), height: 'match_parent', alignItems: 'center', justifyContent: 'center' }, ask(x))), a.length > 8 && col([Tx(`+${a.length - 7}`, 16, { b: true })], { width: S(cw), height: 'match_parent', alignItems: 'center', justifyContent: 'center' }, app)], { flexDirection: 'row', alignItems: 'center', paddingHorizontal: S(5) }); }
    case 'Lista': { const l = lista(); return col([l.head, <ListWidget style={{ width: W, height: Math.max(40, H - S(46) - 10) }}>{active(db).map(l.row)}</ListWidget>], { width: 'match_parent', height: 'match_parent', backgroundColor: C(t.card), borderColor: C(t.line), borderWidth: 1, borderRadius: 22 }); }
    case 'Wykres': {
      const v = last7(db, g!, T), lim = per(g!) === 'day' ? g!.target : 0, m = Math.max(lim, ...v) || 1, bh = 74;
      return card([row([Ic(g!.icon, 22, g!.color), sp(7), col([Tx(g!.name, 15, { b: true })], { width: S(inner - 30) })]), Tx(lim ? `7 dni, ${dir(g!) === 'min' ? 'cel' : 'limit'} ${val(g!, lim)}` : 'Ostatnie 7 dni', 13, { c: t.dim }), sp(1, 8),
        svg(146, bh, v.map((x, i) => { const h = Math.max(3, x / m * (bh - 4)); return `<rect x="${i * 21}" y="${bh - h}" width="16" height="${h}" rx="3" fill="${lim && dir(g!) === 'max' && x > lim ? t.red : x ? t.btn : t.track}"/>`; }).join('') + (lim ? `<path d="M0 ${bh - lim / m * (bh - 4)}H146" stroke="${t.ink}" stroke-width="1.5" stroke-dasharray="5 4"/>` : ''))], { flexDirection: 'column', justifyContent: 'center', paddingHorizontal: S(13) }, ask(g!));
    }
    case 'Roslinka': {
      const L = [[88, -1], [78, 1], [66, -1], [55, 1], [44, -1], [34, 1]], full = sum.all > 0 && sum.ok === sum.all, c = full ? 6 : sum.ok ? Math.max(1, Math.min(5, Math.round(sum.ok / sum.all * 6))) : 0;
      return card([svg(124, 104, `<path d="M62 104V${98 - c * 10}" stroke="#5fcf7a" stroke-width="4" stroke-linecap="round"/>${L.slice(0, c).map(([y, d]) => `<path d="M62 ${y}q${d * 8} -16 ${d * 30} -14q${-d * 4} 18 ${-d * 30} 14" fill="#4fd37c"/>`).join('')}${full ? `${[[62, 16], [54, 22], [70, 22], [57, 31], [67, 31]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#ffd166"/>`).join('')}<circle cx="62" cy="24" r="5" fill="#8a4b12"/>` : ''}<path d="M22 104q40 -14 80 0z" fill="#8a5a34"/>`), sp(1, 6), Tx(full ? 'Rozkwita! Komplet' : `Udane dziś: ${sum.ok} z ${sum.all}`, 14, { b: true })], { ...mid, backgroundColor: C(t.soft) }, { ...nextClick, accessibilityLabel: `Roślinka. Udane dziś: ${sum.ok} z ${sum.all}` });
    }
    case 'Tydzien': {
      const w = week(db, T), cw = inner / 7, past = w.filter(x => x), a = past.reduce((s, x) => s + x!.ok, 0), b = past.reduce((s, x) => s + x!.all, 0);
      return card([row([Ic('chart-bar', 22, t.green), sp(8), Fx({ width: S(inner - 130) }, [Tx('Ten tydzień', 16, { b: true })]), Fx({ width: S(100), alignItems: 'flex-end' }, [Tx(b ? `udane ${pc(a / b)}` : '', 13, { c: t.dim })])]), sp(1, 8),
        row(w.map((x, i) => col([Tx(WD[i], 13, { c: i === weekday(T) ? t.ink : t.dim, b: i === weekday(T) }), sp(1, 4), Fx({ width: S(38), height: S(38), borderRadius: S(19), borderWidth: 2, borderColor: C(x && x.ok * 2 >= x.all && x.ok ? t.btn : t.track), backgroundColor: C(x && x.all && x.ok === x.all ? t.btn : t.card), alignItems: 'center', justifyContent: 'center' }, [Tx(x ? String(x.ok) : '', 15, { b: true, c: x && x.all && x.ok === x.all ? t.onbtn : t.ink })])], { width: S(cw), alignItems: 'center' }))), sp(1, 12), bar(Math.round(inner), b ? a / b : 0)], { flexDirection: 'column', justifyContent: 'center', paddingHorizontal: S(12) }, { ...app, accessibilityLabel: 'Ten tydzień' });
    }
    default: return card([Ic('format-quote-open', 30, t.green), sp(10), col([Tx(quoteAt(T, shift), 17, { b: true, lines: 2 })], { width: S(inner - 42) })], { flexDirection: 'row', alignItems: 'center', paddingHorizontal: S(12), backgroundColor: C(t.soft) }, { clickAction: 'QUOTE', accessibilityLabel: `${quoteAt(T, shift)} Dotknij, by zobaczyć następną` });
  }
}
