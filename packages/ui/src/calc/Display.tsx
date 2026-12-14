import { toArray } from '@timecalc/engine';
import type { ClockStyle, Context, Stack, TotalUnit } from '@timecalc/engine';
import { levelText } from './levelText';

interface Props {
  stack: Stack;
  entry: string;
  error: string | null;
  clock: ClockStyle;
  /** Resolves relative timestamps to a weekday; read fresh on every render. */
  ctx: Context;
  /** Shows X, if an interval, as a total in this unit. */
  total: TotalUnit | null;
}

const levelLabel = (i: number): string => (i === 0 ? 'X' : i === 1 ? 'Y' : String(i + 1));

export function Display({ stack, entry, error, clock, ctx, total }: Props) {
  // toArray is X first; the column-reverse container puts the first child at the bottom.
  const levels = toArray(stack);
  return (
    <section class="display" aria-label="calculator display">
      <ol class="stack" aria-label="stack">
        {levels.map((v, i) => (
          <li key={levels.length - i} class="level">
            <span class="label">{levelLabel(i)}</span>
            <span class="value">{levelText(v, clock, ctx, i === 0 ? total : null)}</span>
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
