# NoGas Monad

NoGas Monad is a gasless onboarding demo for moving USDC from Base to Monad without requiring the user to first acquire ETH on Base. It uses a live Relay quote to demonstrate a solver-sponsored route that deducts costs in USDC and delivers a small MON top-up at the destination.

![NoGas Monad social preview](./public/og.png)

## Problem

Cross-chain onboarding often starts with an awkward prerequisite: a user owns a stablecoin but cannot move it because they do not hold the source chain's native gas token. Asking them to find an exchange, acquire ETH, and return to the bridge creates unnecessary cost and drop-off.

## MVP

The current prototype provides:

- live Base USDC → Monad USDC route quotes;
- an explicit `0 ETH` source-gas requirement;
- a destination MON top-up included in the route;
- MetaMask and Bitget Wallet address selection;
- read-only Base USDC balance and route preflight checks;
- a Bitget Wallet mobile Deeplink that opens the DApp inside the wallet;
- a one-click 30-second Judge Demo with a live quote and automatic safe simulation;
- quote age, expiry, route cost, and gas-top-up details;
- a deterministic safe-demo timeline and copyable receipt;
- a strict no-signing boundary: the prototype never requests a permit, approval, or transaction.

```text
USDC on Base
     │
     ├─ exact-amount permit (future live execution)
     │
     ▼
Relay solver sponsors source gas
     │
     ▼
USDC + MON top-up on Monad
```

## Safety boundary

This repository currently implements a quote and product-demonstration experience, not live asset execution. Connecting a wallet only fills the recipient address and reads the selected chain. `Run safe demo` animates a deterministic simulation; it does not sign or broadcast anything.

Live execution is intentionally reserved for a later milestone that must add exact-amount permit review, explicit user confirmation, transaction status polling, and mainnet testing with limited funds.

## Tech stack

- Next-compatible React application built with vinext
- Cloudflare Workers deployment
- Relay Quote API (`/quote/v2`)
- Standard EIP-1193 providers for MetaMask
- Bitget Wallet EVM provider (`window.bitkeep.ethereum`)
- Bitget Wallet BKConnect Deeplink for mobile handoff

## Run locally

Requirements: Node.js 22.13+ and pnpm.

```bash
pnpm install
pnpm dev
```

Then open the local URL printed by vinext.

## Validate

```bash
pnpm build
pnpm test
```

## Project status

- Current: live quote + safe interactive demo
- Next: reviewed live-execution flow with exact authorization and status tracking
- Out of scope today: custody, private keys, hidden approvals, and automatic transaction submission

## Authorship and provenance

NoGas Monad's original product concept, project name, interface copy, interaction design, and prototype documentation are claimed by Dawnener. The public demo includes a machine-readable creation record at `/provenance.json`; its Git history and Mojo Event 14 submission provide additional dated development records.

© 2026 Dawnener. All rights reserved. No permission is granted to reproduce or redistribute the original project materials except where a third-party dependency's own license expressly applies. Relay, Base, Monad, MetaMask, and Bitget Wallet remain the property of their respective owners.
