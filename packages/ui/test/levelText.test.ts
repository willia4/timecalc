import { describe, expect, test } from 'vitest';
import { makeContext, parseValue, tokenize } from '@timecalc/engine';
import type { Context, Value } from '@timecalc/engine';
import { levelText } from '../src/calc/levelText';

const unwrapCtx = (r: ReturnType<typeof makeContext>): Context => {
  if (!r.ok) throw new Error(r.error.message);
  return r.value;
};
// 2026-12-15 is a Tuesday, so today+2 is a Thursday.
const ctx = unwrapCtx(makeContext(2026, 12, 15, 0));
const v = (text: string): Value => {
  const r = parseValue(tokenize(text)[0]!);
  if (!r.ok) throw new Error(r.error.message);
  return r.value;
};

describe('levelText', () => {
  test('an absolute timestamp gets its weekday in brackets', () => {
    expect(levelText(v('2026-12-17 13:02:02'), '24h', ctx)).toBe('[Thu] 2026-12-17 13:02:02');
  });

  test('a relative timestamp gets the weekday it falls on today', () => {
    expect(levelText(v('today+2 03:00'), '24h', ctx)).toBe('[Thu] today+2 03:00');
  });

  test('the clock style still applies', () => {
    expect(levelText(v('2026-12-17 13:02:02'), '12h', ctx)).toBe('[Thu] 2026-12-17 1:02:02 pm');
  });

  test('an interval has no weekday', () => {
    expect(levelText(v('1d2h'), '24h', ctx)).toBe('1d 02:00');
  });
});
