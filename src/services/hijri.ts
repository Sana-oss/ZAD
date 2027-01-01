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
