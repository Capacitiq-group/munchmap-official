// Munchmap platform fee configuration.
//
// Munchmap does not take a commission on food-order value. The only
// customer-facing platform fees are:
//   1. A small "low order fee" on orders below a minimum basket value.
//   2. A small "delivery facilitation fee" on orders that use on-demand
//      delivery (Uber Direct / similar), which is separate from the
//      courier's own delivery fee.
//
// All amounts are integer cents (ZAR) to match how Stripe/menu prices are
// stored elsewhere in this codebase. Every value is overridable via env so
// the economics can be tuned after launch without a code change.

const toCents = (rands: number) => Math.round(rands * 100);

export const CURRENCY = (process.env.CURRENCY || "zar").toLowerCase();

/** Orders with a subtotal below this amount incur the low-order fee. */
export const LOW_ORDER_THRESHOLD_CENTS = process.env.LOW_ORDER_THRESHOLD_ZAR
  ? toCents(Number(process.env.LOW_ORDER_THRESHOLD_ZAR))
  : toCents(50); // R50

/** Flat fee applied when the order subtotal is below the threshold above. */
export const LOW_ORDER_FEE_CENTS = process.env.LOW_ORDER_FEE_ZAR
  ? toCents(Number(process.env.LOW_ORDER_FEE_ZAR))
  : toCents(5); // R5

/**
 * Platform delivery facilitation fee, charged to the customer in addition
 * to the courier's own delivery price whenever an on-demand delivery
 * provider (Uber Direct, etc.) is used. Spec range is R1-R5; default to the
 * middle of that range and let ops tune it.
 */
export const DELIVERY_FACILITATION_FEE_CENTS =
  process.env.DELIVERY_FACILITATION_FEE_ZAR
    ? toCents(Number(process.env.DELIVERY_FACILITATION_FEE_ZAR))
    : toCents(3); // R3

/**
 * Percentage of each order's total that Munchmap keeps as commission when
 * a restaurant is paid out directly via a Paystack subaccount split. The
 * remainder settles straight to the restaurant's bank account.
 */
export const PLATFORM_COMMISSION_PERCENTAGE = process.env
  .PLATFORM_COMMISSION_PERCENTAGE
  ? Number(process.env.PLATFORM_COMMISSION_PERCENTAGE)
  : 15;

export const calculateLowOrderFee = (subtotalCents: number): number =>
  subtotalCents < LOW_ORDER_THRESHOLD_CENTS ? LOW_ORDER_FEE_CENTS : 0;

export const calculateDeliveryFacilitationFee = (
  fulfillmentType: "collection" | "delivery"
): number => (fulfillmentType === "delivery" ? DELIVERY_FACILITATION_FEE_CENTS : 0);
