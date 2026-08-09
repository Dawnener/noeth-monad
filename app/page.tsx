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
type Language = "en" | "zh";

const ZH_COPY: Record<string, string> = {
  "Connect wallet": "连接钱包",
  "SELECT WALLET": "选择钱包",
  "Browser extension": "浏览器扩展",
  "Extension or in-app browser": "扩展或钱包内浏览器",
  "Open in Bitget mobile": "在 Bitget 手机版中打开",
  "Launch this DApp in the wallet": "在钱包中启动此 DApp",
  "NO SOURCE ETH · CROSS-CHAIN ONBOARDING": "无需源链 ETH · 跨链入门",
  "Bridge USDC.": "跨链 USDC。",
  "Arrive ready.": "落地即可使用。",
  "Move USDC from Base to Monad without holding ETH on the source chain. A solver sponsors execution, deducts the fee in USDC, and tops up MON at destination.": "无需在源链持有 ETH，即可将 USDC 从 Base 转入 Monad。Solver 代付执行 Gas，以 USDC 扣除费用，并在目标链补充少量 MON。",
  "One route": "一条路径",
  "Zero source ETH": "无需源链 ETH",
  "MON on arrival": "到账即有 MON",
  "▶ Run 30-second Judge Demo": "▶ 运行 30 秒评委演示",
  "Live quote · automatic simulation · no wallet required": "实时报价 · 自动模拟 · 无需钱包",
  "ROUTE BUILDER": "路径构建器",
  "Preview a sponsored path": "预览代付路径",
  "Route preview": "路径预览",
  "LIVE QUOTE": "实时报价",
  "Connected on Base": "已连接 Base",
  "Switch to Base": "切换到 Base",
  "YOU SEND": "你发送",
  "Source gas required:": "源链所需 Gas：",
  "YOU RECEIVE": "你收到",
  "Plus": "另加",
  "for your first Monad transaction": "用于你的第一笔 Monad 交易",
  "RECIPIENT": "接收地址",
  "Source network": "源链网络",
  "Base is selected": "已选择 Base",
  "Switch to Base before execution": "执行前请切换到 Base",
  "Base USDC balance": "Base USDC 余额",
  "Reading safely…": "正在安全读取…",
  "Balance unavailable": "余额暂不可用",
  "Available after switching to Base": "切换至 Base 后可读取",
  "Recipient": "接收地址",
  "Valid EVM address": "有效的 EVM 地址",
  "Address is invalid": "地址无效",
  "Finding sponsored route…": "正在寻找代付路径…",
  "Preview live route": "预览实时路径",
  "Quote-only. No signature is requested and no transaction is sent.": "仅获取报价，不请求签名，也不会发送交易。",
  "HOW IT WORKS": "工作原理",
  "The gas still exists.": "Gas 仍然存在。",
  "You just don’t need ETH.": "只是你不需要持有 ETH。",
  "Sign a USDC permit": "签署 USDC 授权",
  "An off-chain authorization replaces the source-chain transaction.": "使用链下授权代替用户发起源链交易。",
  "Solver executes the route": "Solver 执行路径",
  "The relayer pays gas and takes a transparent fee in USDC.": "Relayer 支付 Gas，并以 USDC 收取透明费用。",
  "Land with MON": "到账即有 MON",
  "Receive USDC plus a small native-gas top-up on Monad.": "在 Monad 收到 USDC 及少量原生 Gas 补充。",
  "Safety boundary": "安全边界",
  "Wallet connection only selects an address. The prototype never requests a private key, signature, approval, or transaction.": "连接钱包只用于选择地址。本原型不会请求私钥、签名、授权或交易。",
  "JUDGE DEMO": "评委演示",
  "Showing the complete user journey with a live route quote and simulated execution.": "通过实时报价和模拟执行展示完整用户流程。",
  "Exit": "退出",
  "ROUTE FOUND": "已找到路径",
  "Relay live quote": "Relay 实时报价",
  "Offline demonstration estimate": "离线演示估算",
  "Quote expired": "报价已过期",
  "INPUT": "输入",
  "EST. OUTPUT": "预计输出",
  "TOTAL ROUTE COST": "路径总成本",
  "Source gas": "源链 Gas",
  "Destination top-up": "目标链补充",
  "Quoted": "报价时间",
  "Refresh quote": "刷新报价",
  "Simulating route…": "正在模拟路径…",
  "Run again": "再次运行",
  "Run safe demo": "运行安全演示",
  "SAFE DEMO": "安全演示",
  "Intent execution timeline": "意图执行时间线",
  "SIMULATED": "模拟执行",
  "DEMO RECEIPT": "演示回执",
  "Route fulfilled": "路径已完成",
  "Copy receipt": "复制回执",
  "ROUTE": "路径",
  "DELIVERY": "到账资产",
  "SOURCE GAS": "源链 GAS",
  "This is a deterministic product demonstration. No wallet signature was requested and no assets moved.": "这是确定性的产品演示，未请求钱包签名，也没有资产发生移动。",
  "WHY THIS MATTERS": "为什么重要",
  "One route instead of two gas-token detours.": "用一条路径取代两次 Gas 代币绕行。",
  "NoETH Monad removes the cold-start problem on both sides of a bridge: no ETH is required on Base, and the user arrives with MON for the first Monad action.": "NoETH Monad 解决跨链两端的冷启动问题：在 Base 无需 ETH，抵达 Monad 后即有 MON 可完成第一次操作。",
  "TYPICAL ONBOARDING": "传统入门路径",
  "Hold USDC but discover ETH is required": "持有 USDC，却发现还需要 ETH",
  "Buy or withdraw ETH to Base": "购买 ETH 或将 ETH 提至 Base",
  "Bridge USDC to Monad": "将 USDC 跨链到 Monad",
  "Acquire MON before using a DApp": "使用 DApp 前还要获得 MON",
  "Two native tokens before the first useful action": "首次有效操作前需要准备两种原生代币",
  "Choose Base USDC and a Monad recipient": "选择 Base USDC 与 Monad 接收地址",
  "Review a solver-sponsored quote": "确认 Solver 代付报价",
  "Arrive with USDC + a MON gas top-up": "收到 USDC 和少量 MON Gas 补充",
  "Ready for the first Monad transaction": "可立即完成第一笔 Monad 交易",
  "VERIFIABLE ARCHITECTURE": "可验证架构",
  "The gas is sponsored, not hidden.": "Gas 由 Solver 代付，而非消失。",
  "The prototype requests a live route from Relay and makes every boundary visible. A solver would pay source-chain gas; route costs are reflected in USDC; the destination includes native MON.": "原型通过 Relay 请求实时路径，并明确展示每个边界。Solver 支付源链 Gas，路径成本体现在 USDC 报价中，目标链同时提供原生 MON。",
  "Relay quote and expiry": "Relay 报价与有效期",
  "Wallet address and Base USDC balance": "钱包地址与 Base USDC 余额",
  "Intent timeline and receipt": "意图时间线与回执",
  "Permit signing and broadcasting": "Permit 签名与广播",
  "USER": "用户",
  "Wallet": "钱包",
  "address + balance": "地址 + 余额",
  "PRODUCT": "产品",
  "Quote + safeguards": "报价 + 安全检查",
  "ROUTE_PROVIDER": "路径服务",
  "Relay solver": "Relay Solver",
  "Sponsored execution": "代付执行",
  "delivery": "交付",
  "DESTINATION": "目标链",
  "PROJECT PROVENANCE": "项目创作证明",
  "Original concept & prototype by Dawnener": "原创构想与原型作者：Dawnener",
  "Created for Mojo Event 14 · First public authorship record: 2026": "为 Mojo Event 14 创作 · 首次公开署名记录：2026",
  "© 2026 Dawnener. All rights reserved.": "© 2026 Dawnener。保留所有权利。",
  "View creation record ↗": "查看创作记录 ↗",
  "Relay, Base, Monad, and wallet names belong to their respective owners.": "Relay、Base、Monad 及钱包名称归各自所有者所有。",
  "Quote confirmed": "报价已确认",
  "The latest Base → Monad route is locked for this simulation.": "本次模拟已锁定最新的 Base → Monad 路径。",
  "Permit prepared": "授权已准备",
  "An exact-amount USDC authorization is prepared without spending ETH.": "已准备精确金额的 USDC 授权，无需消耗 ETH。",
  "Solver accepted": "Solver 已接单",
  "A solver sponsors the source-chain execution and submits the route.": "Solver 代付源链执行费用并提交路径。",
  "Destination fulfilled": "目标链已完成",
  "USDC and a small MON gas top-up are delivered on Monad.": "USDC 与少量 MON Gas 补充已送达 Monad。",
  "Bitget Wallet was not detected. Install it from the official Bitget Wallet website, then reload this page.": "未检测到 Bitget Wallet。请从 Bitget Wallet 官网安装，然后刷新本页面。",
  "MetaMask was not detected. Install the browser extension, then reload this page.": "未检测到 MetaMask。请安装浏览器扩展，然后刷新本页面。",
  "Wallet switched to Base. No transaction was sent.": "钱包已切换至 Base，未发送任何交易。",
  "Network switch was cancelled. You can still use the quote-only demo.": "网络切换已取消，你仍可使用仅报价演示。",
  "Quote unavailable": "暂时无法获取报价",
  "Could not load a route.": "无法加载路径。",
  "Judge Demo uses a demonstration recipient and never requests a wallet signature.": "评委演示使用示例接收地址，绝不会请求钱包签名。",
  "Safe demo receipt copied.": "安全演示回执已复制。",
  "Refreshes in": "刷新倒计时",
  "Connected on chain": "已连接网络",
  "insufficient": "余额不足",
  "Sign authorization": "签署授权",
  "Review and sign the USDC authorization without using ETH.": "确认并签署 USDC 授权，无需使用 ETH。",
  "Solver execution": "Solver 执行",
  "A solver pays source gas and fulfills the cross-chain route.": "Solver 支付源链 Gas 并完成跨链路径。",
  "Destination delivery": "目标链交付",
  "Receive USDC and native MON on Monad.": "在 Monad 收到 USDC 与原生 MON。",
  "SPONSORED INTENT": "代付意图",
  "SOURCE": "源链",
  "DESTINATION READY": "目标链就绪",
  "SOURCE ETH HELD": "持有的源链 ETH",
  "ARRIVAL TOP-UP": "抵达补充",
};
const DEMO_STAGES = [
  { title: "Quote confirmed", description: "The latest Base → Monad route is locked for this simulation." },
  { title: "Permit prepared", description: "An exact-amount USDC authorization is prepared without spending ETH." },
  { title: "Solver accepted", description: "A solver sponsors the source-chain execution and submits the route." },
  { title: "Destination fulfilled", description: "USDC and a small MON gas top-up are delivered on Monad." },
];

function shortAddress(address: string) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

function formatTime(timestamp: number, language: Language) {
  return new Intl.DateTimeFormat(language === "zh" ? "zh-CN" : "en", { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(timestamp);
}

function formatUsdcBalance(units: bigint) {
  const whole = units / 1_000_000n;
  const decimals = (units % 1_000_000n).toString().padStart(6, "0").slice(0, 2);
  return `${whole.toLocaleString()}.${decimals}`;
}

export default function Home() {
  const [language, setLanguage] = useState<Language>("en");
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
  const tr = (text: string) => (language === "zh" ? (ZH_COPY[text] ?? text) : text);

  useEffect(() => {
    const savedLanguage = window.localStorage.getItem("noeth-language");
    if (savedLanguage !== "zh" && savedLanguage !== "en") return;
    const timer = window.setTimeout(() => setLanguage(savedLanguage), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
    window.localStorage.setItem("noeth-language", language);
  }, [language]);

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
      setMessage(tr(name === "Bitget Wallet"
        ? "Bitget Wallet was not detected. Install it from the official Bitget Wallet website, then reload this page."
        : "MetaMask was not detected. Install the browser extension, then reload this page."));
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
        setMessage(language === "zh" ? `${name} 已连接。钱包仅用于在安全演示中选择接收地址。` : `${name} connected. The wallet is used only to select a recipient in this safe demo.`);
      }
    } catch {
      setMessage(language === "zh" ? `${name} 连接已取消。` : `${name} connection was cancelled.`);
    } finally {
      setWalletMenuOpen(false);
    }
  }

  async function switchToBase() {
    if (!provider) return;
    try {
      await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: BASE_CHAIN_ID }] });
      setChainId(BASE_CHAIN_ID);
      setMessage(tr("Wallet switched to Base. No transaction was sent."));
    } catch {
      setMessage(tr("Network switch was cancelled. You can still use the quote-only demo."));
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
      if (!response.ok) throw new Error(data.error || tr("Quote unavailable"));
      setQuote(data);
      setStatus("success");
      if (options?.autoDemo) {
        beginTimeline();
        window.setTimeout(() => document.querySelector(".quote-result")?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
      }
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : tr("Could not load a route."));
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
    setMessage(tr("Judge Demo uses a demonstration recipient and never requests a wallet signature."));
    void previewRoute({ address: DEMO_ADDRESS, amount: "25", autoDemo: true });
  }

  async function copyReceipt() {
    if (!quote) return;
    const receipt = language === "zh"
      ? [
          "NoETH Monad — 安全演示回执",
          "路径：Base USDC → Monad USDC + MON",
          `接收地址：${address}`,
          `输入：${quote.amountIn} USDC`,
          `预计输出：${quote.amountOut} USDC`,
          `路径总成本：${quote.fee}`,
          `源链 Gas：${quote.sourceGas}`,
          "模式：模拟执行 — 未发送交易",
        ].join("\n")
      : [
          "NoETH Monad — Safe Demo Receipt",
          "Route: Base USDC → Monad USDC + MON",
          `Recipient: ${address}`,
          `Input: ${quote.amountIn} USDC`,
          `Estimated output: ${quote.amountOut} USDC`,
          `Total route cost: ${quote.fee}`,
          `Source gas: ${quote.sourceGas}`,
          "Mode: SIMULATED — no transaction sent",
        ].join("\n");
    await navigator.clipboard.writeText(receipt);
    setMessage(tr("Safe demo receipt copied."));
  }

  const demoComplete = demoStage === DEMO_STAGES.length - 1;

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#top" aria-label="NoETH Monad home"><span className="brand-mark">N</span><span>NoETH Monad</span></a>
        <div className="network-pill"><span /> Base → Monad</div>
        <div className="top-actions">
          <button
            className="language-toggle"
            type="button"
            onClick={() => setLanguage((current) => current === "en" ? "zh" : "en")}
            aria-label={language === "en" ? "切换为中文" : "Switch to English"}
          >
            {language === "en" ? "中文" : "EN"}
          </button>
          <div className="wallet-wrap">
            <button className="wallet-button" onClick={() => setWalletMenuOpen((open) => !open)} type="button">
              {walletName ? `${walletName} · ${shortAddress(address)}` : tr("Connect wallet")}
            </button>
            {walletMenuOpen && (
              <div className="wallet-menu">
                <span>{tr("SELECT WALLET")}</span>
                <button type="button" onClick={() => connectWallet("MetaMask")}><b className="wallet-logo fox">M</b><span><strong>MetaMask</strong><small>{tr("Browser extension")}</small></span></button>
                <button type="button" onClick={() => connectWallet("Bitget Wallet")}><b className="wallet-logo bitget">B</b><span><strong>Bitget Wallet</strong><small>{tr("Extension or in-app browser")}</small></span></button>
                <button className="mobile-wallet-link" type="button" onClick={openBitgetMobile}><b className="wallet-logo mobile">↗</b><span><strong>{tr("Open in Bitget mobile")}</strong><small>{tr("Launch this DApp in the wallet")}</small></span></button>
              </div>
            )}
          </div>
        </div>
      </header>

      <section className="hero" id="top">
        <div className="hero-layout">
          <div className="hero-content">
            <div className="eyebrow">{tr("NO SOURCE ETH · CROSS-CHAIN ONBOARDING")}</div>
            <h1>{tr("Bridge USDC.")}<br /><em>{tr("Arrive ready.")}</em></h1>
            <p className="hero-copy">{tr("Move USDC from Base to Monad without holding ETH on the source chain. A solver sponsors execution, deducts the fee in USDC, and tops up MON at destination.")}</p>
            <div className="trust-row"><span><b>01</b> {tr("One route")}</span><span><b>02</b> {tr("Zero source ETH")}</span><span><b>03</b> {tr("MON on arrival")}</span></div>
            <div className="judge-row"><button type="button" onClick={runJudgeDemo}>{tr("▶ Run 30-second Judge Demo")}</button><span>{tr("Live quote · automatic simulation · no wallet required")}</span></div>
          </div>
          <div className="hero-visual" aria-hidden="true">
            <div className="visual-orbit orbit-one" />
            <div className="visual-orbit orbit-two" />
            <div className="route-core"><small>{tr("SPONSORED INTENT")}</small><b>NoETH</b><span>Base → Monad</span></div>
            <div className="chain-node base-node"><small>{tr("SOURCE")}</small><b>BASE</b><span>USDC</span></div>
            <div className="chain-node monad-node"><small>{tr("DESTINATION READY")}</small><b>MONAD</b><span>USDC + MON</span></div>
            <div className="route-signal signal-one" />
            <div className="route-signal signal-two" />
            <div className="visual-stat gas-stat"><span>0 ETH</span><small>{tr("SOURCE ETH HELD")}</small></div>
            <div className="visual-stat mon-stat"><span>+ MON</span><small>{tr("ARRIVAL TOP-UP")}</small></div>
          </div>
        </div>
      </section>

      <section className="workspace" aria-label={tr("Route preview")}>
        <div className="route-card">
          <div className="card-heading"><div><span className="section-label">{tr("ROUTE BUILDER")}</span><h2>{tr("Preview a sponsored path")}</h2></div><span className="live-badge">{tr("LIVE QUOTE")}</span></div>

          {walletName && (
            <div className="wallet-state">
              <div><span className={`status-dot ${isBase ? "ready" : "attention"}`} /><b>{walletName}</b><small>{isBase ? tr("Connected on Base") : `${tr("Connected on chain")} ${chainId ? Number.parseInt(chainId, 16) : "—"}`}</small></div>
              {!isBase && <button type="button" onClick={switchToBase}>{tr("Switch to Base")}</button>}
            </div>
          )}

          <div className="asset-panel">
            <div className="asset-label"><span>{tr("YOU SEND")}</span><span>BASE</span></div>
            <div className="asset-row"><input aria-label={language === "zh" ? "USDC 数量" : "USDC amount"} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /><div className="token"><span className="token-icon">$</span><b>USDC</b></div></div>
            <div className="balance">{tr("Source gas required:")} <strong>0 ETH</strong></div>
          </div>
          <div className="route-connector"><span>↓</span><div /></div>
          <div className="asset-panel destination">
            <div className="asset-label"><span>{tr("YOU RECEIVE")}</span><span>MONAD</span></div>
            <div className="asset-row"><div className="output-value">{quote?.amountOut ?? "—"}</div><div className="token"><span className="token-icon">$</span><b>USDC</b></div></div>
            <div className="balance">{tr("Plus")} <strong>{quote?.topup ?? "$0.10 in MON"}</strong> {tr("for your first Monad transaction")}</div>
          </div>

          <label className="address-field"><span>{tr("RECIPIENT")}</span><input value={address} onChange={(e) => setAddress(e.target.value.trim())} aria-invalid={!isAddress} /></label>
          {walletName && (
            <div className="preflight" aria-label={language === "zh" ? "钱包预检" : "Wallet preflight checks"}>
              <div className={isBase ? "pass" : "warn"}><span>{isBase ? "✓" : "!"}</span><p><b>{tr("Source network")}</b><small>{isBase ? tr("Base is selected") : tr("Switch to Base before execution")}</small></p></div>
              <div className={hasEnoughUsdc === false ? "fail" : shownBalanceStatus === "ready" ? "pass" : "pending"}><span>{shownBalanceStatus === "loading" ? "…" : hasEnoughUsdc === false ? "!" : shownBalanceStatus === "ready" ? "✓" : "—"}</span><p><b>{tr("Base USDC balance")}</b><small>{shownBalanceStatus === "loading" ? tr("Reading safely…") : shownBalanceStatus === "ready" && shownBalanceUnits !== null ? `${formatUsdcBalance(shownBalanceUnits)} USDC${hasEnoughUsdc === false ? ` · ${tr("insufficient")}` : ""}` : isBase ? tr("Balance unavailable") : tr("Available after switching to Base")}</small></p></div>
              <div className={isAddress ? "pass" : "fail"}><span>{isAddress ? "✓" : "!"}</span><p><b>{tr("Recipient")}</b><small>{isAddress ? tr("Valid EVM address") : tr("Address is invalid")}</small></p></div>
            </div>
          )}
          <button className="primary-action" type="button" onClick={() => void previewRoute()} disabled={status === "loading" || !isAddress || !amountValid}>{status === "loading" ? tr("Finding sponsored route…") : tr("Preview live route")}<span>→</span></button>
          <p className="simulation-note">{tr("Quote-only. No signature is requested and no transaction is sent.")}</p>
          {message && <p className={`message ${status === "error" ? "error" : ""}`}>{message}</p>}
        </div>

        <aside className="explain-card">
          <span className="section-label">{tr("HOW IT WORKS")}</span><h2>{tr("The gas still exists.")}<br />{tr("You just don’t need ETH.")}</h2>
          <ol>
            <li><span>1</span><div><b>{tr("Sign a USDC permit")}</b><p>{tr("An off-chain authorization replaces the source-chain transaction.")}</p></div></li>
            <li><span>2</span><div><b>{tr("Solver executes the route")}</b><p>{tr("The relayer pays gas and takes a transparent fee in USDC.")}</p></div></li>
            <li><span>3</span><div><b>{tr("Land with MON")}</b><p>{tr("Receive USDC plus a small native-gas top-up on Monad.")}</p></div></li>
          </ol>
          <div className="boundary"><span className="shield">✓</span><p><b>{tr("Safety boundary")}</b><br />{tr("Wallet connection only selects an address. The prototype never requests a private key, signature, approval, or transaction.")}</p></div>
        </aside>
      </section>

      {quote && (
        <section className="quote-result" aria-live="polite">
          {judgeMode && <div className="judge-banner"><b>{tr("JUDGE DEMO")}</b><span>{tr("Showing the complete user journey with a live route quote and simulated execution.")}</span><button type="button" onClick={() => setJudgeMode(false)}>{tr("Exit")}</button></div>}
          <div className="result-title">
            <div><span>{tr("ROUTE FOUND")}</span><b>{quote.source === "relay" ? tr("Relay live quote") : tr("Offline demonstration estimate")}</b></div>
            <div className={`quote-clock ${secondsLeft === 0 ? "expired" : ""}`}>{secondsLeft > 0 ? `${tr("Refreshes in")} ${secondsLeft}s` : tr("Quote expired")}</div>
          </div>
          <div className="metrics">
            <div><span>{tr("INPUT")}</span><b>{quote.amountIn} USDC</b></div><div><span>{tr("EST. OUTPUT")}</span><b>{quote.amountOut} USDC</b></div><div><span>{tr("TOTAL ROUTE COST")}</span><b>{quote.fee}</b></div><div><span>ETA</span><b>{quote.eta}</b></div>
          </div>
          <div className="fee-detail"><span><b>{tr("Source gas")}</b>{quote.sourceGas}</span><span><b>{tr("Destination top-up")}</b>{quote.topupCost}</span><span><b>{tr("Quoted")}</b>{formatTime(quote.quotedAt, language)}</span></div>
          <div className="step-strip">
            {quote.steps.map((step, index) => <div className="step" key={`${step.title}-${index}`}><span>{String(index + 1).padStart(2, "0")}</span><div><b>{tr(step.title)}</b><p>{tr(step.description)}</p></div></div>)}
          </div>
          <div className="result-actions">
            <button className="secondary-action" type="button" onClick={() => void previewRoute()}>{tr("Refresh quote")}</button>
            <button className="primary-action compact" type="button" onClick={runSafeDemo} disabled={demoRunning}>{demoRunning ? tr("Simulating route…") : demoComplete ? tr("Run again") : tr("Run safe demo")}<span>→</span></button>
          </div>

          {demoStage >= 0 && (
            <div className="demo-console">
              <div className="demo-head"><div><span className="section-label">{tr("SAFE DEMO")}</span><h3>{tr("Intent execution timeline")}</h3></div><span className="simulation-chip">{tr("SIMULATED")}</span></div>
              <div className="timeline">
                {DEMO_STAGES.map((stage, index) => (
                  <div className={`timeline-item ${index < demoStage ? "complete" : index === demoStage ? "active" : ""}`} key={stage.title}>
                    <span className="timeline-marker">{index < demoStage || demoComplete ? "✓" : index + 1}</span><div><b>{tr(stage.title)}</b><p>{tr(stage.description)}</p></div>
                  </div>
                ))}
              </div>
              {demoComplete && (
                <div className="receipt">
                  <div className="receipt-head"><div><span>{tr("DEMO RECEIPT")}</span><b>{tr("Route fulfilled")}</b></div><button type="button" onClick={copyReceipt}>{tr("Copy receipt")}</button></div>
                  <div className="receipt-grid"><span><small>{tr("ROUTE")}</small><b>Base → Monad</b></span><span><small>{tr("RECIPIENT")}</small><b>{shortAddress(address)}</b></span><span><small>{tr("DELIVERY")}</small><b>{quote.amountOut} USDC + MON</b></span><span><small>{tr("SOURCE GAS")}</small><b>{quote.sourceGas}</b></span></div>
                  <p>{tr("This is a deterministic product demonstration. No wallet signature was requested and no assets moved.")}</p>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      <section className="case-study" aria-labelledby="why-monad-title">
        <div className="case-heading">
          <div>
            <span className="section-label">{tr("WHY THIS MATTERS")}</span>
            <h2 id="why-monad-title">{tr("One route instead of two gas-token detours.")}</h2>
          </div>
          <p>{tr("NoETH Monad removes the cold-start problem on both sides of a bridge: no ETH is required on Base, and the user arrives with MON for the first Monad action.")}</p>
        </div>
        <div className="journey-grid">
          <article className="journey old-journey">
            <span className="journey-tag">{tr("TYPICAL ONBOARDING")}</span>
            <ol>
              <li><b>1</b><span>{tr("Hold USDC but discover ETH is required")}</span></li>
              <li><b>2</b><span>{tr("Buy or withdraw ETH to Base")}</span></li>
              <li><b>3</b><span>{tr("Bridge USDC to Monad")}</span></li>
              <li><b>4</b><span>{tr("Acquire MON before using a DApp")}</span></li>
            </ol>
            <strong>{tr("Two native tokens before the first useful action")}</strong>
          </article>
          <article className="journey new-journey">
            <span className="journey-tag">NOETH MONAD</span>
            <ol>
              <li><b>1</b><span>{tr("Choose Base USDC and a Monad recipient")}</span></li>
              <li><b>2</b><span>{tr("Review a solver-sponsored quote")}</span></li>
              <li><b>3</b><span>{tr("Arrive with USDC + a MON gas top-up")}</span></li>
            </ol>
            <strong>{tr("Ready for the first Monad transaction")}</strong>
          </article>
        </div>
      </section>

      <section className="architecture" aria-labelledby="architecture-title">
        <div className="architecture-copy">
          <span className="section-label">{tr("VERIFIABLE ARCHITECTURE")}</span>
          <h2 id="architecture-title">{tr("The gas is sponsored, not hidden.")}</h2>
          <p>{tr("The prototype requests a live route from Relay and makes every boundary visible. A solver would pay source-chain gas; route costs are reflected in USDC; the destination includes native MON.")}</p>
          <div className="proof-list">
            <span><b>LIVE</b> {tr("Relay quote and expiry")}</span>
            <span><b>READ-ONLY</b> {tr("Wallet address and Base USDC balance")}</span>
            <span><b>SIMULATED</b> {tr("Intent timeline and receipt")}</span>
            <span><b>NOT IMPLEMENTED</b> {tr("Permit signing and broadcasting")}</span>
          </div>
        </div>
        <div className="architecture-flow" role="img" aria-label="NoETH Monad architecture flow from wallet through quote API and solver to Monad">
          <div className="flow-node"><small>{tr("USER")}</small><b>{tr("Wallet")}</b><span>Base USDC</span></div>
          <div className="flow-arrow"><span>{tr("address + balance")}</span>→</div>
          <div className="flow-node accent"><small>{tr("PRODUCT")}</small><b>NoETH Monad</b><span>{tr("Quote + safeguards")}</span></div>
          <div className="flow-arrow"><span>/quote/v2</span>→</div>
          <div className="flow-node"><small>{tr("ROUTE")}</small><b>{tr("Relay solver")}</b><span>{tr("Sponsored execution")}</span></div>
          <div className="flow-arrow"><span>{tr("delivery")}</span>→</div>
          <div className="flow-node destination-node"><small>{tr("DESTINATION")}</small><b>Monad</b><span>USDC + MON</span></div>
        </div>
      </section>

      <footer>
        <div className="provenance-copy">
          <span className="section-label">{tr("PROJECT PROVENANCE")}</span>
          <b>{tr("Original concept & prototype by Dawnener")}</b>
          <p>{tr("Created for Mojo Event 14 · First public authorship record: 2026")}</p>
        </div>
        <div className="footer-meta">
          <span>{tr("© 2026 Dawnener. All rights reserved.")}</span>
          <a href="/provenance.json">{tr("View creation record ↗")}</a>
          <small>{tr("Relay, Base, Monad, and wallet names belong to their respective owners.")}</small>
        </div>
      </footer>
    </main>
  );
}
