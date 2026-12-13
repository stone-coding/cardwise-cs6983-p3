import { toNonNegativeCents } from "@/lib/money";
import { parseAmount } from "@/lib/rewards/parse-amount";
import { SPEND_CATEGORIES, type SpendCategory } from "@/lib/rewards/types";
import type { CatalogCard } from "./types";

export const MAX_BENEFITS = 10;
const MAX_ID_LENGTH = 40;
const MAX_NAME_LENGTH = 60;
const MAX_BONUS_LENGTH = 200;
const MAX_BENEFIT_LENGTH = 100;
const MAX_RATE_PERCENT = 100;

const KEBAB_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const RATE_PREFIX = "rate_";

export type CatalogInputError =
  | "INVALID_ID"
  | "INVALID_NAME"
  | "INVALID_ISSUER"
  | "INVALID_FEE"
  | "INVALID_RATE"
  | "INVALID_CATEGORY"
  | "INVALID_BONUS"
  | "INVALID_BENEFITS"
  | "INVALID_DATE";

export type ParsedCatalogCard =
  { ok: true; card: CatalogCard } | { ok: false; error: CatalogInputError };

/** Raw form values: anything (string, string[], File, null, undefined); only strings pass. */
export type RawCatalogInput = Record<string, unknown>;

function isRealIsoDate(value: string): boolean {
  const match = ISO_DATE.exec(value);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function trimmed(value: unknown): string | null {
  return typeof value === "string" ? value.trim() : null;
}

/** `rate_<category>` fields as percentages. Unknown categories are an error; `other` is required. */
function parseRates(
  raw: RawCatalogInput,
): CatalogCard["rates"] | "INVALID_RATE" | "INVALID_CATEGORY" {
  for (const key of Object.keys(raw)) {
    if (!key.startsWith(RATE_PREFIX)) continue;
    const category = key.slice(RATE_PREFIX.length);
    if (!(SPEND_CATEGORIES as readonly string[]).includes(category)) return "INVALID_CATEGORY";
  }

  const rates = {} as CatalogCard["rates"];
  for (const category of SPEND_CATEGORIES as readonly SpendCategory[]) {
    const text = trimmed(raw[`${RATE_PREFIX}${category}`]);
    if (text === null || text === "") {
      if (category === "other") return "INVALID_RATE";
      continue;
    }
    const percent = parseAmount(text);
    if (percent === null || percent > MAX_RATE_PERCENT) return "INVALID_RATE";
    rates[category] = percent;
  }
  return rates;
}

/** One benefit per line; blank lines are dropped. Null when not text, too many or too long. */
function parseBenefits(value: unknown): string[] | null {
  const text = value === undefined ? "" : trimmed(value);
  if (text === null) return null;
  const benefits = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "");
  const tooLong = benefits.some((benefit) => benefit.length > MAX_BENEFIT_LENGTH);
  return benefits.length > MAX_BENEFITS || tooLong ? null : benefits;
}

/** Validates an admin's card form (A03). Unknown `rate_*` categories are rejected, not ignored. */
export function parseCatalogCardInput(raw: RawCatalogInput): ParsedCatalogCard {
  const id = trimmed(raw.id);
  if (!id || id.length > MAX_ID_LENGTH || !KEBAB_ID.test(id))
    return { ok: false, error: "INVALID_ID" };

  const name = trimmed(raw.name);
  if (!name || name.length > MAX_NAME_LENGTH) return { ok: false, error: "INVALID_NAME" };

  const issuer = trimmed(raw.issuer);
  if (!issuer || issuer.length > MAX_NAME_LENGTH) return { ok: false, error: "INVALID_ISSUER" };

  const feeText = trimmed(raw.annualFee);
  const fee = feeText === null ? null : parseAmount(feeText);
  const annualFeeCents = fee === null ? null : toNonNegativeCents(fee);
  if (annualFeeCents === null) return { ok: false, error: "INVALID_FEE" };

  const rates = parseRates(raw);
  if (typeof rates === "string") return { ok: false, error: rates };

  const bonus = raw.welcomeBonus === undefined ? "" : trimmed(raw.welcomeBonus);
  if (bonus === null || bonus.length > MAX_BONUS_LENGTH)
    return { ok: false, error: "INVALID_BONUS" };

  const benefits = parseBenefits(raw.benefits);
  if (benefits === null) return { ok: false, error: "INVALID_BENEFITS" };

  const asOfDate = trimmed(raw.asOfDate);
  if (!asOfDate || !isRealIsoDate(asOfDate)) return { ok: false, error: "INVALID_DATE" };

  return {
    ok: true,
    card: {
      id,
      name,
      issuer,
      annualFeeCents,
      welcomeBonus: bonus === "" ? null : bonus,
      benefits,
      asOfDate,
      rates,
    },
  };
}
