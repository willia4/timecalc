import { useState } from 'preact/hooks';
import type { ClockStyle } from '@timecalc/engine';
import type { Action } from './state';
import { press, view } from './layer';
import type { KeyView, LayeredKey } from './layer';
import { clockDisabled, padKeys, topKeys } from './keys';
import type { KeyState } from './keys';

interface Props extends KeyState {
  clock: ClockStyle;
  onAction: (a: Action) => void;
  onToggleClock: () => void;
}

/**
 * A key's class and accessible name and state. Disabled keys are never given the `disabled`
 * attribute: iOS Safari double-tap-zooms the page on those. They stay live buttons, marked
 * aria-disabled and greyed out by the `is-disabled` class, and their click handlers do
 * nothing (press() dispatches nothing for them). See AGENTS.md.
 */
const looks = (v: KeyView) => ({
  class: `key ${v.cls}${v.disabled ? ' is-disabled' : ''}`,
  'aria-label': v.aria,
  'aria-disabled': v.disabled ? ('true' as const) : undefined,
});

export function Keypad({ clock, hasEntry, depth, onAction, onToggleClock }: Props) {
  const [layerOn, setLayerOn] = useState(false);
  const state: KeyState = { hasEntry, depth };

  const onPress = (k: LayeredKey) => {
    const r = press(layerOn, k);
    if (r.dispatch !== null) onAction(r.dispatch);
    setLayerOn(r.layerOn);
  };

  const render = (k: LayeredKey, i: number) => {
    const v = view(layerOn, k);
    return (
      <button
        type="button"
        key={i}
        {...looks(v)}
        onClick={() => onPress(k)}
      >
        {v.primary !== null && <span class="primary">{v.primary}</span>}
        {v.second !== null && <span class="second">{v.second}</span>}
      </button>
    );
  };

  // The clock key toggles a display setting rather than dispatching an Action, so it
  // takes its looks from view() but handles its own click.
  const clockView = view(layerOn, {
    label: clock,
    aria: `${clock} clock style, switch`,
    cls: 'fn clock',
    disabled: clockDisabled(state),
  });

  return (
    <div class="keypad">
      <div class="grid">
        <button
          type="button"
          class={`key fn second-key${layerOn ? ' on' : ''}`}
          aria-label="2nd"
          aria-pressed={layerOn}
          onClick={() => setLayerOn(!layerOn)}
        >
          2nd
        </button>
        {topKeys(state).map(render)}
        <button
          type="button"
          {...looks(clockView)}
          onClick={() => {
            if (!clockView.disabled) onToggleClock();
          }}
        >
          {clockView.primary}
        </button>
      </div>
      <div class="grid pad">{padKeys.map(render)}</div>
    </div>
  );
}
