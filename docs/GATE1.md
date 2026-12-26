# Gate 1 evidence

BNB testnet (97), 26 December 2026 UTC. Spike contracts only. Test BNB has no value.

## Spike A: a GitHub account joins

- Join: [0xe79a2cf0...](https://testnet.bscscan.com/tx/0xe79a2cf0444168728dab8aa7425c34283d049b31bd252078614480ca03469cb8)
- Contract: [0x944be903...](https://testnet.bscscan.com/address/0x944be903653Cb6510DBC6Ad0B04a2a5496621F4E)
- Raw proof: `spikes/zktls/results/core-own.json`
- Refusals: `spikes/fhe/joinlive.mjs` (real signatures), `spikes/fhe/accountlocal.mjs` (LOCAL SIMULATION)

## Spikes B and C: encrypted result beside the plain result

| Run | Encrypted level (handle) | Opened | Expected | Group | Opening transactions |
|---|---|---|---|---|---|
| 10 people: 3,5,5,5,8,8,8,8,10,no | `0x05ed059ddc2fce6351cb4c2de2f57ee9e3b3e9ac0000000008fc6cde080f0121` | 8 | 8 | first 8 | level [0x5e76a6c1...](https://testnet.bscscan.com/tx/0x5e76a6c17be80c2e1f702c74f189a8d2cb47130287ad0555e4eb365432b36242), members [0x29bb58f2...](https://testnet.bscscan.com/tx/0x29bb58f2366546a98a9ac844698bcff2dc103e586f134294d11d71e3feea8041) |
| Same, one 8 changed to no | `0xd62682bc7178e4d4243e4508eda2893f647f1cbc0000000008fc6f41080f0121` | 0 | 0 | not enough | level [0x11f2b3f1...](https://testnet.bscscan.com/tx/0x11f2b3f14714f57c1f839d59d0b73752d91fe5a826807b336a73b74b8798c531) |
| 30 people | `0x6358505ae90ce76384a9fff7b0ad4970bd64b4330000000008fc7362080f0121` | 8 | 8 | 24 | level [0xea766906...](https://testnet.bscscan.com/tx/0xea76690627c080cb30fe653b579b0fa4c023a7e6d2373bb05473b281598e3784), members [0x9fd115b0...](https://testnet.bscscan.com/tx/0x9fd115b0918fb1b92e15aac5b48ece544cd22669c0f7628c1983e3b3411e179f) |

A handle is a reference to the encrypted value, which Primus keeps. Raw proofs: `works-type1-close.json`, `falls-type1.json` and `big-type1.json` in `spikes/fhe/results/`. (`works-type1.json` is the same circle up to its first closing, which ran out of gas.)
Every link here was checked on chain with `spikes/fhe/linkcheck.mjs`: it succeeded and calls the contract named. Some free testnet servers no longer keep these transactions.
Forged results and one-signature results were refused on 97.

## Time and cost

| Step | Test BNB | Time |
|---|---|---|
| Prove a GitHub account | no fee seen | 8.5 s |
| Join | 0.000011 | one transaction, not timed |
| One answer | 0.0010 | about 15 s |
| Change an answer | 0.0015 | about 15 s |
| Close, 10 people | 0.0015 | about 30 s |
| Close, 30 people | 0.0033 | about 35 s |

## Not proven, or still open

- **Forked gists keep their description.** Someone could prepare a gist naming their own wallet and persuade an invited person to fork it. The fork belongs to that person, so the seat would go to the wrong wallet. Seen in 5 real forks, not tried on our contract. Needs an answer in Phase 2.
- How Primus writes quotes inside a real proof. Only covered in the local simulation. The contract never reads that text, so it should not matter.
- The refusals with real signatures were asked of the live contract without sending transactions.

- Account proof and encrypted answer together in one contract. The spikes are separate.
- More than one real account. One wallet filled every seat in B and C.
- That Primus will keep signing with the key we fixed. Primus has not confirmed it.
- Primus Network, the route with no App Secret: its only testnet machine was down on 26 December.
