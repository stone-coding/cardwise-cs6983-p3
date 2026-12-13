import type { CardProduct } from "@/lib/rewards/types";

/** A catalog card: the HW4 `CardProduct` shape plus product metadata. No payment credentials. */
export type CatalogCard = CardProduct & {
  issuer: string;
  annualFeeCents: number;
  welcomeBonus: string | null;
  benefits: string[];
  /** ISO date (YYYY-MM-DD) the illustrative data was last checked */
  asOfDate: string;
};
