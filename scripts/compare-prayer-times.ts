/**
 * Compares the prayer times calculated on the device with those of the online
 * service the app used before (api.aladhan.com), for every method, through a
 * whole year. Run it after changing the calculation.
 *
 * Usage: NODE_USE_ENV_PROXY=1 npx tsx scripts/compare-prayer-times.ts [year]
 *
 * The safety minutes of a method are the app's own, so they are added to the
 * service's times, which come rounded to the minute: a minute of difference is
 * expected, more is not. Asr can differ by two: the service is less exact there,
 * while ours is within seconds of a precise ephemeris (PyEphem).
 */
import { getPrayerTimes, PRAYER_METHODS } from '../src/services/prayerTimesService';
import type { PrayerMethodKey, PrayerTime } from '../src/types';

/** Ids of the same methods in the service. */
const SERVICE_ID: Record<PrayerMethodKey, number> = {
  libya: 5, makkah: 4, egypt: 5, gulf: 8, mwl: 3, uoif: 12, isna: 2, karachi: 1,
};

// Public city centres.
const PLACES = [
  { name: 'Tripoli', latitude: 32.8872, longitude: 13.1913 },
  { name: 'Sabha', latitude: 27.0377, longitude: 14.4283 },
  { name: 'Makkah', latitude: 21.4225, longitude: 39.8262 },
  { name: 'Paris', latitude: 48.8566, longitude: 2.3522 },
  { name: 'New York', latitude: 40.7128, longitude: -74.006 },
  { name: 'Jakarta', latitude: -6.2088, longitude: 106.8456 },
];

interface ServiceDay {
  timings: Record<string, string>;
  date: { gregorian: { date: string } };
  meta: { timezone: string; latitudeAdjustmentMethod: string };
}

const year = Number(process.argv[2] ?? new Date().getFullYear());
const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const gap = (a: number, b: number) => ((a - b + 2160) % 1440) - 720;

let failures = 0;
await Promise.all(PLACES.map(async ({ name, ...place }) => {
  for (const { key, safetyMinutes } of PRAYER_METHODS) {
    const url = `https://api.aladhan.com/v1/calendar/${year}?latitude=${place.latitude}&longitude=${place.longitude}&method=${SERVICE_ID[key]}`;
    let res = await fetch(url);
    for (let i = 0; res.status === 429 && i < 5; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      res = await fetch(url);
    }
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    const days = Object.values(((await res.json()) as { data: Record<string, ServiceDay[]> }).data).flat();

    const off: string[] = [];
    const max: Partial<Record<PrayerTime['id'], number>> = {};
    for (const day of days) {
      const mine = getPrayerTimes({ ...place, timezone: day.meta.timezone }, key, day.date.gregorian.date);
      for (const p of mine.prayers) {
        const theirs = minutes(day.timings[p.nameEn]) + (safetyMinutes?.[p.id] ?? 0);
        const d = gap(minutes(p.time), theirs);
        max[p.id] = Math.max(max[p.id] ?? 0, Math.abs(d));
        if (Math.abs(d) > (p.id === 'asr' ? 2 : 1)) off.push(`${mine.dateKey} ${p.id} ${p.time} (${d > 0 ? '+' : ''}${d})`);
      }
    }
    failures += off.length;
    console.log(`${name} ${key}: ${days.length} days, largest gap ${JSON.stringify(max)}`);
    if (off.length) console.log(`  ${off.length} too far off: ${off.slice(0, 4).join(', ')} … ${off.at(-1)}`);
  }
}));
console.log(failures ? `FAIL: ${failures} times are too far off` : 'PASS');
process.exit(failures ? 1 : 0);
