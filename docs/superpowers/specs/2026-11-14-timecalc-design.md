# TimeCalc — Design

Date: 2026-11-14
Status: draft, awaiting approval

## Intent

TimeCalc is an RPN calculator for time. The UI is mostly a necessary evil. The
interesting part is a small, pure, thoroughly tested **calculation engine**
that adds and subtracts intervals and timestamps. The app is mobile-first
(Safari on iPhone is the main target), should be usable on a desktop, works
offline, and is just static files with no backend.

## Goals

- A PWA built from static files: installable, works offline, and deployable by
  copying a folder to any web server.
- Three value types (interval, relative timestamp, absolute timestamp) with
  addition, subtraction, and a few unary operations.
- The engine is TypeScript, written in a functional style, deterministic, and
  has a full test suite.
- The engine and UI are kept decoupled, and a second UI (`text.html`) proves
  it: you type an RPN expression and get the result.
- Simple commands: build and test, run a debug build locally, and produce a
  release build.

## Non-goals

- Time zones, DST, and leap seconds.
- Weeks, months, or years as units of arithmetic. Days are the largest unit.
- Precision below a second.
- Multiplication, division, or any other arithmetic.
- A backend, accounts, or sync.
- A CI/CD pipeline. *(Later reversed: GitHub Actions now run the tests on every push
  and pull request, and build a release zip for each version tag. Deploying stays
  manual.)*

## Anti-goals (failure even if it "works")

- The engine reads the clock, touches the DOM, or touches storage.
- A relative timestamp is converted to absolute any earlier than strictly
  necessary. That includes on save: a stored "tomorrow" means the viewer's
  tomorrow when the stack is reopened.
- Time logic leaks into the UI. The UI only formats, collects keystrokes, and
  calls the engine.
- We end up writing our own calendar library.

## Approaches considered

- **A. Our own small value types, with Temporal used only for calendar math.
  (Chosen.)** The types enforce our rules (integer seconds, no weeks or
  months, time of day always normalized). Temporal handles date arithmetic and
  ISO date parsing and formatting.
- **B. Use Temporal types directly** (`Duration`, `PlainDateTime`). Rejected.
  `Duration` carries month, week, and sub-second fields. It doesn't balance
  units by itself (`PT25H` stays 25 hours), and its balancing rules are
  subtle. Relative timestamps would need a custom type anyway.
- **C. Our own day-count math with no Temporal.** Rejected. It means writing
  the calendar library we said we don't want.

**Integers:** fields are JS `number`s, restricted to safe integers. BigInt was
considered and rejected. Every value fits easily (years 0001–9999 span about
3.2 × 10¹¹ seconds, far below 2⁵³), and BigInt doesn't work with Temporal or
JSON.

## Value types (engine)

All values are immutable (frozen) plain objects with a `kind` tag.

| Type | Fields | Invariants |
|---|---|---|
| `Interval` | `seconds` | safe integer; may be negative |
| `Relative` | `dayOffset`, `timeOfDay` | `dayOffset` integer (0 = today, 1 = tomorrow, −1 = yesterday); `timeOfDay` integer in [0, 86399] |
| `Absolute` | `date` (`Temporal.PlainDate`), `timeOfDay` | year in 0001–9999; `timeOfDay` in [0, 86399] |

- Intervals store total seconds. Splitting into days, hours, and so on is done
  only for display.
- Timestamps normalize on every operation. `today 23:00` + `2h` = `tomorrow
  01:00`, and the same carry applies to absolute dates through Temporal.
- Temporal comes from `temporal-polyfill`, imported as a ponyfill (not a
  global patch), so every browser runs the same code. Only the engine imports
  it.

## Operations

In RPN, `a b op` means `a op b`. X is the top of the stack and Y is the one
below it. I = interval, R = relative, A = absolute, T = either timestamp.

| Operation | Result |
|---|---|
| `I I +` / `I I −` | I |
| `T I +` / `I T +` | T (same kind as the timestamp) |
| `T I −` | T |
| `I T −` | **swapped**: computed as `T − I`, giving T. This is the only swapped case. |
| `R R −` / `A A −` | I = Y − X (may be negative) |
| `A R −` / `R A −` | the R is converted to A at that moment, then `A A −`, giving I |
| `T T +` | error |
| `neg` (+/− key) | I → negated I; timestamp → error |
| `abs` | I → \|I\|; timestamp → error |
| `→abs` | R → A using today's date; A → unchanged |
| `→rel` | A → R relative to today; R → unchanged |
| `now` | pushes `R(0, current time of day)` |

**Context:** operations that need the date or time (`now`, `→abs`, `→rel`, and
mixed subtraction) receive `{ today: PlainDate, timeOfDay: number }` as an
argument. The UI supplies it at the moment of the call. The engine never asks
for it. Every other operation ignores it.

**Range errors:** a result outside years 0001–9999, or an interval beyond a
safe integer, is an error.

## Stack

- The stack is a persistent linked list: an immutable node holding a value and
  a pointer to the rest. Pushing and popping share structure, so nothing is
  ever copied.
- Every operation is a pure function `(stack, context) → Result<Stack>`. An
  error leaves the stack unchanged and carries a code and a readable message.
- Stack operations:
  - **enter / dup**, **drop**, **swap**, **clear**
  - **roll up / roll down**: rotate the whole stack, wrapping around. *Builder's
    call:* roll down moves X to the bottom; roll up moves the bottom to X.
  - **undo**: the UI keeps the list of previous stacks. Old stacks stay valid,
    so undo is just going back one. *My call:* undo history is kept for the
    session only, up to 100 steps, and is not saved.
- **Persistence:** the UI saves the current stack to `localStorage` in a JSON
  form that the engine serializes and deserializes. Relative values are saved
  as relative. Absolute dates are saved as ISO strings.

## Text syntax (engine owns parsing and formatting)

The parser and formatters live in the engine, and both UIs use them. There
are two formatters (my call):

- **`formatCanonical`** writes the input syntax below, e.g. `1d1h30m`,
  `tomorrow 09:00`, `2026-11-14 14:30`. Its output always parses back to the
  same value: `parse(formatCanonical(v)) = v`. `text.html` shows results in
  this form so they can be pasted back in.
- **`formatDisplay`** is the nicer form the main UI shows (below). It is not
  meant to be parsed. The saved stack uses JSON, not either text form.

- **Interval:** an optional `-`, then any of these forms. All three examples
  below mean 1 day, 2 hours, 3 minutes, 4 seconds:
  - units in d, h, m, s order, any subset: `1d2h3m4s`, `-45m`, `90s`
  - four colon-separated groups `D:HH:MM:SS`: `01:02:03:04`
  - explicit days, then a colon and the clock part: `1d:02:03:04`

  A bare number of 1–2 digits is an error, so "is 90 seconds or minutes?"
  never comes up.
- **Time of day:** on its own it means `today` at that time. Any of these
  forms:
  - `H:MM` or `H:MM:SS`, 24-hour clock: `01:02`, `13:02`
  - exactly four digits `HHMM`: `0102`, `1302`, `0930`. A run of digits
    with no punctuation and any other length (`930`, `130205`) is an error.
    A four-digit string is checked like any other time, so `2026` is 20:26
    and `2460` is an error.
  - 12-hour clock with an `am`/`pm` suffix: `01:02am`, `01:02pm`.
    `12:xxam` is just after midnight and `12:xxpm` is just after noon. An
    hour above 12 with a suffix is an error.

  So `01:02`, `01:02am`, and `0102` are all 01:02, and `13:02`, `01:02pm`,
  and `1302` are all 13:02. Hours above 23 and minutes or seconds above 59
  are errors in every time-of-day form.

The text syntax is strict and doesn't depend on any mode. Colon forms with
two or three groups are always times of day, and four groups are always an
interval. A keypad mode switch only affects how the keypad builds its entry
text.

*Future idea, not in scope now:* type prefixes such as `i2:30` (an interval
of 2 minutes 30 seconds) and `t2:30` (02:30 am).
- **Relative:** `today`, `tomorrow`, `yesterday`, `today+N`, `today-N`,
  optionally followed by a time. If no time is given, it's 00:00.
- **Absolute:** `YYYY-MM-DD`, optionally followed by a time (separated by a
  space or `T`). If no time is given, it's 00:00.
- **`now`**
- **Operators and commands:** `+`, `-` (only when the token is exactly `-`),
  `neg`, `abs`, `toabs`, `torel`, `dup`, `drop`, `swap`, `clear`, `rollup`,
  `rolldown`.
- **Tokenizing:** split on whitespace. A day token immediately followed by a
  time token is joined into one timestamp, so `tomorrow 09:00` means one
  value, exactly as displayed.

**Display format (`formatDisplay`, my call):**
- Intervals: `[-][Nd ]HH:MM[:SS]`. Days are shown only when non-zero, and
  seconds only when non-zero. Examples: `1d 01:00`, `-02:30`, `00:00:45`.
- Relative timestamps: `yesterday`, `today`, `tomorrow`, or `today+N` /
  `today-N`, followed by the time.
- Absolute timestamps: `YYYY-MM-DD HH:MM[:SS]`.
- Clock style: `formatDisplay` takes a `{ clock: '24h' | '12h' }` option. In
  12-hour style, times show as `1:02 pm`. This only affects timestamps;
  intervals always use the form above. The main UI has a display setting for
  it, saved per viewer in `localStorage`. The default is 24-hour (my call).
- `formatCanonical` and `text.html` always output 24-hour times, even though
  12-hour input is accepted.

## UIs

**`index.html`, the main calculator (Preact):**
- A display showing the stack, with X at the bottom; deeper levels scroll.
- An entry line holding the text being typed.
- A keypad.

The keypad builds a text string, and the engine's parser interprets it, so
the two UIs can never disagree about what input means. Pressing an operation
while text is being typed first pushes that entry and then applies the
operation. Enter with an empty entry duplicates X.

The keypad has to cover all of the following. The exact layout is the
builder's call.
- digits, `:`, unit keys (d, h, m, s), and keys for today, tomorrow,
  yesterday, now, and date entry
- + and −, +/−, ABS, →abs, →rel
- enter, drop, swap, roll up, roll down, clear, undo, backspace

**Entry is expected to change.** How entry works on the keypad will be
iterated on by trying it. A mode switch (for example, interval vs.
timestamp entry) is the leading idea. A mode only changes the text the
keypad builds; the engine's grammar stays strict and has no mode. The keypad
rules below are a starting point, not a commitment.

**Typing `-` (my call).** `-` is both the subtraction key and part of some
inputs, so:
- **Negative intervals:** pressing +/− while an interval is being typed
  toggles a leading `-` on the entry text, like the CHS key on an HP
  calculator. With nothing being typed, +/− is the `neg` operation.
- **Dates:** the date key inserts the `-` separator, so a date is typed as
  `2026` date `11` date `14`.
- **`today+N` / `today-N`:** there is no keypad entry for these. Use
  `today 3d +` instead. The text syntax still accepts them.
- **Physical keyboard:** `-` is inserted as text only when the entry so far
  is `YYYY` or `YYYY-MM`. Otherwise it is the subtraction operation. `+` is
  always the addition operation.

Mobile portrait comes first. On a desktop the layout is centered with a
maximum width (the builder may move the stack beside the keypad on wide
screens), and the keyboard works: digits, operators, Enter, Backspace, and
Ctrl/Cmd+Z.

**`text.html`, the decoupling check (plain TS or Preact):**
- One input line. Each evaluation starts from an empty stack, runs the
  tokens, and shows the resulting stack, or the error and which token caused
  it.
- Its stack is not saved. Its context is the real clock.

**PWA:** `vite-plugin-pwa` handles the manifest and a service worker that
caches all assets so the app works offline. Placeholder icons are fine for
now.

**Hosting (my call):** the release build uses relative paths (Vite
`base: './'`, with the manifest and service worker scoped to match). The
same `dist/` folder then works at a domain root or under a subpath like
`/tools/timecalc/`.

## Project layout and tools

- Node is pinned with Volta to the current LTS (24) in the root
  `package.json`.
- npm workspaces:
  - `packages/engine`: TypeScript library with no DOM and one dependency
    (`temporal-polyfill`).
  - `packages/ui`: Vite multi-page app (`index.html`, `text.html`) with Preact
    and `vite-plugin-pwa`. It depends on the engine.
- TypeScript in strict mode.
- **Tests:**
  - The engine gets Vitest unit tests and `fast-check` property tests.
    Examples of properties: `(t + i) − i = t`, `(t + i) − t = i`, `neg(neg(i))
    = i`, `parse(formatCanonical(v)) = v`, and normalization invariants
    always hold.
  - The engine targets about 100% branch coverage.
  - UI tests are light and left to the builder.
- **Commands (from the root):**
  - `npm test`: type-check plus all tests.
  - `npm run dev`: Vite dev server.
  - `npm run build:debug`: unminified build with sourcemaps in `dist-debug/`.
  - `npm run build`: runs tests, then builds the minified release into
    `dist/`, ready to copy to a server.
  - `npm run preview`: serves `dist/` locally.

## Left to the builder

- The exact keypad layout and visual design.
- Error codes and message wording.
- Whether `text.html` uses Preact.
- How the stack display handles very deep stacks.
- Internal module structure within each package.
