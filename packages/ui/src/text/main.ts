import { evaluate, formatCanonical, tokenize, toArray } from '@timecalc/engine';
import { currentContext } from '../context';

const input = document.getElementById('line') as HTMLInputElement;
const out = document.getElementById('out') as HTMLElement;

function label(level: number): string {
  return level === 0 ? 'X:' : level === 1 ? 'Y:' : `${level + 1}:`;
}

function run(): void {
  const line = input.value;
  const r = evaluate(line, currentContext());
  out.replaceChildren();
  if (r.ok) {
    const values = toArray(r.stack);
    if (values.length === 0) {
      out.append('(empty stack)');
      return;
    }
    // Bottom to top, X last.
    for (let i = values.length - 1; i >= 0; i--) {
      out.append(`${label(i)} ${formatCanonical(values[i]!)}\n`);
    }
    return;
  }
  const msg = document.createElement('div');
  msg.className = 'err';
  msg.textContent = `${r.error.code}: ${r.error.message}`;
  const tokens = document.createElement('div');
  tokenize(line).forEach((t, i) => {
    if (i > 0) tokens.append(' ');
    if (i === r.error.tokenIndex) {
      const m = document.createElement('mark');
      m.textContent = t;
      tokens.append(m);
    } else {
      tokens.append(t);
    }
  });
  out.append(msg, tokens);
}

input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.isComposing) run();
});
