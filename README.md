# TrustCircle

**Save together. Nobody holds the pot.**

TrustCircle is a rotating savings circle (the *ajo* / *esusu* / tontine that millions of people already use) run by a smart contract instead of a collector. Every member pays the same amount each round, one member takes the whole pot each round, and the contract keeps the money, enforces the order and covers missed payments.

Built for **QDay Aevum Builder Challenge #1** (stablecoin payments) on **Aevum testnet** with **tUSD8**.

| | |
|---|---|
| Live app | https://trustcircle-brown.vercel.app |
| Contract (Aevum testnet, chain 44005) | [`0x5a460AEF8517f435CB738a9ECE0e1e3218D5D6Fc`](https://explorer-test.qday.info/address/0x5a460AEF8517f435CB738a9ECE0e1e3218D5D6Fc) |
| Payment token | tUSD8 [`0x456569838f1d43009A91ebA4263147Afd7233483`](https://explorer-test.qday.info/address/0x456569838f1d43009A91ebA4263147Afd7233483) |
| Gasless relayer | [`0x7964B6471D314AA83f175a1cCA796fFDE6Ddfda9`](https://explorer-test.qday.info/address/0x7964B6471D314AA83f175a1cCA796fFDE6Ddfda9) |

---

## The problem

In a savings circle, a group agrees to pay a fixed amount every week or month, and each round one person receives everything collected. It's a simple way to reach a lump sum without a bank, and it runs on trust. That trust is also where it breaks:

- **The collector holds everyone's money.** If they disappear, so does the pot.
- **Missed payments hurt the wrong person.** When someone doesn't pay, that round's receiver gets less, and chasing the debt is awkward.
- **The order and the records live in someone's notebook.** Disputes about who paid and whose turn it is are hard to settle.

## What TrustCircle does

| Instead of… | TrustCircle… |
|---|---|
| a collector holding the pot | holds it in a public contract that can only pay the member whose turn it is |
| hoping everyone pays | locks a deposit from each member and uses it to cover a missed round |
| chasing defaulters | takes what a defaulter owes out of their own payout and pays the people they shorted |
| a notebook | records every payment, missed round and payout on-chain, readable by anyone |
| needing crypto for fees | lets members join, pay and collect without holding gas: they only sign |

---

## How it works

1. **Start or join a circle.** Pick a name, an amount, the number of members (2–20) and how often everyone pays (2 minutes for demos, up to 30 days). Joining locks one payment as a deposit. The payout order is the join order.
2. **The circle starts when it's full.** Each round, every member pays in.
3. **Pay-out.** Once everyone has paid, or the round's time is up, anyone can trigger the pay-out. The contract sends the pot to that round's receiver, covering any missed payment from the missing member's deposit.
4. **Everyone gets a turn.** After the last round, every remaining deposit is returned. Payouts and refunds wait in the contract until each member withdraws them.

### Safety, trust and controls

| What could go wrong | What the contract does |
|---|---|
| The organiser tries to take the pot | Nobody can move funds except through `settle` (pays only this round's receiver) and `withdraw` (pays only what you are owed). There is no admin and no owner key. |
| A member misses a round | Their deposit covers it, so the receiver still gets the full pot. The miss is recorded (`missedRounds`). |
| A member keeps missing rounds | With the deposit used up, the shortfall becomes a debt to the round's receiver and is deducted from the defaulter's own payout when their turn comes. |
| The circle never fills | Any member can `leave` before it starts and gets the deposit back. |
| One member's address can't receive tokens | Pay-outs are credited, not pushed: each member pulls their own money, so nobody can freeze the circle. |
| Someone abuses the gasless relayer | It only calls four TrustCircle functions, never takes an amount from the request, simulates every call first (a doomed call costs nothing) and is rate-limited per IP, per member and per day. |
| A relayer reuses a member's signature | Each EIP-3009 signature is bound to one circle, one round and one member (`joinNonce` / `contributionNonce`), and only the TrustCircle contract can redeem it (`receiveWithAuthorization`). |

---

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI["Next.js app<br/>(wagmi + RainbowKit + Motion)"]
    W["Member's wallet<br/>(Rabby, MetaMask…)"]
  end
  subgraph Vercel
    R["/api/relay<br/>gasless relayer"]
  end
  subgraph Aevum["Aevum testnet (chain 44005)"]
    TC["TrustCircle.sol"]
    T["tUSD8<br/>(EIP-2612 / EIP-3009)"]
  end
  UI -- "reads circles, members, balances (HTTPS RPC, polled)" --> TC
  UI -- "asks to sign" --> W
  W -- "signed authorization" --> UI
  UI -- "authorization / settle / withdraw request" --> R
  R -- "submits tx, pays gas" --> TC
  W -. "standard mode: approve + call, member pays gas" .-> TC
  TC -- "receiveWithAuthorization / transferFrom / transfer" --> T
```

- **`contracts/src/TrustCircle.sol`**: one contract holds every circle. No owner, no upgrades, Shanghai EVM (Aevum has no Cancun opcodes).
- **`web/`**: Next.js 16 app router. Reads come straight from the contract (`circleCount`, `circleOf`, `membersOf`, multicall), with no indexer or database.
- **`web/src/app/api/relay/route.ts`**: the relayer, a Vercel function holding a test wallet that pays gas for members.
- **`packages/aevum/`**: chain config, the generated TrustCircle ABI and the EIP-3009 typed-data helpers shared by the app.

### Core workflow: a gasless payment

```mermaid
sequenceDiagram
  actor M as Member
  participant App as TrustCircle app
  participant Relay as /api/relay (Vercel)
  participant TC as TrustCircle
  participant T as tUSD8
  App->>TC: contributionNonce(circle, round, member)
  M->>App: signs ReceiveWithAuthorization(to = TrustCircle, value, nonce) — no gas
  App->>Relay: { action: contribute, circle, member, signature }
  Relay->>TC: simulate contributeWithAuthorization(...)
  Relay->>TC: send it (relayer pays gas)
  TC->>T: receiveWithAuthorization(member → TrustCircle)
  TC-->>App: Contributed event, member shows as paid
```

### Core workflow: closing a round

```mermaid
flowchart TD
  S["settle(circle)<br/>anyone, once all paid or deadline passed"] --> L{"for each member"}
  L -- paid --> P["add contribution to pot"]
  L -- missed --> D{"deposit left?"}
  D -- yes --> C["take it from the deposit, add to pot"]
  D -- "no / partly" --> B["record a debt to this round's receiver"]
  P --> R["receiver's own debts are repaid out of the pot"]
  C --> R
  B --> R
  R --> O["rest of the pot is credited to the receiver"]
  O --> N{"last round?"}
  N -- no --> NX["next round starts"]
  N -- yes --> F["deposits credited back, circle finished"]
```

### Contract interface

| Function | Who | What |
|---|---|---|
| `createCircle(name, contribution, size, roundDuration)` | anyone | creates a circle and joins it as member #1 (locks the deposit) |
| `join(id)` / `joinWithAuthorization(...)` | anyone, until full | joins and locks a deposit; the second form is gasless |
| `leave(id)` | member, before start | leaves and gets the deposit back |
| `contribute(id)` / `contributeWithAuthorization(...)` | member | pays this round; the second form is gasless |
| `settle(id)` | anyone | closes the round once everyone has paid or the deadline has passed |
| `withdraw()` / `withdrawFor(account)` | anyone | sends `account` everything it is owed; the money only goes to its owner |
| `circleOf`, `nameOf`, `membersOf`, `hasPaid`, `depositOf`, `missedRounds`, `debtsOf`, `owed` | view | everything the app shows |

---

## On-chain activity

Deployed by `0x7b2153acD100534A9bCaE58B139F36CA8fF6baCb` (deployment record: [`contracts/broadcast/Deploy.s.sol/44005/run-latest.json`](contracts/broadcast/Deploy.s.sol/44005/run-latest.json)). The explorer's contract verifier is not working yet, so the source for the deployed contract is the commit that deployed it, in this repository.

Demo circles and their transactions are listed in [`docs/demo-activity.md`](docs/demo-activity.md).

---

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Chain | QDay Aevum testnet, tUSD8 | the challenge network; tUSD8 supports EIP-3009, which makes gasless payments possible |
| Contracts | Solidity 0.8.24, Foundry, OpenZeppelin `SafeERC20` | compiled for Shanghai; unit tests plus a fork test against the real tUSD8 |
| App | Next.js 16, React 19, wagmi + viem, RainbowKit, Motion | wallet connection, typed contract reads, animated ring and numbers |
| Relayer | Next.js route handler on Vercel | pays gas for signed member actions |
| Design | Fraunces + Geist, warm paper / deep green / ochre, light and dark following the system | respects `prefers-reduced-motion` |

## Run it locally

Needs Node 22+, pnpm and Foundry.

```bash
git clone --recursive https://github.com/Xyrelix/trustcircle.git && cd trustcircle
pnpm install
cd contracts && forge test --no-match-path 'test/fork/*' && cd ..   # unit tests
anvil --hardfork shanghai                                             # terminal 2
cd contracts && forge script script/Deploy.s.sol --rpc-url http://127.0.0.1:8545 --broadcast --unlocked \
  --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 && cd ..        # deploys MockUSD8 + TrustCircle
cp web/.env.example web/.env.local   # NEXT_PUBLIC_NETWORKS=local, NEXT_PUBLIC_CIRCLE_LOCAL=<TrustCircle address>
pnpm dev                              # http://localhost:3000
```

Tests against the real tUSD8 on a local fork of Aevum (no funds needed):

```bash
cd contracts && forge test --match-path 'test/fork/*' --fork-url https://rpc-test.qday.info
```

After changing the contract, regenerate the app's ABI with `pnpm abi`.

## Deploy

```bash
cast wallet import aevum-deployer --interactive        # a TEST wallet funded from the QDay faucet
cd contracts && forge script script/Deploy.s.sol --rpc-url https://rpc-test.qday.info --broadcast --legacy --account aevum-deployer
```

Vercel project settings: root directory `web`; environment variables `NEXT_PUBLIC_NETWORKS=aevum`, `NEXT_PUBLIC_CIRCLE_AEVUM=<address>`, `TRUSTED_IP_HEADER=x-vercel-forwarded-for`, and `RELAYER_PRIVATE_KEY` (a fresh wallet holding a little tQDAY, marked Sensitive).

## Known limits

- **One deposit covers one missed round.** A member who receives an early pot and then stops paying leaves later receivers short beyond their deposit. A fix is to require larger deposits from early receivers.
- **Fixed payout order.** The join order decides turns. Bidding for the pot or random order are possible extensions.
- **The relayer's rate limits live in memory**, so each serverless instance keeps its own counters. A shared store (Redis) would make them global.
- **Creating a circle needs a little tQDAY**, because the creator calls `createCircle` directly. Everything else can be gasless.

## License and credits

MIT, see [LICENSE](LICENSE). Based on [Aevum Starter Kit](https://github.com/qday-io/aevum-starter-kit) (MIT, PQA Labs); adapted files and all third-party licenses are listed in [NOTICE.md](NOTICE.md).
