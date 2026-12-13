const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** Formats integer cents for display only; all math stays in cents. */
export const formatCents = (cents: number) => usd.format(cents / 100);
