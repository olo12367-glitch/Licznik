import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { today } from '../domain/dates';
import { stats } from '../domain/goals';
import type { Db } from '../domain/types';
const CH = 'przypomnienia', on = Platform.OS !== 'web';
if (on) Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }) });
export async function allowReminders(): Promise<boolean> {
  if (!on) return true;
  await Notifications.setNotificationChannelAsync(CH, { name: 'Przypomnienia', importance: Notifications.AndroidImportance.HIGH });
  if ((await Notifications.getPermissionsAsync()).granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}
export const remindersDone = () => queue;
let queue: Promise<void> = Promise.resolve(), lastKey = '';
// Ustawia powiadomienia od nowa tylko wtedy, gdy zmieniło się to, co je określa
export function syncReminders(db: Db) {
  if (!on) return;
  const t = today(), list = !db.settings.reminders ? [] : db.goals.filter(g => g.reminder && !g.archivedAt && !stats(g, db.entries[g.id], t).finished)
    .map(g => ({ id: g.id, name: g.name, at: g.reminder!, wd: g.period === 'day' ? g.weekdays : null }));
  const k = JSON.stringify(list); if (k === lastKey) return; lastKey = k;
  queue = queue.then(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!list.length || !(await Notifications.getPermissionsAsync()).granted) { if (list.length) lastKey = ''; return; }
    for (const g of list) {
      const [hour, minute] = g.at.split(':').map(Number), content = { title: g.name, body: 'Jak poszło dzisiaj? Zapisz swój dzień.' };
      if (g.wd?.length) for (const d of g.wd) await Notifications.scheduleNotificationAsync({ content, trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: (d + 1) % 7 + 1, hour, minute, channelId: CH } });
      else await Notifications.scheduleNotificationAsync({ content, trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: CH } });
    }
  }).catch(e => { lastKey = ''; console.warn('Przypomnienia', e); });
}
