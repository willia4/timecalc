# TimeCalc

An offline RPN (stack-based) time calculator, delivered as a PWA. It works with
intervals (`1d2h3m4s`), relative timestamps (`today 14:30`, `tomorrow`) and
absolute timestamps (`2026-11-14 14:30`). Arithmetic is `+` and `-` only.

Two pages share one engine:

- `index.html` - the keypad calculator.
- `text.html` - a text page where you type a whole RPN line and press Enter.

The design is described in
[docs/superpowers/specs/2026-11-14-timecalc-design.md](docs/superpowers/specs/2026-11-14-timecalc-design.md).

## Layout

npm workspaces: `packages/engine` (pure TypeScript engine) and `packages/ui`
(Vite + Preact, text page, PWA).

## Setup

Volta pins Node in `package.json`. Then:

```
npm install
```

## Commands

| Command               | What it does                                              |
| --------------------- | --------------------------------------------------------- |
| `npm test`            | typecheck + all tests                                     |
| `npm run coverage`    | tests with engine coverage thresholds                     |
| `npm run dev`         | dev server                                                |
| `npm run build:debug` | debug build into `dist-debug/`                            |
| `npm run build`       | typecheck, tests with coverage, then production `dist/`   |
| `npm run preview`     | serve the built `dist/`                                   |
| `npm run dev:lan`, `npm run preview:lan` | same, but reachable from other devices on your network |

Over plain `http://` from another device the app works, but the browser will not
register the service worker (that needs `https://` or `localhost`), so offline
mode and installing can't be tested that way.

## Deployment

Copy `dist/` to any static host, at the site root or under a subpath.

## Text syntax

Tokens are separated by spaces; each value is pushed, each operator acts on the stack.

| Input                    | Meaning                         |
| ------------------------ | ------------------------------- |
| `1d2h3m4s`, `01:02:03:04`| interval                        |
| `0930`, `1:02pm`         | time of day (relative)          |
| `today`, `tomorrow`      | relative day                    |
| `tomorrow 09:00`         | relative day with time          |
| `today+3`                | day offset                      |
| `2026-11-14 14:30`       | absolute timestamp              |
| `now`                    | current time of day             |

Operators: `+ - neg abs toabs torel dup drop swap clear rollup rolldown`.

Example: `today 09:00 1h30m +` gives `today 10:30`.
