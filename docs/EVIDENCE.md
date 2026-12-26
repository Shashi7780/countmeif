# Evidence

BNB Testnet (97), 26 December 2026. Longer notes: [GATE1](GATE1.md), [GATE2](GATE2.md), [UI_REVIEW](UI_REVIEW.md).

| Claim | Evidence | What it does not show |
|---|---|---|
| Primus can prove a GitHub gist, and a contract accepts it | [Join](https://testnet.bscscan.com/tx/0xe79a2cf0444168728dab8aa7425c34283d049b31bd252078614480ca03469cb8) | Done on an early test contract, with one real account |
| The final contract is published | [Deployment](https://testnet.bscscan.com/tx/0xa9082742d13e550828513da60df809e22af311c66b89e11a30c72987921982c4), [source on Sourcify](https://sourcify.dev/#/lookup/0x091bBa6Ae15DBE0b9132A2951f059EaB2588E160) | It has not accepted a real proof yet |
| A group of 8 out of 10 is found from encrypted answers | [Count](https://testnet.bscscan.com/tx/0x89492efc1a180ac388d84c2766bd745b6edef2ed848593d4bf74c06596abb5df), [level opened](https://testnet.bscscan.com/tx/0x1fa8a9580a7927c57bb69ede65b02186c0c573e54ca109b3c22d08db94318ee1), [names opened together](https://testnet.bscscan.com/tx/0xbf2822c76b1cfb595bfaab8d197b4829a02ec0c27970cb10759ea1b3e7ec53d6) | Made-up people on the test copy. Account proofs signed by our own key |
| Without enough people, only "no group" is opened | [Count](https://testnet.bscscan.com/tx/0xcd9acb7d332ceb2c4ad39838b237c59ddafa0dcaab22a3580a4f228f8d485ea1), [level opened](https://testnet.bscscan.com/tx/0x4bf3139843cc98ec42b64428ae5c09563bbafcd1803345089f35b960e034b5de) | Same, with 3 people |
| It works for 30 people | [Level](https://testnet.bscscan.com/tx/0xea76690627c080cb30fe653b579b0fa4c023a7e6d2373bb05473b281598e3784), [names](https://testnet.bscscan.com/tx/0x9fd115b0918fb1b92e15aac5b48ece544cd22669c0f7628c1983e3b3411e179f) | An early test contract. One wallet filled every seat |
| Contract tests | 76 pass, `contracts/results/tests.txt` | Primus is replaced by stand-ins there |
| The tests notice mistakes | 39 of 39 deliberate faults, `contracts/results/broken-on-purpose.txt` | |
| The counting rule is right | 200,000 random circles against the slow method, 0 differences, `contracts/results/rule.txt` | Plain numbers, not encrypted |
| The number never leaves the page unencrypted | 5 of 5 checks, and three planted leaks were caught, `web/tests/results/leak.json` | Browser extensions, the wallet, or someone watching the screen |
| The public check can say no | Real circles pass, changed copies fail, `web/tests/results/tamper.json` | |
| Screens | 57 states at six sizes, `docs/UI_REVIEW.md` | Screen readers, real phones, Firefox, Safari and MetaMask were not tested |
