import { describe, expect, test } from 'vitest';
import { addDays, daysBetween, datesEqual, formatIsoDate, makeContext, parseIsoDate } from '../src/calendar';
import { absolute } from '../src/values';
import { unwrap } from './helpers';

describe('calendar', () => {
  test('addDays crosses leap day', () => {
    expect(formatIsoDate(unwrap(addDays(unwrap(parseIsoDate('2024-02-28')), 1)))).toBe('2024-02-29');
    expect(formatIsoDate(unwrap(addDays(unwrap(parseIsoDate('2023-02-28')), 1)))).toBe('2023-03-01');
  });
  test('range limits', () => {
    expect(addDays(unwrap(parseIsoDate('9999-12-31')), 1)).toMatchObject({ ok: false, error: { code: 'out-of-range' } });
    expect(addDays(unwrap(parseIsoDate('0001-01-01')), -1).ok).toBe(false);
  });
  test('parseIsoDate rejects invalid dates', () => {
    expect(parseIsoDate('2023-02-29').ok).toBe(false);
    expect(parseIsoDate('2023-2-1').ok).toBe(false);
  });
  test('daysBetween signed', () => {
    expect(daysBetween(unwrap(parseIsoDate('2026-11-14')), unwrap(parseIsoDate('2026-11-04')))).toBe(-10);
  });
  test('datesEqual', () => {
    expect(datesEqual(unwrap(parseIsoDate('2026-11-14')), unwrap(parseIsoDate('2026-11-14')))).toBe(true);
    expect(datesEqual(unwrap(parseIsoDate('2026-11-14')), unwrap(parseIsoDate('2026-11-15')))).toBe(false);
  });
  test('formatIsoDate zero-pads', () => {
    expect(formatIsoDate(unwrap(parseIsoDate('0001-02-03')))).toBe('0001-02-03');
  });
  test('absolute() carries timeOfDay into the date', () => {
    const a = unwrap(absolute(unwrap(parseIsoDate('2024-02-28')), 86400 + 3600));
    expect(formatIsoDate(a.date)).toBe('2024-02-29');
    expect(a.timeOfDay).toBe(3600);
  });
  test('absolute() carries negative timeOfDay backwards', () => {
    const a = unwrap(absolute(unwrap(parseIsoDate('2024-03-01')), -1));
    expect(formatIsoDate(a.date)).toBe('2024-02-29');
    expect(a.timeOfDay).toBe(86399);
  });
  test('absolute() carry out of range errors', () => {
    expect(absolute(unwrap(parseIsoDate('9999-12-31')), 86400)).toMatchObject({ ok: false, error: { code: 'out-of-range' } });
  });
  test('makeContext validates', () => {
    const c = unwrap(makeContext(2026, 11, 14, 3600));
    expect(formatIsoDate(c.today)).toBe('2026-11-14');
    expect(c.timeOfDay).toBe(3600);
    expect(makeContext(2023, 2, 29, 0).ok).toBe(false);
    expect(makeContext(2026, 11, 14, 86400)).toMatchObject({ ok: false, error: { code: 'out-of-range' } });
    expect(makeContext(2026, 11, 14, -1).ok).toBe(false);
    expect(makeContext(2026, 11, 14, 1.5).ok).toBe(false);
    expect(makeContext(10000, 1, 1, 0)).toMatchObject({ ok: false, error: { code: 'out-of-range' } });
    expect(makeContext(0, 1, 1, 0)).toMatchObject({ ok: false, error: { code: 'out-of-range' } });
  });
});
