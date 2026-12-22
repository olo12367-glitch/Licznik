import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { csv } from '../domain/backup';
import { today } from '../domain/dates';
import { getDb } from './store';
export async function shareData(type: 'json' | 'csv') {
  const f = new File(Paths.cache, `30dni-${today()}.${type}`); if (f.exists) f.delete();
  f.create(); f.write(type === 'csv' ? csv(getDb()) : JSON.stringify(getDb()));
  await Sharing.shareAsync(f.uri, { dialogTitle: 'Zapisz lub wyślij plik', mimeType: type === 'csv' ? 'text/csv' : 'application/json' });
}
export async function pickBackup(): Promise<string | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', 'application/octet-stream'], copyToCacheDirectory: true });
  return r.canceled ? null : new File(r.assets[0].uri).text();
}
