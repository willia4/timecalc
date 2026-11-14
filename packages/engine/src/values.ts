import type { PlainDate } from './calendar';
import { err, ok, type Result } from './result';

export const SECONDS_PER_DAY = 86400;

export interface Interval {
  readonly kind: 'interval';
  readonly seconds: number;
}
export interface Relative {
  readonly kind: 'relative';
  readonly dayOffset: number;
  readonly timeOfDay: number;
}
export interface Absolute {
  readonly kind: 'absolute';
  readonly date: PlainDate;
  readonly timeOfDay: number;
}
export type Timestamp = Relative | Absolute;
export type Value = Interval | Timestamp;

export function divmodDay(seconds: number): { days: number; timeOfDay: number } {
  const days = Math.floor(seconds / SECONDS_PER_DAY);
  return { days, timeOfDay: seconds - days * SECONDS_PER_DAY };
}

export function interval(seconds: number): Result<Interval> {
  if (!Number.isSafeInteger(seconds)) {
    return err('out-of-range', 'interval must be a safe integer number of seconds');
  }
  return ok(Object.freeze({ kind: 'interval', seconds }));
}

export function relative(dayOffset: number, timeOfDay: number): Result<Relative> {
  if (!Number.isSafeInteger(dayOffset) || !Number.isSafeInteger(timeOfDay)) {
    return err('out-of-range', 'relative timestamp fields must be safe integers');
  }
  const carry = divmodDay(timeOfDay);
  const days = dayOffset + carry.days;
  if (!Number.isSafeInteger(days)) {
    return err('out-of-range', 'day offset out of range');
  }
  return ok(Object.freeze({ kind: 'relative', dayOffset: days, timeOfDay: carry.timeOfDay }));
}

// Task 1: timeOfDay must already be in [0, 86399]; date carry arrives in Task 2.
export function absolute(date: PlainDate, timeOfDay: number): Result<Absolute> {
  if (!Number.isSafeInteger(timeOfDay) || timeOfDay < 0 || timeOfDay >= SECONDS_PER_DAY) {
    return err('out-of-range', 'timeOfDay must be an integer in [0, 86399]');
  }
  return ok(Object.freeze({ kind: 'absolute', date, timeOfDay }));
}
