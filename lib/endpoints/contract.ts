// Check contract co nguy hiem khi approve/tuong tac khong (GoPlus approval security).
import { approvalSecurity, flag } from "@/lib/goplus-addr";

export async function getContract(chain: string, address: string) {
  const rec = await approvalSecurity(chain, address);
  if (!rec) return { type: "contract", address, chain, verdict: "UNKNOWN", reasons: ["No GoPlus data for this contract."], checks: [] };

  const danger: string[] = [], warn: string[] = [];
  const checks: { id: string; status: string; detail: string }[] = [];

  // trust / doubt list
  if (flag(rec.doubt_list)) { danger.push("On GoPlus doubt list (flagged risky)."); checks.push({ id: "doubt_list", status: "danger", detail: "Flagged on doubt list." }); }
  if (flag(rec.trust_list)) checks.push({ id: "trust_list", status: "ok", detail: "On GoPlus trust list." });

  // malicious behaviors (array)
  const mb: any[] = Array.isArray(rec.malicious_behavior) ? rec.malicious_behavior : [];
  if (mb.length) { danger.push("Malicious behaviors: " + mb.join(", ") + "."); checks.push({ id: "malicious_behavior", status: "danger", detail: mb.join(", ") }); }

  // contract_scan: 1=risky, 0=safe, -1=n/a
  const scan = rec.contract_scan || {};
  // DANGER thuc su: owner rut duoc tien user / lam dung approval
  const dangerScan: Record<string, string> = {
    privilege_withdraw: "Owner can withdraw users' assets (drain risk).",
    approval_abuse: "Approval abuse risk (spender can over-spend).",
  };
  // CAUTION: co quyen nhung thuong hop le voi token lon (compliance)
  const warnScan: Record<string, string> = {
    blacklist: "Has blacklist function (can block addresses; legitimate for many stablecoins, risky for unknown tokens).",
    selfdestruct: "Contract can self-destruct.",
    withdraw_missing: "Withdraw function missing/locked.",
  };
  for (const [k, msg] of Object.entries(dangerScan)) {
    if (scan[k] === 1 || scan[k] === "1") { danger.push(msg); checks.push({ id: k, status: "danger", detail: msg }); }
  }
  for (const [k, msg] of Object.entries(warnScan)) {
    if (scan[k] === 1 || scan[k] === "1") { warn.push(msg); checks.push({ id: k, status: "warn", detail: msg }); }
  }

  // risky approval
  if (rec.risky_approval && rec.risky_approval.risk) { warn.push("Risky approval flagged."); checks.push({ id: "risky_approval", status: "warn", detail: String(rec.risky_approval.risk) }); }

  // open source
  if (rec.is_open_source != null && !flag(rec.is_open_source)) { warn.push("Contract not open-source/verified."); checks.push({ id: "open_source", status: "warn", detail: "Source not verified." }); }
  else if (flag(rec.is_open_source)) checks.push({ id: "open_source", status: "ok", detail: "Source verified." });

  let verdict = "SAFE";
  if (danger.length) verdict = "DANGER";
  else if (warn.length) verdict = flag(rec.trust_list) ? "SAFE" : "CAUTION";
  // Neu tren trust_list va co warn, van la SAFE nhung giu ghi chu de agent biet.

  const reasons = [...danger, ...warn];
  if (flag(rec.trust_list) && warn.length && !danger.length) reasons.unshift("On GoPlus trust list; the flags below are common compliance features for established tokens.");
  if (!reasons.length) reasons.push("No malicious behavior or risky privileges found.");
  return {
    type: "contract", address, chain,
    verdict, // SAFE | CAUTION | DANGER | UNKNOWN
    contractName: rec.contract_name || null,
    isContract: flag(rec.is_contract),
    isProxy: flag(rec.is_proxy),
    isOpenSource: flag(rec.is_open_source),
    trustList: flag(rec.trust_list),
    doubtList: flag(rec.doubt_list),
    deployedTime: rec.deployed_time || null,
    reasons,
    checks,
    note: "GoPlus approval/contract security scan. SAFE means no risky privileges or malicious behavior found, NOT a full audit. Use before approving token allowances to or interacting with a contract.",
  };
}
