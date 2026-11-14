import { useEffect, useState } from 'preact/hooks';
import { formatDisplay, toArray } from '@timecalc/engine';
import type { ClockStyle, Stack } from '@timecalc/engine';

interface Props {
  stack: Stack;
  entry: string;
  error: string | null;
  clock: ClockStyle;
}

const levelLabel = (i: number): string => (i === 0 ? 'X' : i === 1 ? 'Y' : String(i + 1));

export function Display({ stack, entry, error, clock }: Props) {
  // Re-render once a minute so day words (today/tomorrow) stay right across midnight.
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  // toArray is X first; the column-reverse container puts the first child at the bottom.
  const levels = toArray(stack);
  return (
    <section class="display" aria-label="calculator display">
      <ol class="stack" aria-label="stack">
        {levels.map((v, i) => (
          <li key={levels.length - i} class="level">
            <span class="label">{levelLabel(i)}</span>
            <span class="value">{formatDisplay(v, { clock })}</span>
          </li>
        ))}
      </ol>
      <div class="entry" aria-label="entry">
        <span class="label">&gt;</span>
        <span class="value">{entry}</span>
        <span class="caret" aria-hidden="true" />
      </div>
      <div class="error" role="alert">
        {error ?? ''}
      </div>
    </section>
  );
}
