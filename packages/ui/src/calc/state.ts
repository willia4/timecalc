import { applyOp, parseValue, push, tokenize } from '@timecalc/engine';
import type { Context, OpName, Result, Stack, TotalUnit, Value } from '@timecalc/engine';

export interface CalcState {
  readonly stack: Stack;
  readonly entry: string;
  /** Earlier stacks, oldest first; undo restores the last. */
  readonly history: readonly Stack[];
  /** Undone stacks, oldest first; redo restores the last. Cleared by any new stack change. */
  readonly future: readonly Stack[];
  readonly error: string | null;
  /** The unit X is shown as a total in (→tot h etc.), until the stack next changes. */
  readonly total: TotalUnit | null;
}

export type Action =
  | { type: 'insert'; text: string }
  | { type: 'backspace' }
  | { type: 'enter' }
  | { type: 'chs' }
  | { type: 'dateSep' }
  | { type: 'op'; op: OpName }
  | { type: 'undo' }
  | { type: 'redo' }
  /** Shows X, an interval, as a total in one unit until the stack next changes. */
  | { type: 'showTotal'; unit: TotalUnit }
  /** →int: turns the total view off, leaving the stack alone. */
  | { type: 'hideTotal' }
  /** CE: clears the entry and its error; a no-op with no entry. */
  | { type: 'clearEntry' }
  /** AC: clears the entry and the whole stack (the stack is undoable). */
  | { type: 'allClear' };

export const HISTORY_LIMIT = 100;

export const initialState = (stack: Stack = null): CalcState => ({
  stack,
  entry: '',
  history: [],
  future: [],
  error: null,
  total: null,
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

const PARTIAL_DATE = /^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/;
const pad2 = (digits: string): string => digits.padStart(2, '0');

/**
 * The date key: after a year or year-month it adds '-', after a full date it adds the
 * space before a time. A one-digit month or day is padded to two digits as it is closed.
 */
function dateSep(entry: string): string {
  const m = PARTIAL_DATE.exec(entry);
  if (m === null) return entry + '-';
  const year = m[1] as string;
  const month = m[2] as string;
  const day = m[3];
  if (day === undefined) return `${year}-${pad2(month)}-`;
  return `${year}-${pad2(month)}-${pad2(day)} `;
}

function withError(state: CalcState, message: string): CalcState {
  return { ...state, error: message };
}

/**
 * Replaces the stack, recording the previous one for undo, dropping the redo trail, and
 * clearing entry and error.
 */
function commit(state: CalcState, stack: Stack): CalcState {
  const history = [...state.history, state.stack].slice(-HISTORY_LIMIT);
  return { ...state, stack, entry: '', history, future: [], error: null };
}

/** Whether X is an interval with nothing being typed: what →tot needs. */
function canShowTotal(state: CalcState): boolean {
  return state.entry === '' && state.stack !== null && state.stack.value.kind === 'interval';
}

export function reduce(state: CalcState, action: Action, ctx: Context): CalcState {
  const after = next(state, action, ctx);
  // A total view lasts only until the stack changes, whatever changed it.
  return after.stack !== state.stack && after.total !== null ? { ...after, total: null } : after;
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

function next(state: CalcState, action: Action, ctx: Context): CalcState {
  switch (action.type) {
    case 'showTotal':
      if (!canShowTotal(state)) return state;
      return { ...state, total: action.unit };
    case 'hideTotal':
      return state.total === null ? state : { ...state, total: null };
    case 'insert':
      return { ...state, entry: state.entry + action.text, error: null };
    case 'dateSep':
      return { ...state, entry: dateSep(state.entry), error: null };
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
      return {
        ...state,
        stack: previous,
        history: state.history.slice(0, -1),
        future: [...state.future, state.stack],
        error: null,
      };
    }
    case 'redo': {
      const next = state.future[state.future.length - 1];
      if (next === undefined) return state;
      return {
        ...state,
        stack: next,
        history: [...state.history, state.stack],
        future: state.future.slice(0, -1),
        error: null,
      };
    }
  }
}
