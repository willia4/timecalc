import { Temporal } from 'temporal-polyfill';
import { err, ok, type Result } from './result';

export type PlainDate = Temporal.PlainDate;

export interface Context {
  readonly today: PlainDate;
  readonly timeOfDay: number;
}

const MIN_YEAR = 1;
const MAX_YEAR = 9999;
const SECONDS_PER_DAY = 86400;

function inRange(d: PlainDate): boolean {
  return d.year >= MIN_YEAR && d.year <= MAX_YEAR;
}

export function makeContext(year: number, month: number, day: number, timeOfDay: number): Result<Context> {
  if (!Number.isInteger(timeOfDay) || timeOfDay < 0 || timeOfDay >= SECONDS_PER_DAY) {
    return err('out-of-range', 'time of day must be an integer in [0, 86399]');
  }
  if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) {
    return err('out-of-range', 'year must be in 0001-9999');
  }
  try {
    const today = Temporal.PlainDate.from({ year, month, day }, { overflow: 'reject' });
    return ok(Object.freeze({ today, timeOfDay }));
  } catch {
    return err('out-of-range', 'invalid calendar date');
  }
}

export function parseIsoDate(text: string): Result<PlainDate> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return err('parse-error', `expected YYYY-MM-DD, got "${text}"`);
  }
  try {
    const d = Temporal.PlainDate.from(text, { overflow: 'reject' });
    if (!inRange(d)) return err('out-of-range', 'year must be in 0001-9999');
    return ok(d);
  } catch {
    return err('parse-error', `invalid calendar date "${text}"`);
  }
}

export function formatIsoDate(d: PlainDate): string {
  const pad = (n: number, w: number) => String(n).padStart(w, '0');
  return `${pad(d.year, 4)}-${pad(d.month, 2)}-${pad(d.day, 2)}`;
}

export function addDays(d: PlainDate, n: number): Result<PlainDate> {
  if (!Number.isSafeInteger(n) || Math.abs(n) > 4_000_000) {
    return err('out-of-range', 'day offset out of range');
  }
  const r = d.add({ days: n });
  if (!inRange(r)) return err('out-of-range', 'date outside 0001-9999');
  return ok(r);
}

export function daysBetween(from: PlainDate, to: PlainDate): number {
  return from.until(to, { largestUnit: 'days' }).days;
}

export function datesEqual(a: PlainDate, b: PlainDate): boolean {
  return a.equals(b);
}
