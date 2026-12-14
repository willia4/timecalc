# TimeCalc

An offline RPN time calculator for your phone, delivered as a PWA.

<img src="screenshot.png" alt="TimeCalc on a phone in dark mode: three timestamps and intervals on the stack above the keypad, with orange 2nd-layer labels" width="320">

- Add an interval to a timestamp to get a new timestamp.
- Subtract two timestamps to get the interval between them.
- Add and subtract intervals to get a new interval.

It works with three kinds of value:

| Kind               | Example              | Meaning                                         |
| ------------------ | -------------------- | ----------------------------------------------- |
| Interval           | `2d3h4m`             | 2 days, 3 hours, 4 minutes                      |
| Relative timestamp | `today+3 14:15:16`   | three days from whatever today is, at 14:15:16  |
| Absolute timestamp | `2026-12-13 14:15:16`| a fixed date and time                           |

Arithmetic is `+` and `−` only. There are no time zones, and days are the largest unit.


## Using it

**The stack.** X is the bottom row, Y the one above it, and other rows are numbered with no max. 

**Entering values.** Type a value and press **enter** to push it onto the stack. **+**
and **−** combine Y and X. If you are typing a value when you press one, it is used as
X, so you can skip the last enter.

- Hours worked from 9:30 to 17:15: `17:15` enter `9:30` **−** gives `07:45`.
- Days until Christmas: `2026-12-25` enter **today** **−** gives `11d 00:00` (on 14 December).

The **date** key types the `-` between year, month and day. It pads one-digit months
and days, and adds the space before a time once the date is complete.

**The 2nd layer.** Press **2nd**, then a key with an orange label for its second action.
While 2nd is on, keys without one are blank.

| Key     | 2nd action | What it does                                                    |
| ------- | ---------- | --------------------------------------------------------------- |
| tmrw    | yest       | types `yesterday`                                               |
| undo    | redo       | redoes an undone change                                         |
| CHS     | ABS        | makes an interval X positive                                    |
| →abs    | →rel       | turns an absolute timestamp into one relative to today          |
| d h m s | →tot       | shows an interval X as a total, like `26.5h`, until the stack changes |
| 12h/24h | →int       | turns a →tot total back into a normal interval                  |
| enter   | about      | opens the about and help screen                                 |

Keys that can't do anything right now are greyed out. For example, **swap** needs two
values on the stack, and **drop** turns into **CE** while you are typing.

## Values you can type

| Input                       | Meaning                                  |
| --------------------------- | ---------------------------------------- |
| `1d2h3m4s`, `01:02:03:04`   | interval                                 |
| `14:30`, `0930`, `1:02 pm`  | time of day, today                       |
| `today`, `tomorrow`         | that day at 00:00                        |
| `tomorrow 09:00`            | that day at a time                       |
| `2026-11-14`, `2026-11-14 14:30` | absolute timestamp                  |

Offsets like `today+3` appear as results (for example `today` plus `3d`), but you
can't type them, because **+** always adds.

## Keyboard

On a computer, digits, letters, `:` and space type into the entry.

| Key                                  | Does            |
| ------------------------------------ | --------------- |
| Enter                                | enter           |
| `+`, `-`                             | plus, minus     |
| Backspace                            | backspace       |
| Escape                               | clear the entry |
| Ctrl+Z / ⌘Z                          | undo            |
| Ctrl+Shift+Z / ⌘⇧Z, Ctrl+Y           | redo            |

`-` after a year or month, and space after a full date, act like the date key.

## Development

npm workspaces: `packages/engine` is a pure TypeScript engine with no clock, DOM or
storage access. `packages/ui` is the Vite + Preact keypad app and PWA. Agent
conventions are in [AGENTS.md](AGENTS.md).

Volta pins Node in `package.json`. Then:

```
npm install
```

| Command                                  | What it does                                            |
| ---------------------------------------- | ------------------------------------------------------- |
| `npm test`                               | typecheck + all tests                                   |
| `npm run coverage`                       | tests with engine coverage thresholds                   |
| `npm run dev`                            | dev server                                              |
| `npm run build:debug`                    | debug build into `dist-debug/`                          |
| `npm run build`                          | typecheck, tests with coverage, then production `dist/` |
| `npm run preview`                        | serve the built `dist/`                                 |
| `npm run dev:lan`, `npm run preview:lan` | same, but reachable from other devices on your network  |

Over plain `http://` from another device the app works, but the browser will not
register the service worker (that needs `https://` or `localhost`), so offline mode
and installing can't be tested that way.

## Releases and deploying

[CI](.github/workflows/ci.yml) runs `npm run build` (typecheck, tests, coverage
thresholds and the production build) on every push to `main` and every pull request.

To release, push a version tag:

```
git tag v1.0.0
git push origin v1.0.0
```

The [release workflow](.github/workflows/release.yml) builds the app and publishes a
GitHub Release with `timecalc-v1.0.0.zip` attached. The zip holds one `timecalc/`
folder.

To deploy, unzip it into any static host's web root to serve the app at `/timecalc/`,
or copy the folder's contents anywhere else. Every path in the build is relative, so
it works at the site root or under any subpath. Link to it with the trailing slash
(`/timecalc/`, not `/timecalc`). Installed copies pick up a new release by themselves
the next time they're opened.

## How it was made

TimeCalc was designed by [James Williams](https://jameswilliams.me) and written by
[Claude](https://www.anthropic.com/claude).

Claude wrote 100% of the code, tests and documentation, and helped iterate on the
design. 

## License

Released into the public domain under [the Unlicense](LICENSE). Code written by an AI
is probably not copyrightable in the US anyway; the Unlicense makes the rest public
domain too.
