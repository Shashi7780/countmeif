# Research notes

26 December 2026. Each fact is marked **read in docs**, **read in code**, **tested by me** or **not confirmed**. "Tested by me" here means free, read-only calls. No wallet was used and no transaction was sent.

## 1. Problems in the plan itself

### A group forming can expose answers. Encryption cannot fix this.

| If this happens | Everyone learns |
|---|---|
| exactly **one** person who answered is missing from the group | that person said "no", **whatever numbers are allowed** |
| two or more are missing | often, that at least one of them said "no" |
| the group forms at the **lowest** allowed number | every member picked exactly that number |

**Corrected later:** the first row holds only if everyone invited answered. If someone stayed silent, the missing person may have asked for more people than answered.

Why: with one person missing, any number they could have picked and reached would have put them in the group. So they said "no", or picked a number that could never be met.

So two planned sentences are not always true: "They cannot see whether you said no or picked a higher number" and "Hidden: every number and every no".

**Tested by me.** For each finished group, a script tried every answer the missing people could have given and kept those that fit what the public sees. An impossible number counts as "no". 40,000 random circles of 4 to 10 people per rule:

| Highest allowed number | Groups formed | Every missing person exposed | ...even with 2 or more missing |
|---|---|---|---|
| lower than everyone invited | 38,533 | 14,388 | 4,443 |
| **equal to everyone invited** | 37,043 | 4,652 | **0** |
| higher than everyone invited | 32,401 | 13,723 | 7,351 |

With one person missing, all 952 setups checked exposed them (3 to 9 invited, 1 to 4 allowed numbers). The circles were random, so the shares do not predict real use.

**Proposed:** make the highest allowed number equal the number of people invited. This reduces the problem, it does **not** remove it. The app must say before people answer: "If the group forms and you are the only one missing, people can tell you said no."

An earlier version of this note claimed the change brought exposure to 0. That was wrong: the test only looked at groups forming at the highest number.

### The worked example offers a number that can never be met

It has 10 invited people and offers 12. Use **3, 5, 8, 10** instead. The result is the same: 8 people are in, and if one "8" becomes "no", nothing opens. **Tested by me.**

### Group size and level are different things

With numbers 3, 3, 3, 3 and "no", the level is 3 and the group is 4. The contract opens the level, then one yes or no per person. The app must count the members, not show the level as the size. **Tested by me.**

### The shortcut is correct

Same group as the slow method in 200,000 random circles, 0 differences. **Tested by me.** To be repeated in the contract tests.

## 2. Opening a result to everyone (the biggest unknown)

Good news: this is now the documented way.

- The contract marks a value as public, anyone asks for it with `publicDecrypt` (no wallet needed), and the contract checks the signed answer with `checkSignatures`. **Read in docs:** [decryption](https://fhetransform.primuslabs.xyz/docs/fhe-library/decryption/), [async decryption](https://fhetransform.primuslabs.xyz/docs/guides/async-decryption/).
- `requestDecryption`, is **switched off**. The callback never arrives. **Read in docs.**
- The check is `verifyPublicDecryptionEIP712KMSSignature` on the decryption contract. **Read in code** (SDK 0.4.7).
- On **mainnet**, that check accepted a [real opened value](https://bscscan.com/tx/0x6ba640340e86e27c59ae4bbe5614b939dba5b665df1b7c13fc92d925ddbde795), refused the same value with one bit changed, and refused it with one signature instead of two. **Tested by me.**
- On **testnet (97)**, the same check exists and refuses empty and fake proofs. **Tested by me.**
- The full path works on testnet. **Tested by me** in Spike C, 26 Dec 2026 (section 8).

## 3. Primus FHE on chain 97

| Fact | Value | How we know |
|---|---|---|
| Access list | `0x73d8e6Aa72DFD64ADcdF388411A6EE3F3CFa98B5` | tested by me |
| Executor, v0.1.2 | `0xfA1f2CF8B46BA9D0FCa7b6AD484dc69E4A0E1ceb` | tested by me |
| Decryption, v0.2.0 | `0x979A0Ccee4546dCDd0234db28cFf1A06DE2eb4d7` | tested by me |
| Input check | `0x26123D7a7406c3a1D54C15C8A129f2bdB55C4dec` | contract exists: tested by me |
| Key holders needed to open a value | **2 of 3** | tested by me |
| Computing machines needed to vouch for an input | **1 of 3** | tested by me |
| `le`, `ge` | 0.000072 BNB each | tested by me |
| `select` | 0.000036 BNB | tested by me |
| `add`, `sub` | 0.000108 BNB each | tested by me |

- The price list has one price per operation, not per number size. So `ve_uint8` may not lower the fee, though it may be faster. Spike B should measure it.
- **Estimate, not measured:** adding one answer to 4 hidden counts costs about 0.00086 BNB in Primus fees (4 `le`, 4 `select`, 4 `add`), before gas. Counting only at closing would avoid paying again for changed answers.
- An encrypted answer is tied to one wallet and one contract, so copying someone else's should fail. **Read in docs**, to be tested.
- The number is encrypted on the person's device. Primus's service receives only the encrypted form. **Read in docs.**
- Fees, the function called, gas and the sender stay public. **Read in docs.**
- One address, `0x6915B3e18c20be2f4393686B2025bE1B4474EF21`, owns the executor and settings contracts on testnet and is also one of the computing machines. **Tested by me.**
- The two [SlowMist audit reports](https://github.com/primus-labs/fhetransform-resources) list excessive owner power as a medium risk, acknowledged. We searched these reports for main findings and did not read every page.
- **Limit to state in the app:** nothing on the chain proves that Primus's machines did the encrypted sum correctly. We trust them for that, not only for privacy.

## 4. zkTLS and GitHub

| Question | Answer | How we know |
|---|---|---|
| Can a gist be read without a token? | Yes | tested by me |
| Does GitHub demand a header? | **Yes, `User-Agent`.** Without it: 403 | tested by me |
| Does Primus's kit add one? | We found only `Accept-Encoding`. We must send our own | read in code |
| Limit without a token | **60 requests an hour per IP address** | docs, and tested by me |
| Connection types Primus supports | GitHub accepts both | tested by me |
| `owner.id` | A plain number in the JSON | tested by me |
| How a number looks inside a proof | Text in quotes, such as `"ownerId":"583231"` | Tested by me, section 8 |

- **Risk:** in proxy mode Primus's machine forwards the traffic, so GitHub probably counts requests against Primus's address, shared with all its users. **Read in docs**, effect not confirmed.
- After a gist is created or edited, GitHub allows saved copies to be served for up to 60 seconds (`max-age=60` header seen). We did not see an outdated copy ourselves.

**Two ways to make the proof, both on Primus:**

| | Core kit | Primus Network kit (0.1.19) |
|---|---|---|
| Secret needed | App Secret, must stay on a server | **No App Secret in its documented calls.** A wallet submits the task |
| Fee on 97 | none seen in the code | **0.0001 BNB** per proof (0.00002 Primus + 0.00008 signer). Tested by me |
| How our contract checks it | against a signer key we fix ourselves | asks Primus's task contract if the result is recorded |
| State on 97 | testnet verifier lists only the old key | contract live, 304 tasks so far, one signer returned when asked. Tested by me |
| Who controls it | Primus's key | Primus's contracts, which their owner can change |

- Network contracts on 97: task `0x05e55E36C33324C81e163125d36Ac26f585ACa8e`, node `0xE8AeA2A1d891bA268c16b657B9A53EF187425c21`.
- Both kits run on Node, so a small server is still likely, but the Network route may not need it to hold a Primus secret. Any server would see the gist address, which is public, and never the answer. **Not confirmed:** Spike A should try both routes.
- `verifyTaskResult` only says that a result is recorded. Our contract must itself check the address read, the fields, the wallet and the age. **Read in code.**

## 5. Earlier traps: still true?

| Trap | Today |
|---|---|
| Primus's testnet verifier trusts only an old key | **Still true.** It lists only `0xDB736B13E2f522dBE18B2015d0291E4b193D8eF6`. Tested by me |
| The current kit signs with `0x5Ed3...C14d` | Still true. Read in code. Confirm with Primus before hard-coding |
| FHE addresses on 97 | Unchanged. Tested by me |
| `nc97-fhe-contracts` falls back to local addresses | Still true for 0.1.0. Primus's newer library reverts instead, but is not on npm |
| `tslib` missing from two packages | Still true. Read in code |
| SDK uses browser storage | Still true. Read in code |
| Primus's testnet helper wallet has no gas, so `sdk.encrypt` fails | **Still true** on 26 Dec 2026: "insufficient funds... balance 3050352595965, tx cost 13082200000000" (wei). Tested by me. Our own wallet can send the same request |
| App Secret missing its first zero | Did not happen with our App ID (26 Dec 2026 UTC) |
| One fee per transaction | Seen in our spikes on 97 |
| Unsigned headers | **Still true.** We sent two headers and the signed proof showed an empty header field. Tested by me |

## 6. What we read

- **Read:** the FHE pages on decryption, fees, networks, keys, access, encryption, best practices, operators, lifecycle, FAQ and troubleshooting. The zkTLS pages on the overview, network, attestor security, operations, proof structure, error codes and core SDK.
- **Read in part:** both Primus skills, the FHE tutorial, `zkTLS-tutorial`, `zktls-contracts` (the main verifier), `network-contracts` (the task contract), `zktls-demo` (the backend examples), the network SDK (docs page, settings and a search of its code), the four papers and the earlier project's notes and contracts.
- **Not read:** the other Primus docs pages (all 166 were downloaded), the browser and mobile demos, Primus's blog and its X posts.

This still falls short of "read these fully". No known gap blocks Spike A.

## 7. Accounts

GitHub's terms say one person may keep **no more than one free account**, plus one machine account used only for automated tasks. This matters for testing with several accounts. [Terms](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service)

## 8. Phase 1 so far

- Encrypting one answer on the device took 4.5 to 6 seconds, key download included. The encrypted answer is 32,933 bytes for both `uint8` and `uint64`. **Tested by me.**
- Asking Primus to accept an answer from our own wallet is estimated at 1.35 million gas, 0.000135 test BNB. **Estimated on the live chain, not sent.**
- **Local simulation only** (copy of the testnet, Primus's two signature checkers replaced by a stub that always says yes): the full flow ran for `uint8` and `uint64` with the same gas. Next answer 1.22 million, changed answer 1.36 million, closing 0.72 million, opening the level for 10 people 1.49 million, opening members 0.11 million. This tests our logic. It says **nothing** about whether Spikes B and C work.

### Spike A: the Primus Network route is down on chain 97

- We paid for a proof task ([transaction](https://testnet.bscscan.com/tx/0xb575760b64037e7ae1f7e720bc97aa029093888bd6d8b6ff2a8a1458ec5b9603)) and got a task number and a proof machine. The kit then failed: `10004 connect to proxy error`. **Tested by me.**
- Chain 97 has **one** registered proof machine, and it drops the connection before the secure handshake. A Primus machine for Base mainnet at the same hosting company answers from the same computer, so the fault is not our network. **Tested by me, 26 Dec 2026.**
- So we use the App ID route next. It needs an App ID and App Secret from the Primus Developer Hub, and a small server that holds the secret.

### Spikes B and C: passed on BNB testnet, 26 Dec 2026

Real encrypted answers, opened by Primus's key holders, checked by our own contract. Raw data is in `spikes/fhe/results/`.

| Run | Opened | Expected | Members | Contract |
|---|---|---|---|---|
| 3, 5, 5, 5, 8, 8, 8, 8, 10, no | 8 | 8 | the first 8 | `0xd8F6b088Be8EFFc9A10588a27D9A7f9Ea678D8E3` |
| same, then one 8 changed to no | 0 | 0 | none opened | `0x36D3Dd5800aF1F2bD3F8326cFB453a40d5B122b0` |
| 30 people | 8 | 8 | 24 | `0xE9a610Fdb21C5AAbD38E2E3e74E015F860E28b94` |
| first run with `uint64` | 8 | 8 | the first 8 | `0xE16C21b7378Ad7aE2aBe6e2231e905f3B8FA9562` |

- Refused by the contract: a forged level, a forged member list, one signature instead of two. Refused by Primus's input check: another person's encrypted answer, or one made for another contract.
- The brief asked to open "only the group size: 8". What is opened is the **level**. In the 30-person run the level is 8 and the group is 24.
- One wallet filled every seat. Invitations, deadlines and accounts were not part of these spikes.

| Step | Gas | Primus fee (test BNB) | Total at 0.1 gwei | Time |
|---|---|---|---|---|
| One answer, both transactions | 2.66 million | 0.000738 | about 0.0010 | about 15 s |
| Changing an answer, both transactions | 2.8 million | 0.00117 | about 0.0015 | about 15 s |
| Closing a circle of 10 | 3.19 million | 0.00115 | about 0.0015 | about 30 s |
| Closing a circle of 30 | 6.79 million | 0.00259 | about 0.0033 | about 35 s |

- `uint8` and `uint64` cost almost the same. Use `uint8`.
- Leave spare gas. The first closing failed with a limit of 746,021 after using 745,619. We now add 30%.
- Sending both Primus requests from our own wallet works. The app needs this, because Primus's testnet helper wallet has no gas.

### Spike A, App ID route (26 December 2026 UTC)

- **A real proof was made** for the public gist `6cad326836d38bd3a7ae` in 6.9 s, proxy mode, no fee seen. File: `spikes/zktls/results/core-6cad326836d38bd3a7ae.json`. Tested by me.
- **How a number looks:** the account number comes back as text in quotes: `{"description":"Hello world!","ownerId":"583231"}`. The keys are in alphabetical order, not the order asked for.
- **Signer:** `0x5Ed3176045F68617B0958a61ac1868875C98C14d`. The testnet verifier does not list it, so our contract checks the signature itself. Primus has not confirmed the key to us.
- **Contract on 97:** `0x944be903653Cb6510DBC6Ad0B04a2a5496621F4E`, deployed in `0x30880abbb002803fbdd659e91c89a5ce28d3945a063b494a3c66fc6e2e731b8b`. It never reads the proof text. It rebuilds the only text it accepts and checks that Primus signed that.
- **On chain, with the real proof:** the true contents give Primus's signer. Changing the owner, the text or the time gives a different address. Joining with this gist is refused, because its text does not name our contract, circle and wallet.
- **LOCAL SIMULATION, 31 checks, all as expected** (`spikes/fhe/accountlocal.mjs`, a key made by us stands in for Primus): wrong owner, wallet, circle, contract, website, method, field, age or signature, and text with quotes in it, are refused.
- **Weak point in Primus's format:** its hash joins the fields with no lengths or separators, so two different proofs could in theory share one hash. We fix every field, which leaves little room. We found no working attack and did not try one against Primus.
- **Accepted on 97:** a real person's gist naming our contract, circle and wallet. Join transaction `0xe79a2cf0444168728dab8aa7425c34283d049b31bd252078614480ca03469cb8`, 111,933 gas, 0.000011 test BNB, proof made in 8.5 s.
- **Refused on 97, with real Primus signatures:** the same proof copied by another wallet; a new proof of that gist made for another wallet; someone else's gist; that gist claimed as another account; the proof used in another circle; an account not invited; the same proof twice. These were asked of the live contract without sending a transaction. Script: `spikes/fhe/joinlive.mjs`.
- **Secret gists work too.** The tested gist was "secret", meaning unlisted but readable by anyone with its link. It still becomes public here, because the gist's id is in the join transaction.
- **Forks keep the description.** 5 of 5 forks of a public gist had the original text and a new owner. A person tricked into forking a prepared gist would give their seat to the wallet named in it. Solved in Phase 2, section 9.
- **One person, one account only:** tested with one real account.

### Privacy after "not enough" (real testnet)

On the "one 8 changed to no" contract, a stranger's wallet could have the level opened (control). All 4 counts and 3 sampled answers were refused with `ACLNotAllowedForDecryption`. Script: `spikes/fhe/stranger.mjs`.

## 9. Phase 2 (26 December 2026 UTC)

- **Forked gists.** GitHub gives the time and author of a gist's newest version. In a sample of 25 fresh public gists, all 20 originals with one version had that time equal to the creation time and that author equal to the owner. The 4 originals that had been edited did not match on time. The one fork in the sample, and one more fork checked by hand, failed on both. **Tested by me.**
- Primus can sign those fields, and its signature matches our contract's layout for a real original gist. For a real fork it does not match. **Tested by me** (`spikes/zktls/prove-account.js`).
- Primus **cannot** prove that `fork_of` is missing: asking for a missing field fails. **Tested by me.**
- **The first encryption needs a 17.9 MB key file** from Primus's storage. It took from a few seconds to about 3 minutes on the same connection. **Tested by me.** The app must start it early and show it.
- Proof time varies: 6.9 to 9.2 s in most runs, 31.6 s in one. **Tested by me.**
- Free testnet servers sometimes drop a transaction without an error. The app must check the chain and send the same signed transaction again, not a new one. **Tested by me.**

