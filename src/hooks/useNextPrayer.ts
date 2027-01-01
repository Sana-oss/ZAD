import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  DEFAULT_LOCATION,
  DEFAULT_METHOD,
  PrayerMoment,
  PrayerTimesData,
  dateKeyInTimeZone,
  formatDateKey,
  getPrayerMoment,
  prayerTimesService,
} from '../services/prayerTimesService';

export interface NextPrayer {
  /** The day's times, sunrise included. */
  data: PrayerTimesData | null;
  /** null while loading, and when the times could not be loaded. */
  moment: PrayerMoment | null;
  failed: boolean;
  retry: () => void;
}

/** The next prayer at the saved location, kept current while mounted. */
export function useNextPrayer(): NextPrayer {
  const { settings } = useApp();
  const { latitude, longitude } = settings.prayerLocation ?? DEFAULT_LOCATION;
  const method = settings.prayerMethod ?? DEFAULT_METHOD;

  const [now, setNow] = useState(() => new Date());
  const [data, setData] = useState<PrayerTimesData | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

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

  // Changes at midnight, which loads the new day's times.
  const today = data ? dateKeyInTimeZone(0, data.timezone) : formatDateKey(now);

  useEffect(() => {
    let active = true;
    setFailed(false);
    prayerTimesService.getPrayerTimes(latitude, longitude, method).then(
      (result) => active && setData(result),
      () => {
        if (!active) return;
        setData(null);
        setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, [latitude, longitude, method, today, attempt]);

  return {
    data,
    moment: data ? getPrayerMoment(data, now) : null,
    failed,
    retry: () => setAttempt((n) => n + 1),
  };
}
