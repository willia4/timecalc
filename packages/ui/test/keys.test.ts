import { describe, expect, test } from 'vitest';
import { clockDisabled, clockSecond, dropKey, padKeys, topKeys } from '../src/calc/keys';
import type { KeyState } from '../src/calc/keys';
import { press, view } from '../src/calc/layer';
import type { Face, LayeredKey } from '../src/calc/layer';

const s = (
  hasEntry: boolean,
  depth: number,
  canUndo = true,
  canRedo = true,
  xIsInterval = false,
  showingTotal = false,
): KeyState => ({
  hasEntry,
  depth,
  canUndo,
  canRedo,
  xIsInterval,
  showingTotal,
});

function key(state: KeyState, aria: string): LayeredKey {
  const k = [...topKeys(state), ...padKeys].find((k) => k.aria === aria);
  if (k === undefined) throw new Error(`no key ${aria}`);
  return k;
}
const enabled = (f: Face | undefined): boolean => f !== undefined && f.disabled !== true;

/** Every combination of entry/no entry and stack depth 0..2. */
const states = [false, true].flatMap((e) => [0, 1, 2].map((d) => s(e, d)));
const name = (st: KeyState) => `${st.hasEntry ? 'entry' : 'no entry'}, depth ${st.depth}`;

describe('dropKey', () => {
  test('with an entry it is CE and clears the entry', () => {
    const k = dropKey(s(true, 1));
    expect(view(false, k)).toMatchObject({ primary: 'CE', aria: 'CE clear entry', disabled: false });
    expect(press(false, k).dispatch).toEqual({ type: 'clearEntry' });
    expect(view(false, dropKey(s(true, 0)))).toMatchObject({ primary: 'CE', disabled: false });
  });

  test('with no entry and a stack it is drop', () => {
    const k = dropKey(s(false, 1));
    expect(view(false, k)).toMatchObject({ primary: 'drop', aria: 'drop', disabled: false });
    expect(press(false, k).dispatch).toEqual({ type: 'op', op: 'drop' });
  });

  test('with no entry and an empty stack it is disabled', () => {
    const k = dropKey(s(false, 0));
    expect(view(false, k)).toMatchObject({ primary: 'drop', disabled: true });
    expect(press(false, k)).toEqual({ dispatch: null, layerOn: false });
  });

  test('it is blank and disabled on the 2nd layer', () => {
    expect(view(true, dropKey(s(true, 1)))).toMatchObject({ primary: null, second: null, disabled: true });
    expect(view(true, dropKey(s(false, 1)))).toMatchObject({ primary: null, second: null, disabled: true });
  });
});

describe('enable rules', () => {
  test.each(states)('R↑, R↓ and swap need 2 stack items (%#)', (st) => {
    for (const aria of ['R↑ roll up', 'R↓ roll down', 'swap']) {
      expect(enabled(key(st, aria)), `${aria}, ${name(st)}`).toBe(st.depth >= 2);
    }
  });

  test.each(states)('⌫ needs an entry (%#)', (st) => {
    expect(enabled(key(st, '⌫ backspace')), name(st)).toBe(st.hasEntry);
  });

  test.each(states)('CHS needs a stack item or an entry (%#)', (st) => {
    expect(enabled(key(st, 'CHS change sign')), name(st)).toBe(st.depth >= 1 || st.hasEntry);
  });

  test.each([
    [false, false],
    [false, true],
    [true, false],
    [true, true],
  ])('ABS needs an interval X and no entry: entry %j, interval X %j', (hasEntry, xIsInterval) => {
    const st = s(hasEntry, 1, true, true, xIsInterval);
    expect(enabled(key(st, 'CHS change sign').second)).toBe(xIsInterval && !hasEntry);
  });

  test.each(states)('→abs, →rel and 12h/24h need a stack item and no entry (%#)', (st) => {
    const want = st.depth >= 1 && !st.hasEntry;
    const k = key(st, '→abs to absolute');
    expect(enabled(k), `→abs, ${name(st)}`).toBe(want);
    expect(enabled(k.second), `→rel, ${name(st)}`).toBe(want);
    expect(!clockDisabled(st), `12h/24h, ${name(st)}`).toBe(want);
  });

  test.each([
    [true, true],
    [true, false],
    [false, true],
    [false, false],
  ])('undo needs history and redo (its 2nd action) needs an undone step: undo %j, redo %j', (canUndo, canRedo) => {
    const k = key(s(false, 1, canUndo, canRedo), 'undo');
    expect(enabled(k)).toBe(canUndo);
    expect(k.second?.label).toBe('redo');
    expect(k.second?.action).toEqual({ type: 'redo' });
    expect(enabled(k.second)).toBe(canRedo);
  });

  test.each([
    [false, false],
    [false, true],
    [true, false],
    [true, true],
  ])('d, h, m and s stay enabled; their →tot 2nd actions need an interval X and no entry: entry %j, interval X %j', (hasEntry, xIsInterval) => {
    for (const [unit, aria] of [['d', 'days'], ['h', 'hours'], ['m', 'minutes'], ['s', 'seconds']] as const) {
      const k = key(s(hasEntry, 1, true, true, xIsInterval), unit);
      expect(enabled(k), unit).toBe(true);
      expect(k.second?.label).toBe(`→tot ${unit}`);
      expect(k.second?.aria).toBe(`→tot ${unit} total ${aria}`);
      expect(k.second?.action).toEqual({ type: 'showTotal', unit });
      expect(enabled(k.second), `→tot ${unit}`).toBe(xIsInterval && !hasEntry);
    }
  });

  test.each(states)('every other key and 2nd action is always enabled (%#)', (st) => {
    const ruled = ['R↑ roll up', 'R↓ roll down', 'swap', '⌫ backspace', 'CHS change sign', '→abs to absolute', 'drop', 'CE clear entry', 'undo', 'd', 'h', 'm', 's'];
    for (const k of [...topKeys(st), ...padKeys].filter((k) => !ruled.includes(k.aria))) {
      expect(enabled(k), `${k.aria}, ${name(st)}`).toBe(true);
      if (k.second !== undefined) expect(enabled(k.second), `${k.second.aria}, ${name(st)}`).toBe(true);
    }
  });
});

describe('clockSecond', () => {
  test('→int turns the total view off', () => {
    const f = clockSecond(s(false, 1, true, true, true, true));
    expect(f).toMatchObject({ label: '→int', aria: '→int show as interval', action: { type: 'hideTotal' } });
    expect(enabled(f)).toBe(true);
  });

  test('it is disabled unless a total is showing', () => {
    expect(enabled(clockSecond(s(false, 1, true, true, true, false)))).toBe(false);
  });
});

describe('about', () => {
  test('is the quiet 2nd action of enter: hidden on the default layer, always live', () => {
    const enter = padKeys.find((k) => k.aria === 'enter');
    expect(enter?.second).toEqual({ label: 'about', aria: 'about and help', action: { type: 'showAbout' }, quiet: true });
    expect(view(false, enter!)).toMatchObject({ primary: 'enter', second: null });
    expect(view(true, enter!)).toMatchObject({ second: 'about', disabled: false });
  });
});
