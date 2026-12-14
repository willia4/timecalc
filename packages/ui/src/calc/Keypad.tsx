import { useState } from 'preact/hooks';
import type { ClockStyle, OpName } from '@timecalc/engine';
import type { Action } from './state';
import { press, view } from './layer';
import type { LayeredKey } from './layer';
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

// Functional keys after the 2nd key, four per row. The drop key turns into CE while there
// is an entry (see dropKey). Tomorrow carries yesterday on its 2nd layer.
const topKeys = (hasEntry: boolean, hasStack: boolean): LayeredKey[] => [
  op('rollup', 'R↑', 'R↑ roll up'),
  op('rolldown', 'R↓', 'R↓ roll down'),
  dropKey(hasEntry, hasStack),
  act('undo', 'undo', 'undo'),
  act('allClear', 'AC', 'AC all clear', 'danger wide'),
  act('backspace', '⌫', '⌫ backspace'),
  ins('today ', 'today'),
  {
    ...ins('tomorrow ', 'tmrw', 'tmrw tomorrow'),
    second: { label: 'yest', aria: 'yest yesterday', action: { type: 'insert', text: 'yesterday ' } },
  },
  op('swap', 'swap', 'swap'),
  op('now', 'now', 'now'),
  ins('d'),
  ins('h'),
  ins('m'),
  ins('s'),
  ins(' am ', 'am', 'am'),
  ins(' pm ', 'pm', 'pm'),
  op('abs', 'ABS', 'ABS absolute value'),
  act('chs', '+/−', '+/− change sign'),
  op('toabs', '→abs', '→abs to absolute'),
  op('torel', '→rel', '→rel to relative'),
];

// Number pad, with enter spanning the last two rows of the fourth column.
const padKeys: LayeredKey[] = [
  ins('7'), ins('8'), ins('9'), op('+', '+', '+ plus', 'arith'),
  ins('4'), ins('5'), ins('6'), op('-', '−', '− minus', 'arith'),
  ins('1'), ins('2'), ins('3'),
  ins('0'), ins(':'), act('dateSep', 'date', 'date separator', 'fn'),
  act('enter', 'enter', 'enter', 'enter'),
];

export function Keypad({ clock, hasEntry, hasStack, onAction, onToggleClock }: Props) {
  const [layerOn, setLayerOn] = useState(false);

  const onPress = (k: LayeredKey) => {
    const r = press(layerOn, k);
    if (r.dispatch !== null) onAction(r.dispatch);
    setLayerOn(r.layerOn);
  };

  const render = (k: LayeredKey, i: number) => {
    const v = view(layerOn, k);
    // A soft-disabled key stays a live button (so iOS doesn't double-tap-zoom on it); it is
    // greyed out by CSS and press() dispatches nothing for it.
    const soft = v.disabled && k.softDisable === true;
    return (
      <button
        type="button"
        key={i}
        class={`key ${v.cls}${soft ? ' is-disabled' : ''}`}
        aria-label={v.aria}
        aria-disabled={soft ? 'true' : undefined}
        disabled={v.disabled && !soft}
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
          class={`key ${clockView.cls}`}
          aria-label={clockView.aria}
          disabled={clockView.disabled}
          onClick={onToggleClock}
        >
          {clockView.primary}
        </button>
      </div>
      <div class="grid pad">{padKeys.map(render)}</div>
    </div>
  );
}
