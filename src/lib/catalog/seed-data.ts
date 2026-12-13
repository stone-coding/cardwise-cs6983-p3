import type { CatalogCard } from "./types";

const AS_OF = "2026-12-06";
const ISSUER = "Illustrative (fictional)";

/**
 * Curated catalog: fictional card names with simplified, illustrative rates
 * (no caps, activation, rotating categories, or merchant-code nuances).
 * The first three are the HW4 cards and must keep their IDs and rates.
 */
export const CATALOG_SEED: CatalogCard[] = [
  {
    id: "cw-dining-plus",
    name: "Dining Plus",
    rates: { dining: 4, other: 1 },
    issuer: ISSUER,
    annualFeeCents: 9500,
    welcomeBonus: "20,000 points after $1,000 spend in 3 months",
    benefits: ["No foreign transaction fees"],
    asOfDate: AS_OF,
  },
  {
    id: "cw-grocery-saver",
    name: "Grocery Saver",
    rates: { groceries: 3, dining: 2, other: 1 },
    issuer: ISSUER,
    annualFeeCents: 0,
    welcomeBonus: "$150 after $500 spend in 3 months",
    benefits: [],
    asOfDate: AS_OF,
  },
  {
    id: "cw-flat-two",
    name: "Flat Two",
    rates: { other: 2 },
    issuer: ISSUER,
    annualFeeCents: 0,
    welcomeBonus: null,
    benefits: [],
    asOfDate: AS_OF,
  },
  {
    id: "cw-travel-elite",
    name: "Travel Elite",
    rates: { travel: 5, dining: 3, other: 1 },
    issuer: ISSUER,
    annualFeeCents: 39500,
    welcomeBonus: "75,000 points after $4,000 spend in 3 months",
    benefits: ["$200 annual travel credit", "Airport lounge access", "No foreign transaction fees"],
    asOfDate: AS_OF,
  },
  {
    id: "cw-travel-basic",
    name: "Travel Basic",
    rates: { travel: 3, other: 1 },
    issuer: ISSUER,
    annualFeeCents: 0,
    welcomeBonus: "15,000 points after $1,000 spend in 3 months",
    benefits: ["No foreign transaction fees"],
    asOfDate: AS_OF,
  },
  {
    id: "cw-everyday-cash",
    name: "Everyday Cash",
    rates: { groceries: 3, dining: 3, other: 1.5 },
    issuer: ISSUER,
    annualFeeCents: 0,
    welcomeBonus: "$200 after $1,000 spend in 3 months",
    benefits: [],
    asOfDate: AS_OF,
  },
  {
    id: "cw-premium-dining",
    name: "Premium Dining",
    rates: { dining: 4, groceries: 4, other: 1 },
    issuer: ISSUER,
    annualFeeCents: 25000,
    welcomeBonus: "60,000 points after $4,000 spend in 6 months",
    benefits: ["$120 annual dining credit", "$100 annual airline fee credit"],
    asOfDate: AS_OF,
  },
  {
    id: "cw-grocery-max",
    name: "Grocery Max",
    rates: { groceries: 6, travel: 2, other: 1 },
    issuer: ISSUER,
    annualFeeCents: 9500,
    welcomeBonus: "$250 after $3,000 spend in 6 months",
    benefits: ["$84 annual streaming credit"],
    asOfDate: AS_OF,
  },
  {
    id: "cw-flat-one-five",
    name: "Flat One Five",
    rates: { other: 1.5 },
    issuer: ISSUER,
    annualFeeCents: 0,
    welcomeBonus: "$200 after $500 spend in 3 months",
    benefits: [],
    asOfDate: AS_OF,
  },
  {
    id: "cw-starter",
    name: "Starter Card",
    rates: { other: 1 },
    issuer: ISSUER,
    annualFeeCents: 0,
    welcomeBonus: null,
    benefits: ["Free credit-limit review after 6 months"],
    asOfDate: AS_OF,
  },
];
