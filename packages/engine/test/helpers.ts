import type { Result } from '../src/result';

export function unwrap<T>(r: Result<T>): T {
  if (!r.ok) throw new Error(`unwrap on error: ${r.error.code}: ${r.error.message}`);
  return r.value;
}

import { expect } from 'vitest';
import { formatIsoDate, makeContext, parseIsoDate } from '../src/calendar';
import { absolute, interval, relative, type Absolute, type Interval, type Relative, type Value } from '../src/values';

export const iv = (seconds: number): Interval => unwrap(interval(seconds));
export const rel = (dayOffset: number, timeOfDay: number): Relative => unwrap(relative(dayOffset, timeOfDay));
export const at = (isoDate: string, timeOfDay: number): Absolute =>
  unwrap(absolute(unwrap(parseIsoDate(isoDate)), timeOfDay));
export const ctx = unwrap(makeContext(2026, 11, 14, 45000));

function plain(v: Value): unknown {
  return v.kind === 'absolute'
    ? { kind: 'absolute', date: formatIsoDate(v.date), timeOfDay: v.timeOfDay }
    : v;
}

/** Asserts r is ok and its value equals expected (Absolute compared by ISO date + timeOfDay). */
export function expectValue(r: Result<Value>, expected: Value): void {
  expect(r.ok).toBe(true);
  if (r.ok) expect(plain(r.value)).toEqual(plain(expected));
}
