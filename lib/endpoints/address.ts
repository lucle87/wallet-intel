// Check dia chi vi/contract co dinh scam/phishing/sanctioned khong (GoPlus malicious address DB).
import { addressSecurity, flag } from "@/lib/goplus-addr";

// cac co nguy hiem (DANGER) va canh bao (SUSPICIOUS)
const DANGER_FLAGS: Record<string, string> = {
  sanctioned: "On a sanctions list.",
  phishing_activities: "Linked to phishing.",
  stealing_attack: "Linked to theft/stealing attacks.",
  blackmail_activities: "Linked to blackmail.",
  honeypot_related_address: "Related to honeypot scams.",
  money_laundering: "Linked to money laundering.",
  financial_crime: "Linked to financial crime.",
  cybercrime: "Linked to cybercrime.",
  darkweb_transactions: "Linked to darkweb transactions.",
  malicious_mining_activities: "Linked to malicious mining.",
};
const WARN_FLAGS: Record<string, string> = {
  mixer: "Interacted with a mixer (privacy tool, often flagged).",
  blacklist_doubt: "Suspected blacklisted.",
  fake_kyc: "Associated with fake KYC.",
  fake_token: "Associated with fake tokens.",
  fake_standard_interface: "Fake standard interface.",
  reinit: "Reinitialization risk.",
};

export async function getAddress(chain: string, address: string) {
  const rec = await addressSecurity(chain, address);
  if (!rec) return { type: "address", address, chain, verdict: "UNKNOWN", reasons: ["No GoPlus data for this address."], flags: [] };
  const danger: string[] = [], warn: string[] = [], hits: string[] = [];
  for (const [k, msg] of Object.entries(DANGER_FLAGS)) if (flag(rec[k])) { danger.push(msg); hits.push(k); }
  for (const [k, msg] of Object.entries(WARN_FLAGS)) if (flag(rec[k])) { warn.push(msg); hits.push(k); }
  let verdict = "SAFE";
  if (danger.length) verdict = "DANGER";
  else if (warn.length) verdict = "SUSPICIOUS";
  const reasons = [...danger, ...warn];
  if (!reasons.length) reasons.push("No malicious flags in GoPlus address database.");
  return {
    type: "address", address, chain,
    verdict, // SAFE | SUSPICIOUS | DANGER | UNKNOWN
    flags: hits,
    reasons,
    dataSource: rec.data_source || null,
    note: "GoPlus malicious-address database lookup. SAFE means no flags found, NOT a guarantee the address is trustworthy. Absence of a flag can mean 'not yet reported'. Use as one signal before sending funds to or interacting with an address.",
  };
}
