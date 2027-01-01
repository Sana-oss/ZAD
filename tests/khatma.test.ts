import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays } from '../src/services/adhkarDay';
import {
  daysFor,
  finishDay,
  finishPortion,
  isFinished,
  percentRead,
  portion,
  reschedule,
  resumePage,
  startKhatma,
  undoToday,
} from '../src/services/khatma';

const D = '2027-02-08';

test('every length ends on its last day, with portions a page apart at most', () => {
  for (const start of [1, 300, 604]) {
    for (const days of [1, 7, 30, 60, 604]) {
      if (days > 604 - start + 1) continue;
      let k = startKhatma(start, days, D);
      const sizes: number[] = [];
      for (let i = 0; i < days; i++) {
        const today = addDays(D, i);
        const p = portion(k, today)!;
        assert.equal(p.from, k.nextPage);
        assert.equal(finishDay(k, today), addDays(D, days - 1));
        sizes.push(p.to - p.from + 1);
        k = finishPortion(k, today);
      }
      assert.ok(isFinished(k), `${start} ${days}`);
      assert.equal(percentRead(k), 100);
      assert.equal(portion(k, addDays(D, days)), null);
      assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1, sizes.join());
    }
  }
});

test('missed days are spread over the days left, and the end date stays', () => {
  let k = finishPortion(startKhatma(1, 30, D), D); // 21 pages
  const today = addDays(D, 4); // three days missed
  assert.deepEqual(portion(k, today), { from: 22, to: 44, day: today }); // 583 pages in 26 days
  assert.equal(finishDay(k, today), addDays(D, 29));
  k = finishPortion(k, today);
  assert.equal(k.nextPage, 45);
});

test('past the end date it goes on at the first pace', () => {
  const k = { ...startKhatma(1, 30, D), nextPage: 505 };
  const today = addDays(D, 35);
  assert.deepEqual(portion(k, today), { from: 505, to: 525, day: today });
  assert.equal(finishDay(k, today), addDays(today, 4)); // 100 pages
});

test('once today is done the next portion is for tomorrow, and can be read ahead or undone', () => {
  const first = finishPortion(startKhatma(1, 30, D), D);
  assert.deepEqual(portion(first, D), { from: 22, to: 42, day: addDays(D, 1) });
  const ahead = finishPortion(first, D);
  assert.equal(ahead.nextPage, 43);
  assert.deepEqual(ahead.done, { day: D, fromPage: 1 });
  assert.equal(undoToday(ahead, D).nextPage, 1);
  assert.equal(portion(undoToday(ahead, D), D)!.day, D);
  assert.equal(undoToday(ahead, addDays(D, 1)), ahead); // yesterday stays
});

test('reading ahead beyond the last day does not break the plan', () => {
  const k = { ...startKhatma(1, 2, D), nextPage: 303, done: { day: addDays(D, 1), fromPage: 1 } };
  const p = portion(k, addDays(D, 1))!;
  assert.deepEqual([p.from, p.to], [303, 604]);
});

test('a new length counts from the next portion', () => {
  const k = reschedule({ ...startKhatma(1, 30, D), nextPage: 305 }, 10, D);
  assert.deepEqual(portion(k, D), { from: 305, to: 334, day: D });
  assert.equal(k.endDay, addDays(D, 9));
  const done = reschedule(finishPortion(startKhatma(1, 30, D), D), 10, D);
  assert.equal(done.endDay, addDays(D, 10));
});

test('pages a day become a number of days', () => {
  assert.equal(daysFor(604, 20), 31);
  assert.equal(daysFor(604, 604), 1);
});

test('reading goes on at the page last opened, unless it is outside the portion', () => {
  const k = startKhatma(1, 30, D);
  assert.equal(resumePage(k, D), 1);
  assert.equal(resumePage({ ...k, openPage: 9 }, D), 9);
  assert.equal(resumePage({ ...k, openPage: 90 }, D), 1);
});
