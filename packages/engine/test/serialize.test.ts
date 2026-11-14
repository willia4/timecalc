import { describe, expect, test } from 'vitest';
import { formatIsoDate } from '../src/calendar';
import { deserializeStack, serializeStack } from '../src/serialize';
import { fromArray, toArray } from '../src/stack';
import { at, iv, rel, unwrap } from './helpers';

describe('serialize', () => {
  test('serialize keeps relative as relative', () => {
    const s = fromArray([rel(1, 32400)]);
    expect(serializeStack(s)).toContain('"k":"r"');
    expect(toArray(unwrap(deserializeStack(serializeStack(s))))).toEqual(toArray(s));
  });
  test('documented wire format, top first', () => {
    const s = fromArray([iv(5400), rel(1, 32400), at('2026-11-14', 0)]);
    expect(serializeStack(s)).toBe(
      '{"v":1,"stack":[{"k":"i","s":5400},{"k":"r","d":1,"t":32400},{"k":"a","date":"2026-11-14","t":0}]}',
    );
    const back = toArray(unwrap(deserializeStack(serializeStack(s))));
    expect(back).toHaveLength(3);
    const a = back[2]!;
    expect(a.kind === 'absolute' && formatIsoDate(a.date)).toBe('2026-11-14');
  });
  test.each([
    '',
    'null',
    '[]',
    '{"v":2,"stack":[]}',
    '{"v":1}',
    '{"v":1,"stack":{}}',
    '{"v":1,"stack":[null]}',
    '{"v":1,"stack":[{"k":"x"}]}',
    '{"v":1,"stack":[{"k":"i","s":"5"}]}',
    '{"v":1,"stack":[{"k":"i","s":1.5}]}',
    '{"v":1,"stack":[{"k":"r","d":0,"t":99999}]}',
    '{"v":1,"stack":[{"k":"r","d":"0","t":1}]}',
    '{"v":1,"stack":[{"k":"r","d":0,"t":-1}]}',
    '{"v":1,"stack":[{"k":"a","date":"2023-02-29","t":0}]}',
    '{"v":1,"stack":[{"k":"a","date":5,"t":0}]}',
    '{"v":1,"stack":[{"k":"a","date":"2023-02-28","t":86400}]}',
    '{"v":1,"stack":[{"k":"a","date":"2023-02-28","t":"0"}]}',
    'not json',
  ])('deserialize rejects %s', (j) => {
    expect(deserializeStack(j)).toMatchObject({ ok: false, error: { code: 'invalid-data' } });
  });
});
