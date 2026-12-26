# How CountMeIf is built

```mermaid
sequenceDiagram
  participant P as Person's browser
  participant S as Our small server
  participant Z as Primus zkTLS
  participant C as Circle contract (BNB Testnet)
  participant F as Primus FHE
  P->>S: gist id, circle, wallet (all public)
  S->>Z: prove what GitHub says about this gist
  Z-->>P: signed proof
  P->>C: join, with the proof
  Note over P: the number is encrypted here
  P->>F: encrypted number
  F-->>P: signed reference to it
  P->>C: answer, with the reference
  Note over C: after the deadline, anyone can start the count
  C->>F: compare and add, all encrypted
  F-->>C: signed: which level, or "no group"
  F-->>C: signed: who is in, all at once
```

## The rule

For each number the organiser allowed, from low to high: count the people whose own number is that or lower. If the count is at least the number, this level works. The highest level that works wins. Everyone whose number is at or below it is in. "No" is stored as 255, so it can never be in.

All of this happens on encrypted values. The contract opens the winning level first. It opens the names only if a group formed, in one transaction.

## Where things live

| Part | Where | Can it see an answer? |
|---|---|---|
| Browser code | `web/kit`, `web/lib/flow.ts` | Yes, only its own person's |
| Our server | `web/app/api` | No. It asks Primus for account proofs, and looks up GitHub names and Primus's key address |
| Contract | `contracts/src/Circle.sol` | No. No owner, no upgrades, no fee of ours |
| Primus | outside | Not alone. 2 of 3 key holders must sign each opening |

There is no database. Everything is read from the chain.

## The public check

`web/lib/check.ts` runs in the visitor's browser. It works out who signed each account proof and each opened result from the transactions themselves. It never uses our server.
