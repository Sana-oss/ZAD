import assert from 'node:assert/strict';
import { test } from 'node:test';
import { adhkarDay, currentStreak, extendStreak } from '../src/services/adhkarDay';

test('the adhkar day turns at 3 a.m. local time', () => {
  assert.equal(adhkarDay(new Date(2027, 0, 1, 23, 30)), '2027-01-01');
  assert.equal(adhkarDay(new Date(2027, 0, 1, 2, 59)), '2026-12-31');
  assert.equal(adhkarDay(new Date(2027, 0, 1, 3, 0)), '2027-01-01');
});

test('the streak grows day by day and restarts after a gap', () => {
  const streak = { count: 4, lastCompletedDate: '2026-12-31' };
  assert.deepEqual(extendStreak(streak, '2027-01-01'), { count: 5, lastCompletedDate: '2027-01-01' });
  assert.deepEqual(extendStreak(streak, '2027-01-02'), { count: 1, lastCompletedDate: '2027-01-02' });
  assert.equal(extendStreak(streak, '2026-12-31'), streak);
  assert.equal(extendStreak({ count: 0, lastCompletedDate: '' }, '2027-01-01').count, 1);
});

test('a missed day shows as a lost streak', () => {
  const streak = { count: 4, lastCompletedDate: '2026-12-31' };
  assert.equal(currentStreak(streak, '2027-01-01'), 4);
  assert.equal(currentStreak(streak, '2027-01-02'), 0);
  assert.equal(currentStreak({ count: 0, lastCompletedDate: '' }, '2027-01-01'), 0);
});
