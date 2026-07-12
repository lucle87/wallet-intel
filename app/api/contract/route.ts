import { NextRequest } from "next/server";
import { makePaidPost, readBody, jsonError, jsonOk } from "@/lib/x402route";
import { getContract } from "@/lib/endpoints/contract";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function handler(req: NextRequest) {
  const b = await readBody(req);
  const address = (b?.address || b?.wallet || b?.token || "").toString().trim();
  const chain = (b?.chain || "eth").toString().trim();
  if (!address) return jsonError("Missing 'address' (0x...).");
  try { return jsonOk(await getContract(chain, address)); }
  catch (e: any) { return jsonError("contract failed: " + (e?.message || "unknown"), 502); }
}
export const { GET, POST } = makePaidPost("contract", handler, {
  description: "Scan a contract for risky privileges and malicious behavior (approval abuse, privilege withdraw, blacklist, self-destruct, doubt/trust list, open-source) via GoPlus. Returns SAFE/CAUTION/DANGER. Body: { address, chain }.",
  input: { address: "0x0000000000000000000000000000000000000000", chain: "eth" },
  inputSchema: { properties: { address: { type: "string", description: "Wallet or contract address (0x...)." }, chain: { type: "string", description: "eth, bnb, base, arbitrum, polygon, avax, optimism." } }, required: ["address"] },
  outputSchema: { properties: { verdict: { type: "string" }, reasons: { type: "array" } } },
});
