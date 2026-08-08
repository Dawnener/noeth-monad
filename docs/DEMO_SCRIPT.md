# NoETH Monad — 90-second demo script

## 0:00–0:12 — Problem

**Voiceover:** “A user may already own USDC on Base but still be unable to bridge because they do not own ETH. Even after bridging, they need MON before doing anything on Monad.”

Show the hero and the three promises: one authorization, zero source ETH, MON on arrival.

## 0:12–0:28 — Route builder

Enter `25 USDC` and explain the destination result. Point out `Source gas required: 0 ETH` and the MON top-up.

**Voiceover:** “NoETH Monad turns two native-token detours into one sponsored onboarding route. Gas still exists; the user simply does not need to acquire source-chain ETH first.”

## 0:28–0:45 — Wallet preflight

Open the wallet menu to show MetaMask, Bitget Wallet and the Bitget mobile handoff. If using a wallet, show the read-only network, balance and recipient checks.

**Voiceover:** “Connecting a wallet only selects the recipient and reads the Base USDC balance. This prototype never requests a signature.”

## 0:45–1:05 — Live quote

Click `Preview live route` or the Judge Demo. Highlight the live/fallback label, expected output, total route cost, source gas, destination top-up and quote expiry.

## 1:05–1:20 — Safe simulation

Run the simulation and show the timeline and receipt.

**Voiceover:** “The safe demo shows the intended solver flow while keeping a strict no-signing boundary.”

## 1:20–1:30 — Close

Scroll to the before/after comparison and architecture.

**Voiceover:** “NoETH Monad is the shortest path from already owning stablecoins to being ready for a first Monad transaction.”

End card: `NoETH Monad — Bridge with USDC. Arrive with MON.`
