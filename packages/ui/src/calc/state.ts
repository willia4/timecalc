import { applyOp, parseValue, push, tokenize } from '@timecalc/engine';
import type { Context, OpName, Result, Stack, Value } from '@timecalc/engine';

export interface CalcState {
  readonly stack: Stack;
  readonly entry: string;
  readonly history: readonly Stack[];
  readonly error: string | null;
}

export type Action =
  | { type: 'insert'; text: string }
  | { type: 'backspace' }
  | { type: 'enter' }
  | { type: 'chs' }
  | { type: 'dateSep' }
  | { type: 'op'; op: OpName }
  | { type: 'undo' }
  /** CE: clears the entry and its error; a no-op with no entry. */
  | { type: 'clearEntry' }
  /** AC: clears the entry and the whole stack (the stack is undoable). */
  | { type: 'allClear' };

export const HISTORY_LIMIT = 100;

export const initialState = (stack: Stack = null): CalcState => ({
  stack,
  entry: '',
  history: [],
  error: null,
});

/** Parses the entry text: null for an empty entry, else the single value it holds. */
function parseEntry(entry: string): Result<Value | null> {
  const tokens = tokenize(entry);
  if (tokens.length === 0) return { ok: true, value: null };
  if (tokens.length > 1) {
    return { ok: false, error: { code: 'parse-error', message: 'entry must be a single value' } };
  }
  return parseValue(tokens[0] as string);
}

function withError(state: CalcState, message: string): CalcState {
  return { ...state, error: message };
}

/** Replaces the stack, recording the previous one for undo and clearing entry and error. */
function commit(state: CalcState, stack: Stack): CalcState {
  const history = [...state.history, state.stack].slice(-HISTORY_LIMIT);
  return { stack, entry: '', history, error: null };
}

/** Applies op to the stack, first pushing the pending entry if there is one. */
function runOp(state: CalcState, op: OpName, ctx: Context): CalcState {
  const parsed = parseEntry(state.entry);
  if (!parsed.ok) return withError(state, parsed.error.message);
  const base = parsed.value === null ? state.stack : push(state.stack, parsed.value);
  const result = applyOp(base, op, ctx);
  if (!result.ok) return withError(state, result.error.message);
  return commit(state, result.value);
}

export function reduce(state: CalcState, action: Action, ctx: Context): CalcState {
  switch (action.type) {
    case 'insert':
      return { ...state, entry: state.entry + action.text, error: null };
    case 'dateSep':
      return { ...state, entry: state.entry + '-', error: null };
    case 'backspace':
      if (state.entry === '') return state;
      return { ...state, entry: state.entry.slice(0, -1), error: null };
    case 'clearEntry':
      if (state.entry === '') return state;
      return { ...state, entry: '', error: null };
    case 'allClear':
      if (state.stack !== null) return commit(state, null);
      if (state.entry === '' && state.error === null) return state;
      return { ...state, entry: '', error: null };
    case 'enter': {
      const parsed = parseEntry(state.entry);
      if (!parsed.ok) return withError(state, parsed.error.message);
      if (parsed.value === null) return runOp(state, 'dup', ctx);
      return commit(state, push(state.stack, parsed.value));
    }
    case 'chs':
      if (state.entry === '') return runOp(state, 'neg', ctx);
      return {
        ...state,
        entry: state.entry.startsWith('-') ? state.entry.slice(1) : '-' + state.entry,
        error: null,
      };
    case 'op':
      return runOp(state, action.op, ctx);
    case 'undo': {
      const previous = state.history[state.history.length - 1];
      if (previous === undefined) return state;
      return { ...state, stack: previous, history: state.history.slice(0, -1), error: null };
    }
  }
}
