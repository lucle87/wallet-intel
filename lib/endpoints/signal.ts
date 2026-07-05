// Signal tong hop: check mot dia chi vua nhu VI (reputation) vua nhu CONTRACT (risk).
// Tra verdict SAFE/CAUTION/DANGER + factors minh bach. Decision-support cho agent
// truoc khi gui tien / approve / tuong tac. Khong phai audit, khong phai bao dam.
import { getAddress } from "@/lib/endpoints/address";
import { getContract } from "@/lib/endpoints/contract";
import { cached } from "@/lib/cache";

export async function getSignal(chain: string, address: string) {
  return cached("wsignal:" + chain + ":" + address.toLowerCase(), 60000, async () => {
    const [addr, contract] = await Promise.all([
      getAddress(chain, address).catch(() => null),
      getContract(chain, address).catch(() => null),
    ]);

    const factors: any[] = [];
    const riskFlags: string[] = [];

    // dia chi (reputation)
    const av = addr?.verdict || "UNKNOWN";
    if (av === "DANGER") { factors.push({ name: "address_reputation", reading: "DANGER", impact: "blocking", why: (addr?.reasons || []).slice(0, 2).join(" ") }); riskFlags.push("Address flagged: " + (addr?.reasons || []).slice(0, 1).join(" ")); }
    else if (av === "SUSPICIOUS") factors.push({ name: "address_reputation", reading: "SUSPICIOUS", impact: "negative", why: (addr?.reasons || []).slice(0, 2).join(" ") });
    else if (av === "SAFE") factors.push({ name: "address_reputation", reading: "clean", impact: "positive", why: "No malicious flags in GoPlus address DB." });
    else factors.push({ name: "address_reputation", reading: "unknown", impact: "neutral", why: "No address data." });

    // contract (neu la contract)
    const cv = contract?.verdict || "UNKNOWN";
    const isContract = contract?.isContract;
    if (isContract) {
      if (cv === "DANGER") { factors.push({ name: "contract_risk", reading: "DANGER", impact: "blocking", why: (contract?.reasons || []).slice(0, 2).join(" ") }); riskFlags.push("Contract risk: " + (contract?.reasons || []).slice(0, 1).join(" ")); }
      else if (cv === "CAUTION") factors.push({ name: "contract_risk", reading: "CAUTION", impact: "negative", why: (contract?.reasons || []).slice(0, 2).join(" ") });
      else if (cv === "SAFE") factors.push({ name: "contract_risk", reading: "clean", impact: "positive", why: contract?.trustList ? "On trust list, no risky privileges." : "No risky privileges found." });
    } else {
      factors.push({ name: "contract_risk", reading: "not a contract (EOA/wallet)", impact: "neutral", why: "Address is a wallet, not a contract; contract scan not applicable." });
    }

    // verdict tong hop: bat ky DANGER nao -> DANGER
    let verdict = "SAFE";
    if (av === "DANGER" || (isContract && cv === "DANGER")) verdict = "DANGER";
    else if (av === "SUSPICIOUS" || (isContract && cv === "CAUTION")) verdict = "CAUTION";
    else if (av === "UNKNOWN" && (!isContract || cv === "UNKNOWN")) verdict = "UNKNOWN";

    return {
      type: "wallet-signal", address, chain,
      verdict, // SAFE | CAUTION | DANGER | UNKNOWN
      isContract: !!isContract,
      summary: { addressReputation: av, contractRisk: isContract ? cv : "n/a", contractName: contract?.contractName || null, trustList: contract?.trustList || false },
      factors,
      riskFlags: riskFlags.length ? riskFlags : ["No blocking risk flags found."],
      note: "Combined wallet + contract safety read from GoPlus. Decision-support before sending funds, approving allowances, or interacting on-chain. SAFE means no flags found, NOT a guarantee or a full audit. Absence of a flag can mean 'not yet reported'. The agent decides and acts on its own.",
    };
  });
}
