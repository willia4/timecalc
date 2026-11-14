import { parseIsoDate } from './calendar';
import { err, ok, type Result } from './result';
import { absolute, interval, relative, type Value } from './values';

const TIME_SOURCE = String.raw`\d{1,2}:\d{2}(?::\d{2})?(?:am|pm)?|\d{4}`;
const TIME_TOKEN = new RegExp(`^(?:${TIME_SOURCE})$`);
const DAY_TOKEN = /^(?:today|tomorrow|yesterday|today[+-]\d+|\d{4}-\d{2}-\d{2})$/;
const AMPM_SUFFIX = /^(?:am|pm)$/;
const BARE_COLON_TIME = /^\d{1,2}:\d{2}(?::\d{2})?$/;

const UNIT_INTERVAL = /^(-)?(?:(\d+)d)?(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/;
const FOUR_GROUP = /^(-)?(\d+):(\d{1,2}):(\d{2}):(\d{2})$/;
const EXPLICIT_DAY = /^(-)?(\d+)d:(\d{1,2}):(\d{2}):(\d{2})$/;
const COLON_TIME = /^(\d{1,2}):(\d{2})(?::(\d{2}))?(am|pm)?$/;
const FOUR_DIGIT = /^(\d{2})(\d{2})$/;
const RELATIVE_DAY = new RegExp(String.raw`^(today|tomorrow|yesterday|today[+-]\d+)(?:[ t](${TIME_SOURCE}))?$`);
const ABSOLUTE_DAY = new RegExp(String.raw`^(\d{4}-\d{2}-\d{2})(?:[ t](${TIME_SOURCE}))?$`);

/** Splits a line into tokens, joining "time am/pm" and "day time" pairs. */
export function tokenize(line: string): string[] {
  const raw = line.toLowerCase().split(/\s+/).filter((t) => t !== '');
  const joinedMeridiem: string[] = [];
  for (const tok of raw) {
    const prev = joinedMeridiem[joinedMeridiem.length - 1];
    if (AMPM_SUFFIX.test(tok) && prev !== undefined && BARE_COLON_TIME.test(prev)) {
      joinedMeridiem[joinedMeridiem.length - 1] = prev + tok;
    } else {
      joinedMeridiem.push(tok);
    }
  }
  const out: string[] = [];
  for (let i = 0; i < joinedMeridiem.length; i++) {
    const tok = joinedMeridiem[i]!;
    const next = joinedMeridiem[i + 1];
    if (DAY_TOKEN.test(tok) && next !== undefined && TIME_TOKEN.test(next)) {
      out.push(`${tok} ${next}`);
      i++;
    } else {
      out.push(tok);
    }
  }
  return out;
}

function fail<T = never>(text: string): Result<T> {
  return err('parse-error', `cannot parse "${text}"`);
}

/** Seconds since midnight for a time-of-day form, or undefined if invalid. */
function timeSeconds(text: string): number | undefined {
  const c = COLON_TIME.exec(text);
  if (c) {
    const h = Number(c[1]);
    const m = Number(c[2]);
    const s = c[3] === undefined ? 0 : Number(c[3]);
    if (m > 59 || s > 59) return undefined;
    let hour = h;
    if (c[4] !== undefined) {
      if (h < 1 || h > 12) return undefined;
      hour = (h % 12) + (c[4] === 'pm' ? 12 : 0);
    } else if (h > 23) {
      return undefined;
    }
    return hour * 3600 + m * 60 + s;
  }
  const d = FOUR_DIGIT.exec(text);
  if (d) {
    const h = Number(d[1]);
    const m = Number(d[2]);
    if (h > 23 || m > 59) return undefined;
    return h * 3600 + m * 60;
  }
  return undefined;
}

function clockInterval(neg: string | undefined, days: string, h: string, m: string, s: string): Result<Value> | undefined {
  if (Number(h) > 23 || Number(m) > 59 || Number(s) > 59) return undefined;
  const total = Number(days) * 86400 + Number(h) * 3600 + Number(m) * 60 + Number(s);
  return interval(neg ? -total : total);
}

/** Parses one (already joined) token into a Value. */
export function parseValue(input: string): Result<Value> {
  const text = input.trim().toLowerCase();

  const g = FOUR_GROUP.exec(text) ?? EXPLICIT_DAY.exec(text);
  if (g) return clockInterval(g[1], g[2]!, g[3]!, g[4]!, g[5]!) ?? fail(input);

  const tod = timeSeconds(text);
  if (tod !== undefined) return relative(0, tod);
  if (COLON_TIME.test(text) || FOUR_DIGIT.test(text)) return fail(input);

  const u = UNIT_INTERVAL.exec(text);
  if (u) {
    if (u[2] === undefined && u[3] === undefined && u[4] === undefined && u[5] === undefined) return fail(input);
    const total =
      Number(u[2] ?? 0) * 86400 + Number(u[3] ?? 0) * 3600 + Number(u[4] ?? 0) * 60 + Number(u[5] ?? 0);
    return interval(u[1] ? -total : total);
  }

  const r = RELATIVE_DAY.exec(text);
  if (r) {
    let time = 0;
    if (r[2] !== undefined) {
      const t = timeSeconds(r[2]);
      if (t === undefined) return fail(input);
      time = t;
    }
    const word = r[1]!;
    let offset: number;
    if (word === 'today') offset = 0;
    else if (word === 'tomorrow') offset = 1;
    else if (word === 'yesterday') offset = -1;
    else offset = Number(word.slice(5)) * (word[5] === '-' ? -1 : 1);
    // Number(word.slice(5)) handles the sign itself; correct the double application below.
    if (word.startsWith('today') && word.length > 5) offset = Number(word.slice(5));
    return relative(offset, time);
  }

  const a = ABSOLUTE_DAY.exec(text);
  if (a) {
    let time = 0;
    if (a[2] !== undefined) {
      const t = timeSeconds(a[2]);
      if (t === undefined) return fail(input);
      time = t;
    }
    const date = parseIsoDate(a[1]!);
    if (!date.ok) return fail(input);
    const v = absolute(date.value, time);
    return v.ok ? v : fail(input);
  }

  return fail(input);
}
