import { describe, expect, test } from 'vitest';
import { press, view } from '../src/calc/layer';
import type { LayeredKey } from '../src/calc/layer';

const tmrw: LayeredKey = {
  label: 'tmrw',
  aria: 'tmrw tomorrow',
  cls: '',
  action: { type: 'insert', text: 'tomorrow ' },
  second: { label: 'yest', aria: 'yest yesterday', action: { type: 'insert', text: 'yesterday ' } },
};
const seven: LayeredKey = { label: '7', aria: '7', cls: '', action: { type: 'insert', text: '7' } };

const tmrwNoYest: LayeredKey = { ...tmrw, second: { ...tmrw.second!, disabled: true } };

const tmrwQuietYest: LayeredKey = { ...tmrw, second: { ...tmrw.second!, quiet: true } };

describe('quiet 2nd-layer action', () => {
  test('its label is hidden on the default layer', () => {
    expect(view(false, tmrwQuietYest)).toMatchObject({ primary: 'tmrw', second: null });
  });

  test('it shows and works as usual with the layer on', () => {
    expect(view(true, tmrwQuietYest)).toMatchObject({ primary: null, second: 'yest', disabled: false });
    expect(press(true, tmrwQuietYest)).toEqual({ dispatch: tmrw.second!.action, layerOn: false });
  });
});

describe('disabled 2nd-layer action', () => {
  test('pressing it with the layer on does nothing and keeps the layer on', () => {
    expect(press(true, tmrwNoYest)).toEqual({ dispatch: null, layerOn: true });
  });

  test('with the layer on it shows its label greyed out, without the 2nd-colour fill', () => {
    expect(view(true, tmrwNoYest)).toEqual({
      primary: null,
      second: 'yest',
      aria: 'yest yesterday',
      disabled: true,
      cls: '',
    });
  });

  test('it does not affect the default layer', () => {
    expect(press(false, tmrwNoYest).dispatch).toEqual(tmrw.action);
    expect(view(false, tmrwNoYest).disabled).toBe(false);
  });
});

describe('press', () => {
  test('press with the layer off dispatches the default action', () => {
    expect(press(false, tmrw)).toEqual({ dispatch: tmrw.action, layerOn: false });
  });

  test('press with the layer on dispatches the second action and turns the layer off', () => {
    expect(press(true, tmrw)).toEqual({ dispatch: tmrw.second!.action, layerOn: false });
  });

  test('press on a key without a second action does nothing', () => {
    expect(press(true, seven)).toEqual({ dispatch: null, layerOn: true });
  });
});

describe('view', () => {
  test('view with the layer off shows both labels', () => {
    expect(view(false, tmrw)).toEqual({
      primary: 'tmrw',
      second: 'yest',
      aria: 'tmrw tomorrow',
      disabled: false,
      cls: '',
    });
    expect(view(false, seven)).toEqual({
      primary: '7',
      second: null,
      aria: '7',
      disabled: false,
      cls: '',
    });
  });

  test('view with the layer on shows only the second label', () => {
    expect(view(true, tmrw)).toEqual({
      primary: null,
      second: 'yest',
      aria: 'yest yesterday',
      disabled: false,
      cls: ' second-active',
    });
  });

  test('view with the layer on blanks and disables keys without a second action', () => {
    expect(view(true, seven)).toEqual({
      primary: null,
      second: null,
      aria: '7',
      disabled: true,
      cls: '',
    });
  });
});
