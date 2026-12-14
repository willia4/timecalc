import { describe, expect, test } from 'vitest';
import { formatCanonical, formatDisplay, formatTotal, weekday } from '../src/format';
import { makeContext } from '../src/calendar';
import { tokenize, parseValue } from '../src/parse';
import { at, ctx, expectValue, iv, rel, unwrap } from './helpers';

describe('formatters', () => {
  test.each([
    [iv(86400 + 7200 + 184), '1d2h3m4s'], [iv(-2700), '-45m'], [iv(0), '0s'],
    [rel(0, 52200), 'today 14:30'], [rel(-10, 5), 'today-10 00:00:05'], [rel(1, 0), 'tomorrow 00:00'],
    [rel(-1, 0), 'yesterday 00:00'], [rel(3, 0), 'today+3 00:00'],
    [at('2026-11-14', 52200), '2026-11-14 14:30'],
  ])('canonical %#', (v, s) => expect(formatCanonical(v)).toBe(s));
  test.each([
    [iv(90000), '1d 01:00'], [iv(-9000), '-02:30'], [iv(45), '00:00:45'], [iv(0), '00:00'],
    [iv(-90000), '-1d 01:00'], [iv(12 * 86400), '12d 00:00'],
  ])('display interval %#', (v, s) => expect(formatDisplay(v)).toBe(s));
  test('12h display', () => {
    expect(formatDisplay(rel(0, 1800), { clock: '12h' })).toBe('today 12:30 am');
    expect(formatDisplay(rel(0, 43200), { clock: '12h' })).toBe('today 12:00 pm');
    expect(formatDisplay(at('2026-11-14', 46920), { clock: '12h' })).toBe('2026-11-14 1:02 pm');
    expect(formatDisplay(rel(0, 46923), { clock: '12h' })).toBe('today 1:02:03 pm');
    expect(formatDisplay(iv(46920), { clock: '12h' })).toBe('13:02');
  });
  test('canonical round-trips through tokenize + parse', () => {
    for (const v of [rel(-10, 5), rel(3, 32400), at('0001-01-01', 0), iv(-1)])
      expectValue(parseValue(tokenize(formatCanonical(v))[0]!), v);
  });
});

describe('weekday', () => {
  // The test context's today is 2026-11-14, a Saturday.
  test.each([
    [at('2026-12-17', 47000), 'Thu'],
    [at('2026-11-14', 0), 'Sat'],
    [at('2024-02-29', 0), 'Thu'],
    [at('0001-01-01', 0), 'Mon'],
    [rel(0, 0), 'Sat'],
    [rel(1, 0), 'Sun'],
    [rel(-1, 86399), 'Fri'],
    [rel(2, 10800), 'Mon'],
    [rel(-6, 0), 'Sun'],
  ])('case %#', (v, day) => expect(weekday(v, ctx)).toBe(day));

  test('a relative timestamp follows the context, not the day it was entered', () => {
    expect(weekday(rel(0, 0), unwrap(makeContext(2026, 12, 14, 0)))).toBe('Mon');
  });

  test('an interval has no weekday', () => {
    expect(weekday(iv(86400), ctx)).toBeNull();
  });

  test('a relative timestamp outside the calendar has no weekday', () => {
    expect(weekday(rel(4_000_000, 0), ctx)).toBeNull();
  });
});

describe('formatTotal', () => {
  test.each([
    [iv(86400 + 9000), 'h', '26.5h'],
    [iv(86400 + 9000), 'm', '1590m'],
    [iv(86400 + 9000), 's', '95400s'],
    [iv(86400 + 9000), 'd', '≈1.1d'],
    [iv(4800), 'h', '≈1.33h'],
    [iv(36), 'h', '0.01h'],
    [iv(-5400), 'h', '-1.5h'],
    [iv(-4800), 'h', '≈-1.33h'],
    [iv(0), 'h', '0h'],
    [iv(17), 'h', '≈0h'],
    [iv(86400 * 3), 'd', '3d'],
  ] as const)('case %#', (v, unit, text) => expect(formatTotal(v, unit)).toBe(text));
});
