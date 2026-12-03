# TrustCircle demo video (about 2½ minutes, captions, no voice-over)

Recorded on the live app (https://trustcircle-brown.vercel.app) against Aevum testnet.
Three test members: **Ada** (creator), **Bayo** and **Chidi**. Every action is a real
transaction on Aevum. Waiting time is sped up in the edit.

| # | Time | On screen | Caption |
|---|---|---|---|
| 1 | 0:00 | Home page, hero ring animating | **TrustCircle** — savings circles (ajo, esusu) where nobody holds the pot. |
| 2 | 0:08 | Scroll through *How it works* | Everyone pays each round. One member takes the whole pot. Everyone gets a turn. |
| 3 | 0:16 | Scroll to *Why you can trust it* | The rules are a public contract on Aevum: no collector, no admin key. |
| 4 | 0:24 | *Start a circle* form: name "Demo Ajo", 0.5 tUSD8, 3 members, 2-minute rounds | Ada starts a circle: 0.5 tUSD8 each, 3 members, a round every 2 minutes. |
| 5 | 0:34 | Summary panel, then *Create circle* → wallet confirms | She locks one payment as a deposit. It covers her if she ever misses a round. |
| 6 | 0:44 | Circle page, ring shows 1/3 joined, *Copy invite link* | The circle opens. Ada shares the link. |
| 7 | 0:50 | Switch to Bayo → *Join*, gasless on → signs | Bayo joins without gas: he only signs. Our relayer pays the fee. |
| 8 | 1:00 | Switch to Chidi → *Join* | Chidi joins. The circle is full, so round 1 starts and the timer begins. |
| 9 | 1:10 | Each member taps *Pay 0.50 tUSD8*; ring fills, checkmarks draw, pot rolls to 1.50 | Round 1: everyone pays. The pot fills on-chain. |
| 10 | 1:25 | *Pay out this round* → receiver Ada | Anyone can trigger the pay-out, but the money can only go to this round's receiver. |
| 11 | 1:32 | Header *Withdraw 1.50* as Ada | Ada collects 1.50 tUSD8, again without gas. |
| 12 | 1:40 | Round 2: Ada and Bayo pay, Chidi doesn't; timer runs out (sped up) | Round 2: Chidi misses his payment. |
| 13 | 1:55 | *Pay out* → members table shows Chidi's deposit at 0.00 and 1 missed round | His deposit covers it, so Bayo still receives the full pot. The miss is on record. |
| 14 | 2:08 | Aevum explorer page for the contract, list of transactions | Every step is a transaction on Aevum testnet. Nothing is held by a person. |
| 15 | 2:18 | End card | **TrustCircle** · trustcircle-brown.vercel.app · github.com/Xyrelix/trustcircle |

## Demo Day (live, 3–5 minutes)

1. **Problem (30 s):** in an ajo the collector holds everyone's money; missed payments hurt the receiver; records live in a notebook.
2. **Live walk-through (2–3 min):** steps 4–11 above on a fresh circle with 2-minute rounds. Keep a second circle already mid-round as a backup in case the network is slow.
3. **Safety (45 s):** deposits cover missed rounds, defaulters repay from their own payout, pull-based withdrawals, no admin, relayer rails.
4. **What's next (15 s):** larger deposits for early receivers, bidding for the pot, mainnet with real stablecoins.
