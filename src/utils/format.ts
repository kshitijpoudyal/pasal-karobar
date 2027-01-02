/** Nepali grouping: 1,25,000 rather than 125,000. */
const nprFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

const LAKH = 100_000;
const CRORE = 10_000_000;

function currencyPrefix(currency: string): string {
  return currency === "NPR" ? "रू " : `${currency} `;
}

export function formatNpr(amount: number, currency = "NPR"): string {
  return `${currencyPrefix(currency)}${nprFormatter.format(amount)}`;
}

/** Numeric portion only. */
export function formatNprNumber(amount: number): string {
  return nprFormatter.format(amount);
}

/** Exact below one lakh, then "1.25 lakh" and "1.2 crore" where space is short. */
export function formatCompactNpr(amount: number, currency = "NPR"): string {
  const size = Math.abs(amount);
  if (size < LAKH) return formatNpr(amount, currency);
  // 99.995 lakh would round up to "100 lakh", so it moves to crore first.
  const [unit, name] = size < CRORE - LAKH / 200 ? [LAKH, "lakh"] : [CRORE, "crore"];
  const short = Number((amount / unit).toFixed(2));
  return `${currencyPrefix(currency)}${short} ${name}`;
}

/** Preserve separators while hiding digits (e.g. 1,234 → X,XXX, 1.25 lakh → X.XX lakh). */
export function maskFormattedAmount(formatted: string): string {
  return formatted.replace(/\d/g, "X");
}
