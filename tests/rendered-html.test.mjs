import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);

async function source(path) {
  return readFile(new URL(path, root), "utf8");
}

test("keeps live execution behind an explicit safety boundary", async () => {
  const page = await source("app/page.tsx");
  assert.match(page, /Run safe demo/);
  assert.match(page, /No wallet signature was requested and no assets moved/);
  assert.doesNotMatch(page, /eth_sendTransaction|eth_signTypedData|personal_sign/);
});

test("supports MetaMask and the official Bitget Wallet EVM provider", async () => {
  const page = await source("app/page.tsx");
  assert.match(page, /window\.bitkeep\?\.ethereum/);
  assert.match(page, /eth_requestAccounts/);
  assert.match(page, /wallet_switchEthereumChain/);
  assert.match(page, /Bitget Wallet/);
  assert.match(page, /https:\/\/bkcode\.vip\?action=dapp&url=/);
});

test("adds read-only wallet preflight and a judge demo", async () => {
  const page = await source("app/page.tsx");
  assert.match(page, /method: "eth_call"/);
  assert.match(page, /Base USDC balance/);
  assert.match(page, /Run 30-second Judge Demo/);
  assert.match(page, /autoDemo: true/);
});

test("quote response exposes freshness and transparent gas details", async () => {
  const route = await source("app/api/quote/route.ts");
  assert.match(route, /QUOTE_TTL_MS = 60_000/);
  assert.match(route, /sourceGas: "0 ETH"/);
  assert.match(route, /topupCost: "\$0\.10 \(included\)"/);
  assert.match(route, /source: "relay"/);
  assert.match(route, /source: "fallback"/);
});

test("documents the MVP and its non-custodial limits", async () => {
  const readme = await source("README.md");
  assert.match(readme, /MetaMask 与 Bitget Wallet/);
  assert.match(readme, /live quote \+ interactive simulation/);
  assert.match(readme, /不请求 permit、approval 或交易签名/);
});

test("describes source-ETH removal without claiming gas disappears", async () => {
  const page = await source("app/page.tsx");
  const readme = await source("README.md");
  const copy = `${page}\n${readme}`;
  assert.match(copy, /NoETH Monad/);
  assert.match(copy, /solver/);
  assert.match(copy, /Gas 没有消失/);
  assert.doesNotMatch(page, /NoGas/);
  assert.doesNotMatch(copy, /\b(?:gasless|zero gas|free gas)\b/i);
});

test("explains why Monad and separates evidence levels", async () => {
  const page = await source("app/page.tsx");
  const architecture = await source("docs/ARCHITECTURE.md");
  assert.match(page, /One route instead of two gas-token detours/);
  assert.match(page, /LIVE.*Relay quote and expiry/s);
  assert.match(page, /NOT IMPLEMENTED.*Permit signing and broadcasting/s);
  assert.match(architecture, /Monad mainnet, chain ID `143`/);
  assert.match(architecture, /No claim of completed execution/);
});

test("publishes a visible and machine-readable authorship record", async () => {
  const page = await source("app/page.tsx");
  const layout = await source("app/layout.tsx");
  const readme = await source("README.md");
  const provenance = JSON.parse(await source("public/provenance.json"));
  assert.match(page, /Original concept & prototype by Dawnener/);
  assert.match(page, /View creation record/);
  assert.match(layout, /creator: "Dawnener"/);
  assert.match(layout, /robots: \{ index: false, follow: false \}/);
  assert.match(readme, /作者与许可/);
  assert.equal(provenance.creator, "Dawnener");
  assert.equal(provenance.project, "NoETH Monad");
});

test("offers a persistent English and Chinese language switch", async () => {
  const page = await source("app/page.tsx");
  const styles = await source("app/globals.css");
  assert.match(page, /type Language = "en" \| "zh"/);
  assert.match(page, /noeth-language/);
  assert.match(page, /document\.documentElement\.lang/);
  assert.match(page, /切换为中文/);
  assert.match(page, /跨链 USDC/);
  assert.match(page, /className="language-toggle"/);
  assert.match(styles, /\.language-toggle/);
});
