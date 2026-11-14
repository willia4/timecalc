import type { Context } from './calendar';
import { applyOp, isOpName } from './ops';
import { parseValue, tokenize } from './parse';
import type { EngineError } from './result';
import { empty, push, type Stack } from './stack';

export interface EvalError extends EngineError {
  readonly tokenIndex: number;
  readonly token: string;
}

export type EvalResult = { ok: true; stack: Stack } | { ok: false; error: EvalError };

/** Evaluates an RPN line left to right; stops at the first failing token. */
export function evaluate(line: string, ctx: Context, start: Stack = empty): EvalResult {
  const tokens = tokenize(line);
  let stack = start;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]!;
    const r = isOpName(token) ? applyOp(stack, token, ctx) : pushParsed(stack, token);
    if (!r.ok) {
      return { ok: false, error: { code: r.error.code, message: r.error.message, tokenIndex: i, token } };
    }
    stack = r.value;
  }
  return { ok: true, stack };
}

function pushParsed(stack: Stack, token: string) {
  const v = parseValue(token);
  return v.ok ? { ok: true as const, value: push(stack, v.value) } : v;
}
