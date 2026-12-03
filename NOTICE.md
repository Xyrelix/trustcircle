# Third-party notices

TrustCircle is MIT licensed (see [LICENSE](LICENSE)).

## Based on Aevum Starter Kit

This project started from [Aevum Starter Kit](https://github.com/qday-io/aevum-starter-kit) (MIT, © 2026 PQA Labs).
Its copyright notice is kept in [LICENSE](LICENSE). Files adapted from it carry a comment saying so:

| Here | Adapted from the kit's |
|---|---|
| `contracts/script/Deploy.s.sol` | `contracts/script/Deploy.s.sol` |
| `contracts/test/fork/AevumFork.t.sol` | `contracts/test/fork/AevumFork.t.sol` |
| `contracts/test/Signing.sol`, `contracts/src/mocks/MockUSD8.sol` | same files (unchanged) |
| `web/src/app/api/relay/route.ts` | `web/src/app/api/relay/route.ts` (relayer rails, rate limits) |
| `web/src/lib/{env,network,errors,wagmi}.ts(x)` | same files (network switching, wallet setup, error messages) |
| `packages/aevum/` | `packages/aevum/` (chain config, EIP-3009 typed data, chunked logs) |
| `tools/check-shanghai.mjs`, `Makefile` | same files |

`contracts/src/TrustCircle.sol`, its tests, the TrustCircle pages, components and styles are new.

## Solidity libraries (`contracts/lib`, git submodules with their own LICENSE files)

| Project | Version | License | Source |
|---|---|---|---|
| forge-std | v1.9.6 | MIT or Apache-2.0 | https://github.com/foundry-rs/forge-std |
| OpenZeppelin Contracts | v5.1.0 | MIT | https://github.com/OpenZeppelin/openzeppelin-contracts |

## JavaScript packages (direct dependencies, installed from npm)

| Package | Version | License | Used in |
|---|---|---|---|
| next | 16.4.6 | MIT | web |
| react, react-dom | 19.2.0 | MIT | web |
| motion | 12.23.24 | MIT | web |
| @rainbow-me/rainbowkit | 2.2.11 | MIT | web |
| wagmi | 2.19.5 | MIT | web |
| @tanstack/react-query | 5.90.2 | MIT | web |
| viem | 2.57.12 | MIT | web, packages/aevum |
| typescript | 5.9.3 | Apache-2.0 | all (dev) |

## Fonts (loaded through `next/font/google`)

| Font | License |
|---|---|
| Fraunces | SIL Open Font License 1.1 |
| Geist, Geist Mono | SIL Open Font License 1.1 |

Their own dependencies carry their own licenses. To list them all, run `pnpm licenses list` in the repo root.
