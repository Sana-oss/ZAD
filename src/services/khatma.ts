/**
 * The plan of a khatma: reading the Quran from a page to its end by a date.
 * What is left is spread anew over the days left, so a missed day makes the
 * next portions a little longer instead of piling up.
 */
import { TOTAL_PAGES } from '../data/juzMapping';
import { addDays, daysBetween } from './adhkarDay';

/** All days are YYYY-MM-DD and turn at 3 a.m., see adhkarDay.ts */
export interface Khatma {
  startPage: number;
  startDay: string;
  endDay: string;
  /** First page not read yet; beyond the last page once finished. */
  nextPage: number;
  /** Page last opened in the current portion. */
  openPage?: number;
  /** The last day with a finished portion, and the page that day began with. */
  done?: { day: string; fromPage: number };
}

export interface Portion {
  from: number;
  to: number;
  /** The day it is meant for: tomorrow once today's is finished. */
  day: string;
}

export const startKhatma = (startPage: number, days: number, today: string): Khatma => ({
  startPage,
  startDay: today,
  endDay: addDays(today, days - 1),
  nextPage: startPage,
});

/** Days for reading `pages` at a fixed number a day. */
export const daysFor = (pages: number, perDay: number): number => Math.ceil(pages / perDay);

export const pagesLeft = (k: Khatma): number => TOTAL_PAGES - k.nextPage + 1;
export const isFinished = (k: Khatma): boolean => k.nextPage > TOTAL_PAGES;
export const isDoneToday = (k: Khatma, today: string): boolean => k.done?.day === today;

export const percentRead = (k: Khatma): number =>
  Math.floor(((k.nextPage - k.startPage) / (TOTAL_PAGES - k.startPage + 1)) * 100);

/** The pages to read next, or null once the khatma is finished. */
export const portion = (k: Khatma, today: string): Portion | null => {
  if (isFinished(k)) return null;
  const day = isDoneToday(k, today) ? addDays(today, 1) : today;
  const daysLeft = daysBetween(day, k.endDay) + 1;
  // Past the end date it goes on at the pace it began with.
  const size =
    daysLeft > 0
      ? Math.ceil(pagesLeft(k) / daysLeft)
      : Math.ceil((TOTAL_PAGES - k.startPage + 1) / (daysBetween(k.startDay, k.endDay) + 1));
  return { from: k.nextPage, to: Math.min(TOTAL_PAGES, k.nextPage + size - 1), day };
};

/** The day it will be finished if every portion is read. */
export const finishDay = (k: Khatma, today: string): string => {
  const p = portion(k, today);
  if (!p) return k.done?.day ?? today;
  const daysLeft = daysBetween(p.day, k.endDay) + 1;
  const days = daysLeft > 0 ? Math.min(daysLeft, pagesLeft(k)) : Math.ceil(pagesLeft(k) / (p.to - p.from + 1));
  return addDays(p.day, days - 1);
};

export const finishPortion = (k: Khatma, today: string): Khatma => {
  const p = portion(k, today);
  if (!p) return k;
  const fromPage = isDoneToday(k, today) ? k.done!.fromPage : k.nextPage;
  return { ...k, nextPage: p.to + 1, openPage: undefined, done: { day: today, fromPage } };
};

/** Takes back everything marked as read today. */
export const undoToday = (k: Khatma, today: string): Khatma =>
  isDoneToday(k, today) ? { ...k, nextPage: k.done!.fromPage, openPage: undefined, done: undefined } : k;

/** Spreads the rest over `days` more days, beginning with the next portion. */
export const reschedule = (k: Khatma, days: number, today: string): Khatma => ({
  ...k,
  endDay: addDays(portion(k, today)?.day ?? today, days - 1),
});

/** Where to go on reading: the page last opened, if it is still to be read. */
export const resumePage = (k: Khatma, today: string): number => {
  const p = portion(k, today);
  if (!p) return k.startPage;
  return k.openPage && k.openPage >= p.from && k.openPage <= p.to ? k.openPage : p.from;
};
