import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import {
  LocalNotifications,
  type LocalNotification,
  type PermissionStatus,
} from '@capacitor/local-notifications';
import { sourceLine } from './content/attribution';
import { hadithService } from './HadithService';
import { dayNumber } from './hijri';
import { buildReminders, SAMPLE_REMINDERS, type Reminder, type ReminderInput } from './reminders';
import { DEFAULT_NOTIF_PREFS, zonedWallClockToDate, type PrayerTimesData } from './prayerTimesService';
import type { ReminderCategory, UserSettings } from '../types';

// Android 8+ locks a channel's sound once it has been created, so a channel
// that was first created without sound can never be fixed in place. Bump the
// id (and add the old one to LEGACY_CHANNEL_IDS) whenever the sound must change.
const ANDROID_CHANNEL_ID = 'prayer_times_adhan_v2';
const LEGACY_CHANNEL_IDS = ['prayer_times', 'prayer_times_adhan'];
// Reminders ring with the phone's own notification sound, never the adhan.
const REMINDER_CHANNEL_ID = 'reminders_v1';
// Ids from here up are for the settings test buttons; outside the range used by
// the schedule (dayIndex * 100 + n, roughly 2e6) and within int32.
const TEST_NOTIFICATION_ID = 2_000_000_000;
/**
 * How many days ahead notifications are scheduled. Android allows an app 500
 * alarms, and a day of Ramadan can take 16.
 */
export const SCHEDULE_DAYS = 30;
// Adhan audio shipped in android/app/src/main/res/raw. Capacitor strips the
// extension; missing files fall back to the system notification sound.
const ANDROID_CHANNEL_SOUND = 'makkah';
const TITLE_PREFIX = 'حان الآن وقت صلاة ';
const BODY = 'حي على الصلاة';

const PRAYER_ORDER = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

export const isNativePlatform = (): boolean => Capacitor.isNativePlatform();

const cancelAllNative = async (): Promise<void> => {
  const { notifications } = await LocalNotifications.getPending();
  // Leave pending test notifications alone: they are not part of the schedule.
  const scheduled = notifications.filter((n) => n.id < TEST_NOTIFICATION_ID);
  if (scheduled.length > 0) {
    await LocalNotifications.cancel({
      notifications: scheduled.map((n) => ({ id: n.id })),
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

// One at a time: a switch turned off while a schedule is being written must win.
let queue: Promise<unknown> = Promise.resolve();
const inTurn = (task: () => Promise<void>): Promise<void> => {
  const run = queue.then(task);
  queue = run.catch(() => undefined);
  return run;
};

export const cancelNotifications = async (): Promise<void> => {
  if (!isNativePlatform()) return;
  await inTurn(cancelAllNative);
};

const createReminderChannel = async (): Promise<void> => {
  if (Capacitor.getPlatform() !== 'android') return;
  await LocalNotifications.createChannel({
    id: REMINDER_CHANNEL_ID,
    name: 'التذكيرات',
    description: 'الأذكار، وورد الختمة، وحديث الجمعة، والتذكير قبل الصلاة في رمضان',
    importance: 3,
    visibility: 1,
    vibration: true,
  });
};

export interface ScheduleInput {
  /**
   * Timetables for consecutive days starting today, each calculated
   * for its own date so times do not drift day to day.
   */
  days: PrayerTimesData[];
  /** Adhan notifications at the prayer times. */
  prayers: boolean;
  prefs?: UserSettings['prayerNotificationPrefs'];
  reminders: Omit<ReminderInput, 'days'>;
}

const buildAdhanNotifications = (input: ScheduleInput): LocalNotification[] => {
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
      // The local date: two Fajrs can fall on the same UTC day.
      const dayIndex = dayNumber(data.dateKey);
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

/** A hadith is shown whole, as published, with its grade, takhrij and source. */
const toNotification = async (r: Reminder): Promise<LocalNotification> => {
  const notification: LocalNotification = {
    id: r.id,
    title: r.title,
    body: r.body,
    schedule: { at: r.at, allowWhileIdle: true },
    channelId: REMINDER_CHANNEL_ID,
    extra: { hadithId: r.hadithId, category: r.category, khatma: r.khatma },
  };
  if (!r.hadithId) return notification;
  const hadith = await hadithService.getById(r.hadithId, 'ar');
  if (!hadith) throw new Error(`Hadith ${r.hadithId} is not bundled`);
  const { text, attribution } = hadith;
  return {
    ...notification,
    largeBody: `${text.hadeeth}\n\n${text.grade}، ${text.takhrij}\n${sourceLine(attribution, 'ar')}`,
  };
};

/** Replaces everything scheduled with the adhan notifications and reminders of these days. */
export const syncNotifications = async (input: ScheduleInput): Promise<void> => {
  if (!isNativePlatform()) return;
  await inTurn(() => replaceSchedule(input));
};

const replaceSchedule = async (input: ScheduleInput): Promise<void> => {
  if (!(await ensureNativeNotificationPermission())) {
    await cancelAllNative();
    return;
  }
  const reminders = await Promise.all(
    buildReminders({ days: input.days, ...input.reminders }).map(toNotification)
  );
  const notifications = [...(input.prayers ? buildAdhanNotifications(input) : []), ...reminders];
  await createPrayerChannel();
  await createReminderChannel();
  await cancelAllNative();
  if (notifications.length > 0) await LocalNotifications.schedule({ notifications });
};

/** One reminder of each kind, a minute from now. False when not permitted. */
export const scheduleSampleReminders = async (): Promise<boolean> => {
  if (!isNativePlatform()) return false;
  if (!(await ensureNativeNotificationPermission())) return false;
  await createReminderChannel();
  const at = new Date(Date.now() + 60_000);
  await LocalNotifications.schedule({
    notifications: await Promise.all(
      SAMPLE_REMINDERS.map((r, i) => toNotification({ ...r, at, id: TEST_NOTIFICATION_ID + 1 + i }))
    ),
  });
  return true;
};

/** Calls back with what a tapped reminder is about, also when the tap started the app. */
export const onReminderTap = (
  open: (target: { hadithId?: string; category?: ReminderCategory; khatma?: boolean }) => void
): Promise<PluginListenerHandle> =>
  LocalNotifications.addListener('localNotificationActionPerformed', ({ notification }) => {
    const { hadithId, category, khatma } = notification.extra ?? {};
    if (hadithId || category || khatma) open({ hadithId, category, khatma });
  });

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
