import { DhikrCategory, UserSettings } from '../types';

type Streak = UserSettings['adhkarStreak'];

/** The four adhkar that keep the streak going. */
export const DAILY_ADHKAR: DhikrCategory[] = ['morning', 'evening', 'sleep', 'prayer_after'];

/** The adhkar of a night belong to the evening before, so the day turns at 3 a.m. */
export const DAY_START_HOUR = 3;

/** The day the adhkar read at `now` count for, as YYYY-MM-DD in local time. */
export const adhkarDay = (now = new Date()): string => {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getHours() < DAY_START_HOUR ? 1 : 0));
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
};

export const daysBetween = (from: string, to: string): number =>
  Math.round((Date.parse(to) - Date.parse(from)) / 86400000);

/** The day `days` after a YYYY-MM-DD one. */
export const addDays = (day: string, days: number): string =>
  new Date(Date.parse(day) + days * 86400000).toISOString().slice(0, 10);

/** The streak once every daily dhikr of `day` is done. */
export const extendStreak = (streak: Streak, day: string): Streak => {
  if (streak.lastCompletedDate === day) return streak;
  const followsOn = daysBetween(streak.lastCompletedDate, day) === 1;
  return { count: followsOn ? streak.count + 1 : 1, lastCompletedDate: day };
};

/** The streak to show: it is lost once a whole day has been missed. */
export const currentStreak = (streak: Streak, day: string): number =>
  daysBetween(streak.lastCompletedDate, day) <= 1 ? streak.count : 0;

const COUNTS_KEY = 'zad_dhikr_counts';

/** The counts saved earlier the same day, or none. */
export const loadDhikrCounts = (day: string): Record<string, number> => {
  try {
    const saved = JSON.parse(localStorage.getItem(COUNTS_KEY) ?? 'null');
    return saved?.day === day ? saved.counts : {};
  } catch {
    return {};
  }
};

export const saveDhikrCounts = (day: string, counts: Record<string, number>): void => {
  try {
    localStorage.setItem(COUNTS_KEY, JSON.stringify({ day, counts }));
  } catch {
    // Storage full or blocked: the counts still work until the app is closed.
  }
};
