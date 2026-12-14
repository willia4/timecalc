# Notes for coding agents

Commands, layout, keys and the values you can type are in [README.md](README.md). The design is in
`docs/superpowers/specs/`.

## UI conventions

### Never use the `disabled` attribute on buttons

iOS Safari zooms the page when a *real* disabled button (`<button disabled>`) is
double-tapped, and `touch-action: manipulation` does not prevent it (tested on an iPhone,
on the keys and on `html`/`body`). So a disabled button is faked:

- it stays a live button, with no `disabled` attribute and no `:disabled` CSS;
- it is marked `aria-disabled="true"` so assistive tech still reports it as unavailable;
- it gets the `is-disabled` class, which greys it out and turns off the pressed effect;
- its click handler does nothing.

On the keypad this is already wired up: give a `LayeredKey` (or its 2nd-layer face)
`disabled: true`, or let the 2nd layer blank it, and `looks()` in
`packages/ui/src/calc/Keypad.tsx` renders it this way, while `press()` in `layer.ts`
dispatches nothing for it. The rules for when each key is enabled live with the key
definitions in `keys.ts`, tested in `test/keys.test.ts`. A button outside that path must
follow the same four rules by hand.
