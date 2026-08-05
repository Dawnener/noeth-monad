import { NextResponse } from "next/server";

const BASE_USDC = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const MONAD_USDC = "0x754704Bc059F8C67012fEd69BC8A327a5aafb603";

function formattedAmount(value: unknown, fallback: string) {
  if (typeof value === "string" && value.trim()) return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return fallback;
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { address?: string; amount?: string } | null;
  const address = body?.address?.trim() ?? "";
  const amount = Number(body?.amount);

  if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
    return NextResponse.json({ error: "Enter a valid EVM recipient address." }, { status: 400 });
  }
  if (!Number.isFinite(amount) || amount <= 0 || amount > 10000) {
    return NextResponse.json({ error: "Enter an amount between 0 and 10,000 USDC." }, { status: 400 });
  }

  const inputUnits = Math.round(amount * 1_000_000).toString();
  const payload = {
    user: address,
    recipient: address,
    originChainId: 8453,
    destinationChainId: 143,
    originCurrency: BASE_USDC,
    destinationCurrency: MONAD_USDC,
    amount: inputUnits,
    tradeType: "EXACT_INPUT",
    usePermit: true,
    topupGas: true,
    // Relay expresses this value in micro-USD. 100000 = $0.10 of destination gas.
    topupGasAmount: "100000",
  };

  try {
    const relayResponse = await fetch("https://api.relay.link/quote/v2", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
    const raw = (await relayResponse.json()) as Record<string, any>;
    if (!relayResponse.ok) throw new Error(typeof raw?.message === "string" ? raw.message : "Relay quote unavailable");

    const output = formattedAmount(
      raw?.details?.currencyOut?.amountFormatted ?? raw?.details?.currencyOut?.amountUsd ?? raw?.details?.amountOutFormatted,
      (amount * 0.996).toFixed(2),
    );
    const fee = formattedAmount(
      raw?.fees?.relayer?.amountFormatted ?? raw?.fees?.relayer?.amountUsd ?? raw?.details?.totalFee?.amountFormatted,
      `≈ ${(amount * 0.004).toFixed(2)} USDC`,
    );
    const etaSeconds = Number(raw?.details?.timeEstimate ?? raw?.timeEstimate ?? 30);
    const rawSteps = Array.isArray(raw?.steps) ? raw.steps : [];
    const steps = rawSteps.slice(0, 3).map((step: any, index: number) => ({
      title: step?.action || step?.description || ["Permit signature", "Solver execution", "Monad delivery"][index] || "Route step",
      description: step?.description || step?.items?.[0]?.status || "Prepared by the live route provider.",
    }));

    return NextResponse.json({
      amountIn: amount.toFixed(2),
      amountOut: output,
      fee,
      eta: `${Number.isFinite(etaSeconds) ? etaSeconds : 30}s`,
      topup: "$0.10 in MON",
      source: "relay",
      steps: steps.length ? steps : [
        { title: "Permit signature", description: "Authorize the exact USDC amount off-chain." },
        { title: "Solver execution", description: "A relayer submits the source and destination transactions." },
        { title: "Monad delivery", description: "USDC and a MON top-up arrive at the recipient." },
      ],
    });
  } catch {
    return NextResponse.json({
      amountIn: amount.toFixed(2),
      amountOut: (amount * 0.996).toFixed(2),
      fee: `≈ ${(amount * 0.004).toFixed(2)} USDC`,
      eta: "≈ 30s",
      topup: "$0.10 in MON",
      source: "fallback",
      steps: [
        { title: "Permit signature", description: "Authorize the exact USDC amount off-chain." },
        { title: "Solver execution", description: "A relayer pays source-chain gas and executes the route." },
        { title: "Monad delivery", description: "Receive USDC plus native MON for the next action." },
      ],
    });
  }
}
