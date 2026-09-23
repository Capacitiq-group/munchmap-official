import { PlanId } from "./subscriptionPlans";

// Launch promo codes for restaurant SaaS subscriptions.
//
// IMPORTANT — how this interacts with Paystack: Paystack's recurring
// "Plan" objects always bill at the plan's fixed amount; passing a
// discounted `amount` alongside a `plan` code to /transaction/initialize
// does NOT change what gets billed. So a discount code here does not
// create a discounted recurring subscription — it charges ONE discounted
// month as a plain (non-plan) transaction, and marks the restaurant's
// subscription active for that period. Converting them onto full-price
// recurring billing at the end of the promo period needs a follow-up
// step (a reminder to the restaurant to confirm their card, or an ops
// task) — that conversion job is not built yet, see PROMO NOTE below.
export type DiscountCode = {
  code: string;
  percentageOff: number; // 1-100
  applicablePlans: PlanId[];
  expiresAt: string; // ISO date, inclusive
  description: string;
};

export const DISCOUNT_CODES: DiscountCode[] = [
  {
    code: "LAUNCH2026",
    percentageOff: 50,
    applicablePlans: ["growth", "pro"],
    expiresAt: "2026-10-31T23:59:59.000Z",
    description: "50% off your first month — sign up in October 2026",
  },
];

export const findDiscountCode = (code: string): DiscountCode | undefined =>
  DISCOUNT_CODES.find((d) => d.code.toLowerCase() === code?.toLowerCase().trim());

export const isDiscountValidForPlan = (
  discount: DiscountCode,
  planId: string
): boolean =>
  discount.applicablePlans.includes(planId as PlanId) &&
  new Date(discount.expiresAt).getTime() > Date.now();

// PROMO NOTE: after a promo-priced first month, `Restaurant.subscription`
// carries `isPromoPeriod: true` and `promoAppliesUntil`. Nothing currently
// automates moving the restaurant onto full-price recurring billing once
// that date passes — see SubscriptionController for where that hand-off
// would need to be wired up (e.g. a daily job that finds
// `isPromoPeriod: true` restaurants past `promoAppliesUntil` and starts a
// normal full-price Paystack subscription for them).
