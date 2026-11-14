import { expect, test } from 'vitest';
import { ok } from '../src/result';
import { divmodDay, interval, relative } from '../src/values';

test('interval keeps seconds, allows negative', () => {
  expect(interval(-90)).toEqual(ok({ kind: 'interval', seconds: -90 }));
});
test('interval rejects non-integer and unsafe', () => {
  expect(interval(1.5).ok).toBe(false);
  expect(interval(Number.MAX_SAFE_INTEGER + 2)).toMatchObject({ ok: false, error: { code: 'out-of-range' } });
});
test('relative normalizes overflow and negative carry', () => {
  expect(relative(0, 86400 + 3600)).toEqual(ok({ kind: 'relative', dayOffset: 1, timeOfDay: 3600 }));
  expect(relative(0, -1800)).toEqual(ok({ kind: 'relative', dayOffset: -1, timeOfDay: 84600 }));
});
test('divmodDay floors', () => {
  expect(divmodDay(-1)).toEqual({ days: -1, timeOfDay: 86399 });
  expect(divmodDay(86400)).toEqual({ days: 1, timeOfDay: 0 });
});
test('values are frozen', () => {
  const r = interval(5);
  if (!r.ok) throw new Error('expected ok');
  expect(Object.isFrozen(r.value)).toBe(true);
});

test('interval normalizes negative zero', () => {
  const r = interval(-0);
  expect(r.ok && Object.is(r.value.seconds, 0)).toBe(true);
});

test('relative normalizes negative zero', () => {
  const r = relative(-0, -0);
  expect(r.ok && Object.is(r.value.dayOffset, 0) && Object.is(r.value.timeOfDay, 0)).toBe(true);
});
