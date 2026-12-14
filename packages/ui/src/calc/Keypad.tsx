import type { ClockStyle, OpName } from '@timecalc/engine';
import type { Action } from './state';

interface Props {
  clock: ClockStyle;
  hasEntry: boolean;
  onAction: (a: Action) => void;
  onToggleClock: () => void;
}

interface Key {
  label: string;
  aria: string;
  action: Action;
  cls: string;
}

type PlainAction = 'backspace' | 'enter' | 'chs' | 'dateSep' | 'undo' | 'ceAc';

const ins = (text: string, label = text, aria = label, cls = ''): Key => ({
  label,
  aria,
  action: { type: 'insert', text },
  cls,
});
const op = (o: OpName, label: string, aria: string, cls = 'fn'): Key => ({
  label,
  aria,
  action: { type: 'op', op: o },
  cls,
});
const act = (type: PlainAction, label: string, aria: string, cls = 'fn'): Key => ({
  label,
  aria,
  action: { type },
  cls,
});

// Functional keys, four per row. The CE/AC key reads CE while there is an entry to clear.
const topKeys = (hasEntry: boolean): Key[] => [
  op('swap', 'swap', 'swap'),
  op('rollup', 'R↑', 'R↑ roll up'),
  op('rolldown', 'R↓', 'R↓ roll down'),
  op('drop', 'drop', 'drop'),
  act('undo', 'undo', 'undo'),
  hasEntry ? act('ceAc', 'CE', 'CE clear entry', 'fn wide') : act('ceAc', 'AC', 'AC all clear', 'danger wide'),
  act('backspace', '⌫', '⌫ backspace'),
  ins('today ', 'today'),
  ins('tomorrow ', 'tmrw', 'tmrw tomorrow'),
  ins('yesterday ', 'yest', 'yest yesterday'),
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
const padKeys: Key[] = [
  ins('7'), ins('8'), ins('9'), op('+', '+', '+ plus', 'arith'),
  ins('4'), ins('5'), ins('6'), op('-', '−', '− minus', 'arith'),
  ins('1'), ins('2'), ins('3'),
  ins('0'), ins(':'), act('dateSep', 'date', 'date separator', 'fn'),
];

export function Keypad({ clock, hasEntry, onAction, onToggleClock }: Props) {
  const render = (k: Key, i: number) => (
    <button
      type="button"
      key={i}
      class={`key ${k.cls}`}
      aria-label={k.aria}
      onClick={() => onAction(k.action)}
    >
      {k.label}
    </button>
  );
  return (
    <div class="keypad">
      <div class="grid">
        {topKeys(hasEntry).map(render)}
        <button
          type="button"
          class="key fn clock"
          aria-label={`${clock} clock style, switch`}
          onClick={onToggleClock}
        >
          {clock}
        </button>
      </div>
      <div class="grid pad">
        {padKeys.map(render)}
        <button
          type="button"
          class="key enter"
          aria-label="enter"
          onClick={() => onAction({ type: 'enter' })}
        >
          enter
        </button>
      </div>
    </div>
  );
}
