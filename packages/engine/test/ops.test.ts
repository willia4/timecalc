import { describe, expect, test } from 'vitest';
import { applyOp, isOpName, OP_NAMES } from '../src/ops';
import { empty, fromArray, toArray } from '../src/stack';
import { at, ctx, expectValue, iv, rel, unwrap } from './helpers';
import { ok } from '../src/result';

const top = (s: Parameters<typeof toArray>[0]) => toArray(s)[0]!;

describe('ops', () => {
  test('isOpName', () => {
    expect(OP_NAMES).toHaveLength(13);
    expect(isOpName('rolldown')).toBe(true);
    expect(isOpName('foo')).toBe(false);
  });
  test('applyOp - is Y - X', () => {
    const r = unwrap(applyOp(fromArray([iv(60), iv(3600)]), '-', ctx));
    expect(toArray(r)).toEqual([iv(3540)]);
  });
  test('+ pops two and pushes sum, keeping the rest', () => {
    const r = toArray(unwrap(applyOp(fromArray([iv(1), iv(2), iv(9)]), '+', ctx)));
    expect(r).toEqual([iv(3), iv(9)]);
  });
  test('unary ops', () => {
    expect(toArray(unwrap(applyOp(fromArray([iv(5)]), 'neg', ctx)))).toEqual([iv(-5)]);
    expect(toArray(unwrap(applyOp(fromArray([iv(-5)]), 'abs', ctx)))).toEqual([iv(5)]);
    const abs = applyOp(fromArray([rel(0, 100)]), 'toabs', ctx);
    expectValue(ok(top(unwrap(abs))), at('2026-11-14', 100));
    expect(toArray(unwrap(applyOp(fromArray([at('2026-11-14', 100)]), 'torel', ctx)))).toEqual([rel(0, 100)]);
  });
  test('stack ops dispatch', () => {
    expect(toArray(unwrap(applyOp(fromArray([iv(1), iv(2)]), 'swap', ctx)))).toEqual([iv(2), iv(1)]);
    expect(unwrap(applyOp(fromArray([iv(1)]), 'clear', ctx))).toBe(empty);
  });
  test('underflow for ops with too few items', () => {
    for (const op of ['+', '-'] as const)
      expect(applyOp(fromArray([iv(1)]), op, ctx)).toMatchObject({ ok: false, error: { code: 'stack-underflow' } });
    for (const op of ['neg', 'abs', 'toabs', 'torel'] as const)
      expect(applyOp(empty, op, ctx)).toMatchObject({ ok: false, error: { code: 'stack-underflow' } });
  });
  test('failed op leaves stack untouched', () => {
    const original = [iv(7200), at('9999-12-31', 82800)];
    const s = fromArray(original);
    const r = applyOp(s, '+', ctx);
    expect(r).toMatchObject({ ok: false, error: { code: 'out-of-range' } });
    expect(toArray(s)).toEqual(original);
  });
  test('now pushes ctx time as today', () => {
    const r = toArray(unwrap(applyOp(fromArray([iv(1)]), 'now', ctx)));
    expect(r).toEqual([rel(0, 45000), iv(1)]);
  });
  test('rollup, rolldown, dup, drop dispatch', () => {
    const s = fromArray([iv(1), iv(2), iv(3)]);
    expect(toArray(unwrap(applyOp(s, 'rollup', ctx)))).toEqual([iv(3), iv(1), iv(2)]);
    expect(toArray(unwrap(applyOp(s, 'rolldown', ctx)))).toEqual([iv(2), iv(3), iv(1)]);
    expect(toArray(unwrap(applyOp(s, 'dup', ctx)))).toEqual([iv(1), iv(1), iv(2), iv(3)]);
    expect(toArray(unwrap(applyOp(s, 'drop', ctx)))).toEqual([iv(2), iv(3)]);
  });
  test('now works on an empty stack', () => {
    expect(toArray(unwrap(applyOp(empty, 'now', ctx)))).toEqual([rel(0, 45000)]);
  });
});
