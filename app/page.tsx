"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Eip1193Provider = {
  isMetaMask?: boolean;
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, listener: (...args: unknown[]) => void) => void;
};

declare global {
  interface Window {
    ethereum?: Eip1193Provider & { providers?: Eip1193Provider[] };
    bitkeep?: { ethereum?: Eip1193Provider };
  }
}

type QuoteResult = {
  amountIn: string;
  amountOut: string;
  fee: string;
  eta: string;
  topup: string;
  topupCost: string;
  sourceGas: string;
  quotedAt: number;
  expiresAt: number;
  steps: Array<{ title: string; description: string }>;
  source: "relay" | "fallback";
};

type WalletName = "MetaMask" | "Bitget Wallet";

const DEMO_ADDRESS = "0x000000000000000000000000000000000000dEaD";
const BASE_CHAIN_ID = "0x2105";
const BASE_USDC = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const DEMO_STAGES = [
  { title: "Quote confirmed", description: "The latest Base → Monad route is locked for this simulation." },
  { title: "Permit prepared", description: "An exact-amount USDC authorization is prepared without spending ETH." },
  { title: "Solver accepted", description: "A solver sponsors the source-chain execution and submits the route." },
  { title: "Destination fulfilled", description: "USDC and a small MON gas top-up are delivered on Monad." },
];

function shortAddress(address: string) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

function formatTime(timestamp: number) {
  return new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(timestamp);
}

function formatUsdcBalance(units: bigint) {
  const whole = units / 1_000_000n;
  const decimals = (units % 1_000_000n).toString().padStart(6, "0").slice(0, 2);
  return `${whole.toLocaleString()}.${decimals}`;
}

export default function Home() {
  const [address, setAddress] = useState(DEMO_ADDRESS);
  const [amount, setAmount] = useState("25");
  const [quote, setQuote] = useState<QuoteResult | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [walletMenuOpen, setWalletMenuOpen] = useState(false);
  const [walletName, setWalletName] = useState<WalletName | null>(null);
  const [provider, setProvider] = useState<Eip1193Provider | null>(null);
  const [chainId, setChainId] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [demoStage, setDemoStage] = useState(-1);
  const [demoRunning, setDemoRunning] = useState(false);
  const [judgeMode, setJudgeMode] = useState(false);
  const [balanceUnits, setBalanceUnits] = useState<bigint | null>(null);
  const [balanceOwner, setBalanceOwner] = useState<string | null>(null);
  const [balanceStatus, setBalanceStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const timers = useRef<number[]>([]);

  const isAddress = useMemo(() => /^0x[a-fA-F0-9]{40}$/.test(address), [address]);
  const amountValid = Number(amount) > 0 && Number(amount) <= 10000;
  const isBase = chainId?.toLowerCase() === BASE_CHAIN_ID;
  const amountUnits = useMemo(() => BigInt(Math.max(0, Math.round((Number(amount) || 0) * 1_000_000))), [amount]);
  const balanceRelevant = Boolean(provider && isBase && isAddress && address !== DEMO_ADDRESS);
  const balanceIsCurrent = balanceRelevant && balanceOwner?.toLowerCase() === address.toLowerCase();
  const shownBalanceStatus = balanceRelevant ? (balanceIsCurrent ? balanceStatus : "loading") : "idle";
  const shownBalanceUnits = balanceIsCurrent ? balanceUnits : null;
  const hasEnoughUsdc = shownBalanceUnits === null ? null : shownBalanceUnits >= amountUnits;

  useEffect(() => {
    if (!quote) return;
    const update = () => setSecondsLeft(Math.max(0, Math.ceil((quote.expiresAt - Date.now()) / 1000)));
    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, [quote]);

  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

  useEffect(() => {
    if (!provider?.on) return;
    const handleChainChanged = (...args: unknown[]) => setChainId(typeof args[0] === "string" ? args[0] : null);
    const handleAccountsChanged = (...args: unknown[]) => {
      const accounts = Array.isArray(args[0]) ? args[0] : [];
      if (typeof accounts[0] === "string") setAddress(accounts[0]);
    };
    provider.on("chainChanged", handleChainChanged);
    provider.on("accountsChanged", handleAccountsChanged);
    return () => {
      provider.removeListener?.("chainChanged", handleChainChanged);
      provider.removeListener?.("accountsChanged", handleAccountsChanged);
    };
  }, [provider]);

  useEffect(() => {
    if (!provider || !isBase || !isAddress || address === DEMO_ADDRESS) {
      return;
    }
    let active = true;
    async function readBalance() {
      try {
        const data = `0x70a08231${address.slice(2).padStart(64, "0")}`;
        const result = (await provider?.request({ method: "eth_call", params: [{ to: BASE_USDC, data }, "latest"] })) as string;
        if (active) {
          setBalanceUnits(BigInt(result));
          setBalanceOwner(address);
          setBalanceStatus("ready");
        }
      } catch {
        if (active) {
          setBalanceOwner(address);
          setBalanceStatus("error");
        }
      }
    }
    void readBalance();
    return () => { active = false; };
  }, [provider, isBase, isAddress, address]);

  function providerFor(name: WalletName) {
    if (name === "Bitget Wallet") return window.bitkeep?.ethereum;
    const injected = window.ethereum;
    return injected?.providers?.find((candidate) => candidate.isMetaMask) ?? (injected?.isMetaMask ? injected : undefined);
  }

  async function connectWallet(name: WalletName) {
    const selected = providerFor(name);
    if (!selected) {
      setMessage(
        name === "Bitget Wallet"
          ? "Bitget Wallet was not detected. Install it from the official Bitget Wallet website, then reload this page."
          : "MetaMask was not detected. Install the browser extension, then reload this page.",
      );
      if (name === "Bitget Wallet") window.open("https://web3.bitget.com/wallet-download?type=2", "_blank", "noopener,noreferrer");
      setWalletMenuOpen(false);
      return;
    }

    try {
      const accounts = (await selected.request({ method: "eth_requestAccounts" })) as string[];
      const currentChain = (await selected.request({ method: "eth_chainId" })) as string;
      if (accounts?.[0]) {
        setAddress(accounts[0]);
        setWalletName(name);
        setProvider(selected);
        setChainId(currentChain);
        setMessage(`${name} connected. The wallet is used only to select a recipient in this safe demo.`);
      }
    } catch {
      setMessage(`${name} connection was cancelled.`);
    } finally {
      setWalletMenuOpen(false);
    }
  }

  async function switchToBase() {
    if (!provider) return;
    try {
      await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: BASE_CHAIN_ID }] });
      setChainId(BASE_CHAIN_ID);
      setMessage("Wallet switched to Base. No transaction was sent.");
    } catch {
      setMessage("Network switch was cancelled. You can still use the quote-only demo.");
    }
  }

  function openBitgetMobile() {
    const deepLink = `https://bkcode.vip?action=dapp&url=${encodeURIComponent(window.location.href)}`;
    window.open(deepLink, "_blank", "noopener,noreferrer");
    setWalletMenuOpen(false);
  }

  function beginTimeline() {
    timers.current.forEach(window.clearTimeout);
    setDemoStage(0);
    setDemoRunning(true);
    DEMO_STAGES.slice(1).forEach((_, index) => {
      const timer = window.setTimeout(() => {
        setDemoStage(index + 1);
        if (index === DEMO_STAGES.length - 2) setDemoRunning(false);
      }, (index + 1) * 650);
      timers.current.push(timer);
    });
  }

  async function previewRoute(options?: { address?: string; amount?: string; autoDemo?: boolean }) {
    const routeAddress = options?.address ?? address;
    const routeAmount = options?.amount ?? amount;
    if (!/^0x[a-fA-F0-9]{40}$/.test(routeAddress) || !(Number(routeAmount) > 0 && Number(routeAmount) <= 10000)) return;
    timers.current.forEach(window.clearTimeout);
    setDemoStage(-1);
    setDemoRunning(false);
    setStatus("loading");
    setMessage("");
    setQuote(null);

    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: routeAddress, amount: routeAmount }),
      });
      const data = (await response.json()) as QuoteResult & { error?: string };
      if (!response.ok) throw new Error(data.error || "Quote unavailable");
      setQuote(data);
      setStatus("success");
      if (options?.autoDemo) {
        beginTimeline();
        window.setTimeout(() => document.querySelector(".quote-result")?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
      }
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Could not load a route.");
    }
  }

  function runSafeDemo() {
    if (!quote || demoRunning) return;
    beginTimeline();
  }

  function runJudgeDemo() {
    setJudgeMode(true);
    setAddress(DEMO_ADDRESS);
    setAmount("25");
    setMessage("Judge Demo uses a demonstration recipient and never requests a wallet signature.");
    void previewRoute({ address: DEMO_ADDRESS, amount: "25", autoDemo: true });
  }

  async function copyReceipt() {
    if (!quote) return;
    const receipt = [
      "NoETH Monad — Safe Demo Receipt",
      `Route: Base USDC → Monad USDC + MON`,
      `Recipient: ${address}`,
      `Input: ${quote.amountIn} USDC`,
      `Estimated output: ${quote.amountOut} USDC`,
      `Total route cost: ${quote.fee}`,
      `Source gas: ${quote.sourceGas}`,
      `Mode: SIMULATED — no transaction sent`,
    ].join("\n");
    await navigator.clipboard.writeText(receipt);
    setMessage("Safe demo receipt copied.");
  }

  const demoComplete = demoStage === DEMO_STAGES.length - 1;

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#top" aria-label="NoETH Monad home"><span className="brand-mark">N</span><span>NoETH Monad</span></a>
        <div className="network-pill"><span /> Base → Monad</div>
        <div className="wallet-wrap">
          <button className="wallet-button" onClick={() => setWalletMenuOpen((open) => !open)} type="button">
            {walletName ? `${walletName} · ${shortAddress(address)}` : "Connect wallet"}
          </button>
          {walletMenuOpen && (
            <div className="wallet-menu">
              <span>SELECT WALLET</span>
              <button type="button" onClick={() => connectWallet("MetaMask")}><b className="wallet-logo fox">M</b><span><strong>MetaMask</strong><small>Browser extension</small></span></button>
              <button type="button" onClick={() => connectWallet("Bitget Wallet")}><b className="wallet-logo bitget">B</b><span><strong>Bitget Wallet</strong><small>Extension or in-app browser</small></span></button>
              <button className="mobile-wallet-link" type="button" onClick={openBitgetMobile}><b className="wallet-logo mobile">↗</b><span><strong>Open in Bitget mobile</strong><small>Launch this DApp in the wallet</small></span></button>
            </div>
          )}
        </div>
      </header>

      <section className="hero" id="top">
        <div className="eyebrow">NO SOURCE ETH · CROSS-CHAIN ONBOARDING</div>
        <h1>Bridge USDC.<br /><em>Arrive ready.</em></h1>
        <p className="hero-copy">Move USDC from Base to Monad without holding ETH on the source chain. A solver sponsors execution, deducts the fee in USDC, and tops up MON at destination.</p>
        <div className="trust-row"><span><b>01</b> One route</span><span><b>02</b> Zero source ETH</span><span><b>03</b> MON on arrival</span></div>
        <div className="judge-row"><button type="button" onClick={runJudgeDemo}>▶ Run 30-second Judge Demo</button><span>Live quote · automatic simulation · no wallet required</span></div>
      </section>

      <section className="workspace" aria-label="Route preview">
        <div className="route-card">
          <div className="card-heading"><div><span className="section-label">ROUTE BUILDER</span><h2>Preview a sponsored path</h2></div><span className="live-badge">LIVE QUOTE</span></div>

          {walletName && (
            <div className="wallet-state">
              <div><span className={`status-dot ${isBase ? "ready" : "attention"}`} /><b>{walletName}</b><small>{isBase ? "Connected on Base" : `Connected on chain ${chainId ? Number.parseInt(chainId, 16) : "—"}`}</small></div>
              {!isBase && <button type="button" onClick={switchToBase}>Switch to Base</button>}
            </div>
          )}

          <div className="asset-panel">
            <div className="asset-label"><span>YOU SEND</span><span>BASE</span></div>
            <div className="asset-row"><input aria-label="USDC amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /><div className="token"><span className="token-icon">$</span><b>USDC</b></div></div>
            <div className="balance">Source gas required: <strong>0 ETH</strong></div>
          </div>
          <div className="route-connector"><span>↓</span><div /></div>
          <div className="asset-panel destination">
            <div className="asset-label"><span>YOU RECEIVE</span><span>MONAD</span></div>
            <div className="asset-row"><div className="output-value">{quote?.amountOut ?? "—"}</div><div className="token"><span className="token-icon">$</span><b>USDC</b></div></div>
            <div className="balance">Plus <strong>{quote?.topup ?? "$0.10 in MON"}</strong> for your first Monad transaction</div>
          </div>

          <label className="address-field"><span>RECIPIENT</span><input value={address} onChange={(e) => setAddress(e.target.value.trim())} aria-invalid={!isAddress} /></label>
          {walletName && (
            <div className="preflight" aria-label="Wallet preflight checks">
              <div className={isBase ? "pass" : "warn"}><span>{isBase ? "✓" : "!"}</span><p><b>Source network</b><small>{isBase ? "Base is selected" : "Switch to Base before execution"}</small></p></div>
              <div className={hasEnoughUsdc === false ? "fail" : shownBalanceStatus === "ready" ? "pass" : "pending"}><span>{shownBalanceStatus === "loading" ? "…" : hasEnoughUsdc === false ? "!" : shownBalanceStatus === "ready" ? "✓" : "—"}</span><p><b>Base USDC balance</b><small>{shownBalanceStatus === "loading" ? "Reading safely…" : shownBalanceStatus === "ready" && shownBalanceUnits !== null ? `${formatUsdcBalance(shownBalanceUnits)} USDC${hasEnoughUsdc === false ? " · insufficient" : ""}` : isBase ? "Balance unavailable" : "Available after switching to Base"}</small></p></div>
              <div className={isAddress ? "pass" : "fail"}><span>{isAddress ? "✓" : "!"}</span><p><b>Recipient</b><small>{isAddress ? "Valid EVM address" : "Address is invalid"}</small></p></div>
            </div>
          )}
          <button className="primary-action" type="button" onClick={() => void previewRoute()} disabled={status === "loading" || !isAddress || !amountValid}>{status === "loading" ? "Finding sponsored route…" : "Preview live route"}<span>→</span></button>
          <p className="simulation-note">Quote-only. No signature is requested and no transaction is sent.</p>
          {message && <p className={`message ${status === "error" ? "error" : ""}`}>{message}</p>}
        </div>

        <aside className="explain-card">
          <span className="section-label">HOW IT WORKS</span><h2>The gas still exists.<br />You just don’t need ETH.</h2>
          <ol>
            <li><span>1</span><div><b>Sign a USDC permit</b><p>An off-chain authorization replaces the source-chain transaction.</p></div></li>
            <li><span>2</span><div><b>Solver executes the route</b><p>The relayer pays gas and takes a transparent fee in USDC.</p></div></li>
            <li><span>3</span><div><b>Land with MON</b><p>Receive USDC plus a small native-gas top-up on Monad.</p></div></li>
          </ol>
          <div className="boundary"><span className="shield">✓</span><p><b>Safety boundary</b><br />Wallet connection only selects an address. The prototype never requests a private key, signature, approval, or transaction.</p></div>
        </aside>
      </section>

      {quote && (
        <section className="quote-result" aria-live="polite">
          {judgeMode && <div className="judge-banner"><b>JUDGE DEMO</b><span>Showing the complete user journey with a live route quote and simulated execution.</span><button type="button" onClick={() => setJudgeMode(false)}>Exit</button></div>}
          <div className="result-title">
            <div><span>ROUTE FOUND</span><b>{quote.source === "relay" ? "Relay live quote" : "Offline demonstration estimate"}</b></div>
            <div className={`quote-clock ${secondsLeft === 0 ? "expired" : ""}`}>{secondsLeft > 0 ? `Refreshes in ${secondsLeft}s` : "Quote expired"}</div>
          </div>
          <div className="metrics">
            <div><span>INPUT</span><b>{quote.amountIn} USDC</b></div><div><span>EST. OUTPUT</span><b>{quote.amountOut} USDC</b></div><div><span>TOTAL ROUTE COST</span><b>{quote.fee}</b></div><div><span>ETA</span><b>{quote.eta}</b></div>
          </div>
          <div className="fee-detail"><span><b>Source gas</b>{quote.sourceGas}</span><span><b>Destination top-up</b>{quote.topupCost}</span><span><b>Quoted</b>{formatTime(quote.quotedAt)}</span></div>
          <div className="step-strip">
            {quote.steps.map((step, index) => <div className="step" key={`${step.title}-${index}`}><span>{String(index + 1).padStart(2, "0")}</span><div><b>{step.title}</b><p>{step.description}</p></div></div>)}
          </div>
          <div className="result-actions">
            <button className="secondary-action" type="button" onClick={() => void previewRoute()}>Refresh quote</button>
            <button className="primary-action compact" type="button" onClick={runSafeDemo} disabled={demoRunning}>{demoRunning ? "Simulating route…" : demoComplete ? "Run again" : "Run safe demo"}<span>→</span></button>
          </div>

          {demoStage >= 0 && (
            <div className="demo-console">
              <div className="demo-head"><div><span className="section-label">SAFE DEMO</span><h3>Intent execution timeline</h3></div><span className="simulation-chip">SIMULATED</span></div>
              <div className="timeline">
                {DEMO_STAGES.map((stage, index) => (
                  <div className={`timeline-item ${index < demoStage ? "complete" : index === demoStage ? "active" : ""}`} key={stage.title}>
                    <span className="timeline-marker">{index < demoStage || demoComplete ? "✓" : index + 1}</span><div><b>{stage.title}</b><p>{stage.description}</p></div>
                  </div>
                ))}
              </div>
              {demoComplete && (
                <div className="receipt">
                  <div className="receipt-head"><div><span>DEMO RECEIPT</span><b>Route fulfilled</b></div><button type="button" onClick={copyReceipt}>Copy receipt</button></div>
                  <div className="receipt-grid"><span><small>ROUTE</small><b>Base → Monad</b></span><span><small>RECIPIENT</small><b>{shortAddress(address)}</b></span><span><small>DELIVERY</small><b>{quote.amountOut} USDC + MON</b></span><span><small>SOURCE GAS</small><b>{quote.sourceGas}</b></span></div>
                  <p>This is a deterministic product demonstration. No wallet signature was requested and no assets moved.</p>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      <section className="case-study" aria-labelledby="why-monad-title">
        <div className="case-heading">
          <div>
            <span className="section-label">WHY THIS MATTERS</span>
            <h2 id="why-monad-title">One route instead of two gas-token detours.</h2>
          </div>
          <p>NoETH Monad removes the cold-start problem on both sides of a bridge: no ETH is required on Base, and the user arrives with MON for the first Monad action.</p>
        </div>
        <div className="journey-grid">
          <article className="journey old-journey">
            <span className="journey-tag">TYPICAL ONBOARDING</span>
            <ol>
              <li><b>1</b><span>Hold USDC but discover ETH is required</span></li>
              <li><b>2</b><span>Buy or withdraw ETH to Base</span></li>
              <li><b>3</b><span>Bridge USDC to Monad</span></li>
              <li><b>4</b><span>Acquire MON before using a DApp</span></li>
            </ol>
            <strong>Two native tokens before the first useful action</strong>
          </article>
          <article className="journey new-journey">
            <span className="journey-tag">NOETH MONAD</span>
            <ol>
              <li><b>1</b><span>Choose Base USDC and a Monad recipient</span></li>
              <li><b>2</b><span>Review a solver-sponsored quote</span></li>
              <li><b>3</b><span>Arrive with USDC + a MON gas top-up</span></li>
            </ol>
            <strong>Ready for the first Monad transaction</strong>
          </article>
        </div>
      </section>

      <section className="architecture" aria-labelledby="architecture-title">
        <div className="architecture-copy">
          <span className="section-label">VERIFIABLE ARCHITECTURE</span>
          <h2 id="architecture-title">The gas is sponsored, not hidden.</h2>
          <p>The prototype requests a live route from Relay and makes every boundary visible. A solver would pay source-chain gas; route costs are reflected in USDC; the destination includes native MON.</p>
          <div className="proof-list">
            <span><b>LIVE</b> Relay quote and expiry</span>
            <span><b>READ-ONLY</b> Wallet address and Base USDC balance</span>
            <span><b>SIMULATED</b> Intent timeline and receipt</span>
            <span><b>NOT IMPLEMENTED</b> Permit signing and broadcasting</span>
          </div>
        </div>
        <div className="architecture-flow" role="img" aria-label="NoETH Monad architecture flow from wallet through quote API and solver to Monad">
          <div className="flow-node"><small>USER</small><b>Wallet</b><span>Base USDC</span></div>
          <div className="flow-arrow"><span>address + balance</span>→</div>
          <div className="flow-node accent"><small>PRODUCT</small><b>NoETH Monad</b><span>Quote + safeguards</span></div>
          <div className="flow-arrow"><span>/quote/v2</span>→</div>
          <div className="flow-node"><small>ROUTE</small><b>Relay solver</b><span>Sponsored execution</span></div>
          <div className="flow-arrow"><span>delivery</span>→</div>
          <div className="flow-node destination-node"><small>DESTINATION</small><b>Monad</b><span>USDC + MON</span></div>
        </div>
      </section>

      <footer>
        <div className="provenance-copy">
          <span className="section-label">PROJECT PROVENANCE</span>
          <b>Original concept &amp; prototype by Dawnener</b>
          <p>Created for Mojo Event 14 · First public authorship record: 2026</p>
        </div>
        <div className="footer-meta">
          <span>© 2026 Dawnener. All rights reserved.</span>
          <a href="/provenance.json">View creation record ↗</a>
          <small>Relay, Base, Monad, and wallet names belong to their respective owners.</small>
        </div>
      </footer>
    </main>
  );
}
