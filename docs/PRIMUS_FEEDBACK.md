# Notes for the Primus team

From building on BNB Testnet (97) in December 2026. Open problems, with transactions, are in [PRIMUS_BUG_REPORT.md](PRIMUS_BUG_REPORT.md).

**What went well**
- Encrypted counting for 30 people took about 35 seconds and about 0.0033 test BNB.
- An account proof took 7 to 10 seconds, with no notary software for the user.
- Results are signed, so a visitor's browser can check them without us.

**What would help**
1. Say when the test network is down. An app cannot tell "slow" from "stopped". We had to read the chain to warn people before they pay.
2. Let web pages from any address read the public key's location. Today it answers only localhost:3000 and localhost:5173.
3. A setting to turn off the logger in the FHE kit. It can write values to the browser console.
4. Publish which key signs App ID proofs on each network.
5. Move the account-proof kit off ethers 5, which brings in an `elliptic` version that `npm audit` reports.
6. Write down that a hidden value's reference carries its block number. It is useful for finding old records, and we found it only by looking.
