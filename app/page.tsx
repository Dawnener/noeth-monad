"use client";

import { useMemo, useState } from "react";

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
    };
  }
}

type QuoteResult = {
  amountIn: string;
  amountOut: string;
  fee: string;
  eta: string;
  topup: string;
  steps: Array<{ title: string; description: string }>;
  source: "relay" | "fallback";
};

const DEMO_ADDRESS = "0x000000000000000000000000000000000000dEaD";

function shortAddress(address: string) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export default function Home() {
  const [address, setAddress] = useState(DEMO_ADDRESS);
  const [amount, setAmount] = useState("25");
  const [quote, setQuote] = useState<QuoteResult | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  const isAddress = useMemo(() => /^0x[a-fA-F0-9]{40}$/.test(address), [address]);
  const amountValid = Number(amount) > 0 && Number(amount) <= 10000;

  async function connectWallet() {
    if (!window.ethereum) {
      setMessage("No browser wallet detected. You can still preview the route with the demo address.");
      return;
    }

    try {
      const accounts = (await window.ethereum.request({ method: "eth_requestAccounts" })) as string[];
      if (accounts?.[0]) {
        setAddress(accounts[0]);
        setMessage("Wallet connected for quote preview only.");
      }
    } catch {
      setMessage("Wallet connection was cancelled.");
    }
  }

  async function previewRoute() {
    if (!isAddress || !amountValid) return;
    setStatus("loading");
    setMessage("");
    setQuote(null);

    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address, amount }),
      });
      const data = (await response.json()) as QuoteResult & { error?: string };
      if (!response.ok) throw new Error(data.error || "Quote unavailable");
      setQuote(data);
      setStatus("success");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Could not load a route.");
    }
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#top" aria-label="NoGas Monad home">
          <span className="brand-mark">N</span>
          <span>NoGas Monad</span>
        </a>
        <div className="network-pill"><span /> Base → Monad</div>
        <button className="wallet-button" onClick={connectWallet} type="button">
          {address === DEMO_ADDRESS ? "Connect wallet" : shortAddress(address)}
        </button>
      </header>

      <section className="hero" id="top">
        <div className="eyebrow">GASLESS CROSS-CHAIN ONBOARDING</div>
        <h1>Bridge USDC.<br /><em>Arrive ready.</em></h1>
        <p className="hero-copy">
          Move USDC from Base to Monad without holding ETH on the source chain.
          A solver sponsors execution, deducts the fee in USDC, and tops up MON at destination.
        </p>
        <div className="trust-row">
          <span><b>01</b> One signature</span>
          <span><b>02</b> Zero source gas</span>
          <span><b>03</b> MON on arrival</span>
        </div>
      </section>

      <section className="workspace" aria-label="Route preview">
        <div className="route-card">
          <div className="card-heading">
            <div>
              <span className="section-label">ROUTE BUILDER</span>
              <h2>Preview a gasless path</h2>
            </div>
            <span className="live-badge">LIVE QUOTE</span>
          </div>

          <div className="asset-panel">
            <div className="asset-label"><span>YOU SEND</span><span>BASE</span></div>
            <div className="asset-row">
              <input aria-label="USDC amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
              <div className="token"><span className="token-icon">$</span><b>USDC</b></div>
            </div>
            <div className="balance">Source gas required: <strong>0 ETH</strong></div>
          </div>

          <div className="route-connector"><span>↓</span><div /></div>

          <div className="asset-panel destination">
            <div className="asset-label"><span>YOU RECEIVE</span><span>MONAD</span></div>
            <div className="asset-row">
              <div className="output-value">{quote?.amountOut ?? "—"}</div>
              <div className="token"><span className="token-icon">$</span><b>USDC</b></div>
            </div>
            <div className="balance">Plus <strong>{quote?.topup ?? "$0.10 in MON"}</strong> for your first Monad transaction</div>
          </div>

          <label className="address-field">
            <span>RECIPIENT</span>
            <input value={address} onChange={(e) => setAddress(e.target.value.trim())} aria-invalid={!isAddress} />
          </label>

          <button className="primary-action" type="button" onClick={previewRoute} disabled={status === "loading" || !isAddress || !amountValid}>
            {status === "loading" ? "Finding sponsored route…" : "Preview live route"}
            <span>→</span>
          </button>
          <p className="simulation-note">Quote-only demo. No signature is requested and no transaction is sent.</p>
          {message && <p className={`message ${status === "error" ? "error" : ""}`}>{message}</p>}
        </div>

        <aside className="explain-card">
          <span className="section-label">HOW IT WORKS</span>
          <h2>The gas still exists.<br />You just don’t need ETH.</h2>
          <ol>
            <li><span>1</span><div><b>Sign a USDC permit</b><p>An off-chain authorization replaces the source-chain transaction.</p></div></li>
            <li><span>2</span><div><b>Solver executes the route</b><p>The relayer pays gas and takes a transparent fee in USDC.</p></div></li>
            <li><span>3</span><div><b>Land with MON</b><p>Receive USDC plus a small native-gas top-up on Monad.</p></div></li>
          </ol>
          <div className="boundary">
            <span className="shield">✓</span>
            <p><b>Safety boundary</b><br />No private key, no hidden approval, no transaction in this prototype.</p>
          </div>
        </aside>
      </section>

      {quote && (
        <section className="quote-result" aria-live="polite">
          <div className="result-title"><span>ROUTE FOUND</span><b>{quote.source === "relay" ? "Relay live quote" : "Demonstration estimate"}</b></div>
          <div className="metrics">
            <div><span>INPUT</span><b>{quote.amountIn} USDC</b></div>
            <div><span>EST. OUTPUT</span><b>{quote.amountOut} USDC</b></div>
            <div><span>FEES</span><b>{quote.fee}</b></div>
            <div><span>ETA</span><b>{quote.eta}</b></div>
          </div>
          <div className="step-strip">
            {quote.steps.map((step, index) => (
              <div className="step" key={`${step.title}-${index}`}>
                <span>{String(index + 1).padStart(2, "0")}</span><div><b>{step.title}</b><p>{step.description}</p></div>
              </div>
            ))}
          </div>
        </section>
      )}

      <footer>
        <span>NoGas Monad · Monad Playground 2026</span>
        <span>Powered by Relay route infrastructure</span>
      </footer>
    </main>
  );
}
