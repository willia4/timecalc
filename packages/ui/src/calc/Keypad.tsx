import { useState } from 'preact/hooks';
import type { ClockStyle, OpName } from '@timecalc/engine';
import type { Action } from './state';
import { press, view } from './layer';
import type { KeyView, LayeredKey } from './layer';
import { dropKey } from './contextKeys';

interface Props {
  clock: ClockStyle;
  hasEntry: boolean;
  hasStack: boolean;
  onAction: (a: Action) => void;
  onToggleClock: () => void;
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

// Functional keys after the 2nd key: five rows of four, the 12h/24h key last. The drop key
// turns into CE while there is an entry (see dropKey). tmrw/yest, CHS/ABS and →abs/→rel
// share keys through the 2nd layer.
const topKeys = (hasEntry: boolean, hasStack: boolean): LayeredKey[] => [
  // row 1 (after 2nd)
  op('rollup', 'R↑', 'R↑ roll up'),
  op('rolldown', 'R↓', 'R↓ roll down'),
  dropKey(hasEntry, hasStack),
  // row 2
  ins('today ', 'today'),
  {
    ...ins('tomorrow ', 'tmrw', 'tmrw tomorrow'),
    second: { label: 'yest', aria: 'yest yesterday', action: { type: 'insert', text: 'yesterday ' } },
  },
  act('allClear', 'AC', 'AC all clear', 'danger'),
  act('backspace', '⌫', '⌫ backspace'),
  // row 3
  ins(' am ', 'am', 'am'),
  op('now', 'now', 'now'),
  act('undo', 'undo', 'undo'),
  op('swap', 'swap', 'swap'),
  // row 4
  ins(' pm ', 'pm', 'pm'),
  ins('d'),
  ins('h'),
  {
    ...act('chs', 'CHS', 'CHS change sign'),
    second: { label: 'ABS', aria: 'ABS absolute value', action: { type: 'op', op: 'abs' } },
  },
  // row 5 (the 12h/24h key, rendered separately, ends it)
  {
    ...op('toabs', '→abs', '→abs to absolute'),
    second: { label: '→rel', aria: '→rel to relative', action: { type: 'op', op: 'torel' } },
  },
  ins('m'),
  ins('s'),
];

// Number pad, with enter spanning the last two rows of the fourth column.
const padKeys: LayeredKey[] = [
  ins('7'), ins('8'), ins('9'), op('+', '+', '+ plus', 'arith'),
  ins('4'), ins('5'), ins('6'), op('-', '−', '− minus', 'arith'),
  ins('1'), ins('2'), ins('3'),
  ins('0'), ins(':'), act('dateSep', 'date', 'date separator', 'fn'),
  act('enter', 'enter', 'enter', 'enter'),
];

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

export function Keypad({ clock, hasEntry, hasStack, onAction, onToggleClock }: Props) {
  const [layerOn, setLayerOn] = useState(false);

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
  const clockView = view(layerOn, { label: clock, aria: `${clock} clock style, switch`, cls: 'fn clock' });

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
        {topKeys(hasEntry, hasStack).map(render)}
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
