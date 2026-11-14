import { err, ok, type Result } from './result';
import type { Value } from './values';

/** Persistent stack; the top is X. Nodes are frozen and shared between versions. */
export type Stack = null | { readonly value: Value; readonly rest: Stack };

export const empty: Stack = null;

export function push(s: Stack, v: Value): Stack {
  return Object.freeze({ value: v, rest: s });
}

export function size(s: Stack): number {
  let n = 0;
  for (let p = s; p !== null; p = p.rest) n++;
  return n;
}

/** Top (X) first. */
export function toArray(s: Stack): Value[] {
  const out: Value[] = [];
  for (let p = s; p !== null; p = p.rest) out.push(p.value);
  return out;
}

/** values[0] becomes X. */
export function fromArray(values: readonly Value[]): Stack {
  let s: Stack = empty;
  for (let i = values.length - 1; i >= 0; i--) s = push(s, values[i]!);
  return s;
}

function underflow(op: string, need: number): Result<never> {
  return err('stack-underflow', `${op} needs ${need} item${need === 1 ? '' : 's'}`);
}

export function dup(s: Stack): Result<Stack> {
  return s === null ? underflow('dup', 1) : ok(push(s, s.value));
}

export function drop(s: Stack): Result<Stack> {
  return s === null ? underflow('drop', 1) : ok(s.rest);
}

export function swap(s: Stack): Result<Stack> {
  if (s === null || s.rest === null) return underflow('swap', 2);
  return ok(push(push(s.rest.rest, s.value), s.rest.value));
}

export function clear(_s: Stack): Result<Stack> {
  return ok(empty);
}

/** X moves to the bottom. */
export function rollDown(s: Stack): Result<Stack> {
  if (s === null || s.rest === null) return ok(s);
  const a = toArray(s);
  const x = a.shift()!;
  return ok(fromArray([...a, x]));
}

/** Bottom moves to X. */
export function rollUp(s: Stack): Result<Stack> {
  if (s === null || s.rest === null) return ok(s);
  const a = toArray(s);
  const bottom = a.pop()!;
  return ok(fromArray([bottom, ...a]));
}
