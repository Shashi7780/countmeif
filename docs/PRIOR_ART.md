# Prior art

Checked on 26 December 2026.

**Short answer: the idea is not new. We found no running product that combines all of its parts.**

The rule "each person sets their own number, and the largest group whose numbers are all met opens together" was published by 2019, with a cryptographic prototype. A project released in November 2026 runs the same rule on a public testnet, with almost the same name.

## The 10 closest

| # | Project | What it does | Honest difference from CountMeIf |
|---|---|---|---|
| 1 | [Count Me In](https://github.com/Sannagk8/count-me-in) (NEAR testnet, Nov 2026) | "Count me in, if..." Each person seals a condition, including a minimum group size. A contract finds the largest group where every condition holds. | **Same core rule, nearly the same name, already running.** It uses commit and reveal, so its README says "Conditions become public at the reveal". It is about sharing a price, and it does not prove an outside account. |
| 2 | [Secure Allegation Escrows](https://arxiv.org/abs/1810.10123), Arun and others (2019, NDSS 2020) | Each person picks their own reveal threshold. Several servers compute on secret shares and open a set only when every threshold in it is met. Has a Java prototype. | **Closest on privacy.** A research prototype for allegations, with registered identities. The servers see each person's threshold as soon as it is filed. The paper says hiding it is not a goal. Ours would never open it to anyone. |
| 3 | [SeCritMass](https://arxiv.org/abs/2408.01255), Breuer (2024) | Secret petition. Section 2.3.1 lets each user choose a threshold and opens the satisfied group. | Describes a scheme. In that variant the chosen number is written in the clear next to the encrypted signature. |
| 4 | [Project Staghunt](https://hashd.ag/) (Kaspa, Apr 2026) | Essay proposing "I will do X if N others do", with hidden progress. An [independent review](https://github.com/STP-KAS/staghunt-grok-review) says it plans threshold FHE and a largest satisfied group. | A design. That review found no working group finder. We read the review and the start of the essay, not the full paper. |
| 5 | [Threshold Disclosure in Collective Decisions](https://www.nber.org/papers/w34827), Braghieri, Bursztyn and Fasnacht (2026) | 298 students voted. In one group each voter chose when their vote becomes public. Suggests encrypted votes as a way to run it. | An experiment. It reveals votes by share of agreement, and vote shares are public. |
| 6 | [Safe Collective Expression](https://arxiv.org/abs/2607.05802) and [its companion](https://arxiv.org/abs/2604.00874), Cashman (2026) | Theory of the largest group that is safe to publish. The companion sketches an encrypted design. | Theory. It says the proposed design "still requires implementation and audit". |
| 7 | [Nobody Moves](https://github.com/chotimontheway/nobody-moves) (Zama FHE, BNB testnet, Dec 2026) | Token holders cast sealed ballots. If two thirds agree, everyone is locked together. Opens one yes or no. | One fixed rule for everyone, no personal number, about locking tokens. Very close in feeling, chain and wording. |
| 8 | [Spartacus.app](https://spartacus.app/) | Pledges that start when enough people join. | We believe it uses one number per campaign. We could not confirm its current rules from its site. |
| 9 | [Pharos](https://github.com/cylon56/pharos-hackathon) (Monad) | Private all-or-nothing crowdfunding. | About money, one goal per campaign. |
| 10 | [Quorum](https://github.com/hrk1415/quorum) (Primus zkTLS) | Ranked polls with GitHub-verified ballots. | A poll with public counts and no conditions. |

**Found later by GitHub code search:** [a buildathon plan called "Quorum: I'm in if seven others are"](https://github.com/bilgin-kocak/edgecity) (Fhenix FHE, Oct 2026). One number per event, set by the host. Personal numbers are listed only as a stretch goal. It is a plan: we saw no matching project in the part of the author's repository list we read.

Also checked: [QuorumHarbor](https://github.com/RIFAT5666/QuorumHarbor) (Primus FHE, fixed 2-of-3, made-up answers) and [SAELite](https://github.com/nahugere/SAELite) (a small copy of number 2). PledgeBank and CollAction were not checked again. Cashman also credits Hallam (2016) and Reischmann and Oechssler (2018) for the personal-number rule. We did not read those.

## Easy to get wrong

- SeCritMass is **not** limited to one shared number. See its section 2.3.1.
- Cashman does more than mention personal requirements: the paper names three earlier sources for the rule.

## What we can still say

> We found no other running project that combines proven outside accounts, personal numbers that are never opened, and a largest group computed under encryption (searched 26 December 2026).

Do not say "first", "new idea" or "nobody has done this".

## Where we looked, and where we did not

- Looked: GitHub repository search by name, description and topic, web search, three public FHE lists (Zama, Fhenix and a general one, searched by keyword), and the reference lists of the papers.
- GitHub code search: a handful of phrase searches on 26 December. Nothing running that is closer than the table above.
- **Not covered:** X (needs a login) and any Inco project list. Something closer may exist there.

## Name

The name is close to "Count Me In", the project in row 1. They are separate projects, and ours is not connected to it.
