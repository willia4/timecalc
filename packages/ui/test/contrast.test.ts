import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';

const css = readFileSync(resolve(import.meta.dirname, '../src/calc/styles.css'), 'utf8');

/** Every value of a custom property in file order: [light, dark]. */
function tokens(name: string): string[] {
  return [...css.matchAll(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{3,6})`, 'g'))].map((m) => m[1] as string);
}

function luminance(hex: string): number {
  const h = hex.length === 4 ? hex.replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3') : hex;
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

describe('2nd-layer colours', () => {
  test('2nd-layer label on the filled 2nd colour meets 4.5:1 in light and dark', () => {
    const fills = tokens('--key-second-bg');
    const fgs = tokens('--key-second-fg');
    expect(fills).toHaveLength(2);
    fills.forEach((fill, i) => expect(contrast(fgs[i] as string, fill)).toBeGreaterThanOrEqual(4.5));
  });
});
