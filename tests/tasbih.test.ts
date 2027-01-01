import assert from 'node:assert/strict';
import { test } from 'node:test';
import { add, addOwn, countOf, endsRound, parseTarget, readTasbih, removeOwn, reset, roundOf, totalToday, type Tasbih } from '../src/services/tasbih';

const IDS = ['ts1', 'ts2'];
const DAY = '2027-01-02';
const fresh = () => readTasbih(null, IDS);
const times = (t: Tasbih, n: number, day = DAY) => {
  for (let i = 0; i < n; i++) t = add(t, 1, day);
  return t;
};

test('a round shows full at its end and begins again with the next count', () => {
  let t = times(fresh(), 33);
  assert.deepEqual(roundOf(t, countOf(t)), { inRound: 33, rounds: 1 });
  assert.ok(endsRound(t, countOf(t)));
  t = add(t, 1, DAY);
  assert.deepEqual(roundOf(t, countOf(t)), { inRound: 1, rounds: 1 });
  assert.ok(!endsRound(t, countOf(t)));
});

test('another target keeps the count, and no target has no rounds', () => {
  const t = times(fresh(), 40);
  assert.deepEqual(roundOf({ ...t, target: 100 }, 40), { inRound: 40, rounds: 0 });
  assert.deepEqual(roundOf({ ...t, target: 0 }, 40), { inRound: 40, rounds: 0 });
  assert.ok(!endsRound({ ...t, target: 0 }, 40));
});

test('each dhikr has its own count', () => {
  let t = times(fresh(), 5);
  t = times({ ...t, chosen: 'ts2' }, 2);
  assert.equal(countOf(t), 2);
  assert.equal(countOf({ ...t, chosen: 'ts1' }), 5);
});

test('taking back stops at zero; a reset keeps the total of the day', () => {
  assert.equal(countOf(add(fresh(), -1, DAY)), 0);
  let t = add(times(fresh(), 3), -1, DAY);
  assert.equal(totalToday(t, DAY), 2);
  t = reset(t);
  assert.equal(countOf(t), 0);
  assert.equal(totalToday(t, DAY), 2);
});

test('a new day begins a new total and keeps the count', () => {
  const t = times(fresh(), 10);
  assert.equal(totalToday(t, '2027-01-03'), 0);
  assert.equal(totalToday(add(t, -1, '2027-01-03'), '2027-01-03'), 0);
  const next = add(t, 1, '2027-01-03');
  assert.equal(totalToday(next, '2027-01-03'), 1);
  assert.equal(countOf(next), 11);
});

test('a dhikr of the user is added once, and removing it leaves nothing behind', () => {
  let t = addOwn(fresh(), '  ذكر  ', 'own-1');
  assert.deepEqual(t.own, [{ id: 'own-1', text: 'ذكر' }]);
  assert.equal(t.chosen, 'own-1');
  assert.equal(addOwn(t, 'ذكر', 'own-2').own.length, 1);
  assert.equal(addOwn(t, '   ', 'own-3'), t);
  t = removeOwn(times(t, 4), 'own-1', 'ts1');
  assert.deepEqual([t.chosen, t.own, t.counts, t.totals], ['ts1', [], {}, {}]);
});

test('the saved counter comes back, and damaged data does not break it', () => {
  const t = times(addOwn(fresh(), 'ذكر', 'own-1'), 7);
  assert.deepEqual(readTasbih(JSON.stringify(t), IDS), t);
  for (const bad of ['', '{', '5', '[]', '{"counts":{"ts1":"x"},"own":[null],"target":-4,"chosen":"gone"}']) {
    assert.deepEqual(readTasbih(bad, IDS), fresh());
  }
});

test('a target can be typed in Arabic digits', () => {
  assert.equal(parseTarget(' ١٠٠ '), 100);
  assert.equal(parseTarget('۷'), 7);
  for (const bad of ['', '0', '-3', '3.5', '10000', 'abc']) assert.equal(parseTarget(bad), null);
});
