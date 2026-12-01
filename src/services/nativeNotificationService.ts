import { Capacitor } from '@capacitor/core';
import {
  LocalNotifications,
  type LocalNotification,
  type PermissionStatus,
} from '@capacitor/local-notifications';
import { DEFAULT_NOTIF_PREFS, zonedWallClockToDate, type PrayerTimesData } from './prayerTimesService';
import type { UserSettings } from '../types';

// A new channel id is used because Android 8+ locks a channel's sound once it
// has been created; the previous `prayer_times` channel had no sound and could
// not be updated in place.
const ANDROID_CHANNEL_ID = 'prayer_times_adhan';
// Adhan audio shipped in android/app/src/main/res/raw. Capacitor strips the
// extension; missing files fall back to the system notification sound.
const ANDROID_CHANNEL_SOUND = 'makkah';
const TITLE_PREFIX = 'حان الآن وقت صلاة ';
const BODY = 'حي على الصلاة';

const PRAYER_ORDER = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

export const isNativePlatform = (): boolean => Capacitor.isNativePlatform();

const cancelAllNative = async (): Promise<void> => {
  const { notifications } = await LocalNotifications.getPending();
  if (notifications.length > 0) {
    await LocalNotifications.cancel({
      notifications: notifications.map((n) => ({ id: n.id })),
    });
  }
};

const prayerIndex = (id: string): number => {
  const i = (PRAYER_ORDER as readonly string[]).indexOf(id);
  return i < 0 ? 0 : i;
};

export const notificationId = (dayIndex: number, id: string): number =>
  dayIndex * 100 + prayerIndex(id);

const permissionGranted = (status: PermissionStatus): boolean =>
  status.display === 'granted';

export const ensureNativeNotificationPermission = async (): Promise<boolean> => {
  if (!isNativePlatform()) return false;
  if (permissionGranted(await LocalNotifications.checkPermissions())) return true;
  return permissionGranted(await LocalNotifications.requestPermissions());
};

const createPrayerChannel = async (): Promise<void> => {
  if (Capacitor.getPlatform() !== 'android') return;
  await LocalNotifications.createChannel({
    id: ANDROID_CHANNEL_ID,
    name: 'Prayer Times',
    description: 'تنبيهات مواقيت الصلاة',
    importance: 4,
    visibility: 1,
    vibration: true,
    sound: ANDROID_CHANNEL_SOUND,
  });
};

export const cancelPrayerNotifications = async (): Promise<void> => {
  if (!isNativePlatform()) return;
  await cancelAllNative();
};

export interface NativePrayerInput {
  /** Today's timetable, as fetched for the location's timezone. */
  today: PrayerTimesData;
  /** Tomorrow's timetable — fetched separately so it does not drift. */
  tomorrow: PrayerTimesData;
  prefs?: UserSettings['prayerNotificationPrefs'];
}

const buildNotifications = (input: NativePrayerInput): LocalNotification[] => {
  const prefs = input.prefs ?? DEFAULT_NOTIF_PREFS;
  const now = Date.now();
  const list: LocalNotification[] = [];

  const days: Array<{ data: PrayerTimesData }> = [{ data: input.today }, { data: input.tomorrow }];
  for (const { data } of days) {
    for (const p of data.prayers) {
      if (!p.time || !p.time.includes(':')) continue;
      if (prefs[p.id] === false) continue;
      // The wall clock belongs to the prayer location, so convert it with the
      // location's timezone rather than the device's.
      const at = zonedWallClockToDate(data.dateKey, p.time, data.timezone);
      if (Number.isNaN(at.getTime())) continue;
      if (at.getTime() <= now) continue;
      const dayIndex = Math.floor(at.getTime() / 86400000);
      list.push({
        id: notificationId(dayIndex, p.id),
        title: `${TITLE_PREFIX}${p.nameAr}`,
        body: BODY,
        schedule: { at, allowWhileIdle: true },
        channelId: ANDROID_CHANNEL_ID,
        extra: { prayerId: p.id },
      });
    }
  }
  return list;
};

export const schedulePrayerNotifications = async (
  input: NativePrayerInput
): Promise<void> => {
  if (!isNativePlatform()) return;
  if (!(await ensureNativeNotificationPermission())) return;
  await createPrayerChannel();
  await cancelAllNative();
  const notifications = buildNotifications(input);
  if (notifications.length === 0) return;
  await LocalNotifications.schedule({ notifications });
};

export const reschedulePrayerNotifications = async (
  input: NativePrayerInput
): Promise<void> => {
  if (!isNativePlatform()) return;
  if (!(await ensureNativeNotificationPermission())) {
    await cancelAllNative();
    return;
  }
  await schedulePrayerNotifications(input);
};
