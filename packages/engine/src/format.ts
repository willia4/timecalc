import { formatIsoDate } from './calendar';
import { divmodDay, type Interval, type Timestamp, type Value } from './values';

export type ClockStyle = '24h' | '12h';

const pad2 = (n: number): string => String(n).padStart(2, '0');

function clockParts(timeOfDay: number): { h: number; m: number; s: number } {
  return { h: Math.floor(timeOfDay / 3600), m: Math.floor((timeOfDay % 3600) / 60), s: timeOfDay % 60 };
}

function time24(timeOfDay: number): string {
  const { h, m, s } = clockParts(timeOfDay);
  return `${pad2(h)}:${pad2(m)}${s ? `:${pad2(s)}` : ''}`;
}

function time12(timeOfDay: number): string {
  const { h, m, s } = clockParts(timeOfDay);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad2(m)}${s ? `:${pad2(s)}` : ''} ${h < 12 ? 'am' : 'pm'}`;
}

function dayWord(offset: number): string {
  if (offset === 0) return 'today';
  if (offset === 1) return 'tomorrow';
  if (offset === -1) return 'yesterday';
  return offset > 0 ? `today+${offset}` : `today${offset}`;
}

function datePart(v: Timestamp): string {
  return v.kind === 'relative' ? dayWord(v.dayOffset) : formatIsoDate(v.date);
}

function canonicalInterval(v: Interval): string {
  if (v.seconds === 0) return '0s';
  const abs = Math.abs(v.seconds);
  const { days, timeOfDay } = divmodDay(abs);
  const { h, m, s } = clockParts(timeOfDay);
  const body = [[days, 'd'], [h, 'h'], [m, 'm'], [s, 's']]
    .filter(([n]) => n !== 0)
    .map(([n, u]) => `${n}${u}`)
    .join('');
  return v.seconds < 0 ? `-${body}` : body;
}

export function formatCanonical(v: Value): string {
  if (v.kind === 'interval') return canonicalInterval(v);
  return `${datePart(v)} ${time24(v.timeOfDay)}`;
}

export function formatDisplay(v: Value, opts: { clock?: ClockStyle } = {}): string {
  if (v.kind === 'interval') {
    const { days, timeOfDay } = divmodDay(Math.abs(v.seconds));
    const sign = v.seconds < 0 ? '-' : '';
    return `${sign}${days ? `${days}d ` : ''}${time24(timeOfDay)}`;
  }
  const t = opts.clock === '12h' ? time12(v.timeOfDay) : time24(v.timeOfDay);
  return `${datePart(v)} ${t}`;
}
