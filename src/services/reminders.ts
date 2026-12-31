/**
 * Friday and Ramadan reminders: what to say and when. Pure calculation; the
 * scheduling itself is in nativeNotificationService.
 *
 * Only hadith ids are kept here. The texts come from the bundled HadeethEnc
 * files; the short phrases are the app's own and are never shown as hadith.
 */
import type { PrayerTime } from '../types';
import { zonedWallClockToDate, type PrayerTimesData } from './prayerTimesService';

export interface Reminder {
  id: number;
  at: Date;
  title: string;
  body: string;
  /** HadeethEnc id, shown in full when the notification is expanded. */
  hadithId: string;
}

export interface ReminderInput {
  days: PrayerTimesData[];
  friday: boolean;
  ramadan: boolean;
  /** Days the local sighting starts Ramadan after (+) or before (-) Umm al-Qura. */
  shift: number;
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

/** One of each kind, for the settings test button. */
export const SAMPLE_REMINDERS: Pick<Reminder, 'title' | 'body' | 'hadithId'>[] = [
  { ...fridayText, hadithId: FRIDAY_HADITHS[0] },
  { ...ramadanText('maghrib', 'المغرب'), hadithId: RAMADAN_HADITHS.maghrib },
];

/** Days since the epoch of a 'DD-MM-YYYY' calendar date, whatever the timezone. */
export const dayNumber = (dateKey: string): number => {
  const [d, m, y] = dateKey.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86400000;
};

const hijri = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', timeZone: 'UTC' });
// Without that calendar the month numbers would be those of another one.
const hijriSupported = hijri.resolvedOptions().calendar === 'islamic-umalqura';

/** Day of Ramadan (1-30) on that date, or null outside it. */
export const ramadanDay = (dateKey: string, shift = 0): number | null => {
  if (!hijriSupported) return null;
  const parts = hijri.formatToParts(new Date((dayNumber(dateKey) - shift) * 86400000));
  const value = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return value('month') === 9 ? value('day') : null;
};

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
