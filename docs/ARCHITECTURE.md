# NoETH Monad architecture and trust model

## Product boundary

NoETH Monad currently proves the discovery and review portion of a source-ETH-free onboarding route. It fetches a real route quote and renders an interactive simulation, but intentionally stops before any wallet signature or asset movement. Gas still exists: the solver sponsors source-chain execution and incorporates that cost into the quoted USDC route.

## Data flow

1. The browser validates the recipient and amount locally.
2. When a wallet is connected, the page reads `eth_chainId`, the selected account, and the Base USDC `balanceOf` value. These are read-only operations.
3. `/api/quote` sends the recipient, exact input amount, Base USDC address, Monad USDC address, and gas-top-up preference to Relay `/quote/v2`.
4. Relay returns a route, quoted output, fees, ETA and steps. The UI labels the result `Relay live quote`.
5. If the upstream quote cannot be reached, the API returns a deterministic estimate clearly labeled `Offline demonstration estimate`.
6. `Run safe demo` presents the intended execution stages without asking the wallet to sign or broadcast.

## Chain configuration

| Field | Value |
| --- | --- |
| Origin | Base, chain ID `8453` |
| Origin asset | Native Base USDC, `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` |
| Destination | Monad mainnet, chain ID `143` |
| Destination asset | USDC, `0x754704Bc059F8C67012fEd69BC8A327a5aafb603` |
| Quote provider | Relay `/quote/v2` |
| Trade type | Exact input |
| Destination gas | Requested as a MON top-up |

## Trust and risk model

| Boundary | Current behavior | Risk treatment |
| --- | --- | --- |
| Wallet | Address/network/balance reads only | No signing method is invoked |
| Quote provider | External Relay API | Result source and expiry are displayed |
| Fallback | Deterministic estimate | Explicitly labeled; never presented as live |
| Solver | Described, not invoked by this prototype | No claim of completed execution |
| User funds | Never touched | No approval, permit or broadcast |
| Secrets | None required | No private key, seed phrase or API secret |

## Live-execution acceptance criteria

Live execution should not ship until all of the following are satisfied:

- exact-amount authorization is decoded and shown before signing;
- quote expiry and minimum output are enforced;
- the selected solver and total route cost are visible;
- the user explicitly confirms the authorization;
- request and transaction status are polled until terminal state;
- failure and recovery states are represented in the UI;
- small-value testing produces verifiable source and Monad transaction links;
- wallet-specific behavior is tested for MetaMask and Bitget Wallet.
