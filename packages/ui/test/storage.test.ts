// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { empty, size } from '@timecalc/engine';
import { loadClock, loadStack, saveClock, saveStack } from '../src/storage';
import { stackOf } from './helpers';

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe('storage', () => {
  test('stack round-trips', () => {
    saveStack(stackOf('1h', '2026-11-14'));
    expect(size(loadStack())).toBe(2);
  });

  test('missing key gives empty', () => {
    expect(loadStack()).toBe(empty);
  });

  test('loadStack survives garbage and throwing storage', () => {
    localStorage.setItem('timecalc.stack', '{oops');
    expect(loadStack()).toBe(empty);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    expect(loadStack()).toBe(empty);
    expect(loadClock()).toBe('24h');
  });

  test('save swallows errors', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    expect(() => saveStack(stackOf('1h'))).not.toThrow();
    expect(() => saveClock('12h')).not.toThrow();
  });

  test('clock defaults to 24h and round-trips', () => {
    expect(loadClock()).toBe('24h');
    saveClock('12h');
    expect(loadClock()).toBe('12h');
    localStorage.setItem('timecalc.clock', 'bogus');
    expect(loadClock()).toBe('24h');
  });
});
