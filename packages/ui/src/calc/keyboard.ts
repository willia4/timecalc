import type { Action } from './state';

// While typing a date, '-' and the space before a time act as the keypad's date key,
// which pads a one-digit month or day.
const DATE_PREFIX = /^\d{4}(-\d{1,2})?$/;
const FULL_DATE = /^\d{4}-\d{1,2}-\d{1,2}$/;

export function keyToAction(
  key: string,
  mods: { ctrl: boolean; meta: boolean; shift?: boolean },
  entry: string,
): Action | null {
  if (mods.ctrl || mods.meta) {
    // Undo: Ctrl/Cmd+Z. Redo: Ctrl/Cmd+Shift+Z, or Ctrl+Y (not Cmd+Y, the macOS history key).
    const k = key.toLowerCase();
    if (k === 'z') return mods.shift === true ? { type: 'redo' } : { type: 'undo' };
    if (k === 'y' && mods.ctrl) return { type: 'redo' };
    return null;
  }
  switch (key) {
    case 'Enter':
      return { type: 'enter' };
    case 'Backspace':
      return { type: 'backspace' };
    case 'Escape':
      return { type: 'clearEntry' };
    case '+':
      return { type: 'op', op: '+' };
    case '-':
      return DATE_PREFIX.test(entry) ? { type: 'dateSep' } : { type: 'op', op: '-' };
    case ' ':
      if (FULL_DATE.test(entry)) return { type: 'dateSep' };
      break;
  }
  if (key.length === 1 && /[0-9:a-zA-Z ]/.test(key)) return { type: 'insert', text: key };
  return null;
}
