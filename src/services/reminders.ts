/**
 * Friday, Ramadan, Eid, adhkar and khatma reminders: what to say and when. Pure calculation; the
 * scheduling itself is in nativeNotificationService.
 *
 * Only hadith ids are kept here. The texts come from the bundled HadeethEnc
 * files; the short phrases are the app's own and are never shown as hadith.
 */
import type { PrayerTime, ReminderCategory, UserSettings } from '../types';
import { adhkarDay } from './adhkarDay';
import { dayNumber, eidDay, ramadanDay } from './hijri';
import { deviceTimeZone, zonedWallClockToDate, type PrayerTimesData } from './prayerTimesService';

export interface Reminder {
  id: number;
  at: Date;
  title: string;
  body: string;
  /** HadeethEnc id, shown in full when the notification is expanded. */
  hadithId?: string;
  /** The adhkar to open instead. */
  category?: ReminderCategory;
  /** Opens the portion of the khatma. */
  khatma?: true;
  /** Rings with the Eid takbeer and opens it. */
  eid?: true;
}

export interface ReminderInput {
  days: PrayerTimesData[];
  friday: boolean;
  ramadan: boolean;
  /** Days the local sighting starts Ramadan after (+) or before (-) Umm al-Qura. */
  shift: number;
  eid: boolean;
  eidShift: number;
  adhkar: UserSettings['adhkarReminders'];
  /** Adhkar already finished on `day` (see adhkarDay.ts), which need no reminder. */
  done: { day: string; categories: ReminderCategory[] };
  /** While a khatma is going on: its hour, and the day whose portion is read already. */
  khatma: { time: string; doneDay?: string } | null;
}

type ReminderPrayer = Exclude<PrayerTime['id'], 'sunrise'>;

const FRIDAY_TIME = '09:00';
/** One a week, in turn. */
export const FRIDAY_HADITHS = ['3711', '5433', '65756', '10551', '5394', '65755', '3591', '3107'];
export const RAMADAN_HADITHS: Record<ReminderPrayer | 'lastTen', string> = {
  fajr: '4498',
  dhuhr: '4196',
  asr: '66270',
  maghrib: '4438',
  isha: '65512',
  lastTen: '4540',
};

const RAMADAN_PRAYERS: ReminderPrayer[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const minutesBefore = (prayer: ReminderPrayer): number => (prayer === 'fajr' ? 30 : 15);
const PHRASES: Partial<Record<ReminderPrayer, string>> = { fajr: 'وقت السحور', maghrib: 'اقترب وقت الإفطار' };

const fridayText = { title: 'جمعة مباركة', body: 'حديث الجمعة من HadeethEnc.com' };
const ramadanText = (prayer: ReminderPrayer, nameAr: string) => ({
  title: `بقي ${minutesBefore(prayer)} دقيقة على أذان ${nameAr}`,
  body: PHRASES[prayer] ?? 'استعد للصلاة',
});

const EID_TEXT = { title: 'تكبيرات العيد', body: 'حان وقت التكبير' };
/** After that prayer, when it has been prayed. */
const EID_MINUTES_AFTER = 20;

export const REMINDER_CATEGORIES: ReminderCategory[] = ['morning', 'evening', 'sleep'];
const ADHKAR_TEXT: Record<ReminderCategory, { title: string; body: string }> = {
  morning: { title: 'أذكار الصباح', body: 'حان وقت أذكار الصباح' },
  evening: { title: 'أذكار المساء', body: 'حان وقت أذكار المساء' },
  sleep: { title: 'أذكار النوم', body: 'اقرأ أذكار النوم قبل أن تنام' },
};

/** One of each kind, for the settings test button. */
export const SAMPLE_REMINDERS: Pick<Reminder, 'title' | 'body' | 'hadithId' | 'category' | 'eid'>[] = [
  { ...fridayText, hadithId: FRIDAY_HADITHS[0] },
  { ...ramadanText('maghrib', 'المغرب'), hadithId: RAMADAN_HADITHS.maghrib },
  { ...ADHKAR_TEXT.morning, category: 'morning' },
  { ...EID_TEXT, eid: true },
];

const isFriday = (dateKey: string): boolean => new Date(dayNumber(dateKey) * 86400000).getUTCDay() === 5;

export const fridayHadith = (dateKey: string): string =>
  FRIDAY_HADITHS[Math.floor(dayNumber(dateKey) / 7) % FRIDAY_HADITHS.length];

export const buildReminders = (input: ReminderInput, now = Date.now()): Reminder[] => {
  const list: Reminder[] = [];
  for (const { dateKey, timezone, prayers } of input.days) {
    // The adhan uses 0-5 of each day's hundred.
    const base = dayNumber(dateKey) * 100;

    if (input.friday && isFriday(dateKey)) {
      list.push({
        id: base + 20,
        at: zonedWallClockToDate(dateKey, FRIDAY_TIME, timezone),
        ...fridayText,
        hadithId: fridayHadith(dateKey),
      });
    }

    REMINDER_CATEGORIES.forEach((category, i) => {
      const { on, time } = input.adhkar[category];
      if (!on) return;
      // The user's own hour, so the phone's clock rather than the location's.
      const at = zonedWallClockToDate(dateKey, time, deviceTimeZone());
      if (input.done.categories.includes(category) && adhkarDay(at) === input.done.day) return;
      list.push({ id: base + 30 + i, at, ...ADHKAR_TEXT[category], category });
    });

    if (input.khatma) {
      const at = zonedWallClockToDate(dateKey, input.khatma.time, deviceTimeZone());
      if (adhkarDay(at) !== input.khatma.doneDay) {
        list.push({ id: base + 33, at, title: 'ورد الختمة', body: 'حان وقت وردك من القرآن', khatma: true });
      }
    }

    const eid = input.eid ? eidDay(dateKey, input.eidShift) : null;
    const eidPrayer = eid && prayers.find((p) => p.id === (eid === 'fitrEve' ? 'maghrib' : 'fajr'));
    if (eidPrayer && eidPrayer.time?.includes(':')) {
      const adhan = zonedWallClockToDate(dateKey, eidPrayer.time, timezone).getTime();
      list.push({ id: base + 21, at: new Date(adhan + EID_MINUTES_AFTER * 60000), ...EID_TEXT, eid: true });
    }

    const day = input.ramadan ? ramadanDay(dateKey, input.shift) : null;
    if (day === null) continue;
    RAMADAN_PRAYERS.forEach((prayer, i) => {
      const p = prayers.find((x) => x.id === prayer);
      if (!p?.time?.includes(':')) return;
      const adhan = zonedWallClockToDate(dateKey, p.time, timezone).getTime();
      list.push({
        id: base + 10 + i,
        at: new Date(adhan - minutesBefore(prayer) * 60000),
        ...ramadanText(prayer, p.nameAr),
        // The evening of day 20 begins the last ten nights.
        hadithId: RAMADAN_HADITHS[prayer === 'isha' && day >= 20 ? 'lastTen' : prayer],
      });
    });
  }
  return list.filter((r) => r.at.getTime() > now);
};
