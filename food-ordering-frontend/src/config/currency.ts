// Munchmap operates in South Africa; all prices are stored as integer
// cents and displayed in ZAR (Rand) throughout the app.
export const CURRENCY = "ZAR";
export const CURRENCY_SYMBOL = "R";

/** Format an integer-cents amount as a Rand display string, e.g. "R64.50". */
export const formatZAR = (cents: number): string =>
  `${CURRENCY_SYMBOL}${(Number(cents || 0) / 100).toFixed(2)}`;

/** Same as formatZAR but via Intl, for places that want locale-aware grouping. */
export const formatZARIntl = (cents: number): string =>
  new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: CURRENCY,
  }).format(Number(cents || 0) / 100);
