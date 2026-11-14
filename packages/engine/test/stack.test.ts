import { describe, expect, test } from 'vitest';
import { clear, drop, dup, empty, fromArray, push, rollDown, rollUp, size, swap, toArray } from '../src/stack';
import { iv, unwrap } from './helpers';

const x = iv(1), y = iv(2), z = iv(3);

describe('stack', () => {
  test('push shares structure', () => {
    const a = push(empty, x);
    const b = push(a, y);
    expect(b!.rest).toBe(a);
    expect(Object.isFrozen(b)).toBe(true);
  });
  test('size/toArray/fromArray', () => {
    const s = fromArray([x, y, z]);
    expect(size(s)).toBe(3);
    expect(toArray(s)).toEqual([x, y, z]);
    expect(toArray(s)[0]).toBe(x);
    expect(size(empty)).toBe(0);
  });
  test('dup/drop/swap', () => {
    expect(toArray(unwrap(dup(fromArray([x, y]))))).toEqual([x, x, y]);
    expect(toArray(unwrap(drop(fromArray([x, y]))))).toEqual([y]);
    expect(toArray(unwrap(swap(fromArray([x, y, z]))))).toEqual([y, x, z]);
  });
  test('clear always succeeds', () => {
    expect(unwrap(clear(fromArray([x])))).toBe(empty);
    expect(unwrap(clear(empty))).toBe(empty);
  });
  test('rollDown/rollUp wrap', () => {
    const s = fromArray([x, y, z]);
    expect(toArray(unwrap(rollDown(s)))).toEqual([y, z, x]);
    expect(toArray(unwrap(rollUp(s)))).toEqual([z, x, y]);
  });
  test('rolls on 0 or 1 items return the stack unchanged', () => {
    const one = fromArray([x]);
    expect(unwrap(rollDown(one))).toBe(one);
    expect(unwrap(rollUp(empty))).toBe(empty);
  });
  test('underflow', () => {
    expect(swap(fromArray([x]))).toMatchObject({ ok: false, error: { code: 'stack-underflow' } });
    expect(dup(empty)).toMatchObject({ ok: false, error: { code: 'stack-underflow' } });
    expect(drop(empty)).toMatchObject({ ok: false, error: { code: 'stack-underflow' } });
  });
});
