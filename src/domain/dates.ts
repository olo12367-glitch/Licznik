// Daty to zawsze lokalne RRRR-MM-DD, nigdy toISOString()
import type { DateFormat } from './types';
const pad = (n: number) => String(n).padStart(2, '0');
export const key = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const add = (k: string, n: number) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
export const diff = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 864e5);
export const today = () => key(new Date());
export const weekday = (k: string) => (parse(k).getDay() + 6) % 7;
export const monthEnd = (k: string) => { const d = parse(k); return key(new Date(d.getFullYear(), d.getMonth() + 1, 0)); };
export const earliest = (...a: (string | null | undefined | false)[]) => a.filter(Boolean).sort()[0] as string;
export const WD = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'];
export const MONTHS = 'Styczeń Luty Marzec Kwiecień Maj Czerwiec Lipiec Sierpień Wrzesień Październik Listopad Grudzień'.split(' ');
const MON = 'stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia'.split(' ');
export const dm = (k: string) => `${k.slice(8)}.${k.slice(5, 7)}`;
export function fmtDate(k: string, f: DateFormat) {
  const [y, m, d] = k.split('-');
  return f === 'iso' ? k : f === 'long' ? `${+d} ${MON[+m - 1]} ${y}` : `${d}.${m}.${y}`;
}
