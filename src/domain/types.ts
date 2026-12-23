export type Kind = 'avoid' | 'do' | 'limit';
export type Track = 'streak' | 'check' | 'limit' | 'target' | 'phone' | 'custom';
export type View = 'streak' | 'dots';
export type Period = 'day' | 'week' | 'month';
export type Status = 'ok' | 'fail' | 'none' | 'pending' | 'val' | 'out';
export interface Entry { s?: 'ok' | 'fail'; v?: number }
export type Entries = Record<string, Entry>;
export interface Goal {
  id: string; name: string; icon: string; color: string; note: string;
  kind: Kind; track: Track; view: View; direction: 'min' | 'max';
  period: Period; target: number; unit: string; step: number;
  weekdays: number[] | null; // 0 = poniedziałek; null = codziennie
  sumGoal: number;           // cel łączny, np. 500 km; 0 = brak
  start: string; days: number | null; end: string | null;
  reminder: string | null; money: number;
  restartAt: string | null; archivedAt: string | null; celebrated: number;
  skip?: string | null;      // dzień, o który nie pytać ponownie („Pomiń”)
}
export type DateFormat = 'dmy' | 'long' | 'iso';
export interface Settings { theme: 'dark' | 'light'; praise: boolean; dateFormat: DateFormat; currency: string; reminders: boolean; units: string[] }
export interface Db { version: 2; goals: Goal[]; entries: Record<string, Entries>; settings: Settings }
