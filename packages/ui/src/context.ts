import { makeContext, type Context } from '@timecalc/engine';

/** Builds a Context from the local clock. */
export function currentContext(): Context {
  const now = new Date();
  const timeOfDay = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const r = makeContext(now.getFullYear(), now.getMonth() + 1, now.getDate(), timeOfDay);
  if (!r.ok) throw new Error(`invalid clock context: ${r.error.message}`);
  return r.value;
}
