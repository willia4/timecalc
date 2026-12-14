import type { OpName, TotalUnit } from '@timecalc/engine';
import type { Face, LayeredKey } from './layer';

/** What the keys need to know to decide whether they can do anything. */
export interface KeyState {
  hasEntry: boolean;
  /** Number of items on the stack. */
  depth: number;
  /** There is a stack change to undo. */
  canUndo: boolean;
  /** There is an undone stack change to redo. */
  canRedo: boolean;
  /** X is an interval, so it can be shown as a total in one unit. */
  xIsInterval: boolean;
  /** X is being shown as a total (→tot), so →int can turn that off. */
  showingTotal: boolean;
}

type PlainAction = 'backspace' | 'enter' | 'chs' | 'dateSep' | 'undo' | 'allClear';

const ins = (text: string, label = text, aria = label, cls = ''): LayeredKey => ({
  label,
  aria,
  action: { type: 'insert', text },
  cls,
});
const op = (o: OpName, label: string, aria: string, cls = 'fn'): LayeredKey => ({
  label,
  aria,
  action: { type: 'op', op: o },
  cls,
});
const act = (type: PlainAction, label: string, aria: string, cls = 'fn'): LayeredKey => ({
  label,
  aria,
  action: { type },
  cls,
});
const unless = (disabled: boolean) => (disabled ? { disabled: true } : {});

/** The 12h/24h key reformats the stack, so it only makes sense with a stack and no entry. */
export const clockDisabled = (s: KeyState): boolean => s.depth < 1 || s.hasEntry;

/** The 12h/24h key's 2nd action: →int turns a →tot view back into a plain interval. */
export const clockSecond = (s: KeyState): Face => ({
  label: '→int',
  aria: '→int show as interval',
  action: { type: 'hideTotal' },
  ...unless(!s.showingTotal),
});

const UNIT_NAMES: Record<TotalUnit, string> = { d: 'days', h: 'hours', m: 'minutes', s: 'seconds' };

/** A unit key types its unit; its 2nd action shows an interval X as a total in that unit. */
const unitKey = (unit: TotalUnit, s: KeyState): LayeredKey => ({
  ...ins(unit),
  second: {
    label: `→tot ${unit}`,
    aria: `→tot ${unit} total ${UNIT_NAMES[unit]}`,
    action: { type: 'showTotal', unit },
    ...unless(!s.xIsInterval || s.hasEntry),
  },
});

/**
 * The drop key: CE while there is an entry to clear, drop while there is a stack to drop
 * from, and disabled when there is neither. It has no 2nd-layer action.
 */
export function dropKey(s: KeyState): LayeredKey {
  if (s.hasEntry) return { label: 'CE', aria: 'CE clear entry', cls: 'fn', action: { type: 'clearEntry' } };
  return { ...op('drop', 'drop', 'drop'), ...unless(s.depth < 1) };
}

/**
 * Functional keys after the 2nd key: five rows of four, the 12h/24h key (rendered
 * separately) last. A key that could do nothing in the current state is disabled.
 */
export function topKeys(s: KeyState): LayeredKey[] {
  const needPair = s.depth < 2;
  const needStackNoEntry = clockDisabled(s);
  return [
    // row 1 (after 2nd)
    { ...op('rollup', 'R↑', 'R↑ roll up'), ...unless(needPair) },
    { ...op('rolldown', 'R↓', 'R↓ roll down'), ...unless(needPair) },
    dropKey(s),
    // row 2
    ins('today ', 'today'),
    {
      ...ins('tomorrow ', 'tmrw', 'tmrw tomorrow'),
      second: { label: 'yest', aria: 'yest yesterday', action: { type: 'insert', text: 'yesterday ' } },
    },
    act('allClear', 'AC', 'AC all clear', 'danger'),
    { ...act('backspace', '⌫', '⌫ backspace'), ...unless(!s.hasEntry) },
    // row 3
    ins(' am ', 'am', 'am'),
    op('now', 'now', 'now'),
    {
      ...act('undo', 'undo', 'undo'),
      ...unless(!s.canUndo),
      second: { label: 'redo', aria: 'redo', action: { type: 'redo' }, ...unless(!s.canRedo) },
    },
    { ...op('swap', 'swap', 'swap'), ...unless(needPair) },
    // row 4
    ins(' pm ', 'pm', 'pm'),
    unitKey('d', s),
    unitKey('h', s),
    {
      ...act('chs', 'CHS', 'CHS change sign'),
      ...unless(s.depth < 1 && !s.hasEntry),
      second: {
        label: 'ABS',
        aria: 'ABS absolute value',
        action: { type: 'op', op: 'abs' },
        // Only an interval has an absolute value. Mid-entry, CHS already edits the sign.
        ...unless(!s.xIsInterval || s.hasEntry),
      },
    },
    // row 5 (the 12h/24h key ends it)
    {
      ...op('toabs', '→abs', '→abs to absolute'),
      ...unless(needStackNoEntry),
      second: {
        label: '→rel',
        aria: '→rel to relative',
        action: { type: 'op', op: 'torel' },
        ...unless(needStackNoEntry),
      },
    },
    unitKey('m', s),
    unitKey('s', s),
  ];
}

/** Number pad, with enter spanning the last two rows of the fourth column. */
export const padKeys: LayeredKey[] = [
  ins('7'), ins('8'), ins('9'), op('+', '+', '+ plus', 'arith'),
  ins('4'), ins('5'), ins('6'), op('-', '−', '− minus', 'arith'),
  ins('1'), ins('2'), ins('3'),
  ins('0'), ins(':'), act('dateSep', 'date', 'date separator', 'fn'),
  {
    ...act('enter', 'enter', 'enter', 'enter'),
    // A quiet 2nd action: only shown while the 2nd layer is on.
    second: { label: 'about', aria: 'about and help', action: { type: 'showAbout' }, quiet: true },
  },
];
