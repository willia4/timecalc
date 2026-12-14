# Keypad 2nd Layer — Design

Status: approved 2026-12-14. Short design (small change).

## Intent

Add a "2nd" shift key to the keypad, like a graphing calculator's, so more
actions fit without shrinking keys. First use: tomorrow and yesterday share
one key ("tmrw" on the default layer, "yest" on the 2nd layer).

## Behaviour (as decided)

- The top-left key becomes **2nd**. Its label uses a unique 2nd colour
  (orange), the same colour used for every 2nd-layer label.
- Pressing 2nd turns the layer on; pressing it again turns it off.
- With the layer on, pressing a key that has a 2nd action performs that
  action and turns the layer off.
- A key with a 2nd action shows both labels stacked: default on top, 2nd
  below in the 2nd colour.
- With the layer on:
  - every key without a 2nd action (top grid, number pad, enter, the 12h/24h
    key) shows no label and is disabled;
  - every key with a 2nd action drops its default label, its whole
    background becomes the 2nd colour, and its 2nd label switches to a
    contrasting "negative space" colour (white) readable on that background.
  - the 2nd key itself is filled with the 2nd colour so the active state is
    visible, and stays enabled.

## Layout (my call, approved)

Swap moves into the cell yest frees; every other key stays where it is.

```
[ 2nd ][  R↑  ][  R↓  ][ drop ]
[ undo][     AC/CE     ][  ⌫  ]
[today][tmrw/yest][ swap][ now ]
 ...rest unchanged...
```

## Other calls (mine, approved)

- Layer state is keypad-only UI state: not in `CalcState`, not persisted, not
  part of undo. A reload starts with it off.
- Physical keyboard input ignores the layer and leaves it as it is.
- Accessibility: the combined key's accessible name follows the active layer
  ("tmrw tomorrow" / "yest yesterday"); the 2nd key exposes `aria-pressed`.
  Disabled keys use the `disabled` attribute.
- The 2nd colour gets light and dark tokens like the other key colours.

## Approaches

- **A. Layer state in the keypad, with the press logic as a small pure
  function (chosen).** A key declares an optional second action; a pure
  helper decides, given the layer state and the key pressed, which action
  to dispatch and the next layer state. Unit-testable without a DOM, and
  keeps presentation state out of the calculator reducer.
- **B. Layer state in the `CalcState` reducer.** Testable too, but mixes a
  keypad-only concern into the state that text mode, storage and undo share.
- **C. CSS-only toggle.** Can't swap which action a key dispatches; rejected.

## Non-goals

- No other 2nd-layer actions yet beyond yest.
- No 2nd layer for the physical keyboard or text mode.

## Left to the builder

Exact orange values (must keep white text readable in both themes), the
stacked-label typography, and how the pure helper is named and shaped.
