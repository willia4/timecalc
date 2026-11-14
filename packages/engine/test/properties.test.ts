import fc from 'fast-check';
import { describe, test } from 'vitest';
import { abs, add, neg, subtract, toAbsolute, toRelative } from '../src/arithmetic';
import { formatCanonical } from '../src/format';
import { parseValue, tokenize } from '../src/parse';
import { deserializeStack, serializeStack } from '../src/serialize';
import { toArray } from '../src/stack';
import { ctx, expectValue, unwrap } from './helpers';
import { intervalArb, relativeArb, stackArb, timestampArb, valueArb } from './arbitraries';

describe('properties', () => {
  test('(t + i) - i = t', () => {
    fc.assert(fc.property(timestampArb, intervalArb, (t, i) => {
      expectValue(subtract(unwrap(add(t, i)), i, ctx), t);
    }));
  });
  test('(t + i) - t = i', () => {
    fc.assert(fc.property(timestampArb, intervalArb, (t, i) => {
      expectValue(subtract(unwrap(add(t, i)), t, ctx), i);
    }));
  });
  test('neg(neg(i)) = i', () => {
    fc.assert(fc.property(intervalArb, (i) => {
      expectValue(neg(unwrap(neg(i))), i);
    }));
  });
  test('abs(i).seconds >= 0', () => {
    fc.assert(fc.property(intervalArb, (i) => unwrap(abs(i)).seconds >= 0));
  });
  test('parse(format(v)) = v', () => {
    fc.assert(fc.property(valueArb, (v) => {
      expectValue(parseValue(tokenize(formatCanonical(v))[0]!), v);
    }));
  });
  test('deserialize(serialize(s)) = s', () => {
    fc.assert(fc.property(stackArb, (s) => {
      const back = toArray(unwrap(deserializeStack(serializeStack(s))));
      const orig = toArray(s);
      if (back.length !== orig.length) throw new Error('length differs');
      back.forEach((v, i) => expectValue({ ok: true, value: v }, orig[i]!));
    }));
  });
  test('toRelative(toAbsolute(r)) = r', () => {
    fc.assert(fc.property(relativeArb, (r) => {
      expectValue(toRelative(unwrap(toAbsolute(r, ctx)), ctx), r);
    }));
  });
  test('timeOfDay always in [0, 86399]', () => {
    fc.assert(fc.property(timestampArb, intervalArb, (t, i) => {
      const r = unwrap(add(t, i));
      return r.kind !== 'interval' && r.timeOfDay >= 0 && r.timeOfDay <= 86399;
    }));
  });
});
