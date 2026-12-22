import MCI from '@expo/vector-icons/MaterialCommunityIcons';
import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { BackHandler, Pressable, ScrollView, Text, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

const dark = { bg: '#070b0a', card: '#121817', card2: '#1b2321', line: '#26302d', ink: '#f6faf8', dim: '#a3b0ab', green: '#2fdc78', btn: '#22cc69', onbtn: '#04210f', soft: '#0f3220', red: '#ff6b5e', onred: '#1d0300', track: '#2b3533' };
export type Theme = typeof dark;
const light: Theme = { bg: '#f4f7f5', card: '#ffffff', card2: '#e9efeb', line: '#d5ded8', ink: '#0d1712', dim: '#51605a', green: '#087a3b', btn: '#22cc69', onbtn: '#04210f', soft: '#d6f5e2', red: '#c5281c', onred: '#ffffff', track: '#dbe4de' };
export const themes = { dark, light };
export const ThemeCtx = createContext<Theme>(dark);
export const useT = () => useContext(ThemeCtx);

export type Route = { s: 'home' | 'stats' | 'calendar' | 'awards' | 'settings' } | { s: 'goal'; id: string; tab?: 'p' | 'k' | 's' } | { s: 'form'; id?: string; preset?: string } | { s: 'sub'; page: string };
export interface Nav { push(r: Route): void; back(): void; root(s: 'home' | 'stats' | 'calendar' | 'awards' | 'settings'): void; day(id: string, d: string): void }
export const NavCtx = createContext<Nav>(null as never);
export const useNav = () => useContext(NavCtx);
// Przycisk „wstecz” Androida: ostatnio zamontowany ekran decyduje pierwszy
export function useBack(fn: () => boolean) { useEffect(() => { const s = BackHandler.addEventListener('hardwareBackPress', fn); return () => s.remove(); }, [fn]); }

type P = { children?: ReactNode; style?: StyleProp<ViewStyle> };
export const Icon = ({ name, size = 24, color }: { name: string; size?: number; color?: string }) => { const t = useT(); return <MCI name={(name in MCI.glyphMap ? name : 'leaf') as keyof typeof MCI.glyphMap} size={size} color={color ?? t.ink} />; };
export function Txt({ children, size = 16, b, dim, g, r, c, color, style, lines }: { children?: ReactNode; size?: number; b?: boolean; dim?: boolean; g?: boolean; r?: boolean; c?: boolean; color?: string; style?: StyleProp<TextStyle>; lines?: number }) {
  const t = useT();
  return <Text numberOfLines={lines} maxFontSizeMultiplier={1.4} style={[{ fontSize: size, color: color ?? (r ? t.red : g ? t.green : dim ? t.dim : t.ink), fontWeight: b ? '700' : '400', textAlign: c ? 'center' : undefined }, style]}>{children}</Text>;
}
export const Card = ({ children, style }: P) => { const t = useT(); return <View style={[{ backgroundColor: t.card, borderColor: t.line, borderWidth: 1, borderRadius: 18, padding: 16, marginBottom: 12 }, style]}>{children}</View>; };
export const Row = ({ children, style }: P) => <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 12 }, style]}>{children}</View>;
export const Grow = ({ children, style }: P) => <View style={[{ flex: 1 }, style]}>{children}</View>;
export const H2 = ({ children }: { children: ReactNode }) => <Txt b size={17} style={{ marginTop: 18, marginBottom: 10 }}>{children}</Txt>;
export function Btn({ label, icon, on, kind, style }: { label: string; icon?: string; on: () => void; kind?: 'alt' | 'bad'; style?: StyleProp<ViewStyle> }) {
  const t = useT(), col = kind === 'alt' ? t.ink : kind === 'bad' ? t.red : t.onbtn;
  return <Pressable accessibilityRole="button" onPress={on} style={({ pressed }) => [{ minHeight: 56, borderRadius: 16, marginTop: 12, paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: kind === 'alt' ? t.card2 : kind === 'bad' ? 'transparent' : t.btn, borderWidth: kind === 'bad' ? 1 : 0, borderColor: t.red, opacity: pressed ? 0.7 : 1 }, style]}>
    {icon ? <Icon name={icon} color={col} /> : null}<Txt b size={17} c color={col} style={{ flexShrink: 1 }}>{label}</Txt></Pressable>;
}
export const IconBtn = ({ icon, label, on, disabled, color }: { icon: string; label: string; on: () => void; disabled?: boolean; color?: string }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={on} style={({ pressed }) => ({ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.25 : pressed ? 0.6 : 1 })}><Icon name={icon} color={color} /></Pressable>;
export function Chip({ label, icon, on, sel, style, color }: { label?: string; icon?: string; on: () => void; sel?: boolean; style?: StyleProp<ViewStyle>; color?: string }) {
  const t = useT();
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: !!sel }} accessibilityLabel={label ?? icon} onPress={on} style={[{ minHeight: 48, minWidth: 48, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, borderWidth: 2, borderColor: sel ? t.green : t.line, backgroundColor: sel ? t.soft : t.card, alignItems: 'center', justifyContent: 'center' }, style]}>
    {icon ? <Icon name={icon} color={color} /> : null}{label && !icon ? <Txt size={15} c>{label}</Txt> : null}</Pressable>;
}
export const Chips = ({ children }: P) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
export const Seg = <V extends string>({ opts, v, on }: { opts: readonly (readonly [V, string])[]; v: V; on: (v: V) => void }) =>
  <Row style={{ gap: 8, marginBottom: 14 }}>{opts.map(([k, l]) => <Chip key={k} label={l} sel={k === v} on={() => on(k)} style={{ flex: 1, paddingHorizontal: 4 }} />)}</Row>;
export function Pick({ icon, title, sub, sel, on }: { icon?: string; title: string; sub?: string; sel?: boolean; on: () => void }) {
  const t = useT();
  return <Pressable accessibilityRole={sel == null ? 'button' : 'radio'} accessibilityState={sel == null ? undefined : { checked: sel }} onPress={on} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, padding: 12, marginBottom: 8, borderRadius: 14, borderWidth: 2, borderColor: sel ? t.green : t.line, backgroundColor: sel ? t.soft : t.card }}>
    {icon ? <Icon name={icon} /> : null}<Grow><Txt b>{title}</Txt>{sub ? <Txt dim size={14}>{sub}</Txt> : null}</Grow><Icon name={sel == null ? 'chevron-right' : sel ? 'radiobox-marked' : 'radiobox-blank'} color={t.green} /></Pressable>;
}
export const Bar = ({ v, bad }: { v: number; bad?: boolean }) => { const t = useT(); return <View style={{ height: 8, borderRadius: 8, backgroundColor: t.track, overflow: 'hidden', marginTop: 7, marginBottom: 4 }}><View style={{ height: 8, borderRadius: 8, backgroundColor: bad ? t.red : t.btn, width: `${Math.max(0, Math.min(100, v * 100))}%` }} /></View>; };
export function Toggle({ on, set, label }: { on: boolean; set: () => void; label: string }) {
  const t = useT();
  return <Pressable accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={set} hitSlop={10} style={{ width: 54, height: 32, borderRadius: 16, padding: 3, backgroundColor: on ? t.btn : t.track, alignItems: on ? 'flex-end' : 'flex-start' }}><View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff' }} /></Pressable>;
}
export function Field({ label, style, ...p }: { label?: string } & TextInputProps) {
  const t = useT();
  return <>{label ? <Label>{label}</Label> : null}<TextInput accessibilityLabel={label} placeholderTextColor={t.dim} maxFontSizeMultiplier={1.4} {...p} style={[{ minHeight: 52, borderRadius: 14, borderWidth: 1, borderColor: t.line, backgroundColor: t.card, color: t.ink, fontSize: 16, paddingHorizontal: 14, paddingVertical: 10 }, style]} /></>;
}
export const Label = ({ children }: { children: ReactNode }) => <Txt b style={{ marginTop: 16, marginBottom: 7 }}>{children}</Txt>;
export const Avatar = ({ icon, color }: { icon: string; color: string }) => <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: color + '33', alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} color={color} /></View>;
export const Page = ({ children, bottom = 28 }: { children: ReactNode; bottom?: number }) => <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: bottom }}>{children}</ScrollView>;
export function Head({ title, icon, back, right }: { title: string; icon?: string; back?: () => void; right?: ReactNode }) {
  const t = useT(), nav = useNav();
  return <Row style={{ minHeight: 48, marginBottom: 14 }}>{icon ? <Icon name={icon} size={30} color={t.green} /> : <IconBtn icon="arrow-left" label="Wstecz" on={back ?? nav.back} />}<Txt b size={26} style={{ flex: 1 }}>{title}</Txt>{right}</Row>;
}
export function Empty({ text }: { text: string }) { const t = useT(), nav = useNav(); return <Card style={{ alignItems: 'center', paddingVertical: 28 }}><Icon name="leaf" color={t.green} size={34} /><Txt c style={{ marginTop: 10 }}>{text}</Txt><Btn label="Dodaj cel" on={() => nav.push({ s: 'form' })} style={{ alignSelf: 'stretch' }} /></Card>; }
// Wykres skuteczności 0-100% w czasie; przerwy w danych są pomijane
export function Area({ data }: { data: { l: string; v: number | null }[] }) {
  const t = useT(), X = (i: number) => 38 + i * 280 / (data.length - 1), Y = (v: number) => 140 - v * 125, pts = data.flatMap((d, i) => d.v == null ? [] : [[X(i), Y(d.v)]]), line = pts.map(p => p.join(' ')).join('L');
  return <Svg viewBox="0 0 335 165" width="100%" style={{ aspectRatio: 335 / 165 }} accessibilityLabel="Skuteczność w czasie">
    {[0, 0.5, 1].map(v => <G key={v}><Path d={`M38 ${Y(v)}H325`} stroke={t.line} /><SvgText x={32} y={Y(v) + 4} fontSize={12} fill={t.dim} textAnchor="end">{`${v * 100}%`}</SvgText></G>)}
    {pts.length > 1 ? <><Path d={`M${pts[0][0]} 140L${line}L${pts[pts.length - 1][0]} 140Z`} fill={t.btn} opacity={0.25} /><Path d={`M${line}`} fill="none" stroke={t.green} strokeWidth={2.5} /></> : null}
    {data.length < 13 || pts.length === 1 ? pts.map(([x, y]) => <Circle key={x} cx={x} cy={y} r={4} fill={t.green} />) : null}
    {data.map((d, i) => d.l ? <SvgText key={i} x={X(i)} y={160} fontSize={12} fill={t.dim} textAnchor="middle">{d.l}</SvgText> : null)}</Svg>;
}
export function Bars({ data, line, fmt, max: top }: { max?: number; data: { l: string; v: number | null; bad?: boolean }[]; line?: number; fmt?: (v: number) => string }) {
  const t = useT(), H = 110, max = Math.max(top ?? 0, line ?? 0, ...data.map(d => d.v ?? 0)) || 1;
  return <View>
    <View style={{ height: H + 18, flexDirection: 'row', alignItems: 'flex-end', gap: data.length > 12 ? 2 : 6 }}>
      {data.map((d, i) => <View key={i} style={{ flex: 1, alignItems: 'center' }}>{fmt && d.v != null ? <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 11, color: t.dim }}>{fmt(d.v)}</Text> : null}<View style={{ width: '78%', height: d.v == null ? 0 : Math.max(3, d.v / max * H), borderRadius: 4, backgroundColor: d.bad ? t.red : t.btn }} /></View>)}
      {line != null ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: line / max * H, borderTopWidth: 1, borderColor: t.ink, borderStyle: 'dashed' }} /> : null}
    </View>
    <View style={{ flexDirection: 'row', gap: data.length > 12 ? 2 : 6, marginTop: 6 }}>{data.map((d, i) => <View key={i} style={{ flex: 1, flexDirection: 'row', justifyContent: 'center' }}>{d.l ? <Text numberOfLines={1} style={{ fontSize: 11, color: t.dim, width: 40, maxWidth: 40, flexShrink: 0, textAlign: 'center' }}>{d.l}</Text> : null}</View>)}</View>
  </View>;
}
