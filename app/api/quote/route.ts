import { NextResponse } from "next/server";

const BASE_USDC = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const MONAD_USDC = "0x754704Bc059F8C67012fEd69BC8A327a5aafb603";
const QUOTE_TTL_MS = 60_000;
type JsonRecord = Record<string, unknown>;

function record(value: unknown): JsonRecord {
  return typeof value === "object" && value !== null ? (value as JsonRecord) : {};
}

function text(value: unknown) {
  return typeof value === "string" && value.trim() ? value : undefined;
}

function formattedAmount(value: unknown, fallback: string) {
  if (typeof value === "string" && value.trim()) return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return fallback;
}

function commonFields(amount: number) {
  const quotedAt = Date.now();
  return {
    amountIn: amount.toFixed(2),
    topup: "$0.10 in MON",
    topupCost: "$0.10 (included)",
    sourceGas: "0 ETH",
    quotedAt,
    expiresAt: quotedAt + QUOTE_TTL_MS,
  };
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { address?: string; amount?: string } | null;
  const address = body?.address?.trim() ?? "";
  const amount = Number(body?.amount);

  if (!/^0x[a-fA-F0-9]{40}$/.test(address)) return NextResponse.json({ error: "Enter a valid EVM recipient address." }, { status: 400 });
  if (!Number.isFinite(amount) || amount <= 0 || amount > 10000) return NextResponse.json({ error: "Enter an amount between 0 and 10,000 USDC." }, { status: 400 });

  const payload = {
    user: address,
    recipient: address,
    originChainId: 8453,
    destinationChainId: 143,
    originCurrency: BASE_USDC,
    destinationCurrency: MONAD_USDC,
    amount: Math.round(amount * 1_000_000).toString(),
    tradeType: "EXACT_INPUT",
    usePermit: true,
    topupGas: true,
    topupGasAmount: "100000",
  };

  try {
    const relayResponse = await fetch("https://api.relay.link/quote/v2", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), cache: "no-store" });
    const raw = (await relayResponse.json()) as JsonRecord;
    if (!relayResponse.ok) throw new Error(text(raw.message) ?? "Relay quote unavailable");

    const details = record(raw.details);
    const currencyOut = record(details.currencyOut);
    const relayerFee = record(record(raw.fees).relayer);
    const totalFee = record(details.totalFee);
    const output = formattedAmount(currencyOut.amountFormatted ?? currencyOut.amountUsd ?? details.amountOutFormatted, (amount * 0.996).toFixed(2));
    const fee = formattedAmount(relayerFee.amountFormatted ?? relayerFee.amountUsd ?? totalFee.amountFormatted, `≈ ${(amount * 0.004).toFixed(2)} USDC`);
    const etaSeconds = Number(details.timeEstimate ?? raw.timeEstimate ?? 30);
    const rawSteps = Array.isArray(raw.steps) ? raw.steps : [];
    const steps = rawSteps.slice(0, 3).map((value, index) => {
      const step = record(value);
      const items = Array.isArray(step.items) ? step.items : [];
      const firstItem = record(items[0]);
      return {
        title: text(step.action) ?? text(step.description) ?? ["Permit signature", "Solver execution", "Monad delivery"][index] ?? "Route step",
        description: text(step.description) ?? text(firstItem.status) ?? "Prepared by the live route provider.",
      };
    });

    return NextResponse.json({
      ...commonFields(amount),
      amountOut: output,
      fee,
      eta: `${Number.isFinite(etaSeconds) ? etaSeconds : 30}s`,
      source: "relay",
      steps: steps.length ? steps : [
        { title: "Permit signature", description: "Authorize the exact USDC amount off-chain." },
        { title: "Solver execution", description: "A relayer submits the source and destination transactions." },
        { title: "Monad delivery", description: "USDC and a MON top-up arrive at the recipient." },
      ],
    });
  } catch {
    return NextResponse.json({
      ...commonFields(amount),
      amountOut: (amount * 0.996).toFixed(2),
      fee: `≈ ${(amount * 0.004).toFixed(2)} USDC`,
      eta: "≈ 30s",
      source: "fallback",
      steps: [
        { title: "Permit signature", description: "Authorize the exact USDC amount off-chain." },
        { title: "Solver execution", description: "A relayer pays source-chain gas and executes the route." },
        { title: "Monad delivery", description: "Receive USDC plus native MON for the next action." },
      ],
    });
  }
}
