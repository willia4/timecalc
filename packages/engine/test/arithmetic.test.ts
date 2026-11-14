import { describe, expect, test } from 'vitest';
import { abs, add, neg, now, subtract, toAbsolute, toRelative } from '../src/arithmetic';
import { ok } from '../src/result';
import { at, ctx, expectValue, iv, rel } from './helpers';

describe('arithmetic', () => {
  test('I I +', () => expectValue(add(iv(3600), iv(1800)), iv(5400)));
  test('I I −', () => expectValue(subtract(iv(1800), iv(3600), ctx), iv(-1800)));
  test('R I +', () => expectValue(add(rel(0, 3600), iv(7200)), rel(0, 10800)));
  test('I R + (commutes)', () => expectValue(add(iv(7200), rel(0, 3600)), rel(0, 10800)));
  test('A I +', () => expectValue(add(at('2026-11-14', 3600), iv(3600)), at('2026-11-14', 7200)));
  test('I A +', () => expectValue(add(iv(3600), at('2026-11-14', 3600)), at('2026-11-14', 7200)));
  test('R I −', () => expectValue(subtract(rel(0, 7200), iv(3600), ctx), rel(0, 3600)));
  test('A I −', () => expectValue(subtract(at('2026-11-14', 7200), iv(3600), ctx), at('2026-11-14', 3600)));
  test('negative carry across midnight', () => {
    expect(subtract(rel(0, 1800), iv(3600), ctx)).toEqual(ok(rel(-1, 84600)));
  });
  test('interval minus timestamp is swapped', () => {
    expect(subtract(iv(3600), rel(0, 7200), ctx)).toEqual(ok(rel(0, 3600)));
  });
  test('I A − is swapped', () => expectValue(subtract(iv(3600), at('2026-11-14', 7200), ctx), at('2026-11-14', 3600)));
  test('relative difference', () => {
    expect(subtract(rel(1, 3600), rel(0, 7200), ctx)).toEqual(ok(iv(82800)));
  });
  test('absolute difference may be negative', () => {
    expectValue(subtract(at('2026-11-13', 0), at('2026-11-14', 0), ctx), iv(-86400));
  });
  test('mixed difference uses ctx.today', () => {
    expect(subtract(at('2026-11-15', 0), rel(0, 0), ctx)).toEqual(ok(iv(86400)));
  });
  test('R A − mixed', () => {
    expectValue(subtract(rel(0, 0), at('2026-11-15', 0), ctx), iv(-86400));
  });
  test('absolute carries through leap day', () => {
    expectValue(add(at('2024-02-28', 82800), iv(7200)), at('2024-02-29', 3600));
  });
  test('year 9999 overflow', () => {
    expect(add(at('9999-12-31', 82800), iv(7200))).toMatchObject({ ok: false, error: { code: 'out-of-range' } });
  });
  test('T T + is type-mismatch', () => {
    for (const r of [add(rel(0, 0), at('2026-11-14', 0)), add(rel(0, 0), rel(0, 0)), add(at('2026-11-14', 0), at('2026-11-14', 0))]) {
      expect(r).toMatchObject({ ok: false, error: { code: 'type-mismatch' } });
    }
  });
  test('neg', () => expect(neg(iv(5))).toEqual(ok(iv(-5))));
  test('neg of zero is +0', () => expect(neg(iv(0))).toEqual(ok(iv(0))));
  test('abs', () => expect(abs(iv(-5))).toEqual(ok(iv(5))));
  test('neg/abs reject timestamps', () => {
    for (const r of [neg(rel(0, 0)), abs(rel(0, 0)), neg(at('2026-11-14', 0)), abs(at('2026-11-14', 0))]) {
      expect(r).toMatchObject({ ok: false, error: { code: 'type-mismatch' } });
    }
  });
  test('toAbsolute R uses today', () => {
    const r = toAbsolute(rel(1, 3600), ctx);
    expect(r.ok && r.value).toBeTruthy();
    expectValue(r, at('2026-11-15', 3600));
  });
  test('toAbsolute A unchanged', () => expectValue(toAbsolute(at('2026-01-01', 5), ctx), at('2026-01-01', 5)));
  test('toRelative A', () => expect(toRelative(at('2026-11-15', 60), ctx)).toEqual(ok(rel(1, 60))));
  test('toRelative past date gives negative offset', () => {
    expect(toRelative(at('2026-11-04', 0), ctx)).toEqual(ok(rel(-10, 0)));
  });
  test('toRelative R unchanged', () => expect(toRelative(rel(2, 5), ctx)).toEqual(ok(rel(2, 5))));
  test('toAbsolute/toRelative reject intervals', () => {
    expect(toAbsolute(iv(1), ctx)).toMatchObject({ ok: false, error: { code: 'type-mismatch' } });
    expect(toRelative(iv(1), ctx)).toMatchObject({ ok: false, error: { code: 'type-mismatch' } });
  });
  test('now', () => expect(now(ctx)).toEqual(rel(0, 45000)));
});

describe('now normalization', () => {
  test('now of a ctx with timeOfDay -0 yields +0', () => {
    const r = now({ ...ctx, timeOfDay: -0 });
    expect(Object.is(r.timeOfDay, 0)).toBe(true);
  });
});
