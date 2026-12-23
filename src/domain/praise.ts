// Pochwały: losowe bez powtórki, bez form zależnych od płci. Po niepowodzeniu wsparcie, nigdy nagana.
import { cnt, days, n, PER, val } from './format';
import { dir, doneToday, isQty, per, reached, score, stats, unitAt } from './goals';
import type { Db, Entry, Goal } from './types';
const P = {
  ok: ['Tak trzymaj!', 'Dobrze Ci idzie!', 'Brawo!', 'Świetna robota!', 'Kolejny krok za Tobą!', 'Oby tak dalej!', 'Jest moc!', 'Super dzień!', 'Pięknie!', 'Konsekwencja działa!'],
  back: ['Wracasz do gry!', 'I o to chodzi!', 'Nowy start, brawo!'], record: ['Nowy rekord!', 'Najlepsza seria w historii!'],
  all: ['Komplet na dziś!', 'Wszystko zrobione!', 'Dzień na szóstkę!'], win: ['Gratulacje!', 'Niesamowite!', 'Wielkie brawa!', 'Ale wynik!'],
  fail: ['Nic się nie stało.', 'Jutro nowy dzień.', 'Zdarza się. Działasz dalej.', 'Jeden dzień niczego nie przekreśla.', 'Dobrze, że to zapisujesz.'],
};
const last: Record<string, string> = {};
const pick = (k: keyof typeof P) => { const o = P[k].filter(x => x !== last[k]); return last[k] = o[Math.floor(Math.random() * o.length)]; };
export interface Praise { kind: 'ok' | 'fail' | 'part'; head: string; text: string }
export interface Win { head: string; title: string; sub: string; share: string }
const MS: Record<number, string> = { 7: 'Pierwszy tydzień za Tobą. Tak trzymaj!', 14: 'Dwa tygodnie. Dobrze Ci idzie!', 30: 'Cały miesiąc dla siebie. Świetna robota!', 60: 'Dwa miesiące. To już nawyk!', 90: 'Trzy miesiące. Wielka zmiana!' };

// Porównuje stan przed i po wpisie; zwraca, co pokazać, i nowy próg świętowania
export function react(before: Db, after: Db, id: string, day: string, entry: Entry | null, today: string) {
  const g0 = before.goals.find(g => g.id === id)!, g = after.goals.find(x => x.id === id)!, E = after.entries[id];
  const was = stats(g0, before.entries[id], today), s = stats(g, E, today), r = reached(s.mile), u = unitAt(g, E, day, today);
  let win: Win | null = null, praise: Praise | null = null;
  const half = s.total && s.total >= 10 ? Math.ceil(s.total / 2) : 0, share = `${g.name}: ${s.done} udanych. 30 Dni dla Siebie`;
  if (entry && s.done > 0 && ((s.finished && !was.finished) || (s.total && s.done >= s.total && was.done < s.total)))
    win = { head: pick('win'), title: `${g.name}: ${s.done} / ${cnt(g, s.total!)}`, sub: s.done >= s.total! ? 'Cel ukończony w całości. Świetna robota!' : 'Cel zakończony. Każdy udany dzień się liczy!', share };
  else if (r > g0.celebrated && s.mile > was.mile) win = { head: pick('win'), title: `${days(r)}: ${g.name}`, sub: MS[r], share };
  else if (half && s.done >= half && was.done < half) win = { head: 'Połowa drogi!', title: `${g.name}: ${s.done} / ${cnt(g, s.total!)}`, sub: 'Druga połowa jest Twoja. Oby tak dalej!', share };
  const isToday = day === today, ok = u?.s === 'ok' || (isToday && doneToday(g, E, today));
  if (entry && u?.s === 'fail') praise = { kind: 'fail', head: pick('fail'), text: s.ok ? `Udane do tej pory: ${cnt(g, s.ok)}. Zostają w historii.` : 'Każdy dzień to nowa szansa.' };
  else if (entry && ok) {
    const gs = after.goals.filter(x => !x.archivedAt), full = isToday && gs.length > 1 && !doneToday(g0, before.entries[id], today) && gs.every(x => doneToday(x, after.entries[x.id], today));
    const record = g.view === 'streak' && s.current > was.longest && was.longest > 0, back = isToday && was.current === 0 && was.fail > 0;
    praise = { kind: 'ok', head: pick(full ? 'all' : record ? 'record' : back ? 'back' : 'ok'), text: full ? `Wszystkie cele: ${gs.length} / ${gs.length}` : per(g) !== 'day' ? `${PER[per(g)][1]}: ${val(g, u?.sum ?? 0)} / ${val(g, g.target)}` : g.view === 'dots' ? `${score(g, E, today).map(n).join(' / ')} dni` : `Seria: ${cnt(g, s.current)}` };
  } else if (entry && isQty(g) && dir(g) === 'min') praise = { kind: 'part', head: 'Dobry krok!', text: `Zostało ${val(g, Math.max(0, g.target - (u?.sum ?? 0)))}` };
  return { win, praise, celebrated: r };
}
export const cheer = (x: number, all: number) => !x ? 'Małe kroki. Duża zmiana.' : x === all ? 'Komplet na dziś! Tak trzymaj!' : x * 2 >= all ? 'Dobrze Ci idzie, już ponad połowa!' : 'Dobry początek!';
