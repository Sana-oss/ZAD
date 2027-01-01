/** Days since the epoch of a 'DD-MM-YYYY' calendar date, whatever the timezone. */
export const dayNumber = (dateKey: string): number => {
  const [d, m, y] = dateKey.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86400000;
};

const hijri = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', timeZone: 'UTC' });
// Without that calendar the month numbers would be those of another one.
const hijriSupported = hijri.resolvedOptions().calendar === 'islamic-umalqura';

/** Month and day on that count of days, or null where the phone lacks the calendar. */
const hijriDate = (day: number): { month: number; day: number } | null => {
  if (!hijriSupported) return null;
  const parts = hijri.formatToParts(new Date(day * 86400000));
  const value = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { month: value('month'), day: value('day') };
};

/** Day of Ramadan (1-30) on that date, or null outside it. */
export const ramadanDay = (dateKey: string, shift = 0): number | null => {
  const date = hijriDate(dayNumber(dateKey) - shift);
  return date?.month === 9 ? date.day : null;
};

export type EidDay = 'fitrEve' | 'fitr' | 'adha';

/**
 * The days of the Eid takbeer: the eve of al-Fitr (from its sunset) and its
 * day, and from the day of Arafah to the last day of Tashreeq.
 */
export const eidDay = (dateKey: string, shift = 0): EidDay | null => {
  const day = dayNumber(dateKey) - shift;
  const date = hijriDate(day);
  const tomorrow = hijriDate(day + 1);
  if (date?.month === 10 && date.day === 1) return 'fitr';
  if (tomorrow?.month === 10 && tomorrow.day === 1) return 'fitrEve';
  return date?.month === 12 && date.day >= 9 && date.day <= 13 ? 'adha' : null;
};
