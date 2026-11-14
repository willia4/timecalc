import { formatIsoDate, parseIsoDate } from './calendar';
import { err, ok, type Result } from './result';
import { fromArray, toArray, type Stack } from './stack';
import { absolute, interval, relative, SECONDS_PER_DAY, type Value } from './values';

type Wire =
  | { k: 'i'; s: number }
  | { k: 'r'; d: number; t: number }
  | { k: 'a'; date: string; t: number };

function toWire(v: Value): Wire {
  switch (v.kind) {
    case 'interval': return { k: 'i', s: v.seconds };
    case 'relative': return { k: 'r', d: v.dayOffset, t: v.timeOfDay };
    case 'absolute': return { k: 'a', date: formatIsoDate(v.date), t: v.timeOfDay };
  }
}

/** Top (X) first. */
export function serializeStack(s: Stack): string {
  return JSON.stringify({ v: 1, stack: toArray(s).map(toWire) });
}

const invalid = (what: string) => err<never>('invalid-data', `invalid stack data: ${what}`);

function isTimeOfDay(t: unknown): t is number {
  return typeof t === 'number' && Number.isInteger(t) && t >= 0 && t < SECONDS_PER_DAY;
}

function fromWire(item: unknown): Result<Value> {
  if (typeof item !== 'object' || item === null) return invalid('item is not an object');
  const w = item as Record<string, unknown>;
  const built = (r: Result<Value>): Result<Value> =>
    r.ok ? r : invalid(r.error.message);
  switch (w.k) {
    case 'i':
      return typeof w.s === 'number' ? built(interval(w.s)) : invalid('interval seconds');
    case 'r':
      if (typeof w.d !== 'number' || !isTimeOfDay(w.t)) return invalid('relative fields');
      return built(relative(w.d, w.t));
    case 'a': {
      if (typeof w.date !== 'string' || !isTimeOfDay(w.t)) return invalid('absolute fields');
      const date = parseIsoDate(w.date);
      return date.ok ? built(absolute(date.value, w.t)) : invalid(date.error.message);
    }
    default:
      return invalid('unknown item kind');
  }
}

/** Never throws; any malformed input yields an invalid-data error. */
export function deserializeStack(json: string): Result<Stack> {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return invalid('not JSON');
  }
  if (typeof data !== 'object' || data === null) return invalid('not an object');
  const o = data as Record<string, unknown>;
  if (o.v !== 1) return invalid('unsupported version');
  if (!Array.isArray(o.stack)) return invalid('stack is not an array');
  const values: Value[] = [];
  for (const item of o.stack) {
    const r = fromWire(item);
    if (!r.ok) return r;
    values.push(r.value);
  }
  return ok(fromArray(values));
}
