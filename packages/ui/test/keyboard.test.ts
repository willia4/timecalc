import { describe, expect, test } from 'vitest';
import { keyToAction } from '../src/calc/keyboard';

const noMods = { ctrl: false, meta: false };

describe('keyToAction', () => {
  test('minus key rule', () => {
    expect(keyToAction('-', noMods, '2026')).toEqual({ type: 'dateSep' });
    expect(keyToAction('-', noMods, '2026-11')).toEqual({ type: 'dateSep' });
    expect(keyToAction('-', noMods, '2026-1')).toEqual({ type: 'dateSep' });
    expect(keyToAction('-', noMods, '2026-11-14')).toEqual({ type: 'op', op: '-' });
    expect(keyToAction('-', noMods, '2026-11-3')).toEqual({ type: 'op', op: '-' });
    expect(keyToAction('-', noMods, '45m')).toEqual({ type: 'op', op: '-' });
    expect(keyToAction('-', noMods, '')).toEqual({ type: 'op', op: '-' });
  });

  test('space after a full date is the date key, so a one-digit day is padded', () => {
    expect(keyToAction(' ', noMods, '2026-11-3')).toEqual({ type: 'dateSep' });
    expect(keyToAction(' ', noMods, '2026-1-14')).toEqual({ type: 'dateSep' });
    expect(keyToAction(' ', noMods, '2026-11')).toEqual({ type: 'insert', text: ' ' });
    expect(keyToAction(' ', noMods, '12')).toEqual({ type: 'insert', text: ' ' });
  });

  test('basic keys', () => {
    expect(keyToAction('5', noMods, '')).toEqual({ type: 'insert', text: '5' });
    expect(keyToAction(':', noMods, '')).toEqual({ type: 'insert', text: ':' });
    expect(keyToAction('h', noMods, '')).toEqual({ type: 'insert', text: 'h' });
    expect(keyToAction('M', noMods, '')).toEqual({ type: 'insert', text: 'M' });
    expect(keyToAction(' ', noMods, '')).toEqual({ type: 'insert', text: ' ' });
    expect(keyToAction('Enter', noMods, '')).toEqual({ type: 'enter' });
    expect(keyToAction('Backspace', noMods, '')).toEqual({ type: 'backspace' });
    expect(keyToAction('Escape', noMods, '')).toEqual({ type: 'clearEntry' });
    expect(keyToAction('+', noMods, '')).toEqual({ type: 'op', op: '+' });
  });

  test('modifiers and unknown keys', () => {
    expect(keyToAction('z', { ctrl: true, meta: false }, '')).toEqual({ type: 'undo' });
    expect(keyToAction('z', { ctrl: false, meta: true }, '')).toEqual({ type: 'undo' });
    expect(keyToAction('c', { ctrl: true, meta: false }, '')).toBeNull();
    expect(keyToAction('1', { ctrl: false, meta: true }, '')).toBeNull();
    expect(keyToAction('Tab', noMods, '')).toBeNull();
    expect(keyToAction('ArrowLeft', noMods, '')).toBeNull();
    expect(keyToAction('*', noMods, '')).toBeNull();
  });
});
