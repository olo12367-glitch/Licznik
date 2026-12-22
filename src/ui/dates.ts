import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform } from 'react-native';
import { key, parse } from '../domain/dates';
export function pickDate(v: string, on: (k: string) => void, lim: { min?: string; max?: string } = {}) {
  if (Platform.OS === 'android') DateTimePickerAndroid.open({ value: parse(v), mode: 'date', minimumDate: lim.min ? parse(lim.min) : undefined, maximumDate: lim.max ? parse(lim.max) : undefined, onChange: (e, d) => { if (e.type === 'set' && d) on(key(d)); } });
}
export function pickTime(v: string, on: (hm: string) => void) {
  const [h, m] = v.split(':').map(Number);
  if (Platform.OS === 'android') DateTimePickerAndroid.open({ value: new Date(2026, 0, 1, h, m), mode: 'time', is24Hour: true, onChange: (e, d) => { if (e.type === 'set' && d) on(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`); } });
}
