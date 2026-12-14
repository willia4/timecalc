import type { LayeredKey } from './layer';

/**
 * The drop key changes with the calculator's state: CE while there is an entry to clear,
 * drop while there is a stack to drop from, and disabled when there is neither.
 * It has no 2nd-layer action, so it is blank and disabled while the 2nd layer is on.
 */
export function dropKey(hasEntry: boolean, hasStack: boolean): LayeredKey {
  const soft = { softDisable: true };
  if (hasEntry) return { label: 'CE', aria: 'CE clear entry', cls: 'fn', action: { type: 'clearEntry' }, ...soft };
  return { label: 'drop', aria: 'drop', cls: 'fn', action: { type: 'op', op: 'drop' }, disabled: !hasStack, ...soft };
}
