import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  buildReminders,
  FRIDAY_HADITHS,
  fridayHadith,
  RAMADAN_HADITHS,
  SAMPLE_REMINDERS,
} from '../src/services/reminders';
import { dayNumber, eidDay, ramadanDay } from '../src/services/hijri';
import type { PrayerTimesData } from '../src/services/prayerTimesService';

const TIMES = { fajr: '05:30', sunrise: '07:00', dhuhr: '12:30', asr: '15:40', maghrib: '18:10', isha: '19:30' };
const day = (dateKey: string, timezone = 'Africa/Tripoli', times: Record<string, string> = TIMES) =>
  ({
    dateKey,
    timezone,
    prayers: Object.entries(times).map(([id, time]) => ({
      id,
      time,
      nameEn: id,
      nameAr: { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' }[id],
    })),
  }) as unknown as PrayerTimesData;
const adhkar = (on: boolean) => ({
  morning: { on, time: '07:00' },
  evening: { on, time: '17:00' },
  sleep: { on, time: '22:30' },
});
const on = { friday: true, ramadan: true, shift: 0, eid: false, eidShift: 0, adhkar: adhkar(false), done: { day: '', categories: [] }, khatma: null };

test('Ramadan 1448 runs from 8 February to 8 March 2027', () => {
  assert.equal(ramadanDay('07-02-2027'), null);
  assert.equal(ramadanDay('08-02-2027'), 1);
  assert.equal(ramadanDay('08-03-2027'), 29);
  assert.equal(ramadanDay('09-03-2027'), null);
  assert.equal(ramadanDay('15-09-2027'), null);
});

test('the shift moves both ends of the month', () => {
  assert.equal(ramadanDay('08-02-2027', 1), null);
  assert.equal(ramadanDay('09-02-2027', 1), 1);
  assert.equal(ramadanDay('09-03-2027', 1), 29);
  assert.equal(ramadanDay('07-02-2027', -1), 1);
  assert.equal(ramadanDay('08-03-2027', -1), null);
});

test('Friday: one reminder at 09:00 of the location, a new hadith every week', () => {
  const list = buildReminders({ days: [day('31-12-2026'), day('01-01-2027'), day('02-01-2027')], ...on }, 0);
  assert.equal(list.length, 1);
  assert.equal(list[0].at.toISOString(), '2027-01-01T07:00:00.000Z');
  assert.equal(list[0].title, 'جمعة مباركة');
  assert.equal(list[0].body, 'حديث الجمعة من HadeethEnc.com');
  const weeks = Array.from({ length: 9 }, (_, i) => {
    const d = new Date(Date.UTC(2027, 0, 1 + 7 * i)).toISOString().slice(0, 10).split('-').reverse().join('-');
    return fridayHadith(d);
  });
  assert.equal(new Set(weeks.slice(0, 8)).size, 8);
  assert.equal(weeks[8], weeks[0]);
});

test('Ramadan: five reminders a day, Fajr 30 minutes before, the others 15', () => {
  const list = buildReminders({ days: [day('08-02-2027')], ...on }, 0);
  assert.deepEqual(
    list.map((r) => [r.at.toISOString().slice(11, 16), r.title, r.body, r.hadithId]),
    [
      ['03:00', 'بقي 30 دقيقة على أذان الفجر', 'وقت السحور', '4498'],
      ['10:15', 'بقي 15 دقيقة على أذان الظهر', 'استعد للصلاة', '4196'],
      ['13:25', 'بقي 15 دقيقة على أذان العصر', 'استعد للصلاة', '66270'],
      ['15:55', 'بقي 15 دقيقة على أذان المغرب', 'اقترب وقت الإفطار', '4438'],
      ['17:15', 'بقي 15 دقيقة على أذان العشاء', 'استعد للصلاة', '65512'],
    ]
  );
});

test('from day 20 the Isha reminder is about Laylat al-Qadr', () => {
  const isha = (d: string) => buildReminders({ days: [day(d)], ...on }, 0).filter((r) => r.title.includes('العشاء'))[0];
  assert.equal(isha('26-02-2027').hadithId, '65512');
  assert.equal(isha('27-02-2027').hadithId, '4540');
});

test('each switch works alone, and past reminders are skipped', () => {
  const days = [day('12-02-2027')]; // a Friday in Ramadan
  assert.equal(buildReminders({ days, ...on }, 0).length, 6);
  assert.equal(buildReminders({ days, ...on, friday: false }, 0).length, 5);
  assert.equal(buildReminders({ days, ...on, ramadan: false }, 0).length, 1);
  // 18:00: Maghrib is at 18:10, but its reminder was due at 17:55.
  assert.deepEqual(
    buildReminders({ days, ...on }, Date.parse('2027-02-12T16:00:00Z')).map((r) => r.hadithId),
    ['65512']
  );
});

test('ids are unique, also when two Fajr reminders share a UTC day', () => {
  const days = [
    day('12-02-2027', 'Asia/Karachi', { ...TIMES, fajr: '05:31' }),
    day('13-02-2027', 'Asia/Karachi', { ...TIMES, fajr: '05:29' }),
  ];
  const list = buildReminders({ days, ...on }, 0);
  assert.equal(new Set(list.map((r) => r.id)).size, 11);
  // 0-5 of each hundred belong to the adhan.
  assert.ok(list.every((r) => r.id % 100 >= 10 && Math.floor(r.id / 100) >= dayNumber('12-02-2027')));
});

test('every hadith is bundled, graded sahih and short enough to be shown whole', () => {
  const dir = 'src/data/content/hadith/ar/';
  const all = new Map(
    readdirSync(dir).flatMap((f) =>
      (JSON.parse(readFileSync(dir + f, 'utf8')) as { id: string; hadeeth: string; grade: string }[]).map(
        (h) => [String(h.id), h] as const
      )
    )
  );
  const ids = [...FRIDAY_HADITHS, ...Object.values(RAMADAN_HADITHS), ...SAMPLE_REMINDERS.flatMap((r) => r.hadithId ?? [])];
  for (const id of ids) {
    const h = all.get(id);
    assert.ok(h, id);
    assert.equal(h.grade.trim(), 'صحيح', id);
    assert.ok(h.hadeeth.length <= 300, id);
  }
});

test('adhkar: each at its own hour on the phone clock, and not once they are finished', () => {
  const days = [day('05-01-2027'), day('06-01-2027')];
  const input = { days, ...on, adhkar: { ...adhkar(true), evening: { on: false, time: '17:00' } } };
  const list = buildReminders(input, 0);
  assert.deepEqual(list.map((r) => r.category), ['morning', 'sleep', 'morning', 'sleep']);
  assert.deepEqual([list[1].at.getDate(), list[1].at.getHours(), list[1].at.getMinutes()], [5, 22, 30]);
  assert.ok(list.every((r) => r.title && r.body && !r.hadithId));

  const done = { day: '2027-01-05', categories: ['morning' as const] };
  assert.deepEqual(
    buildReminders({ ...input, done }, 0).map((r) => [r.category, r.at.getDate()]),
    [['sleep', 5], ['morning', 6], ['sleep', 6]]
  );
});

test('30 busy days of Ramadan stay below the 500 alarms of Android', () => {
  const days = Array.from({ length: 30 }, (_, i) =>
    day(new Date(Date.UTC(2027, 1, 8 + i)).toISOString().slice(0, 10).split('-').reverse().join('-'))
  );
  const list = buildReminders({ days, ...on, adhkar: adhkar(true), khatma: { time: '20:00' } }, 0);
  assert.equal(new Set(list.map((r) => r.id)).size, list.length);
  assert.ok(list.length + days.length * 6 < 500);
});

test('khatma: once a day, but not when the portion is read', () => {
  const days = [day('05-01-2027'), day('06-01-2027')];
  const list = buildReminders({ days, ...on, khatma: { time: '20:15', doneDay: '2027-01-05' } }, 0);
  assert.deepEqual(list.map((r) => [r.khatma, r.at.getDate(), r.at.getHours(), r.at.getMinutes()]), [[true, 6, 20, 15]]);
});

test('the Eid takbeer: the eve and day of al-Fitr, and five days of al-Adha 1448', () => {
  assert.deepEqual(['07-03-2027', '08-03-2027', '09-03-2027', '10-03-2027'].map((d) => eidDay(d)), [null, 'fitrEve', 'fitr', null]);
  const dates = (shift: number) =>
    Array.from({ length: 31 }, (_, i) => `${String(i + 1).padStart(2, '0')}-05-2027`).filter((d) => eidDay(d, shift) === 'adha');
  assert.deepEqual(dates(0), ['15-05-2027', '16-05-2027', '17-05-2027', '18-05-2027', '19-05-2027']);
  assert.deepEqual(dates(1)[0], '16-05-2027');
  assert.equal(eidDay('09-03-2027', 1), 'fitrEve');
});

test('Eid reminders follow Maghrib on the eve of al-Fitr and Fajr on the other days', () => {
  const days = ['08-03-2027', '09-03-2027', '10-03-2027', '16-05-2027'].map((d) => day(d));
  const eid = { ...on, friday: false, ramadan: false, eid: true };
  const list = buildReminders({ days, ...eid }, 0);
  assert.deepEqual(list.map((r) => [r.at.toISOString(), r.eid]), [
    ['2027-03-08T16:30:00.000Z', true],
    ['2027-03-09T03:50:00.000Z', true],
    ['2027-05-16T03:50:00.000Z', true],
  ]);
  assert.equal(buildReminders({ days, ...eid, eid: false }, 0).length, 0);
});
