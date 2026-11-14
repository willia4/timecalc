import { describe, expect, test } from 'vitest';
import { evaluate } from '../src/evaluate';
import { formatCanonical } from '../src/format';
import { fromArray, toArray } from '../src/stack';
import { ctx, iv } from './helpers';

describe('evaluate', () => {
  test('evaluates RPN line', () => {
    const r = evaluate('today 23:00 2h +', ctx);
    expect(r.ok && toArray(r.stack).map(formatCanonical)).toEqual(['tomorrow 01:00']);
  });
  test('error names the token', () => {
    expect(evaluate('1h 2h & +', ctx)).toMatchObject({
      ok: false,
      error: { code: 'parse-error', tokenIndex: 2, token: '&' },
    });
  });
  test('op failure carries token and index', () => {
    expect(evaluate('1h +', ctx)).toMatchObject({
      ok: false,
      error: { code: 'stack-underflow', tokenIndex: 1, token: '+' },
    });
  });
  test('empty line returns the start stack', () => {
    const start = fromArray([iv(5)]);
    const r = evaluate('  ', ctx, start);
    expect(r.ok && r.stack).toBe(start);
  });
  test('continues from a start stack and is case-insensitive', () => {
    const r = evaluate('1H SWAP', ctx, fromArray([iv(5)]));
    expect(r.ok && toArray(r.stack)).toEqual([iv(5), iv(3600)]);
  });
});
