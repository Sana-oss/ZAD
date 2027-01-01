import type { UserSettings } from '../types';
import { eidDay } from './hijri';
import { DEFAULT_LOCATION, getPrayerTimes, zonedWallClockToDate } from './prayerTimesService';

/** Whether these are the days of the Eid takbeer; on the eve of al-Fitr only from sunset. */
export const isEidTakbeerTime = (
  settings: Pick<UserSettings, 'prayerLocation' | 'prayerMethod' | 'eidShift'>,
  now = Date.now()
): boolean => {
  const { dateKey, timezone, prayers } = getPrayerTimes(settings.prayerLocation ?? DEFAULT_LOCATION, settings.prayerMethod);
  const day = eidDay(dateKey, settings.eidShift);
  if (day !== 'fitrEve') return day !== null;
  const maghrib = prayers.find((p) => p.id === 'maghrib')!;
  return now >= zonedWallClockToDate(dateKey, maghrib.time, timezone).getTime();
};
