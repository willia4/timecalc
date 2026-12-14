import { describe, expect, test } from 'vitest';
import { dropKey } from '../src/calc/contextKeys';
import { press, view } from '../src/calc/layer';

describe('dropKey', () => {
  test('with an entry it is CE and clears the entry', () => {
    const k = dropKey(true, true);
    expect(view(false, k)).toMatchObject({ primary: 'CE', aria: 'CE clear entry', disabled: false });
    expect(press(false, k).dispatch).toEqual({ type: 'clearEntry' });
    expect(view(false, dropKey(true, false))).toMatchObject({ primary: 'CE', disabled: false });
  });

  test('with no entry and a stack it is drop', () => {
    const k = dropKey(false, true);
    expect(view(false, k)).toMatchObject({ primary: 'drop', aria: 'drop', disabled: false });
    expect(press(false, k).dispatch).toEqual({ type: 'op', op: 'drop' });
  });

  test('with no entry and an empty stack it is disabled', () => {
    const k = dropKey(false, false);
    expect(view(false, k)).toMatchObject({ primary: 'drop', disabled: true });
    expect(press(false, k)).toEqual({ dispatch: null, layerOn: false });
  });

  test('it soft-disables (stays a live button) in every state', () => {
    for (const [e, s] of [[true, true], [false, true], [false, false]] as const) {
      expect(dropKey(e, s).softDisable).toBe(true);
    }
  });

  test('it is blank and disabled on the 2nd layer', () => {
    expect(view(true, dropKey(true, true))).toMatchObject({ primary: null, second: null, disabled: true });
    expect(view(true, dropKey(false, true))).toMatchObject({ primary: null, second: null, disabled: true });
  });
});
