import { describe, expect, test } from 'vitest';
import { parseValue, tokenize } from '../src/parse';
import { at, expectValue, iv, rel } from './helpers';

const D1234 = 86400 + 2 * 3600 + 3 * 60 + 4;

describe('parseValue', () => {
  test.each([
    ['1d2h3m4s', iv(D1234)], ['01:02:03:04', iv(D1234)], ['1d:02:03:04', iv(D1234)],
    ['-45m', iv(-2700)], ['90s', iv(90)],
    ['01:02', rel(0, 3720)], ['01:02am', rel(0, 3720)], ['0102', rel(0, 3720)],
    ['13:02', rel(0, 46920)], ['01:02pm', rel(0, 46920)], ['1302', rel(0, 46920)],
    ['12:30am', rel(0, 1800)], ['12:30pm', rel(0, 45000)], ['01:02:03pm', rel(0, 46923)],
    ['today+3 09:00', rel(3, 32400)], ['today-10', rel(-10, 0)], ['tomorrow', rel(1, 0)],
    ['2026-11-14 14:30', at('2026-11-14', 52200)], ['2026-11-14t14:30', at('2026-11-14', 52200)],
  ])('parses %s', (text, expected) => expectValue(parseValue(text), expected));

  test.each(['930', '130205', '90', '2460', '13:02pm', '0:30am', '24:00', '1:60', '01:02:03:60',
             '2023-02-29', 'tomorrow+2', 'todayt09:00', '1h2d', 'xyz', '', '-'])
    ('rejects %s', (text) => expect(parseValue(text)).toMatchObject({ ok: false, error: { code: 'parse-error' } }));
});

describe('tokenize', () => {
  test('joins day+time and time+ampm, ignores case and spacing', () => {
    expect(tokenize('  TODAY   9:05PM  2h  - ')).toEqual(['today 9:05pm', '2h', '-']);
    expect(tokenize('01:02 am tomorrow 0930 +')).toEqual(['01:02am', 'tomorrow 0930', '+']);
  });
});
