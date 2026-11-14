import type { Action } from './state';

const DATE_PREFIX = /^\d{4}(-\d{2})?$/;

export function keyToAction(
  key: string,
  mods: { ctrl: boolean; meta: boolean },
  entry: string,
): Action | null {
  if (mods.ctrl || mods.meta) {
    return key.toLowerCase() === 'z' ? { type: 'undo' } : null;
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
      return DATE_PREFIX.test(entry) ? { type: 'insert', text: '-' } : { type: 'op', op: '-' };
  }
  if (key.length === 1 && /[0-9:a-zA-Z ]/.test(key)) return { type: 'insert', text: key };
  return null;
}
