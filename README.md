# CountMeIf

**Say yes only if enough others do. Nobody sees your number.**

Everyone wants to move, and nobody wants to go first. With CountMeIf each invited person says in secret how many people it would take. If enough people agree, their names appear together. If not, the page says only "Not enough this time".

Built with **Primus zkTLS** and **Primus FHE** on BNB Testnet. Not audited.

**Live site:** [countmeif.vercel.app](https://countmeif.vercel.app) · **Overview:** [PDF](docs/CountMeIf-overview.pdf)

![A finished test circle: eight people are in, two are not](docs/images/test-formed.png)

## An example

Ten maintainers want to move their project, but only if enough others do too.

- Their hidden answers: at least 3, 5, 5, 5, 8, 8, 8, 8, all 10, and one no.
- Eight people accept a group of 8 or fewer. So those eight appear, all at once.
- If one of the "8" answers were "no", only seven would be left. Then nobody appears.

You can [try this on the site](https://countmeif.vercel.app/#try) without a wallet.

## How it works

1. **Create.** Someone writes a statement, invites 2 to 30 GitHub accounts and sets a deadline. It can never be edited.
2. **Prove (Primus zkTLS).** Each person shows the account is theirs with a public gist. Primus signs what GitHub returned, and the contract checks that signature. No password.
3. **Answer (Primus FHE).** Each person picks "at least N of us" or "no". It is encrypted in their own browser.
4. **Count (Primus FHE).** After the deadline, the contract finds the largest group while the answers stay encrypted. Only that group is opened.

Anyone can check a result in their own browser, without a wallet. More in [ARCHITECTURE](docs/ARCHITECTURE.md).

## What works today

| | State |
|---|---|
| Two finished **test circles**, 10 and 3 made-up people | Real encryption, counting and opening by Primus. The account proofs are stand-ins signed by our own key. [A group formed](https://countmeif.vercel.app/c/test-formed), [not enough](https://countmeif.vercel.app/c/test-not-enough). They use the ids 1 to 10 as placeholders and say nothing about the GitHub accounts with those numbers |
| Real GitHub proof from Primus | Accepted by an early test contract. **Not yet used on the final contract** |
| Circle with real people | **Not done yet** |
| Answering and counting right now | **Stopped.** Primus has not answered our encrypted answers on this test network since 26 December 2026, 20:34 UTC (last tried 27 December, 09:54 UTC). The site warns people if a recent request got no answer |

Every claim has a transaction or a test in [EVIDENCE](docs/EVIDENCE.md).

## Contracts (BNB Testnet, 97)

| | Address |
|---|---|
| Circle | [`0x091bBa6Ae15DBE0b9132A2951f059EaB2588E160`](https://testnet.bscscan.com/address/0x091bBa6Ae15DBE0b9132A2951f059EaB2588E160), [source checked on Sourcify](https://sourcify.dev/#/lookup/0x091bBa6Ae15DBE0b9132A2951f059EaB2588E160) |
| Test copy, trusts our own proof key | [`0xb717921F425FE4816B5ea5aCBE970dd665E23511`](https://testnet.bscscan.com/address/0xb717921F425FE4816B5ea5aCBE970dd665E23511) |

No owner, no upgrades, no token, no fee of ours.

## Run it

Needs Node 22.

```sh
cd web
npm ci
npm run build
npm start        # http://localhost:4320
npm test
```

Account proofs also need a free Primus App ID and secret. Copy `web/.env.example` to `web/.env.local`. Contract tests: `cd contracts`, `npm ci`, `npm test`.

## What it does not prove

- That a GitHub account is one real person, or that people will do what they said.
- That the list was fair. An organiser can invite friends.
- That nothing can be guessed. Who was invited and who answered are public. If everyone answers and only one person is missing from the group, everyone knows that person said no.
- That Primus can never fail. Its machines and key holders keep the answers private.

Do not use it to report abuse, or where people could be punished for taking part.

## Is it new?

The rule is not. It was published by 2019, and [Count Me In](https://github.com/Sannagk8/count-me-in) runs it in public with answers that are opened. **We found no other running project that combines proven outside accounts, personal numbers that are never opened, and a largest group computed under encryption** (searched 26 December 2026). Papers and projects are credited in [PRIOR_ART](docs/PRIOR_ART.md).

## More

[Screen review](docs/UI_REVIEW.md) · [Contracts and their limits](contracts/README.md) · [Notes for Primus](docs/PRIMUS_FEEDBACK.md) · [Demo script](docs/DEMO.md)

MIT licence. Not affiliated with Primus Labs or GitHub.
