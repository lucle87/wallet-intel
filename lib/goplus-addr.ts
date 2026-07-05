// GoPlus address + approval security (EVM). Free, khong key. Da verify raw.
// address_security: DB dia chi doc hai (phishing/scam/sanctioned...) - chain-independent.
// approval_security: quet contract (approval_abuse, privilege_withdraw, blacklist...).
import { fetchJson } from "@/lib/http";
import { cached } from "@/lib/cache";

export const CHAIN_IDS: Record<string, string> = {
  eth: "1", ethereum: "1", bnb: "56", bsc: "56", base: "8453",
  arbitrum: "42161", arb: "42161", polygon: "137", matic: "137",
  avax: "43114", avalanche: "43114", optimism: "10", op: "10",
};
export function chainIdOf(chain: string): string | null {
  return CHAIN_IDS[chain.toLowerCase()] || null;
}

// DB dia chi doc hai (chain-independent, nhung API van nhan chain_id)
export async function addressSecurity(chain: string, address: string): Promise<any | null> {
  const chainId = chainIdOf(chain) || "1";
  const addr = address.toLowerCase();
  try {
    return await cached("gp-addr:" + chainId + ":" + addr, 300000, async () => {
      const url = "https://api.gopluslabs.io/api/v1/address_security/" + addr + "?chain_id=" + chainId;
      const data: any = await fetchJson(url, { timeoutMs: 6000 });
      return data?.result || null;
    });
  } catch { return null; }
}

// Quet contract (approval security)
export async function approvalSecurity(chain: string, address: string): Promise<any | null> {
  const chainId = chainIdOf(chain);
  if (!chainId) throw new Error("Unsupported chain: " + chain + " (eth, bnb, base, arbitrum, polygon, avax, optimism).");
  const addr = address.toLowerCase();
  try {
    return await cached("gp-appr:" + chainId + ":" + addr, 300000, async () => {
      const url = "https://api.gopluslabs.io/api/v1/approval_security/" + chainId + "?contract_addresses=" + addr;
      const data: any = await fetchJson(url, { timeoutMs: 6000 });
      const r = data?.result;
      // approval_security tra result la object (khong theo key address)
      return r || null;
    });
  } catch { return null; }
}

export function flag(v: any): boolean { return v === "1" || v === 1 || v === true; }
