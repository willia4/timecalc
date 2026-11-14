import { abs, add, neg, now, subtract, toAbsolute, toRelative } from './arithmetic';
import type { Context } from './calendar';
import { err, ok, type Result } from './result';
import { clear, drop, dup, push, rollDown, rollUp, swap, type Stack } from './stack';
import type { Value } from './values';

export type OpName =
  | '+' | '-' | 'neg' | 'abs' | 'toabs' | 'torel' | 'now'
  | 'dup' | 'drop' | 'swap' | 'clear' | 'rollup' | 'rolldown';

export const OP_NAMES: readonly OpName[] = [
  '+', '-', 'neg', 'abs', 'toabs', 'torel', 'now',
  'dup', 'drop', 'swap', 'clear', 'rollup', 'rolldown',
];

export function isOpName(token: string): token is OpName {
  return (OP_NAMES as readonly string[]).includes(token);
}

function unary(s: Stack, op: OpName, f: (x: Value) => Result<Value>): Result<Stack> {
  if (s === null) return err('stack-underflow', `${op} needs 1 item`);
  const r = f(s.value);
  return r.ok ? ok(push(s.rest, r.value)) : r;
}

function binary(s: Stack, op: OpName, f: (y: Value, x: Value) => Result<Value>): Result<Stack> {
  if (s === null || s.rest === null) return err('stack-underflow', `${op} needs 2 items`);
  const r = f(s.rest.value, s.value);
  return r.ok ? ok(push(s.rest.rest, r.value)) : r;
}

export function applyOp(s: Stack, op: OpName, ctx: Context): Result<Stack> {
  switch (op) {
    case '+': return binary(s, op, add);
    case '-': return binary(s, op, (y, x) => subtract(y, x, ctx));
    case 'neg': return unary(s, op, neg);
    case 'abs': return unary(s, op, abs);
    case 'toabs': return unary(s, op, (x) => toAbsolute(x, ctx));
    case 'torel': return unary(s, op, (x) => toRelative(x, ctx));
    case 'now': return ok(push(s, now(ctx)));
    case 'dup': return dup(s);
    case 'drop': return drop(s);
    case 'swap': return swap(s);
    case 'clear': return clear(s);
    case 'rollup': return rollUp(s);
    case 'rolldown': return rollDown(s);
  }
}
