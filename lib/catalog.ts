import { priceUsdFor } from "@/lib/x402config";
export type AgentGuidance = { whenToUse: string; input: string; output: string; paymentFlow: string };
export type CatalogItem = { key: string; path: string; title: string; description: string; inputSchema: any; outputSchema: any; agentGuidance: AgentGuidance };
const PAY = "First call returns HTTP 402 with an x402 payment requirement (USDC on Base). Pay with an x402 client, then retry the same request to get 200.";
const ADDR_IN = { type: "object", properties: { address: { type: "string", description: "Wallet or contract address (0x...).", examples: ["0xdAC17F958D2ee523a2206206994597C13D831ec7"] }, chain: { type: "string", enum: ["eth", "bnb", "base", "arbitrum", "polygon", "avax", "optimism"], description: "EVM chain (default eth).", examples: ["eth"] } }, required: ["address"] };

export const CATALOG: CatalogItem[] = [
  {
    key: "address", path: "/api/address", title: "Address Reputation Check",
    description: "Check whether a wallet/address is flagged as malicious via GoPlus's malicious-address database: phishing, theft, blackmail, sanctioned, mixer, money laundering, cybercrime, honeypot-related. Returns SAFE/SUSPICIOUS/DANGER with the specific flags. SAFE means no flags found, NOT a guarantee. Body: { address, chain }.",
    agentGuidance: { whenToUse: "Use before sending funds to, or interacting with, an unknown address. Flags known-bad wallets (scam, sanctioned, phishing). For contracts also run /api/contract; for a combined read use /api/signal.", input: "POST JSON: { address (0x...), chain? (default eth) }.", output: "verdict (SAFE|SUSPICIOUS|DANGER), flags[] (matched risk keys), reasons[].", paymentFlow: PAY },
    inputSchema: ADDR_IN,
    outputSchema: { type: "object", properties: { verdict: { type: "string", enum: ["SAFE", "SUSPICIOUS", "DANGER", "UNKNOWN"] }, flags: { type: "array", items: { type: "string" } }, reasons: { type: "array", items: { type: "string" } } } },
  },
  {
    key: "contract", path: "/api/contract", title: "Contract Safety Scan",
    description: "Scan a contract for risky privileges and malicious behavior via GoPlus approval security: approval abuse, privilege withdraw (owner can drain), blacklist function, self-destruct, doubt/trust list membership, open-source status. Returns SAFE/CAUTION/DANGER. Essential before approving token allowances. Body: { address, chain }.",
    agentGuidance: { whenToUse: "Use before approving a token allowance to a contract or interacting with it, to catch drain/abuse privileges. Complements /api/address (wallet reputation). For both at once use /api/signal.", input: "POST JSON: { address (0x...), chain? (default eth) }.", output: "verdict (SAFE|CAUTION|DANGER), contractName, isProxy, isOpenSource, trustList, doubtList, reasons[], checks[].", paymentFlow: PAY },
    inputSchema: ADDR_IN,
    outputSchema: { type: "object", properties: { verdict: { type: "string", enum: ["SAFE", "CAUTION", "DANGER", "UNKNOWN"] }, contractName: { type: "string" }, trustList: { type: "boolean" }, reasons: { type: "array", items: { type: "string" } }, checks: { type: "array" } } },
  },
  {
    key: "signal", path: "/api/signal", title: "Wallet Safety Signal (composite)",
    description: "Combined wallet + contract safety read: address reputation (GoPlus malicious-address DB) plus contract risk (approval security) into one SAFE/CAUTION/DANGER verdict with a transparent factor breakdown. One call to decide whether it's safe to send funds to, approve, or interact with an address. Decision-support, not a full audit. Body: { address, chain }.",
    agentGuidance: { whenToUse: "Use as the single safety gate before an agent sends funds, approves an allowance, or interacts with any address on-chain. Auto-detects wallet vs contract. Replaces chaining /api/address + /api/contract. The agent decides and acts itself.", input: "POST JSON: { address (0x...), chain? (default eth) }.", output: "verdict (SAFE|CAUTION|DANGER), isContract, summary{}, factors[] (name/reading/impact/why), riskFlags[].", paymentFlow: PAY },
    inputSchema: ADDR_IN,
    outputSchema: { type: "object", properties: { verdict: { type: "string", enum: ["SAFE", "CAUTION", "DANGER", "UNKNOWN"] }, isContract: { type: "boolean" }, summary: { type: "object" }, factors: { type: "array" }, riskFlags: { type: "array", items: { type: "string" } } } },
  },
];
export function priceOf(key: string): string { return priceUsdFor(key); }
