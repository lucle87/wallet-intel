import { NextRequest } from "next/server";
import { makePaidPost, readBody, jsonError, jsonOk } from "@/lib/x402route";
import { getAddress } from "@/lib/endpoints/address";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function handler(req: NextRequest) {
  const b = await readBody(req);
  const address = (b?.address || b?.wallet || b?.token || "").toString().trim();
  const chain = (b?.chain || "eth").toString().trim();
  if (!address) return jsonError("Missing 'address' (0x...).");
  try { return jsonOk(await getAddress(chain, address)); }
  catch (e: any) { return jsonError("address failed: " + (e?.message || "unknown"), 502); }
}
export const { GET, POST } = makePaidPost("address", handler, {
  description: "Check whether a wallet/address is flagged as malicious (phishing, theft, blackmail, sanctioned, mixer, money laundering, honeypot-related) via GoPlus. Returns SAFE/SUSPICIOUS/DANGER. Body: { address, chain }.",
  input: { address: "0x0000000000000000000000000000000000000000", chain: "eth" },
  inputSchema: { properties: { address: { type: "string", description: "Wallet or contract address (0x...)." }, chain: { type: "string", description: "eth, bnb, base, arbitrum, polygon, avax, optimism." } }, required: ["address"] },
  outputSchema: { properties: { verdict: { type: "string" }, reasons: { type: "array" } } },
});
