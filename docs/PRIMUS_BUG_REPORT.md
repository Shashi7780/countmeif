# Draft bug report for Primus

Not sent yet.

> Hi Primus team, some things look down on BNB Chain Testnet (97), checked on 26 December 2026:
>
> 1. **zkTLS network node.** The only node registered on 97 (`0x0DE886e31723e64Aa72e51977B14475fB66a9f72`) closes the connection during the TLS handshake at `d511b29f688cd0c2d7d9ec3e148e51b63a5390cf-18080.dstack-base-prod7.phala.network`. `network-core-sdk` 0.1.19 returns `10004 connect to proxy error`. Paid task: `0xb575760b64037e7ae1f7e720bc97aa029093888bd6d8b6ff2a8a1458ec5b9603`.
> 2. **FHE testnet relayer.** `sdk.encrypt` (`fhetransform-sdk` 0.4.7) fails with: insufficient funds for gas, balance 3050352595965, tx cost 13082200000000. Sending `requestVerifyProof` from our own wallet works.
>
> 3. **No answers to `requestVerifyProof` on 97.** `0x26123D7a7406c3a1D54C15C8A129f2bdB55C4dec` normally answers in 2 to 9 seconds. Request 2334 (20:34:21 UTC, 26 December 2026) was answered. Requests 2335 to 2343, from 20:34:39 UTC, had no `VerifyProofResponseConsensus` when we last looked on 27 December at 09:56 UTC. All nine are ours, and nobody else sent one in that time, so we have no other case to compare. The wallet that answered 2334, `0x1d05a7922852df23Fbfa102Fa70F4A7A75CdE3Bb`, sent its last transaction (nonce 64077) at 20:34:39 UTC on 26 December and nothing since, so the service behind it may have stopped. First one: `0xd3e7dea556240c45539e0a07ad2decc56303476573b0f1c28b72359190b2102f`. Last one, made with `fhetransform-sdk` 0.4.7 in plain Node: `0x00f84793526dfef138c93dc73834653169aaa327eeec80bcf9ef56d5f18e15f6`.
> 4. **Key address service.** `https://jazz-test.primuslabs.xyz/v2/keyurl` lets browsers call it only from localhost:3000 and localhost:5173, so a deployed app has to ask through its own server.
>
> Could you restart the node, top up the relayer and look at the verification machines? Also, is `0x5Ed3176045F68617B0958a61ac1868875C98C14d` the current signer for App ID proofs? The testnet verifier `0xBc074EbE6D39A97Fb35726832300a950e2D94324` lists only `0xDB736B13E2f522dBE18B2015d0291E4b193D8eF6`.
>
> Thank you!
