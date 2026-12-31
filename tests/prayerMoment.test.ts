import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getPrayerMoment, PrayerTimesData } from '../src/services/prayerTimesService';
import { calculateQibla } from '../src/services/qiblaService';

const data = {
  timezone: 'Africa/Tripoli', // UTC+2
  dateKey: '01-01-2027',
  prayers: [
    { id: 'fajr', nameAr: 'الفجر', nameEn: 'Fajr', time: '06:00' },
    { id: 'sunrise', nameAr: 'الشروق', nameEn: 'Sunrise', time: '07:30' },
    { id: 'dhuhr', nameAr: 'الظهر', nameEn: 'Dhuhr', time: '13:00' },
    { id: 'asr', nameAr: 'العصر', nameEn: 'Asr', time: '16:00' },
    { id: 'maghrib', nameAr: 'المغرب', nameEn: 'Maghrib', time: '18:00' },
    { id: 'isha', nameAr: 'العشاء', nameEn: 'Isha', time: '20:00' },
  ],
} as PrayerTimesData;
const at = (time: string) => getPrayerMoment(data, new Date(`2027-01-01T${time}+02:00`));

test('counts down to the next prayer and skips sunrise', () => {
  const m = at('06:30:00');
  assert.equal(m.next.id, 'dhuhr');
  assert.equal(m.minutesLeft, 390);
  assert.deepEqual(m.prayers.map((p) => p.id), ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']);
});

test('measures progress between the two prayers', () => {
  assert.equal(at('14:30:00').progress, 0.5);
  assert.equal(at('16:00:00').next.id, 'maghrib');
  assert.equal(at('16:00:00').progress, 0);
});

test('rounds the last minute up, so it never shows zero early', () => {
  assert.equal(at('12:59:30').minutesLeft, 1);
});

test('runs across midnight from isha to fajr', () => {
  const late = at('23:00:00');
  assert.equal(late.next.id, 'fajr');
  assert.equal(late.minutesLeft, 420);
  assert.equal(late.progress, 0.3);
  assert.deepEqual(late.passed, ['dhuhr', 'asr', 'maghrib', 'isha']);
  const early = at('01:00:00');
  assert.equal(early.next.id, 'fajr');
  assert.equal(early.minutesLeft, 300);
  assert.equal(early.progress, 0.5);
  assert.deepEqual(early.passed, []);
});

test('shows long distances to the Kaaba in full kilometres', () => {
  const { distance, formatted } = calculateQibla(32.88, 13.19); // Tripoli
  assert.ok(distance > 2800 && distance < 3000);
  assert.equal(formatted, `${distance.toLocaleString('en-US')} كم`);
});
