# Gate 2 evidence

BNB testnet (97), 26 December 2026 UTC. Not audited.

## Deployed and verified

| | Address | Account proofs trusted from |
|---|---|---|
| **Circle** (the real one) | [0x091bBa6Ae15DBE0b9132A2951f059EaB2588E160](https://testnet.bscscan.com/address/0x091bBa6Ae15DBE0b9132A2951f059EaB2588E160) | Primus's key |
| Test copy | [0xb717921F425FE4816B5ea5aCBE970dd665E23511](https://testnet.bscscan.com/address/0xb717921F425FE4816B5ea5aCBE970dd665E23511) | **our own key**, because we do not have 10 real GitHub accounts and will not make fake ones |

Source of the real one: [exact match on Sourcify](https://sourcify.dev/#/lookup/0x091bBa6Ae15DBE0b9132A2951f059EaB2588E160). It is not verified on BscScan itself, which needs its own API key.
The test copy's program was compared with it on chain and is the same, apart from the trusted key and the source fingerprint (`contracts/results/deploy.txt`). Two earlier versions, listed in `contracts/deployments/`, are replaced: do not use them.
`AccountProofs` is part of `Circle`, so there is one address.

## Two full circles on the test copy

Real encryption, counting and opening by Primus. Only the account proofs are stand-ins.

| | Circle A | Circle B |
|---|---|---|
| Answers | 3, 5, 5, 5, 8, 8, 8, 8, 10, no | 3, 3, no |
| Encrypted level | `0x8740f826c7a227423dcb11126442e845df6dc7cf0000000008fcc512080f0121` | `0x93e24302d9af990a023871fb1fa59d517d91494a0000000008fcc55b080f0121` |
| Opened | 8 | 0 |
| Result | group of 8: accounts 1, 2, 3, 4, 5, 6, 7, 8 | not enough, nothing else opened |
| Count | [0x89492efc...](https://testnet.bscscan.com/tx/0x89492efc1a180ac388d84c2766bd745b6edef2ed848593d4bf74c06596abb5df) | [0xcd9acb7d...](https://testnet.bscscan.com/tx/0xcd9acb7d332ceb2c4ad39838b237c59ddafa0dcaab22a3580a4f228f8d485ea1) |
| Open level | [0x1fa8a958...](https://testnet.bscscan.com/tx/0x1fa8a9580a7927c57bb69ede65b02186c0c573e54ca109b3c22d08db94318ee1) | [0x4bf31398...](https://testnet.bscscan.com/tx/0x4bf3139843cc98ec42b64428ae5c09563bbafcd1803345089f35b960e034b5de) |
| Open members | [0xbf2822c7...](https://testnet.bscscan.com/tx/0xbf2822c76b1cfb595bfaab8d197b4829a02ec0c27970cb10759ea1b3e7ec53d6) | none |

All 10 people answered at almost the same moment. Raw results: `contracts/results/live-test-copy.json`.

## Tests

| Check | Result |
|---|---|
| Unit, fuzz and random-order tests (LOCAL SIMULATION) | 76 pass |
| Contract against the slow method, inside those tests | 200 random circles, up to 30 people and 6 numbers, any answer. Also "exactly enough" and "one short" at every size from 2 to 30 |
| Counting rule against the slow method, in plain numbers | 200,000 random circles, 0 differences |
| Coverage of our three files | 100% of lines and statements. Branches not measured |
| Contracts broken on purpose, 39 ways | the tests noticed all 39 |
| Primus's real access, fee and calculation contracts, on a local copy of the testnet | 25 checks pass |
| Slither 0.11.6 | 21 findings, none high, each explained in `contracts/README.md` |

## Not proven

- **No real GitHub proof has been accepted by the new contract yet.** Checked so far: Primus's real signature over the new fields matches the contract's layout, using a copy of that layout in a script. An actual join needs a new gist.
- No full circle with real GitHub accounts.
- Primus has not confirmed its signing key to us.
- **A person can still be tricked out of their seat**, by pasting someone else's text into their own gist or by a carefully faked fork. See `contracts/README.md`.
- If Primus never opens a counted result, that circle stays unfinished.

Saved outputs: `contracts/results/`.
