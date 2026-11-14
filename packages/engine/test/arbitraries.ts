import fc from 'fast-check';
import { parseIsoDate } from '../src/calendar';
import { fromArray, type Stack } from '../src/stack';
import { absolute, interval, relative, type Absolute, type Interval, type Relative, type Value } from '../src/values';
import { unwrap } from './helpers';

const TEN_YEARS = 10 * 366 * 86400;

export const intervalArb: fc.Arbitrary<Interval> = fc
  .integer({ min: -TEN_YEARS, max: TEN_YEARS })
  .map((s) => unwrap(interval(s)));

export const relativeArb: fc.Arbitrary<Relative> = fc
  .record({ d: fc.integer({ min: -3650, max: 3650 }), t: fc.integer({ min: 0, max: 86399 }) })
  .map(({ d, t }) => unwrap(relative(d, t)));

export const absoluteArb: fc.Arbitrary<Absolute> = fc
  .record({
    y: fc.integer({ min: 1900, max: 2100 }),
    m: fc.integer({ min: 1, max: 12 }),
    d: fc.integer({ min: 1, max: 28 }),
    t: fc.integer({ min: 0, max: 86399 }),
  })
  .map(({ y, m, d, t }) =>
    unwrap(absolute(unwrap(parseIsoDate(`${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`)), t)),
  );

export const timestampArb: fc.Arbitrary<Relative | Absolute> = fc.oneof(relativeArb, absoluteArb);
export const valueArb: fc.Arbitrary<Value> = fc.oneof(intervalArb, relativeArb, absoluteArb);
export const stackArb: fc.Arbitrary<Stack> = fc.array(valueArb, { maxLength: 8 }).map(fromArray);

