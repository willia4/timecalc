import { formatCanonical, fromArray, makeContext, parseValue, toArray } from '@timecalc/engine';
import type { Result, Stack, Value } from '@timecalc/engine';
import type { CalcState } from '../src/calc/state';

export function unwrap<T>(r: Result<T>): T {
  if (!r.ok) throw new Error(`unwrap on error: ${r.error.code}: ${r.error.message}`);
  return r.value;
}

export const v = (text: string): Value => unwrap(parseValue(text));
/** First text is X. */
export const stackOf = (...texts: string[]): Stack => fromArray(texts.map(v));
export const top = (state: CalcState): string => formatCanonical(toArray(state.stack)[0] as Value);
export const ctx = unwrap(makeContext(2026, 11, 14, 45000));
