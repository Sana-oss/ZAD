import { Capacitor } from '@capacitor/core';
import {
  LocalNotifications,
  type LocalNotification,
  type PermissionStatus,
} from '@capacitor/local-notifications';
import { DEFAULT_NOTIF_PREFS, zonedWallClockToDate, type PrayerTimesData } from './prayerTimesService';
import type { UserSettings } from '../types';

// Android 8+ locks a channel's sound once it has been created, so a channel
// that was first created without sound can never be fixed in place. Bump the
// id (and add the old one to LEGACY_CHANNEL_IDS) whenever the sound must change.
const ANDROID_CHANNEL_ID = 'prayer_times_adhan_v2';
const LEGACY_CHANNEL_IDS = ['prayer_times', 'prayer_times_adhan'];
// Reserved id for the settings "test notification"; outside the range used by
// notificationId() (dayIndex * 100 + n, roughly 2e6) and within int32.
const TEST_NOTIFICATION_ID = 2_000_000_000;
/** How many days ahead prayer notifications are scheduled. */
export const SCHEDULE_DAYS = 7;
// Adhan audio shipped in android/app/src/main/res/raw. Capacitor strips the
// extension; missing files fall back to the system notification sound.
const ANDROID_CHANNEL_SOUND = 'makkah';
const TITLE_PREFIX = 'حان الآن وقت صلاة ';
const BODY = 'حي على الصلاة';

const PRAYER_ORDER = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

export const isNativePlatform = (): boolean => Capacitor.isNativePlatform();

const cancelAllNative = async (): Promise<void> => {
  const { notifications } = await LocalNotifications.getPending();
  // Leave a pending test notification alone: it is not part of the schedule.
  const prayer = notifications.filter((n) => n.id !== TEST_NOTIFICATION_ID);
  if (prayer.length > 0) {
    await LocalNotifications.cancel({
      notifications: prayer.map((n) => ({ id: n.id })),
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
  for (const id of LEGACY_CHANNEL_IDS) {
    try {
      await LocalNotifications.deleteChannel({ id });
    } catch {
      // Channel may not exist; nothing to delete.
    }
  }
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
  /**
   * Timetables for consecutive days starting today, each fetched separately
   * for its own date so times do not drift day to day.
   */
  days: PrayerTimesData[];
  prefs?: UserSettings['prayerNotificationPrefs'];
}

const buildNotifications = (input: NativePrayerInput): LocalNotification[] => {
  const prefs = input.prefs ?? DEFAULT_NOTIF_PREFS;
  const now = Date.now();
  const list: LocalNotification[] = [];

  for (const data of input.days) {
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

/**
 * Schedules a single notification one minute from now on the real adhan
 * channel, so the sound/volume/silent-mode behaviour can be verified without
 * waiting for a prayer. Returns false when notifications are not permitted.
 */
export const scheduleTestNotification = async (): Promise<boolean> => {
  if (!isNativePlatform()) return false;
  if (!(await ensureNativeNotificationPermission())) return false;
  await createPrayerChannel();
  await LocalNotifications.schedule({
    notifications: [
      {
        id: TEST_NOTIFICATION_ID,
        title: 'إشعار تجريبي',
        body: 'إذا سمعت الأذان فالإعدادات سليمة',
        schedule: { at: new Date(Date.now() + 60_000), allowWhileIdle: true },
        channelId: ANDROID_CHANNEL_ID,
      },
    ],
  });
  return true;
};
