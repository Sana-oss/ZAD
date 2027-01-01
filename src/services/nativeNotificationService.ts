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
import { adhanChoice, adhanFile, fajrChoice } from '../data/adhanSounds';
import type { AdhanSettings, ReminderCategory, UserSettings } from '../types';

// Android fixes the sound of a channel when it is created, so each sound has a
// channel of its own and only the chosen one exists. Raise the number if the
// recordings change.
const ADHAN_CHANNEL_PREFIX = 'adhan_v3_';
const LEGACY_CHANNEL_IDS = ['prayer_times', 'prayer_times_adhan', 'prayer_times_adhan_v2'];
// Reminders ring with the phone's own notification sound, never the adhan.
const REMINDER_CHANNEL_ID = 'reminders_v1';
// The sound of a channel is fixed: raise the number if the recording changes.
const EID_CHANNEL_ID = 'eid_takbeer_v1';
// Ids from here up are for the settings test buttons; outside the range used by
// the schedule (dayIndex * 100 + n, roughly 2e6) and within int32.
const TEST_NOTIFICATION_ID = 2_000_000_000;
/**
 * How many days ahead notifications are scheduled. Android allows an app 500
 * alarms, and a day of Ramadan can take 16.
 */
export const SCHEDULE_DAYS = 30;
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

const adhanChannelId = (adhan: AdhanSettings): string =>
  ADHAN_CHANNEL_PREFIX + (adhanFile(adhan) ?? adhan.soundOption);

/** The channels of the saved choice: that of Fajr, which may be the same, and that of the other prayers. */
export const adhanChannelIds = (saved?: AdhanSettings) => ({
  fajr: adhanChannelId(fajrChoice(saved)),
  other: adhanChannelId(adhanChoice(saved)),
});

/** Creates the channels of the chosen alerts, removes those of earlier choices, and returns their ids. */
const createPrayerChannels = async (saved?: AdhanSettings): Promise<{ fajr: string; other: string }> => {
  const ids = adhanChannelIds(saved);
  if (Capacitor.getPlatform() !== 'android') return ids;
  const { channels } = await LocalNotifications.listChannels();
  for (const { id } of channels) {
    const old = LEGACY_CHANNEL_IDS.includes(id) || (id.startsWith(ADHAN_CHANNEL_PREFIX) && id !== ids.fajr && id !== ids.other);
    if (old) await LocalNotifications.deleteChannel({ id });
  }
  const create = async (id: string, adhan: AdhanSettings, name: string) => {
    const silent = adhan.soundOption === 'silent';
    await LocalNotifications.createChannel({
      id,
      name,
      description: 'تنبيهات مواقيت الصلاة',
      // Low importance shows without a sound.
      importance: silent ? 2 : 4,
      visibility: 1,
      vibration: !silent,
      // A channel without a sound rings like any notification, so vibration alone needs a silent file.
      sound: adhanFile(adhan) ?? (adhan.soundOption === 'vibration' ? 'silence' : undefined),
    });
  };
  await create(ids.other, adhanChoice(saved), 'مواقيت الصلاة');
  if (ids.fajr !== ids.other) await create(ids.fajr, fajrChoice(saved), 'أذان الفجر');
  return ids;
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

const createReminderChannels = async (): Promise<void> => {
  if (Capacitor.getPlatform() !== 'android') return;
  await LocalNotifications.createChannel({
    id: REMINDER_CHANNEL_ID,
    name: 'التذكيرات',
    description: 'الأذكار، وورد الختمة، وحديث الجمعة، والتذكير قبل الصلاة في رمضان',
    importance: 3,
    visibility: 1,
    vibration: true,
  });
  await LocalNotifications.createChannel({
    id: EID_CHANNEL_ID,
    name: 'تكبيرات العيد',
    description: 'تذكير بصوت التكبير في أيام العيدين',
    importance: 4,
    visibility: 1,
    vibration: true,
    sound: 'eid_takbeer_once',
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
  adhan?: AdhanSettings;
  reminders: Omit<ReminderInput, 'days'>;
}

const buildAdhanNotifications = (input: ScheduleInput, channels: { fajr: string; other: string }): LocalNotification[] => {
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
        // Sunrise is the end of Fajr, not a prayer: no adhan.
        ...(p.id === 'sunrise'
          ? { title: 'أشرقت الشمس', body: 'انتهى وقت صلاة الفجر', channelId: REMINDER_CHANNEL_ID }
          : { title: `${TITLE_PREFIX}${p.nameAr}`, body: BODY, channelId: p.id === 'fajr' ? channels.fajr : channels.other }),
        schedule: { at, allowWhileIdle: true },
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
    channelId: r.eid ? EID_CHANNEL_ID : REMINDER_CHANNEL_ID,
    extra: { hadithId: r.hadithId, category: r.category, khatma: r.khatma, eid: r.eid },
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
  const channels = await createPrayerChannels(input.adhan);
  await createReminderChannels();
  const notifications = [...(input.prayers ? buildAdhanNotifications(input, channels) : []), ...reminders];
  await cancelAllNative();
  if (notifications.length > 0) await LocalNotifications.schedule({ notifications });
};

/** One reminder of each kind, a minute from now. False when not permitted. */
export const scheduleSampleReminders = async (): Promise<boolean> => {
  if (!isNativePlatform()) return false;
  if (!(await ensureNativeNotificationPermission())) return false;
  await createReminderChannels();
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
  open: (target: { hadithId?: string; category?: ReminderCategory; khatma?: boolean; eid?: boolean }) => void
): Promise<PluginListenerHandle> =>
  LocalNotifications.addListener('localNotificationActionPerformed', ({ notification }) => {
    const { hadithId, category, khatma, eid } = notification.extra ?? {};
    if (hadithId || category || khatma || eid) open({ hadithId, category, khatma, eid });
  });

/**
 * Schedules a single notification one minute from now on the real adhan
 * channel, so the sound/volume/silent-mode behaviour can be verified without
 * waiting for a prayer. Returns false when notifications are not permitted.
 */
export const scheduleTestNotification = async (adhan?: AdhanSettings): Promise<boolean> => {
  if (!isNativePlatform()) return false;
  if (!(await ensureNativeNotificationPermission())) return false;
  const { other: channelId } = await createPrayerChannels(adhan);
  await LocalNotifications.schedule({
    notifications: [
      {
        id: TEST_NOTIFICATION_ID,
        title: 'إشعار تجريبي',
        body: 'هكذا يصلك التنبيه عند دخول وقت الصلاة',
        schedule: { at: new Date(Date.now() + 60_000), allowWhileIdle: true },
        channelId,
      },
    ],
  });
  return true;
};
