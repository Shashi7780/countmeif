# Contracts

BNB testnet only. Not audited. No owner, no upgrades, no token, no fee of our own.

- `src/HiddenNumbers.sol`: the few Primus FHE calls we use. Refuses any chain except 97.
- `src/AccountProofs.sol`: links a wallet to a GitHub account, for one circle.
- `src/Circle.sol`: the statement, the hidden answers and the result. It includes the two files above, so there is **one** deployed address.

| Step | Who | What becomes public |
|---|---|---|
| `create` | organiser | statement, invited account ids, allowed numbers, deadline |
| `join` | invited person | their GitHub account, their wallet, their gist's id |
| `answer` | same wallet, until the deadline, as often as they like | that they answered, and when |
| `count` | anyone, after the deadline | nothing yet |
| `openLevel` | anyone | the level, or "not enough" |
| `openMembers` | anyone | the members, all in one transaction |

If a step fails, anyone can do it again.

## Rules worth knowing

- **The level is not the group size.** Count the members.
- **The highest number must equal the number of people invited.** With any other top number, outsiders can work out more answers from a published group (`docs/RESEARCH.md`, section 1). This lowers the risk. It does not remove it.
- **A number that is not on the list** counts as the next listed number up, or as "no" if there is none.
- **Fewer answers than the lowest number** ends as "not enough" at once and at no cost. The number of answers was already public.
- **Ordinary forked gists are refused.** The gist's newest version must have been written by its owner at the moment the gist was created. So a gist whose file was edited is refused too, and has to be made again.
- **If Primus changes its signing key**, this contract stops accepting new accounts and a new one must be deployed.

## Known limits

- **Someone can be tricked into giving away their seat.** Whoever pastes another person's text into their own gist hands that wallet their seat. An ordinary fork is refused, but the author and time we compare come from the commit, which its writer can fake. A trickster could write a commit in the victim's name and dated to the second at which the victim forks it. We have not tested that. The app has to warn people.
- If Primus never opens a counted result, the circle stays unfinished for good. There is no time limit and nobody can force an ending.
- Before the first answer, each person's browser needs a 17.9 MB key file from Primus.
- Wallets that are contracts cannot answer. Primus only charges the wallet that sent the transaction.
- The people running Primus's machines, or whoever can upgrade Primus's contracts, could break privacy or block a result.
- After an answer is sent, its sender can open it and show it to others. Someone could demand to see it.

## Tests

```powershell
npm ci
npx hardhat test solidity
```

- `test/`: unit, fuzz and random-order tests, with Primus replaced by stand-ins (LOCAL SIMULATION).
- `fork/fork.mjs`: Primus's real access, fee and calculation contracts, on a local copy of the testnet.
- `scripts/live.mjs`: two full circles on the real testnet, on a **test copy** that trusts our own key for account proofs.
- `test/rule.mjs`: the counting rule against the slow, obvious method, on 200,000 random circles.
- `scripts/break.mjs`: breaks the contracts one way at a time and checks that the tests notice.

Saved outputs are in `results/`. Coverage is of lines and statements. Branches are not measured.

## Slither 0.11.6: every finding

21 findings, none high. None fixed, for these reasons.

| Finding | Count | Why it stays |
|---|---|---|
| Uninitialized local variable (medium) | 2 | `listed` and `size` are meant to start as false and 0, which Solidity guarantees |
| Calls inside a loop (low) | 10 | Each hidden calculation is one call to Primus. The loops are limited to 6 numbers and 30 people |
| Event after a call (low) | 4 | The calls go only to Primus's fixed addresses. The three functions that pay Primus, and `openMembers`, refuse to be entered twice |
| Uses block time (low) | 4 | Deadlines and proof age need it. A few seconds either way do not matter |
| Naming (info) | 1 | `PRIMUS_SIGNER` is written like the constant it is |
