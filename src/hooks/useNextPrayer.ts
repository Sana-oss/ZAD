import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  DEFAULT_LOCATION,
  PrayerMoment,
  PrayerTimesData,
  dateKeyInTimeZone,
  deviceTimeZone,
  getPrayerMoment,
  getPrayerTimes,
} from '../services/prayerTimesService';

export interface NextPrayer {
  /** The day's times, sunrise included. */
  data: PrayerTimesData;
  moment: PrayerMoment;
}

/** The next prayer at the saved location, kept current while mounted. */
export function useNextPrayer(): NextPrayer {
  const { settings } = useApp();
  const location = settings.prayerLocation ?? DEFAULT_LOCATION;
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = setInterval(tick, 5000);
    // Timers sleep with the app: catch up as soon as it is back on screen.
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  // Changes at midnight.
  const today = dateKeyInTimeZone(0, location.timezone ?? deviceTimeZone(), now);
  const data = useMemo(
    () => getPrayerTimes(location, settings.prayerMethod, today),
    [location, settings.prayerMethod, today],
  );

  return { data, moment: getPrayerMoment(data, now) };
}
