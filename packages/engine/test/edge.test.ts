import { describe, expect, test } from 'vitest';
import { add, subtract } from '../src/arithmetic';
import { addDays, parseIsoDate } from '../src/calendar';
import { formatDisplay } from '../src/format';
import { applyOp } from '../src/ops';
import { parseValue } from '../src/parse';
import { fromArray } from '../src/stack';
import { absolute, interval, relative } from '../src/values';
import { at, ctx, iv, rel, unwrap } from './helpers';

const code = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? 'ok' : r.error!.code);

describe('error branches', () => {
  test('shift rejects an unsafe interval', () => {
    expect(code(add(rel(0, 1), iv(Number.MAX_SAFE_INTEGER)))).toBe('out-of-range');
  });
  test('subtract propagates out-of-range dates from relative offsets', () => {
    expect(code(subtract(at('2026-11-14', 0), rel(4_000_001, 0), ctx))).toBe('out-of-range');
    expect(code(subtract(rel(4_000_001, 0), at('2026-11-14', 0), ctx))).toBe('out-of-range');
  });
  test('addDays rejects huge offsets and dates beyond 9999', () => {
    const d = unwrap(parseIsoDate('2026-11-14'));
    expect(code(addDays(d, 5_000_000))).toBe('out-of-range');
    expect(code(addDays(d, 3_000_000))).toBe('out-of-range');
  });
  test('constructors reject unsafe numbers', () => {
    expect(code(interval(1.5))).toBe('out-of-range');
    expect(code(relative(0.5, 0))).toBe('out-of-range');
    expect(code(relative(Number.MAX_SAFE_INTEGER, 86400))).toBe('out-of-range');
    expect(code(absolute(ctx.today, 0.5))).toBe('out-of-range');
    expect(code(absolute(ctx.today, 3_000_000 * 86400))).toBe('out-of-range');
  });
  test('ops propagate failures from unary and binary arithmetic', () => {
    expect(code(applyOp(fromArray([rel(4_000_001, 0)]), 'toabs', ctx))).toBe('out-of-range');
    expect(code(applyOp(fromArray([iv(1)]), 'toabs', ctx))).toBe('type-mismatch');
    expect(code(applyOp(fromArray([rel(0, 1), rel(0, 1)]), '+', ctx))).toBe('type-mismatch');
  });
  test('parser rejects out-of-range pieces', () => {
    for (const t of ['1:99:00:00', '25:00', 'today 25:00', '2026-11-14 25:00', '2023-02-29', '2023-02-29 10:00', '9999-12-31 99999h'])
      expect(code(parseValue(t)), t).toBe('parse-error');
  });
  test('formatDisplay 12h on an absolute', () => {
    expect(formatDisplay(at('2026-11-14', 13 * 3600), { clock: '12h' })).toContain('1:00');
  });
});
