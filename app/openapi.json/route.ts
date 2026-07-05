// openapi.json tu sinh tu CATALOG. Them endpoint = openapi tu cap nhat.
import { CATALOG } from "@/lib/catalog";
import { BASE_URL, PAY_TO, X402_NETWORK, priceUsdFor } from "@/lib/x402config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const paths: any = {};
  for (const item of CATALOG) {
    const priceUsd = priceUsdFor(item.key);
    paths[item.path] = {
      post: {
        operationId: item.key,
        summary: item.title,
        description: item.description,
        "x-agent-guidance": {
          whenToUse: item.agentGuidance.whenToUse,
          input: item.agentGuidance.input,
          output: item.agentGuidance.output,
          paymentFlow: item.agentGuidance.paymentFlow,
        },
        "x-payment-info": {
          x402Version: 2,
          price: { mode: "fixed", amount: priceUsd, currency: "USD" },
          protocols: ["x402"],
          network: X402_NETWORK,
          asset: "USDC",
          payTo: PAY_TO,
        },
        requestBody: {
          required: true,
          content: { "application/json": { schema: item.inputSchema } },
        },
        responses: {
          "200": {
            description: item.title + " result.",
            content: { "application/json": { schema: item.outputSchema } },
          },
          "400": { description: "Bad Request - missing/invalid input." },
          "402": { description: "Payment Required (x402, USDC on Base)." },
        },
      },
    };
  }

  const spec = {
    openapi: "3.1.0",
    info: {
      title: "wallet-intel - Wallet & contract safety for AI agents",
      version: "1.0.0",
      description:
        "On-chain safety checks for wallets and contracts for AI agents: address reputation (phishing/scam/sanctioned/mixer), contract risk (approval abuse, drain privileges, blacklist, self-destruct), and a combined safety signal. Free GoPlus data, paid per call via x402 (USDC on Base). No API key. SAFE means no flags found, NOT a full audit.",
      contact: { name: "wallet-intel", email: process.env.CONTACT_EMAIL || "vanlucpdu@gmail.com", url: BASE_URL },
    },
    servers: [{ url: BASE_URL }],
    "x-docs": { llmsTxt: BASE_URL + "/llms.txt" },
    "x-guidance":
      "wallet-intel gives AI agents on-chain safety checks for wallets and contracts from free GoPlus data. Before an agent sends funds, approves a token allowance, or interacts with a contract, it can check: /api/address for malicious-address reputation (phishing, scam, sanctioned, mixer), /api/contract for risky contract privileges (approval abuse, drain, blacklist, self-destruct), and /api/signal for a combined SAFE/CAUTION/DANGER verdict. Decision-support, NOT a full audit; SAFE means no flags found. Each endpoint is a paid POST via x402 (USDC on Base).",
    x402Version: 2,
    "x-discovery": { ownershipProofs: [PAY_TO] },
    paths,
  };

  return new Response(JSON.stringify(spec, null, 2), {
    headers: { "content-type": "application/json" },
  });
}
