/** "السبت 9 يناير" for a YYYY-MM-DD day, with the year once it is another one. */
export const dayLabel = (day: string, isAr: boolean): string =>
  new Intl.DateTimeFormat(isAr ? 'ar-u-nu-latn' : 'en', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: day.slice(0, 4) === String(new Date().getFullYear()) ? undefined : 'numeric',
    timeZone: 'UTC',
  }).format(new Date(day));
