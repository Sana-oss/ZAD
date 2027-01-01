import assert from 'node:assert/strict';
import test from 'node:test';
import { finishPortion, startKhatma } from '../src/services/khatma';
import { buildWidgetData, WIDGET_DAYS } from '../src/services/widget';

process.env.TZ = 'Africa/Tripoli';
const location = { latitude: 32.8872, longitude: 13.1913, cityName: 'طرابلس', timezone: 'Africa/Tripoli' };
const now = new Date('2027-02-08T12:00:00+02:00');
const k = startKhatma(1, 30, '2027-02-08');

test('widget: the five prayers of each day, in order of time', () => {
  const data = buildWidgetData({ location, isAr: true }, now);
  assert.equal(data.days.length, WIDGET_DAYS);
  assert.deepEqual(data.names, ['الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء']);
  const all = data.days.flat();
  assert.equal(all.length, WIDGET_DAYS * 5);
  assert.ok(all.every((p, i) => i === 0 || p.at > all[i - 1].at));
  const dhuhr = data.days[0][1];
  assert.equal(dhuhr.suffix, 'م');
  const clock = new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Tripoli', hour: 'numeric', minute: '2-digit' });
  assert.equal(clock.format(dhuhr.at), `${dhuhr.time} PM`);
  assert.deepEqual(data.khatma, []);
});

test('widget: a missed portion is spread anew each day at 3 a.m.', () => {
  const { khatma } = buildWidgetData({ location, isAr: true, khatma: k }, now);
  assert.deepEqual(khatma[0], { from: 0, text: 'ورد اليوم: من صفحة 1 إلى 21' });
  const spread = khatma.find((l) => l.text.endsWith('إلى 22'))!;
  const at = new Date(spread.from);
  assert.deepEqual([at.getHours(), at.getMinutes()], [3, 0]);
});

test('widget: a finished portion, then that of the next day', () => {
  const { khatma } = buildWidgetData({ location, isAr: false, khatma: finishPortion(k, '2027-02-08') }, now);
  assert.equal(khatma[0].text, "Today's portion is done");
  assert.deepEqual(khatma[1], { from: new Date('2027-02-09T03:00:00+02:00').getTime(), text: "Today's portion: pages 22 to 42" });
});
