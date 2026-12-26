# Screens and their states

Written before any screen is coded. "Seen" is what the person sees. "Next" is what they can do.

## Rules for every screen

- Each fact has one source: the contract. If we could not read it, say so. Never show an old or guessed state as current.
- A failed part says what happened beside itself. The rest of the page stays usable.
- Public words for a circle: *open*, *deadline passed, not counted yet*, *counting*, *group formed*, *not enough*, *could not count*. "Could not count" never looks like "not enough".
- Public words for a person: *not answered*, *account proven*, *answered*. Nothing about how.

## 1. Home

| State | Seen | Next |
|---|---|---|
| First use | Pitch, one plain example, demo marked "made-up people" | Try it, or create a circle |
| Demo: group forms / does not | Same result design as the real one, still marked demo | Change a number, start again |

## 2. Create

| State | Seen | Next |
|---|---|---|
| Empty | Labels, one example, live preview of what invited people read | Fill in |
| Name not found, or listed twice | Message beside that name, after leaving the field | Fix or remove it |
| GitHub does not answer | "We could not look up names." Everything typed stays | Try again |
| Button not ready | What is still missing, in words | Fill it in |
| Review | Statement and list "can never be changed", cost | Go back, or create |
| Rejected in wallet | "You cancelled. Nothing was sent." | Try again |
| Sent, waiting | Real steps, link to the transaction | Wait or leave, it is safe |
| Outcome unknown | "We do not know yet." We check the chain | Check again, before any second try |
| Created | Link to share | Copy the link |

## 3. Circle

| State | Seen | Next |
|---|---|---|
| Loading | Page frame, no fake numbers | Wait |
| Circle does not exist | "There is no circle 41." | Home |
| Could not read the chain | "We could not read BNB testnet." | Try again |
| Open, proven account is not on the list | "You are not on this list", then statement, seats, time left | How it works, check |
| Open, account not proven (we cannot know who this is yet) | "On this list? Prove your GitHub account to answer." plus the limits | **Prove your GitHub account** |
| Open, account proven | | **Choose your hidden answer** |
| Open, answered | "Your answer is in. Only you can open it." | Change it, or open it (small fee) |
| Deadline passed, not counted | "Answers are closed. Not counted yet." | **Count the answers** (anyone, small fee) |
| Counting | Which of 3 real steps is done | Wait or leave |
| Could not count | "Primus has not opened the result. This is not a result." | Try the step again |
| Group formed | All members at once, count, who answered but is not in | **Check this result** |
| Not enough | One fixed message | **Check this result** |

## 4. Answer

| State | Seen | Next |
|---|---|---|
| No wallet / wrong network / too little test BNB | Which one, and how much is needed | Fix it here |
| This wallet is not the one that proved the account | Both addresses, shortened | Switch wallet |
| Before the gist | "Write your own gist. Never paste or fork one that someone sent you." The text to copy, with **your** wallet marked | Copy, open GitHub |
| Gist not found / wrong text / wrong owner / edited or forked | Exactly which | Fix it, or make a new one |
| GitHub or Primus does not answer | Which one | Try again, nothing is lost |
| Proof running | Real step, usually 7 to 9 s, once 32 s | Wait |
| Choose | "No" is the same size as the numbers. Nothing chosen for you | Pick one |
| Key file loading (17.9 MB) | Real progress in MB | Wait |
| Review | What becomes public, what stays hidden, the risk of being the only one missing | **Send my hidden answer** |
| Rejected / unknown / sent / confirmed | Four different messages | Safe next step for each |
| Deadline passed meanwhile | "Answers closed while you were here. Yours was not sent." | See the circle |

## 5. Check

| State | Seen | Next |
|---|---|---|
| Running | Each check on its own line, in the visitor's browser | |
| Passed / failed / could not run | Three different marks and words | Details, try again |

## 6. What this does not prove

One page of text. Linked from every result.
