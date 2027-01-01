import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getPrayerTimes, PRAYER_METHODS, prayerInstantMs } from '../src/services/prayerTimesService';
import type { PrayerMethodKey } from '../src/types';

const TRIPOLI = { latitude: 32.8872, longitude: 13.1913, timezone: 'Africa/Tripoli' };
const times = (place: typeof TRIPOLI, method: PrayerMethodKey, dateKey: string) =>
  getPrayerTimes(place, method, dateKey).prayers.map((p) => p.time);

test('matches the timetable published by the Libyan Awqaf for Tripoli', () => {
  assert.deepEqual(times(TRIPOLI, 'libya', '21-10-2026'), ['05:51', '07:15', '12:55', '16:02', '18:31', '19:51']);
  assert.deepEqual(times(TRIPOLI, 'libya', '22-10-2026'), ['05:51', '07:16', '12:55', '16:01', '18:30', '19:50']);
});

test('takes the shadow of noon for Asr (checked against PyEphem)', () => {
  const paris = { latitude: 48.8566, longitude: 2.3522, timezone: 'Europe/Paris' };
  assert.equal(times(paris, 'mwl', '15-01-2027')[3], '15:02');
});

test('gives the times on the clock of the location, whatever the phone is set to', () => {
  const before = process.env.TZ;
  const results = ['UTC', 'Pacific/Auckland', 'America/Los_Angeles'].map((tz) => {
    process.env.TZ = tz;
    return times(TRIPOLI, 'libya', '21-10-2026').join();
  });
  if (before === undefined) delete process.env.TZ;
  else process.env.TZ = before;
  assert.equal(new Set(results).size, 1);
});

test('Umm al-Qura: Isha 90 minutes after Maghrib, 120 in Ramadan', () => {
  const makkah = { latitude: 21.4225, longitude: 39.8262, timezone: 'Asia/Riyadh' };
  const gap = (dateKey: string) => {
    const [maghrib, isha] = times(makkah, 'makkah', dateKey).slice(4).map((t) => Date.parse(`2027-01-01T${t}Z`) / 60000);
    return isha - maghrib;
  };
  assert.deepEqual(['07-02-2027', '08-02-2027', '08-03-2027', '09-03-2027'].map(gap), [90, 120, 120, 90]);
});

test('without a date it gives the current day of the location', () => {
  const auckland = { latitude: -36.85, longitude: 174.76, timezone: 'Pacific/Auckland' };
  // 31 December in UTC, already 1 January in Auckland.
  assert.equal(getPrayerTimes(auckland, 'mwl', undefined, new Date('2026-12-31T20:00:00Z')).dateKey, '01-01-2027');
});

test('every method gives ordered times all year, also beyond the polar circle', () => {
  const places = [
    TRIPOLI,
    { latitude: 21.42, longitude: 39.83, timezone: 'Asia/Riyadh' },
    { latitude: 1.35, longitude: 103.82, timezone: 'Asia/Singapore' },
    { latitude: -36.85, longitude: 174.76, timezone: 'Pacific/Auckland' },
    { latitude: 34.05, longitude: -118.24, timezone: 'America/Los_Angeles' },
    { latitude: 48.86, longitude: 2.35, timezone: 'Europe/Paris' },
    { latitude: 59.33, longitude: 18.07, timezone: 'Europe/Stockholm' },
    { latitude: 69.65, longitude: 18.96, timezone: 'Europe/Oslo' },
  ];
  for (const place of places) {
    for (const { key } of PRAYER_METHODS) {
      for (let i = 0; i < 365; i += 9) {
        const date = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10).split('-').reverse().join('-');
        const data = getPrayerTimes(place, key, date);
        const where = `${place.timezone} ${key} ${date} ${data.prayers.map((p) => p.time).join(' ')}`;
        assert.ok(data.prayers.every((p) => /^\d\d:\d\d$/.test(p.time)), where);
        // In northern summers Isha can fall after midnight.
        const at = data.prayers.map((p) => prayerInstantMs(date, p.time, place.timezone));
        for (let n = 1; n < (place.latitude > 45 ? 5 : 6); n++) assert.ok(at[n] > at[n - 1], where);
      }
    }
  }
});
