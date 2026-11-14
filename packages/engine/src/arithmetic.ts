import { addDays, daysBetween, type Context } from './calendar';
import { err, ok, type Result } from './result';
import {
  absolute,
  divmodDay,
  interval,
  relative,
  SECONDS_PER_DAY,
  type Absolute,
  type Interval,
  type Relative,
  type Timestamp,
  type Value,
} from './values';

function mismatch(op: string, y?: Value, x?: Value): Result<never> {
  const types = [y, x].filter((v): v is Value => v !== undefined).map((v) => v.kind).join(' ');
  return err('type-mismatch', `cannot apply ${op} to ${types}`);
}

function shift(t: Timestamp, seconds: number): Result<Timestamp> {
  if (!Number.isSafeInteger(t.timeOfDay + seconds)) {
    return err('out-of-range', 'interval out of range');
  }
  const { days, timeOfDay } = divmodDay(t.timeOfDay + seconds);
  if (t.kind === 'relative') return relative(t.dayOffset + days, timeOfDay);
  const date = addDays(t.date, days);
  if (!date.ok) return date;
  return absolute(date.value, timeOfDay);
}

function toAbs(r: Relative, ctx: Context): Result<Absolute> {
  const date = addDays(ctx.today, r.dayOffset);
  if (!date.ok) return date;
  return absolute(date.value, r.timeOfDay);
}

export function add(y: Value, x: Value): Result<Value> {
  if (y.kind === 'interval' && x.kind === 'interval') return interval(y.seconds + x.seconds);
  if (y.kind !== 'interval' && x.kind === 'interval') return shift(y, x.seconds);
  if (y.kind === 'interval' && x.kind !== 'interval') return shift(x, y.seconds);
  return mismatch('+', y, x);
}

export function subtract(y: Value, x: Value, ctx: Context): Result<Value> {
  if (y.kind === 'interval' && x.kind === 'interval') return interval(y.seconds - x.seconds);
  if (y.kind !== 'interval' && x.kind === 'interval') return shift(y, -x.seconds);
  if (y.kind === 'interval' && x.kind !== 'interval') return shift(x, -y.seconds); // swapped: T − I
  const a = y as Timestamp;
  const b = x as Timestamp;
  let deltaDays: number;
  if (a.kind === 'relative' && b.kind === 'relative') {
    deltaDays = a.dayOffset - b.dayOffset;
  } else {
    const ya = a.kind === 'relative' ? toAbs(a, ctx) : ok(a);
    if (!ya.ok) return ya;
    const xb = b.kind === 'relative' ? toAbs(b, ctx) : ok(b);
    if (!xb.ok) return xb;
    deltaDays = daysBetween(xb.value.date, ya.value.date);
  }
  return interval(deltaDays * SECONDS_PER_DAY + (a.timeOfDay - b.timeOfDay));
}

export function neg(x: Value): Result<Interval> {
  if (x.kind !== 'interval') return mismatch('neg', x);
  return interval(-x.seconds);
}

export function abs(x: Value): Result<Interval> {
  if (x.kind !== 'interval') return mismatch('abs', x);
  return interval(Math.abs(x.seconds));
}

export function toAbsolute(x: Value, ctx: Context): Result<Absolute> {
  if (x.kind === 'interval') return mismatch('→abs', x);
  if (x.kind === 'absolute') return ok(x);
  return toAbs(x, ctx);
}

export function toRelative(x: Value, ctx: Context): Result<Relative> {
  if (x.kind === 'interval') return mismatch('→rel', x);
  if (x.kind === 'relative') return ok(x);
  return relative(daysBetween(ctx.today, x.date), x.timeOfDay);
}

export function now(ctx: Context): Relative {
  return Object.freeze({ kind: 'relative', dayOffset: 0, timeOfDay: ctx.timeOfDay + 0 }); // + 0 normalizes -0
}
