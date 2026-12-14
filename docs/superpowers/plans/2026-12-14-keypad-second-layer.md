# Keypad 2nd Layer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a "2nd" shift key to the keypad, with tomorrow/yesterday sharing one key as the first 2nd-layer action.

**Architecture:** Keys may declare an optional second action. A small pure module (`layer.ts`) decides what a press dispatches and how each key looks for a given layer state; `Keypad.tsx` holds the layer flag in `useState` and renders from those decisions. Nothing touches the engine or the `CalcState` reducer.

**Tech Stack:** TypeScript, Preact, Vitest (existing `packages/ui` setup).

**Spec:** `docs/superpowers/specs/2026-12-14-keypad-second-layer-design.md`

## Global Constraints

- The 2nd key is top-left; swap moves to the cell after tmrw/yest. Row 3 is `today | tmrw/yest | swap | now`. All other keys keep their cells.
- One 2nd colour (orange) for the 2nd key's label and every 2nd-layer label; light and dark tokens, white text readable on it in both themes.
- Layer on: keys without a second action show no label and are `disabled` (top grid, number pad, enter, 12h/24h key). Keys with one show only the second label, white on a 2nd-colour background. The 2nd key is filled with the 2nd colour, stays enabled, and has `aria-pressed`.
- Pressing a second action dispatches it and turns the layer off. Pressing 2nd again turns it off.
- Layer state is keypad-only: not in `CalcState`, not persisted, not in undo. The physical keyboard ignores it and leaves it unchanged.
- Combined key accessible name: `tmrw tomorrow` with the layer off, `yest yesterday` with it on.
- The keypad must still fit at 320×568 (keys may shrink to the existing 34px floor).

## Review Focus

1. Stacked labels in a 34px-tall key on a 320×568 screen: both labels must stay inside the key (checked in Task 2's browser step).
2. Tapping a blank, disabled key while the layer is on: nothing happens and the layer stays on (Task 1 test `press on a key without a second action does nothing`).
3. The CE/AC key while the layer is on: blank and disabled whichever of CE/AC it would show (covered by the generic face test plus Task 2's browser check).
4. Typing on the physical keyboard while the layer is on: the character goes into the entry and the layer stays on (Task 2 browser step).
5. The entry changing while the layer is on (re-render through `hasEntry`) must not reset the layer (Task 2 browser step: turn 2nd on after typing, then press yest).

---

### Task 1: Pure layer logic

**Files:**
- Create: `packages/ui/src/calc/layer.ts`
- Test: `packages/ui/test/layer.test.ts`

**Interfaces:**
- Consumes: `Action` from `packages/ui/src/calc/state.ts`.
- Produces:
  ```ts
  export interface Face { label: string; aria: string; action: Action }
  export interface LayeredKey extends Face { cls: string; second?: Face }
  export interface KeyView {
    primary: string | null;   // default-layer label to show, or null
    second: string | null;    // 2nd-layer label to show, or null
    aria: string;
    disabled: boolean;
    cls: string;              // key.cls, plus ' second-active' when the layer is on and the key has a second action
  }
  export function press(layerOn: boolean, key: LayeredKey): { dispatch: Action | null; layerOn: boolean };
  export function view(layerOn: boolean, key: LayeredKey): KeyView;
  ```

- [ ] **Step 1: Write the failing tests** in `test/layer.test.ts`, using these fixtures:

```ts
const tmrw: LayeredKey = {
  label: 'tmrw', aria: 'tmrw tomorrow', cls: '',
  action: { type: 'insert', text: 'tomorrow ' },
  second: { label: 'yest', aria: 'yest yesterday', action: { type: 'insert', text: 'yesterday ' } },
};
const seven: LayeredKey = { label: '7', aria: '7', cls: '', action: { type: 'insert', text: '7' } };
```

Tests and assertions:
- `press with the layer off dispatches the default action`: `press(false, tmrw)` → `{ dispatch: tmrw.action, layerOn: false }`.
- `press with the layer on dispatches the second action and turns the layer off`: `press(true, tmrw)` → `{ dispatch: tmrw.second!.action, layerOn: false }`.
- `press on a key without a second action does nothing`: `press(true, seven)` → `{ dispatch: null, layerOn: true }`.
- `view with the layer off shows both labels`: `view(false, tmrw)` → `{ primary: 'tmrw', second: 'yest', aria: 'tmrw tomorrow', disabled: false, cls: '' }`; `view(false, seven)` → `{ primary: '7', second: null, aria: '7', disabled: false, cls: '' }`.
- `view with the layer on shows only the second label`: `view(true, tmrw)` → `{ primary: null, second: 'yest', aria: 'yest yesterday', disabled: false, cls: ' second-active' }`.
- `view with the layer on blanks and disables keys without a second action`: `view(true, seven)` → `{ primary: null, second: null, aria: '7', disabled: true, cls: '' }`.

- [ ] **Step 2: Run** `npx vitest run packages/ui/test/layer.test.ts` — expect FAIL (module not found).

- [ ] **Step 3: Implement `press` and `view`** in `packages/ui/src/calc/layer.ts` to the interface above.

- [ ] **Step 4: Run** `npm test` — expect all tests to pass and the typecheck to be clean.

- [ ] **Step 5: Commit** `layer.ts` and `layer.test.ts`: "Add keypad 2nd-layer press and view logic".

### Task 2: 2nd key, combined tmrw/yest key, styles

**Files:**
- Modify: `packages/ui/src/calc/Keypad.tsx`
- Modify: `packages/ui/src/calc/styles.css`

**Interfaces:**
- Consumes: `LayeredKey`, `press`, `view` from Task 1. `Keypad` props stay `{ clock, hasEntry, onAction, onToggleClock }`.

- [ ] **Step 1: Keypad changes**
  - Replace the local `Key` type with `LayeredKey`.
  - Top grid order: 2nd key first; drop the separate `swap` at the front and `yest`; the combined key `tmrw` (second: `yest`, inserting `yesterday `) sits after `today`, followed by `swap`, then `now`.
  - Hold `const [layerOn, setLayerOn] = useState(false)`. The 2nd key: label `2nd`, class `key second-key` (plus `on` while the layer is on), `aria-label="2nd"`, `aria-pressed={layerOn}`, toggles `layerOn`.
  - Every other key, including the 12h/24h key and enter, renders from `view(layerOn, key)`: `disabled` attribute, `aria-label` from the view, and a `<span class="primary">` / `<span class="second">` for each non-null label. Clicks go through `press`, dispatching `dispatch` when non-null and setting `layerOn`. The 12h/24h key and enter have no second action, so they are blank and disabled while the layer is on.

- [ ] **Step 2: Styles** in `styles.css`
  - Tokens `--key-second` and `--key-second-fg` in both the light `:root` and the dark block (orange; `--key-second-fg: #fff`).
  - `.key` lays its spans out as a centred column (stacked labels); `.key .second` uses `color: var(--key-second)` and a smaller size so both fit in a 34px key.
  - `.second-key` label in `var(--key-second)`; `.second-key.on` filled with `var(--key-second)`, text `var(--key-second-fg)`, transparent border.
  - `.key.second-active` filled with `var(--key-second)`, its `.second` label `var(--key-second-fg)`.
  - `.key:disabled` keeps its normal background with no `:active` effect and the default cursor.

- [ ] **Step 3: Run** `npm test` — expect all tests to pass.

- [ ] **Step 4: Browser check** (`npm run dev`), light and dark:
  - Layout matches Global Constraints row 1 and row 3.
  - The combined key shows `tmrw` above `yest`, with `yest` orange.
  - Tap 2nd: every other key goes blank and disabled, the combined key turns orange with white `yest`, and the 2nd key is filled.
  - Tap yest: the entry gets `yesterday ` and the layer turns off.
  - Tap 2nd twice: the layer turns off.
  - Tap 2nd and type `5` on the physical keyboard: the entry gets `5` and the layer stays on. Then tap yest: it works.
  - At 320×568, both labels sit inside the combined key and the keypad fits without vertical scroll.

- [ ] **Step 5: Commit** `Keypad.tsx` and `styles.css`: "Add 2nd key and combined tmrw/yest key".
