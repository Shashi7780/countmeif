# The web app

Next.js. Runs on http://localhost:4320 and talks to the contract on BNB Testnet.

| Command (in `web/`) | What it does |
|---|---|
| `npm ci` | Installs the exact versions in the lockfile. Runs no install scripts. |
| `npm run build` then `npm start` | The app, on the real contract |
| `npm run build:test` then `npm run start:test` | The same app on port 4321, on a **test copy** of the contract that trusts our own proof key |
| `npm test` | Unit tests |

Copy `.env.example` to `.env.local` for account proofs. Everything else works without it.

## Where things are

- `kit/entry.js`: the only code that handles a number after it is chosen. It encrypts it and returns the result. Primus's logger is replaced with one that does nothing (`scripts/kit.mjs`).
- `lib/flow.ts`: every transaction, and picking up again after a reload. `lib/check.ts`: the public check. `lib/rule.ts`: the public rule.
- `lib/prove.ts` and `app/api/proof`: the server part that asks Primus for an account proof. It never sees an answer.
- `app/api/key`: asks Primus where its public key is, because Primus refuses browsers on other sites. The browser loads the key itself and checks its fingerprint.

## Browser tests (need Microsoft Edge and `start:test` running)

| File in `tests/e2e/` | What it proves |
|---|---|
| `states.mjs [0-2]` | Every screen state on a made-up chain, at 320, 390, 768, 1440px and at 200% text: right words, nothing cut off, axe |
| `keyboard.mjs`, `extras.mjs` | Keyboard, motion, headers, server refusals, creating for real, double clicks, text spacing, forced colours |
| `leak.mjs` | Whatever is chosen, the page sends, logs and stores the same things. `PLANT=net`, `log` or `store` adds a leak and must make it fail |
| `tamper.mjs` | The public check passes on true circles and fails on changed ones |
| `check.mjs` | The check page on five finished testnet circles: every line passes, and it never says so early |
| `testcircles.mjs` | The two labelled test circles on the real app. `BASE=https://...` tests a live site |
| `count.mjs <circle>` | Closes and counts a circle through the screen (spends test BNB) |
| `ask-primus.mjs` | Is Primus answering? One request from plain Node (spends test BNB) |
| `live.mjs forms` or `fails` | A whole circle on the real testnet through the screens (spends test BNB) |

`states`, `keyboard`, `leak` and `extras` use made-up GitHub people. `live` uses stand-in account proofs. None of that is in the app.

## Known limits

- Free BNB Testnet servers forget records after about an hour. The check page works out where to look and uses a slower server for older ones. See `docs/UI_REVIEW.md`.
- `npm audit` reports `elliptic`, brought in by Primus's account-proof kit. It runs only on the server.
