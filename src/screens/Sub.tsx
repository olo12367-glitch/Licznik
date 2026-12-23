import Constants from 'expo-constants';
import { useState } from 'react';
import { Linking, Pressable } from 'react-native';
import { pickBackup, shareData } from '../data/files';
import { allowReminders } from '../data/reminders';
import { change, resync, say, useStore } from '../data/store';
import { restore } from '../domain/backup';
import { days } from '../domain/format';
import { stats } from '../domain/goals';
import type { DateFormat } from '../domain/types';
import { pickTime } from '../ui/dates';
import { Gallery } from '../widgets/Gallery';
import { Avatar, Btn, Card, Field, Grow, H2, Head, IconBtn, Label, Page, Pick, Row, Seg, Toggle, Txt, useNav } from '../ui/kit';
const TITLE: Record<string, string> = { reminders: 'Przypomnienia', backup: 'Kopia zapasowa', export: 'Eksport danych', units: 'Jednostki i waluta', date: 'Format daty', usage: 'Czas telefonu', widgets: 'Widgety', archive: 'Archiwum', about: 'O aplikacji' };
const share = (t: 'json' | 'csv') => shareData(t).catch(() => say('Nie udało się przygotować pliku.'));
export function Sub({ page }: { page: string }) {
  const { db, day } = useStore(), nav = useNav(), s = db.settings, [u, setU] = useState('');
  const setRem = async (id: string, v: string | null) => { if (v && !(await allowReminders())) return say('Zezwól na powiadomienia w ustawieniach Androida.'); change(d => { d.goals.find(g => g.id === id)!.reminder = v; }); };
  const doRestore = async () => { try { const t = await pickBackup(); if (t == null) return; const x = restore(t); change(d => { Object.assign(d, x); }, 'Dane przywrócone.'); if (x.goals.some(g => g.reminder) && await allowReminders()) resync(); nav.root('home'); } catch (e) { say(e instanceof Error ? e.message : 'Nie udało się wczytać pliku.'); } };
  const addUnit = () => { const x = u.trim(); if (!x) return say('Wpisz nazwę jednostki.'); if (s.units.includes(x)) return say('Taka jednostka już jest.'); change(d => { d.settings.units.push(x); }); setU(''); };
  const body = () => { switch (page) {
    case 'reminders': return <><Card><Row><Grow><Txt b>Wszystkie przypomnienia</Txt></Grow><Toggle label="Wszystkie przypomnienia" on={s.reminders} set={() => change(d => { d.settings.reminders = !s.reminders; })} /></Row></Card>
      {db.goals.filter(g => !g.archivedAt).map(g => <Card key={g.id}><Row><Grow><Txt>{g.name}</Txt></Grow>{g.reminder ? <Btn kind="alt" label={g.reminder} style={{ marginTop: 0, minHeight: 48 }} on={() => pickTime(g.reminder!, v => setRem(g.id, v))} /> : null}<Toggle label={`Przypomnienie: ${g.name}`} on={!!g.reminder} set={() => setRem(g.id, g.reminder ? null : '20:00')} /></Row></Card>)}
      <Txt dim size={14}>Powiadomienie przychodzi codziennie o wybranej godzinie, także przy zamkniętej aplikacji. Android może je opóźnić o kilka minut. Jeśli nie przychodzi, sprawdź zgodę i oszczędzanie baterii.</Txt><Btn kind="alt" icon="cog" label="Ustawienia Androida" on={() => { Linking.openSettings(); }} /></>;
    case 'backup': return <><H2>Zapis</H2><Txt dim>Plik zawiera wszystkie cele, historię i ustawienia. Zapisz go poza telefonem, np. na Dysku lub w mailu.</Txt><Btn icon="cloud-upload-outline" label="Zapisz kopię" on={() => share('json')} /><H2>Przywracanie</H2><Txt dim>Zastąpi obecne dane. Od razu po wczytaniu możesz to cofnąć. Pasuje też kopia z makiety.</Txt><Btn kind="alt" icon="file-upload-outline" label="Wybierz plik kopii" on={doRestore} /></>;
    case 'export': return <><Txt dim>CSV otworzysz w Excelu lub Arkuszach. JSON to pełne dane.</Txt><Btn icon="file-delimited-outline" label="Eksportuj CSV" on={() => share('csv')} /><Btn kind="alt" icon="code-json" label="Eksportuj JSON" on={() => share('json')} /></>;
    case 'units': return <><Card style={{ paddingVertical: 4 }}>{s.units.map(x => <Row key={x}><Grow><Txt>{x === 'min' ? 'min (czas)' : x}</Txt></Grow><IconBtn icon="close" label={`Usuń ${x}`} on={() => change(d => { d.settings.units = d.settings.units.filter(y => y !== x); }, 'Jednostka usunięta.')} /></Row>)}</Card><Field label="Nowa jednostka" value={u} onChangeText={setU} maxLength={12} placeholder="Np. pompki" /><Btn label="Dodaj jednostkę" on={addUnit} /><Label>Waluta</Label><Seg opts={[['zł', 'zł'], ['€', '€'], ['$', '$'], ['£', '£']]} v={s.currency} on={v => change(d => { d.settings.currency = v; })} /></>;
    case 'date': return ([['dmy', '22.12.2026'], ['long', '22 grudnia 2026'], ['iso', '2026-12-22']] as [DateFormat, string][]).map(([k, l]) => <Pick key={k} title={l} sel={s.dateFormat === k} on={() => change(d => { d.settings.dateFormat = k; })} />);
    case 'usage': return <><Card><Txt b>Czas wpisujesz ręcznie</Txt><Txt dim>Czas znajdziesz w Ustawieniach telefonu, w sekcji Cyfrowa równowaga (lub Czas przed ekranem). Wpisz łączny czas, aplikacja przeliczy minuty na godziny.</Txt></Card><Btn kind="alt" icon="cog" label="Otwórz ustawienia telefonu" on={() => { Linking.sendIntent('android.settings.SETTINGS').catch(() => say('Nie udało się otworzyć ustawień.')); }} /></>;
    case 'widgets': return <><Txt dim style={{ marginBottom: 12 }}>Widget możesz też dodać, przytrzymując palec na pulpicie i wybierając Widżety. Dotknięcie widgetu od razu pyta, jak poszło.</Txt><Gallery /></>;
    case 'archive': { const a = db.goals.filter(g => g.archivedAt); return a.length ? a.map(g => <Card key={g.id}><Row><Avatar icon={g.icon} color={g.color} /><Pressable accessibilityRole="button" style={{ flex: 1 }} onPress={() => nav.push({ s: 'goal', id: g.id })}><Txt b>{g.name}</Txt><Txt dim size={14}>Udane: {days(stats(g, db.entries[g.id], day).ok)}</Txt></Pressable><IconBtn icon="restore" label={`Przywróć ${g.name}`} on={() => change(d => { d.goals.find(x => x.id === g.id)!.archivedAt = null; }, 'Cel przywrócony.')} /></Row></Card>) : <Txt dim>Archiwum jest puste.</Txt>; }
    default: return <Card><Txt b>30 Dni dla Siebie</Txt><Txt dim>Wersja {Constants.expoConfig?.version}. Bez konta, bez reklam i bez wysyłania danych. Wszystko zostaje w telefonie, dlatego od czasu do czasu zrób kopię zapasową.</Txt></Card>;
  } };
  return <Page><Head title={TITLE[page]} />{body()}</Page>;
}
