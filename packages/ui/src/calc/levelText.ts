import { formatDisplay, weekday } from '@timecalc/engine';
import type { ClockStyle, Context, Value } from '@timecalc/engine';

/**
 * How a stack level reads: the value, prefixed with its weekday in brackets when it is a
 * timestamp (`[Thu] 2026-12-17 13:02:02`, `[Tue] today+2 03:00`). Relative timestamps are
 * resolved against ctx, so pass a fresh context on every render.
 */
export function levelText(v: Value, clock: ClockStyle, ctx: Context): string {
  const text = formatDisplay(v, { clock });
  const day = weekday(v, ctx);
  return day === null ? text : `[${day}] ${text}`;
}
