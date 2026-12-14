import type { Action } from './state';

/** What a key can do: a calculator Action, or open the about screen (handled by the app). */
export type KeyAction = Action | { type: 'showAbout' };

/** One layer of a key: what it shows, what it is called, what it does. */
export interface Face {
  label: string;
  aria: string;
  action: KeyAction;
  /** A 2nd-layer face whose label is hidden on the default layer. */
  quiet?: boolean;
  /** Shows its label greyed out and does nothing when pressed. */
  disabled?: boolean;
}

/** A keypad key: its default layer, plus an optional 2nd-layer face. */
export interface LayeredKey extends Face {
  cls: string;
  second?: Face;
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
export function press(layerOn: boolean, key: LayeredKey): { dispatch: KeyAction | null; layerOn: boolean } {
  if (!layerOn) return { dispatch: key.disabled === true ? null : key.action, layerOn: false };
  if (key.second === undefined || key.second.disabled === true) return { dispatch: null, layerOn: true };
  return { dispatch: key.second.action, layerOn: false };
}

/** How a key looks; takes no action so keys that handle their own click can use it too. */
export function view(layerOn: boolean, key: Omit<LayeredKey, 'action'>): KeyView {
  const second = key.second;
  if (!layerOn) {
    return {
      primary: key.label,
      second: second === undefined || second.quiet === true ? null : second.label,
      aria: key.aria,
      disabled: key.disabled === true,
      cls: key.cls,
    };
  }
  if (second === undefined) {
    return { primary: null, second: null, aria: key.aria, disabled: true, cls: key.cls };
  }
  if (second.disabled === true) {
    return { primary: null, second: second.label, aria: second.aria, disabled: true, cls: key.cls };
  }
  return { primary: null, second: second.label, aria: second.aria, disabled: false, cls: key.cls + ' second-active' };
}
