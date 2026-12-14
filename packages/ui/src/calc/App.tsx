import { useEffect, useReducer, useRef, useState } from 'preact/hooks';
import { size } from '@timecalc/engine';
import type { ClockStyle } from '@timecalc/engine';
import { currentContext } from '../context';
import { loadClock, loadStack, saveClock, saveStack } from '../storage';
import { About } from './About';
import { Display } from './Display';
import { Keypad } from './Keypad';
import { keyToAction } from './keyboard';
import { initialState, reduce } from './state';
import type { Action, CalcState } from './state';
import type { KeyAction } from './layer';

// The context is read at dispatch time, never cached.
const step = (s: CalcState, a: Action): CalcState => reduce(s, a, currentContext());

const isTextTarget = (t: EventTarget | null): boolean =>
  t instanceof HTMLElement &&
  (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);

export function App() {
  const [state, dispatch] = useReducer(step, undefined, () => initialState(loadStack()));
  const [clock, setClock] = useState<ClockStyle>(loadClock);
  const [aboutOpen, setAboutOpen] = useState(false);

  useEffect(() => saveStack(state.stack), [state.stack]);

  const entryRef = useRef(state.entry);
  entryRef.current = state.entry;
  // While the about screen is open, keys belong to it (Escape closes it), not the calculator.
  const aboutRef = useRef(aboutOpen);
  aboutRef.current = aboutOpen;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (aboutRef.current || isTextTarget(e.target)) return;
      const action = keyToAction(e.key, { ctrl: e.ctrlKey, meta: e.metaKey, shift: e.shiftKey }, entryRef.current);
      if (action === null) return;
      e.preventDefault();
      dispatch(action);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const onKeyAction = (a: KeyAction) => (a.type === 'showAbout' ? setAboutOpen(true) : dispatch(a));

  const toggleClock = () => {
    const next: ClockStyle = clock === '12h' ? '24h' : '12h';
    saveClock(next);
    setClock(next);
  };

  return (
    <main class="app">
      <Display stack={state.stack} entry={state.entry} error={state.error} clock={clock} ctx={currentContext()} total={state.total} />
      <Keypad
        clock={clock}
        hasEntry={state.entry !== ''}
        depth={size(state.stack)}
        canUndo={state.history.length > 0}
        canRedo={state.future.length > 0}
        xIsInterval={state.stack !== null && state.stack.value.kind === 'interval'}
        showingTotal={state.total !== null}
        onAction={onKeyAction} onToggleClock={toggleClock} />
      {aboutOpen && <About onClose={() => setAboutOpen(false)} />}
    </main>
  );
}
