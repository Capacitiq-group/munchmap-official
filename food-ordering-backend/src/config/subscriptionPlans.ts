// Munchmap's restaurant-facing subscription tiers. Plan codes are created
// once in the Paystack dashboard (or via a setup script) and referenced
// here by env var — Paystack plans aren't something we want to silently
// recreate on every deploy.

export type PlanId = "starter" | "growth" | "pro";

export type SubscriptionPlan = {
  id: PlanId;
  name: string;
  priceCents: number; // 0 for the free tier
  interval: "monthly";
  paystackPlanCode?: string; // undefined for the free "starter" tier
  features: string[];
  maxMenuItems: number | null; // null = unlimited
  analyticsAccess: boolean;
};

const toCents = (rands: number) => Math.round(rands * 100);

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: "starter",
    name: "Starter",
    priceCents: 0,
    interval: "monthly",
    features: [
      "Up to 20 menu items",
      "Collection & delivery orders",
      "Standard support",
    ],
    maxMenuItems: 20,
    analyticsAccess: false,
  },
  {
    id: "growth",
    name: "Growth",
    priceCents: toCents(399),
    interval: "monthly",
    paystackPlanCode: process.env.PAYSTACK_PLAN_CODE_GROWTH,
    features: [
      "Unlimited menu items",
      "Business insights & analytics",
      "Priority support",
    ],
    maxMenuItems: null,
    analyticsAccess: true,
  },
  {
    id: "pro",
    name: "Pro",
    priceCents: toCents(799),
    interval: "monthly",
    paystackPlanCode: process.env.PAYSTACK_PLAN_CODE_PRO,
    features: [
      "Everything in Growth",
      "Featured placement in search",
      "Dedicated account support",
    ],
    maxMenuItems: null,
    analyticsAccess: true,
  },
];

export const getPlan = (id: string): SubscriptionPlan | undefined =>
  SUBSCRIPTION_PLANS.find((p) => p.id === id);

export const DEFAULT_PLAN_ID: PlanId = "starter";
