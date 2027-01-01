/**
 * What the Android home-screen widget shows, worked out ahead: the widget only
 * picks the entries of the moment, so it is right while the app is closed.
 */
import type { PrayerMethodKey } from '../types';
import { addDays, adhkarDay, DAY_START_HOUR } from './adhkarDay';
import { isDoneToday, portion, type Khatma } from './khatma';
import {
  convertTo12Hour,
  dateKeyInTimeZone,
  deviceTimeZone,
  getPrayerTimes,
  prayerInstantMs,
  type LocationCoords,
} from './prayerTimesService';

/** The widget asks to open the app once these have passed. */
export const WIDGET_DAYS = 60;

export interface WidgetData {
  rtl: boolean;
  city: string;
  /** Above the countdown. */
  left: string;
  /** Shown when `days` has run out. */
  expired: string;
  /** The five prayers. */
  names: string[];
  /** For each day, the instant and clock time of each prayer. */
  days: { at: number; time: string; suffix: string }[][];
  /** The line about the khatma, each until the next one begins. */
  khatma: { from: number; text: string }[];
}

interface Input {
  location: LocationCoords;
  method?: PrayerMethodKey;
  khatma?: Khatma | null;
  isAr: boolean;
}

const startOfDay = (day: string): number => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d, DAY_START_HOUR).getTime();
};

const khatmaText = (k: Khatma, day: string, isAr: boolean): string => {
  const p = portion(k, day);
  if (!p) return '';
  if (isDoneToday(k, day)) return isAr ? 'أتممت ورد اليوم' : "Today's portion is done";
  if (p.from === p.to) return isAr ? `ورد اليوم: صفحة ${p.from}` : `Today's portion: page ${p.from}`;
  return isAr ? `ورد اليوم: من صفحة ${p.from} إلى ${p.to}` : `Today's portion: pages ${p.from} to ${p.to}`;
};

export const buildWidgetData = ({ location, method, khatma, isAr }: Input, now = new Date()): WidgetData => {
  const timezone = location.timezone ?? deviceTimeZone();
  const timetables = Array.from({ length: WIDGET_DAYS }, (_, i) => {
    const { prayers, dateKey } = getPrayerTimes(location, method, dateKeyInTimeZone(i, timezone, now));
    return { dateKey, prayers: prayers.filter((p) => p.id !== 'sunrise') };
  });

  const today = adhkarDay(now);
  const lines = khatma
    ? Array.from({ length: WIDGET_DAYS }, (_, i) => {
        const day = addDays(today, i);
        return { from: i === 0 ? 0 : startOfDay(day), text: khatmaText(khatma, day, isAr) };
      })
    : [];

  return {
    rtl: isAr,
    city: location.cityName ?? '',
    left: isAr ? 'باقي' : 'Left',
    expired: isAr ? 'افتح زاد لتحديث المواقيت' : 'Open ZAD to update the times',
    names: timetables[0].prayers.map((p) => (isAr ? p.nameAr : p.nameEn)),
    days: timetables.map(({ dateKey, prayers }) =>
      prayers.map((p) => {
        const { time, suffix } = convertTo12Hour(p.time);
        return {
          at: prayerInstantMs(dateKey, p.time, timezone),
          time: time.replace(/^0/, ''),
          suffix: suffix === 'PM' ? (isAr ? 'م' : 'PM') : isAr ? 'ص' : 'AM',
        };
      }),
    ),
    khatma: lines.filter((line, i) => i === 0 || line.text !== lines[i - 1].text),
  };
};
