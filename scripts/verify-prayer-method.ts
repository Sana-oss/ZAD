/**
 * Regression check for the prayer-time calculation method fix.
 *
 * Runs the app's real provider against the published "Libya Awqaf and Dar
 * al-Ifta" timetable for Tripoli (assabile.com) and prints the resolved
 * Aladhan method name for every entry in PRAYER_METHODS.
 *
 * Usage: npx tsx scripts/verify-prayer-method.ts [DD-MM-YYYY]
 *
 * The reference values below are date-specific: they are the published Libya
 * Awqaf timetable for 21-10-2026. A one-minute difference is expected on
 * some prayers because the Aladhan API rounds its raw values to the minute
 * while the published table rounds from unrounded values.
 */
import {
  AladhanPrayerTimesProvider,
  PRAYER_METHODS,
  findPrayerMethod,
  migrateStoredMethod,
  applyMinuteOffset,
  formatDateKey,
  zonedWallClockToDate,
  dateKeyInTimeZone,
} from '../src/services/prayerTimesService';
import { notificationId } from '../src/services/nativeNotificationService';

const TRIPOLI = { lat: 32.8872, lon: 13.1913 };

/**
 * Published "Libya Awqaf and Dar al-Ifta" timetable for Tripoli (assabile.com),
 * keyed by DD-MM-YYYY. The published values are the country reference times.
 */
const PUBLISHED: Record<string, Record<string, string>> = {
  '21-10-2026': {
    fajr: '05:51',
    sunrise: '07:15',
    dhuhr: '12:55',
    asr: '16:02',
    maghrib: '18:31',
    isha: '19:51',
  },
  '22-10-2026': {
    fajr: '05:51',
    sunrise: '07:16',
    dhuhr: '12:55',
    asr: '16:01',
    maghrib: '18:30',
    isha: '19:50',
  },
};

/** Legacy stored Aladhan ids and the method the user actually picked. */
const LEGACY_METHOD_BY_ID: Record<number, string> = {
  1: 'karachi',
  2: 'libya',
  3: 'mwl',
  4: 'uoif',
  5: 'makkah',
  8: 'egypt',
};

const toMinutes = (t: string): number => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

const run = async (): Promise<void> => {
  const provider = new AladhanPrayerTimesProvider();
  const dateKey = formatDateKey(new Date());
  const reference = PUBLISHED[dateKey];

  const data = await provider.getPrayerTimes(TRIPOLI.lat, TRIPOLI.lon, 'libya');
  let failures = 0;

  console.log(`Tripoli - Libya Awqaf and Dar al-Ifta - ${dateKey}`);
  console.log(`method shown in UI: ${data.methodName}`);
  console.log('');

  if (!reference) {
    console.log(`No published reference stored for ${dateKey} - showing app output only.`);
    for (const p of data.prayers) console.log(`  ${p.id.padEnd(8)} ${p.time}`);
  } else {
    for (const p of data.prayers) {
      const expected = reference[p.id];
      const diff = toMinutes(p.time) - toMinutes(expected);
      const ok = Math.abs(diff) <= 1;
      if (!ok) failures++;
      const status = diff === 0 ? 'MATCH' : `${diff > 0 ? '+' : ''}${diff}m`;
      console.log(`  ${p.id.padEnd(8)} app=${p.time}  published=${expected}  ${status}`);
    }
  }

  console.log('');
  console.log('Aladhan method id resolution (must match the API meta.method.name):');
  for (const m of PRAYER_METHODS) {
    const res = await fetch(
      `https://api.aladhan.com/v1/timings/21-10-2026?latitude=${TRIPOLI.lat}&longitude=${TRIPOLI.lon}&method=${m.aladhanId}`,
    );
    const json = (await res.json()) as { data: { meta: { method: { name: string } } } };
    console.log(`  ${m.key.padEnd(8)} id=${String(m.aladhanId).padEnd(3)} -> ${json.data.meta.method.name}`);
  }

  console.log('');
  console.log('Legacy stored id migration:');
  for (const [id, key] of Object.entries(LEGACY_METHOD_BY_ID)) {
    const migrated = migrateStoredMethod(Number(id));
    const ok = migrated === key;
    if (!ok) failures++;
    console.log(
      `  ${id} -> ${migrated} (aladhanId ${findPrayerMethod(migrated as never).aladhanId}) ${ok ? 'OK' : `EXPECTED ${key}`}`,
    );
  }
  console.log(`  already-migrated string 'makkah' -> ${migrateStoredMethod('makkah')}`);
  console.log(`  unknown value 99 -> ${migrateStoredMethod(99) ?? 'undefined (falls back to default)'}`);

  console.log('');
  console.log('applyMinuteOffset edge cases:');
  const offsetCases: Array<[string, number, string]> = [
    ['05:46', 4.5, '05:51'],
    ['07:16', -1, '07:15'],
    ['12:52', 3, '12:55'],
    ['18:27', 3.5, '18:31'],
    ['23:59', 2, '00:01'],
    ['00:01', -2, '23:59'],
  ];
  for (const [input, minutes, expected] of offsetCases) {
    const actual = applyMinuteOffset(input, minutes);
    const ok = actual === expected;
    if (!ok) failures++;
    console.log(`  ${input} ${minutes >= 0 ? '+' : ''}${minutes} -> ${actual} ${ok ? 'OK' : `EXPECTED ${expected}`}`);
  }

  console.log('');
  console.log('Timezone conversion (wall clock in the location zone -> absolute instant):');
  const zoneCases: Array<[string, string, string, string]> = [
    // [timezone, dateKey, wall clock, expected UTC instant]
    ['Africa/Tripoli', '22-10-2026', '12:55', '2026-10-22T10:55:00.000Z'],
    ['Africa/Tripoli', '22-10-2026', '05:51', '2026-10-22T03:51:00.000Z'],
    ['Asia/Riyadh', '22-10-2026', '12:55', '2026-10-22T09:55:00.000Z'],
    ['Europe/Istanbul', '22-10-2026', '12:55', '2026-10-22T09:55:00.000Z'],
    ['Asia/Kolkata', '22-10-2026', '12:55', '2026-10-22T07:25:00.000Z'],
    ['America/New_York', '22-10-2026', '12:55', '2026-10-22T16:55:00.000Z'],
  ];
  for (const [tz, key, wall, expectedIso] of zoneCases) {
    const actual = zonedWallClockToDate(key, wall, tz).toISOString();
    const ok = actual === expectedIso;
    if (!ok) failures++;
    console.log(`  ${tz.padEnd(18)} ${key} ${wall} -> ${actual} ${ok ? 'OK' : `EXPECTED ${expectedIso}`}`);
  }

  console.log('');
  console.log('Round trip (instant -> wall clock in the same zone must match):');
  for (const tz of ['Africa/Tripoli', 'Asia/Riyadh', 'Europe/Berlin', 'America/New_York']) {
    for (const key of ['22-10-2026', '22-01-2026']) {
      for (const wall of ['05:51', '12:55', '18:31']) {
        const instant = zonedWallClockToDate(key, wall, tz);
        const back = new Intl.DateTimeFormat('en-GB', {
          timeZone: tz,
          hour12: false,
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }).format(instant);
        const ok = back.includes(wall);
        if (!ok) failures++;
        if (!ok) console.log(`  ${tz} ${key} ${wall} -> ${back} MISMATCH`);
      }
    }
  }
  console.log('  round trips checked across 4 zones x 2 dates x 3 times');

  console.log('');
  console.log(`dateKeyInTimeZone(0, 'Africa/Tripoli') = ${dateKeyInTimeZone(0, 'Africa/Tripoli')}`);
  console.log(`dateKeyInTimeZone(1, 'Africa/Tripoli') = ${dateKeyInTimeZone(1, 'Africa/Tripoli')}`);

  console.log('');
  console.log('Native notification schedule (today + tomorrow, real tomorrows timetable):');
  const today = await provider.getPrayerTimes(TRIPOLI.lat, TRIPOLI.lon, 'libya');
  const tomorrow = await provider.getPrayerTimes(
    TRIPOLI.lat,
    TRIPOLI.lon,
    'libya',
    dateKeyInTimeZone(1, today.timezone),
  );
  console.log(`  today    dateKey=${today.dateKey} tz=${today.timezone}`);
  console.log(`  tomorrow dateKey=${tomorrow.dateKey} tz=${tomorrow.timezone}`);
  if (today.dateKey === tomorrow.dateKey) {
    console.log('  FAIL: tomorrow resolved to the same date as today');
    failures++;
  }
  if (today.timezone !== tomorrow.timezone) {
    console.log('  FAIL: timezone changed between requests');
    failures++;
  }
  const ids = new Set<number>();
  for (const day of [today, tomorrow]) {
    for (const p of day.prayers) {
      const at = zonedWallClockToDate(day.dateKey, p.time, day.timezone);
      const dayIndex = Math.floor(at.getTime() / 86400000);
      const id = notificationId(dayIndex, p.id);
      if (ids.has(id)) {
        console.log(`  FAIL: duplicate notification id ${id}`);
        failures++;
      }
      ids.add(id);
      console.log(`  ${day.dateKey} ${p.id.padEnd(8)} ${p.time} -> ${at.toISOString()} (id ${id})`);
    }
  }

  console.log('');
  console.log(failures === 0 ? 'RESULT: PASS' : `RESULT: FAIL (${failures} prayer(s) off by more than 1 minute)`);
  process.exit(failures === 0 ? 0 : 1);
};
run().catch((e) => {
  console.error('FAILED:', e);
  process.exit(1);
});
