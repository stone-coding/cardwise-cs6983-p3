import { parseAmount } from "@/lib/rewards/parse-amount";
import type { CppInput, CppQuery, ParsedCppInput } from "./types";

const DIGITS_ONLY = /^\d+$/;

/**
 * Turns the raw `/cpp` query into numbers for `calculateCpp`. Checks shape only;
 * bounds (> 0, caps, fees < cash) stay in `calculateCpp`.
 */
export function parseCppInput(query: CppQuery): ParsedCppInput {
  const { cashPrice, taxesFees, pointsRequired, baselineCpp } = query;

  const cash = typeof cashPrice === "string" ? parseAmount(cashPrice) : null;
  if (cash === null) return { ok: false, error: "INVALID_CASH_PRICE" };

  if (Array.isArray(taxesFees)) return { ok: false, error: "INVALID_FEES" };
  const feesText = taxesFees?.trim() ?? "";
  const fees = feesText === "" ? 0 : parseAmount(feesText);
  if (fees === null) return { ok: false, error: "INVALID_FEES" };

  if (typeof pointsRequired !== "string" || !DIGITS_ONLY.test(pointsRequired.trim())) {
    return { ok: false, error: "INVALID_POINTS" };
  }
  const input: CppInput = {
    cashPrice: cash,
    taxesFees: fees,
    pointsRequired: Number(pointsRequired.trim()),
  };

  if (Array.isArray(baselineCpp)) return { ok: false, error: "INVALID_BASELINE" };
  const baselineText = baselineCpp?.trim() ?? "";
  if (baselineText === "") return { ok: true, input };
  // A baseline is a plain decimal with up to 2 places, the same shape parseAmount accepts.
  const baseline = parseAmount(baselineText);
  if (baseline === null) return { ok: false, error: "INVALID_BASELINE" };
  return { ok: true, input: { ...input, baselineCpp: baseline } };
}
