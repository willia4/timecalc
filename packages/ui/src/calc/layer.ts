import type { Action } from './state';

/** One layer of a key: what it shows, what it is called, what it does. */
export interface Face {
  label: string;
  aria: string;
  action: Action;
}

/** A keypad key: its default layer, plus an optional 2nd-layer face. */
export interface LayeredKey extends Face {
  cls: string;
  second?: Face;
  /** Disabled on the default layer (shows its label but does nothing). */
  disabled?: boolean;
  /**
   * When disabled, render as a styled, aria-disabled button rather than with the `disabled`
   * attribute. iOS Safari double-tap-zooms the page on real disabled buttons.
   */
  softDisable?: boolean;
}

/** How a key renders for a given layer state. */
export interface KeyView {
  primary: string | null;
  second: string | null;
  aria: string;
  disabled: boolean;
  cls: string;
}

/** What pressing a key dispatches, and the layer state after the press. */
export function press(layerOn: boolean, key: LayeredKey): { dispatch: Action | null; layerOn: boolean } {
  if (!layerOn) return { dispatch: key.disabled === true ? null : key.action, layerOn: false };
  if (key.second === undefined) return { dispatch: null, layerOn: true };
  return { dispatch: key.second.action, layerOn: false };
}

/** How a key looks; takes no action so keys that handle their own click can use it too. */
export function view(layerOn: boolean, key: Omit<LayeredKey, 'action'>): KeyView {
  const second = key.second;
  if (!layerOn) {
    return {
      primary: key.label,
      second: second?.label ?? null,
      aria: key.aria,
      disabled: key.disabled === true,
      cls: key.cls,
    };
  }
  if (second === undefined) {
    return { primary: null, second: null, aria: key.aria, disabled: true, cls: key.cls };
  }
  return { primary: null, second: second.label, aria: second.aria, disabled: false, cls: key.cls + ' second-active' };
}
