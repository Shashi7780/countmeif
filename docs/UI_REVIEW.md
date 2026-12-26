# Screen review, 26 December 2026

Last full pass: 26 December 2026, 23:03 UTC, all tests on one build. After that one sentence changed, and the answer screens and keyboard tests were run again. A new check looks for stray text such as a lone "0" on every screen.

Checked in Microsoft Edge, with the real app in `web/`. Pictures: `docs/review/<state>-<width>.png` at 320, 390 and 1440px. Test results: `web/tests/results/`. How to run each test: `web/README.md`.

**What was real and what was not.** The screen pictures use made-up people on a made-up chain, so that every state could be reached. The live runs use BNB Testnet, Primus's real encryption and a **test copy** of the contract whose account proofs are signed by our own key. No circle has run yet with real GitHub accounts on the final contract.

## Problems found, worst first

| Grade | Problem | State |
|---|---|---|
| P0 | The check page said "All checks passed" for a moment **before checking anything** | Fixed. `check.mjs` failed before and passes after |
| P0 | One missing name was always called "said no". If someone stayed silent, that person may have picked "all of us" | Fixed. Tested against every possible set of answers for five circle shapes |
| P1 | If Primus never answered, a person could only press "Finish sending" for ever | Fixed: "Choose and send again", and a warning before paying when Primus is silent |
| P1 | If the wallet lost its reply while creating, a second circle could be made | Fixed: the app looks on the chain first (`extras.mjs`) |
| P1 | Primus's kit wrote log lines in the browser. None held a number, but it can | Fixed: its logger is replaced by one that does nothing (`leak.mjs`) |
| P1 | 200% text on a phone pushed three screens sideways | Fixed (`states.mjs`) |
| P1 | The check page needed records that the fast free server forgets after about an hour, so real circles would have shown "Not checked" | Fixed for most people, with no contract change. Primus's hidden values carry their block number, so the page knows where to look (all five finished circles, `check.mjs`). See the limit below |
| P1 | A late answer from Primus could have been missed, so the person would pay again | Changed: the app searches the first hour after the request and the last hour. The search itself was tried on two old requests. **Not tried in a live run**, because Primus is silent |
| P2 | "accepts a group of 8 or fewer, and 9 people are in" contradicted itself | Reworded. Seen only on real circles where the two numbers are equal; a larger group has not been shown yet |
| P2 | The advice to use a new wallet vanished once a wallet was connected | Fixed: repeated on the proof step |
| P2 | Advice looked like an error; "Try it" was out of line; the demo result was off screen on phones | Fixed |
| P2, open | Someone who proved an account more than about 45 minutes before answering, or never answered, is searched for slowly: about 10 s for each hour, up to about one day back. Beyond that the line says "Not checked", never "Passed" | A contract that stores the block of each proof would end this. Not changed without a decision |
| P2, open | `npm audit` reports known problems in `elliptic`, which Primus's account-proof kit brings in through ethers 5. It runs only on the server | No fixed version from Primus |
| P3 | 30 people make a long page on a phone | Accepted |

## Live runs on BNB Testnet (test copy `0xb717921F425FE4816B5ea5aCBE970dd665E23511`)

| Run | Result |
|---|---|
| Circle 3, three people through the screens | Answered, changed twice, opened own answer (right number), rejected once in the wallet, reloaded half way. Counted in 22 s, 2 people in. The count was finished by a second script, because the first test wallet had run out of test BNB |
| Circles 4 and 5, meant to test "not enough" | **Not the test we wanted.** Primus stopped checking encrypted answers, so only one of three answers (circle 4) and none (circle 5) got in. The app said Primus was silent. Both were then closed through the screen and ended as "Not enough this time" **without any encrypted count** |
| Primus, asked once from a plain Node script, not the app | No answer either (request 2340, 21:21:00 UTC, still none at 21:28:09). Every unanswered request, 2335 to 2340, is ours, and we saw none from anyone else, so we cannot say if Primus is down for all |
| Circles 6 to 14 | Test circles created through the screen. The test checks one is read back word for word |
| The same circles 1 and 2, shown on the real app as labelled test circles | Every line passes there too, and no GitHub name is looked up (`testcircles.mjs`) |
| The live site, https://countmeif.vercel.app, 26 December 2026, 22:52 UTC | Both test circles pass every check. Primus's keys load and match, and one number was really encrypted there in 6 s. Bad requests to the server are refused. **Not tried there:** a real account proof, and sending an answer |
| Public check of circles 1 to 5 in the browser | Every line passes, in 3 to 15 s (`check.mjs`). Changed copies of 1 and 2 fail (`tamper.mjs`) |
| Account proof made inside the web server | Three real proofs, 6.8 to 9.5 s. One checked: signed by the Primus key our contract trusts |

**The circle 3 run is older than the current code.** Waiting for Primus and the encryption kit's logger changed after it. Answering, counting with an encrypted count and opening your own answer must be run again when Primus answers.

Times: proving 2 to 7 s (stand-in proof), answering 10 to 12 s, opening your own answer 6 s.

## UX checklist (UX 15)

| Item | Result | Evidence |
|---|---|---|
| Search, filters, comparing, returning to a list, recommendations | Not applicable | There is no catalogue |
| Important differences, values and limits are clear | Pass | `answer-choose`, `answer-review` |
| Essential facts are not hidden | Pass | No folded panels (`circle-open`) |
| An action is acknowledged, and the result matches the real state | Pass | `live.mjs`, `extras.mjs`, `check.mjs` |
| Loading, ready, error, empty, partial, old and pending look different | Pass | 57 states in `states.mjs` |
| Patient, specific validation next to its field | Pass | `create-errors`, `answer-gist-text` |
| Errors give known facts and a next step | Pass | `components/Problem.tsx` |
| Choices stay coherent, going back keeps them | Pass | `keyboard.mjs` |
| Ready results are not delayed; progress is real | Pass | No timers. Steps come from the chain, MB from the download |
| One failed part does not break the page | Pass | `answer-key-fails`, `circle-old-copy` |
| Old or unknown is never shown as done | Pass, after the first fix above | `check.mjs`, `circle-old-copy`, `answer-half-sent` |
| Retry and double clicks are safe | Pass for creating, answering and reloading. **Not tested** for two people counting at once | `extras.mjs`, `live.mjs` |
| Target size, keyboard, focus, zoom, reduced motion | Pass | `states.mjs`, `keyboard.mjs` |
| Screen reader | **Not tested** | |
| Hover not needed, nothing covers focus | Pass | No hover-only parts, nothing sticky |
| Dates in the visitor's zone, zone written out | Pass | `circle-open` |
| Made-up things are labelled, no false urgency | Pass | `home` |
| Nothing pretends to work | Pass | Every button in `states.mjs`, `keyboard.mjs` and `live.mjs` does what it says; the demo is labelled |

## UI checklist (UI 22)

| Item | Result | Evidence |
|---|---|---|
| One main region and action; shared alignment; grouping | Pass | `circle-open`, `home` |
| Pictures carry meaning, look is our own | Pass | Chairs show who is in |
| Same parts for same things; nothing important cut off | Pass | `states.mjs` measures it |
| No made-up ratings, urgency or promises | Pass | `home`, `circle-open` |
| States look different, labels stay visible, errors stay | Pass | `create-filled`, `create-errors`, `circle-could-not-count` |
| Loading does not move the page | **Partly.** The circle replaces a short loading page | `circle-loading` |
| Motion is short, with a purpose, and off when asked | Pass | Everyone at the same moment (`keyboard.mjs`) |
| Forced colours | Pass in Edge's emulation, not on a real high-contrast system | `extras.mjs` measures the colours; `forced-choose`, `forced-formed` |
| Long text, 200% text, wide spacing, 320px | Pass | `states.mjs`, `extras.mjs` |
| Dialogs and sticky layers | Not applicable | There are none |
| Colour contrast | Pass | axe in `states.mjs`. It cannot judge text on the floor, so we computed it: white 8.1, soft white 6.6, yellow 5.6 to 1. Fields and focus are at least 3.5. Chair lines on the floor are 2.1, so "In" is always also written |

## No number leaves the page

`leak.mjs` answers four times with four different choices and compares everything the page sends, logs, stores and puts in its address. Only the encrypted bytes differ, and their size is the same. When we planted a leak on purpose (network, log, storage), the test caught each one. This does not cover browser extensions, the wallet itself, or someone looking at the screen.

## Not tested

Screen readers, real phones, wallets such as MetaMask or Rabby (a test wallet stands in for them), Firefox, Safari, slow or old devices, 30 real people, two people counting at the same moment, any circle longer than a few hours, a real account proof accepted by the final contract, and a late answer from Primus.
