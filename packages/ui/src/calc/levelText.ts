import { formatDisplay, formatTotal, weekday } from '@timecalc/engine';
import type { ClockStyle, Context, TotalUnit, Value } from '@timecalc/engine';

/**
 * How a stack level reads: the value, prefixed with its weekday in brackets when it is a
 * timestamp (`[Thu] 2026-12-17 13:02:02`, `[Tue] today+2 03:00`). Relative timestamps are
 * resolved against ctx, so pass a fresh context on every render. Given a total unit, an
 * interval reads as a total in that unit instead (`26.5h`).
 */
export function levelText(v: Value, clock: ClockStyle, ctx: Context, total: TotalUnit | null = null): string {
  if (v.kind === 'interval' && total !== null) return formatTotal(v, total);
  const text = formatDisplay(v, { clock });
  const day = weekday(v, ctx);
  return day === null ? text : `[${day}] ${text}`;
}
