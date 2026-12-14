import { describe, expect, test } from 'vitest';
import { empty, size } from '@timecalc/engine';
import { HISTORY_LIMIT, initialState, reduce } from '../src/calc/state';
import type { Action, CalcState } from '../src/calc/state';
import { ctx, stackOf, top } from './helpers';

const run = (s: CalcState, ...actions: Action[]): CalcState =>
  actions.reduce((acc, a) => reduce(acc, a, ctx), s);
const type = (text: string): Action => ({ type: 'insert', text });

describe('reducer', () => {
  test('op with pending entry pushes then applies, one undo step', () => {
    let s = run(initialState(stackOf('1h')), type('30m'), { type: 'op', op: '+' });
    expect(top(s)).toBe('1h30m');
    expect(s.entry).toBe('');
    s = run(s, { type: 'undo' });
    expect(top(s)).toBe('1h');
    expect(size(s.stack)).toBe(1);
  });

  test('enter pushes entry; on empty entry dups', () => {
    let s = run(initialState(stackOf('1h')), { type: 'enter' });
    expect(size(s.stack)).toBe(2);
    s = run(s, type('5m'), { type: 'enter' });
    expect(size(s.stack)).toBe(3);
    expect(top(s)).toBe('5m');
  });

  test('chs toggles entry sign, else negates X', () => {
    let s = run(initialState(), type('45m'), { type: 'chs' });
    expect(s.entry).toBe('-45m');
    s = run(s, { type: 'chs' });
    expect(s.entry).toBe('45m');
    s = run(initialState(stackOf('1h')), { type: 'chs' });
    expect(top(s)).toBe('-1h');
  });

  test('dateSep inserts a dash; backspace removes last char; empty backspace is a no-op', () => {
    let s = run(initialState(), type('2026'), { type: 'dateSep' });
    expect(s.entry).toBe('2026-');
    s = run(s, { type: 'backspace' });
    expect(s.entry).toBe('2026');
    const e = initialState();
    expect(reduce(e, { type: 'backspace' }, ctx)).toBe(e);
  });

  test.each([
    ['2026-11', '2026-11-'],
    ['2026-1', '2026-01-'],
    ['2026-11-03', '2026-11-03 '],
    ['2026-11-3', '2026-11-03 '],
    ['12', '12-'],
  ])('dateSep after %j gives %j', (entry, expected) => {
    expect(run(initialState(), type(entry), { type: 'dateSep' }).entry).toBe(expected);
  });

  test('a date-time typed with the date key enters as one value', () => {
    const s = run(
      initialState(),
      type('2026'), { type: 'dateSep' }, type('11'), { type: 'dateSep' },
      type('3'), { type: 'dateSep' }, type('12:12:12'), { type: 'enter' },
    );
    expect(s.error).toBeNull();
    expect(top(s)).toBe('2026-11-03 12:12:12');
  });

  test('typing a date and entering it', () => {
    const s = run(
      initialState(),
      type('2026'), { type: 'dateSep' }, type('11'), { type: 'dateSep' }, type('14'),
      { type: 'enter' },
    );
    expect(top(s)).toBe('2026-11-14 00:00');
  });

  test('failed op keeps stack and entry, sets error', () => {
    const s0 = run(initialState(stackOf('today')), type('today'));
    const s = run(s0, { type: 'op', op: '+' });
    expect(s.error).toEqual(expect.any(String));
    expect(s.stack).toBe(s0.stack);
    expect(s.entry).toBe('today');
    expect(s.history).toBe(s0.history);
  });

  test('unparsable and multi-token entries error on enter, keeping entry and stack', () => {
    const s0 = run(initialState(stackOf('1h')), type('zzz'));
    const s = run(s0, { type: 'enter' });
    expect(s.error).not.toBeNull();
    expect(s.entry).toBe('zzz');
    expect(s.stack).toBe(s0.stack);
    const m = run(initialState(), type('1h 2h'), { type: 'enter' });
    expect(m.error).toBe('entry must be a single value');
  });

  test('whitespace-only entry counts as empty', () => {
    const s = run(initialState(stackOf('1h')), type('  '), { type: 'enter' });
    expect(size(s.stack)).toBe(2);
  });

  test('successful action clears error', () => {
    let s = run(initialState(), { type: 'op', op: '+' });
    expect(s.error).not.toBeNull();
    s = run(s, type('1'));
    expect(s.error).toBeNull();
  });

  test('undo with empty history is a no-op; undo keeps entry and clears error', () => {
    const e = initialState();
    expect(reduce(e, { type: 'undo' }, ctx)).toBe(e);
    let s = run(initialState(stackOf('1h')), { type: 'enter' });
    s = run(s, { type: 'op', op: 'clear' }, type('3'));
    s = run(s, { type: 'op', op: '+' }); // 3 alone: stack underflow sets error
    s = run(s, { type: 'undo' });
    expect(s.entry).toBe('3');
    expect(s.error).toBeNull();
    expect(size(s.stack)).toBe(2);
  });

  test('redo after undo restores the undone stack', () => {
    const one = stackOf('1h');
    let s = run(initialState(one), type('2h'), { type: 'enter' });
    const two = s.stack;
    s = run(s, { type: 'undo' });
    expect(s.stack).toBe(one);
    expect(s.future).toEqual([two]);
    s = run(s, { type: 'redo' });
    expect(s.stack).toBe(two);
    expect(s.future).toEqual([]);
    expect(s.history).toEqual([one]);
  });

  test('several undos can be redone in order', () => {
    let s = run(initialState(), type('1h'), { type: 'enter' }, type('2h'), { type: 'enter' }, type('3h'), { type: 'enter' });
    const three = s.stack;
    s = run(s, { type: 'undo' }, { type: 'undo' }, { type: 'undo' });
    expect(s.stack).toBe(empty);
    s = run(s, { type: 'redo' }, { type: 'redo' }, { type: 'redo' });
    expect(s.stack).toBe(three);
  });

  test('a new stack change clears the redo trail', () => {
    let s = run(initialState(), type('1h'), { type: 'enter' }, type('2h'), { type: 'enter' }, { type: 'undo' });
    expect(s.future.length).toBe(1);
    s = run(s, type('5h'), { type: 'enter' });
    expect(s.future).toEqual([]);
  });

  test('redo with nothing to redo is a no-op; redo keeps entry and clears error', () => {
    const e = initialState();
    expect(reduce(e, { type: 'redo' }, ctx)).toBe(e);
    let s = run(initialState(), type('1h'), { type: 'enter' }, { type: 'undo' }, type('3'));
    s = { ...s, error: 'boom' };
    s = run(s, { type: 'redo' });
    expect(s.entry).toBe('3');
    expect(s.error).toBeNull();
    expect(size(s.stack)).toBe(1);
  });

  test('history capped at 100', () => {
    let s = initialState(stackOf('1h'));
    for (let i = 0; i < 101; i++) s = run(s, { type: 'enter' });
    expect(s.history.length).toBe(HISTORY_LIMIT);
    expect(s.history[0]).not.toBe(empty);
  });

  test('clearEntry clears entry and its error, leaving the stack', () => {
    let s = run(initialState(stackOf('1h')), type('12'));
    s = { ...s, error: 'boom' };
    s = run(s, { type: 'clearEntry' });
    expect(s.entry).toBe('');
    expect(s.error).toBeNull();
    expect(size(s.stack)).toBe(1);
    expect(s.history.length).toBe(0);
  });

  test('clearEntry with no entry is a no-op', () => {
    const s = { ...initialState(stackOf('1h')), error: 'boom' };
    expect(reduce(s, { type: 'clearEntry' }, ctx)).toBe(s);
  });

  test('allClear clears the stack, and undo restores it', () => {
    const before = stackOf('1h', '2h');
    let s = run(initialState(before), { type: 'allClear' });
    expect(s.stack).toBe(empty);
    expect(s.error).toBeNull();
    s = run(s, { type: 'undo' });
    expect(s.stack).toBe(before);
  });

  test('allClear with an entry clears the entry and the stack', () => {
    const s = run(initialState(stackOf('1h')), type('12'), { type: 'allClear' });
    expect(s.entry).toBe('');
    expect(s.stack).toBe(empty);
  });

  test('allClear on an empty stack adds no undo step', () => {
    const e = initialState();
    expect(reduce(e, { type: 'allClear' }, ctx)).toBe(e);
    const cleared = run(e, type('12'), { type: 'op', op: '+' }, { type: 'allClear' });
    expect(cleared.entry).toBe('');
    expect(cleared.error).toBeNull();
    expect(cleared.history.length).toBe(0);
  });

  test('split am/pm entry parses like the joined form', () => {
    const split = run(initialState(), type('3:30'), type(' am'), { type: 'enter' });
    const joined = run(initialState(), type('3:30am'), { type: 'enter' });
    expect(split.error).toBeNull();
    expect(top(split)).toBe(top(joined));
  });
});

describe('total view', () => {
  const withInterval = () => initialState(stackOf('1d2h30m', '5h'));

  test('showTotal sets the unit X is shown in, without changing the stack or history', () => {
    const s0 = withInterval();
    const s = run(s0, { type: 'showTotal', unit: 'h' });
    expect(s.total).toBe('h');
    expect(s.stack).toBe(s0.stack);
    expect(s.history).toBe(s0.history);
  });

  test('another unit replaces it', () => {
    expect(run(withInterval(), { type: 'showTotal', unit: 'h' }, { type: 'showTotal', unit: 'm' }).total).toBe('m');
  });

  test.each<[string, Action[]]>([
    ['an op', [{ type: 'op', op: 'swap' }]],
    ['enter', [{ type: 'enter' }]],
    ['undo', [{ type: 'undo' }]],
    ['AC', [{ type: 'allClear' }]],
  ])('any stack change clears it: %s', (_name, actions) => {
    let s = run(withInterval(), type('1h'), { type: 'enter' }, { type: 'showTotal', unit: 'h' });
    s = run(s, ...actions);
    expect(s.total).toBeNull();
  });

  test('redo clears it', () => {
    let s = run(withInterval(), type('1h'), { type: 'enter' }, { type: 'undo' }, { type: 'showTotal', unit: 'h' });
    s = run(s, { type: 'redo' });
    expect(s.total).toBeNull();
  });

  test('typing and a failed op leave it alone', () => {
    let s = run(initialState(stackOf('1h')), { type: 'showTotal', unit: 'h' });
    expect(run(s, type('2')).total).toBe('h');
    s = run(s, { type: 'op', op: '+' }); // one item: fails
    expect(s.error).not.toBeNull();
    expect(s.total).toBe('h');
  });

  test('it does nothing unless X is an interval and there is no entry', () => {
    const tsX = initialState(stackOf('today 12:00'));
    expect(reduce(tsX, { type: 'showTotal', unit: 'h' }, ctx)).toBe(tsX);
    const empty0 = initialState();
    expect(reduce(empty0, { type: 'showTotal', unit: 'h' }, ctx)).toBe(empty0);
    const typing = run(withInterval(), type('3'));
    expect(reduce(typing, { type: 'showTotal', unit: 'h' }, ctx)).toBe(typing);
  });
});

describe('hideTotal', () => {
  test('turns the total view off without touching the stack or history', () => {
    const s0 = run(initialState(stackOf('1d2h30m')), { type: 'showTotal', unit: 'h' });
    const s = run(s0, { type: 'hideTotal' });
    expect(s.total).toBeNull();
    expect(s.stack).toBe(s0.stack);
    expect(s.history).toBe(s0.history);
    expect(s.future).toBe(s0.future);
  });

  test('is a no-op with no total view', () => {
    const s0 = initialState(stackOf('1h'));
    expect(reduce(s0, { type: 'hideTotal' }, ctx)).toBe(s0);
  });
});
