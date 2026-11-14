import type { Result } from '../src/result';

export function unwrap<T>(r: Result<T>): T {
  if (!r.ok) throw new Error(`unwrap on error: ${r.error.code}: ${r.error.message}`);
  return r.value;
}
