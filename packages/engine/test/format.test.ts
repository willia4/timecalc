import { describe, expect, test } from 'vitest';
import { formatCanonical, formatDisplay } from '../src/format';
import { tokenize, parseValue } from '../src/parse';
import { at, expectValue, iv, rel } from './helpers';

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
