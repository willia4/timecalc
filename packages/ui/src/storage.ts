import { deserializeStack, empty, serializeStack } from '@timecalc/engine';
import type { ClockStyle, Stack } from '@timecalc/engine';

const STACK_KEY = 'timecalc.stack';
const CLOCK_KEY = 'timecalc.clock';

export function loadStack(): Stack {
  try {
    const raw = localStorage.getItem(STACK_KEY);
    if (raw === null) return empty;
    const r = deserializeStack(raw);
    return r.ok ? r.value : empty;
  } catch {
    return empty;
  }
}

export function saveStack(s: Stack): void {
  try {
    localStorage.setItem(STACK_KEY, serializeStack(s));
  } catch {
    // storage unavailable or full: persistence is best-effort
  }
}

export function loadClock(): ClockStyle {
  try {
    return localStorage.getItem(CLOCK_KEY) === '12h' ? '12h' : '24h';
  } catch {
    return '24h';
  }
}

export function saveClock(c: ClockStyle): void {
  try {
    localStorage.setItem(CLOCK_KEY, c);
  } catch {
    // best-effort
  }
}
