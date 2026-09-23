import { Request, Response } from "express";
import Restaurant from "../models/restaurant";
import * as Paystack from "../services/payments/PaystackClient";
import { SUBSCRIPTION_PLANS, getPlan } from "../config/subscriptionPlans";
import { findDiscountCode, isDiscountValidForPlan } from "../config/discountCodes";

const FRONTEND_URL = process.env.FRONTEND_URL as string;

const getPlans = async (_req: Request, res: Response) => {
  res.json(SUBSCRIPTION_PLANS);
};

/** Public: check a promo code against a plan before the restaurant commits to checkout. */
const validateDiscountCode = async (req: Request, res: Response) => {
  const { code, planId } = req.query as { code?: string; planId?: string };
  if (!code || !planId) {
    return res.status(400).json({ message: "code and planId are required" });
  }

  const discount = findDiscountCode(code);
  if (!discount || !isDiscountValidForPlan(discount, planId)) {
    return res.status(404).json({ valid: false, message: "That code isn't valid for this plan" });
  }

  const plan = getPlan(planId);
  const discountedPriceCents = plan
    ? Math.round(plan.priceCents * (1 - discount.percentageOff / 100))
    : 0;

  res.json({
    valid: true,
    percentageOff: discount.percentageOff,
    description: discount.description,
    discountedPriceCents,
  });
};

const getMySubscription = async (req: Request, res: Response) => {
  try {
    const restaurant = await Restaurant.findOne({ user: req.userId });
    if (!restaurant) {
      return res.status(404).json({ message: "restaurant not found" });
    }
    res.json({
      subscription: restaurant.subscription,
      verification: restaurant.verification,
      plan: getPlan(restaurant.subscription?.planId || restaurant.verification?.pendingPlanId || "starter"),
    });
  } catch (error) {
    console.error("Error fetching subscription:", error);
    res.status(500).json({ message: "Unable to fetch subscription" });
  }
};

/**
 * ONBOARDING step 4 — a not-yet-live restaurant picks a plan. We never
 * charge them here: for paid plans, Paystack places a hold (Card
 * Preauthorization) for the plan's price and nothing is captured until
 * an admin finishes reviewing KYC/KYB + COA/photos and approves them
 * (AdminController.approveRestaurant actually captures it). If rejected,
 * the hold is released instead — the restaurant is never charged.
 *
 * The free "starter" tier skips payment entirely but still requires the
 * same verification before going live.
 */
const startOnboardingPlan = async (req: Request, res: Response) => {
  try {
    const { planId, email, discountCode } = req.body;
    const plan = getPlan(planId);
    if (!plan) {
      return res.status(400).json({ message: "Unknown plan" });
    }

    const restaurant = await Restaurant.findOne({ user: req.userId });
    if (!restaurant) {
      return res.status(404).json({ message: "restaurant not found" });
    }

    if (restaurant.verification?.isLive) {
      return res.status(400).json({
        message: "This restaurant is already live — use the Billing tab to change plans instead",
      });
    }

    restaurant.verification = { ...restaurant.verification, pendingPlanId: plan.id };

    if (plan.id === "starter") {
      restaurant.verification.paystackPreauthStatus = undefined;
      restaurant.verification.paystackPreauthReference = undefined;
      await restaurant.save();
      return res.json({ url: null, plan });
    }

    if (!email) {
      return res.status(400).json({ message: "email is required" });
    }

    const discount = discountCode ? findDiscountCode(discountCode) : undefined;
    const discountApplies = discount && isDiscountValidForPlan(discount, plan.id);
    const amountKobo = discountApplies
      ? Math.round(plan.priceCents * (1 - discount!.percentageOff / 100))
      : plan.priceCents;

    const reference = `preauth_${restaurant._id.toString()}_${Date.now()}`;

    const session = await Paystack.initializePreauthorization({
      email,
      amountKobo,
      currency: "ZAR",
      reference,
      callbackUrl: `${FRONTEND_URL}/onboarding?step=pending`,
      expireAfterDays: 10,
      expireAction: "release", // never auto-charge; only an explicit admin approval captures
      metadata: {
        type: "onboarding_preauth",
        restaurantId: restaurant._id.toString(),
        planId: plan.id,
        ...(discountApplies ? { promoCode: discount!.code } : {}),
      },
    });

    restaurant.verification.paystackPreauthReference = reference;
    restaurant.verification.paystackPreauthStatus = "pending";
    await restaurant.save();

    res.json({ url: session.authorization_url });
  } catch (error) {
    console.error("Error starting onboarding plan:", error);
    res.status(500).json({ message: "Unable to start plan checkout" });
  }
};

/** Post-launch: an already-live restaurant changes plan via normal recurring billing. */
const subscribeToPlan = async (req: Request, res: Response) => {
  try {
    const { planId, email } = req.body;
    const plan = getPlan(planId);
    if (!plan) {
      return res.status(400).json({ message: "Unknown plan" });
    }

    const restaurant = await Restaurant.findOne({ user: req.userId });
    if (!restaurant) {
      return res.status(404).json({ message: "restaurant not found" });
    }

    if (!restaurant.verification?.isLive) {
      return res.status(400).json({
        message: "Finish onboarding verification before changing plans",
      });
    }

    if (plan.id === "starter") {
      restaurant.subscription = { ...restaurant.subscription, planId: "starter", status: "active" };
      await restaurant.save();
      return res.json({ url: null, plan });
    }

    if (!plan.paystackPlanCode) {
      return res.status(500).json({
        message: `${plan.name} plan is not fully configured yet — missing Paystack plan code`,
      });
    }
    if (!email) {
      return res.status(400).json({ message: "email is required to start a subscription" });
    }

    const session = await Paystack.initializeTransaction({
      email,
      amountKobo: plan.priceCents,
      currency: "ZAR",
      reference: `sub_${restaurant._id.toString()}_${Date.now()}`,
      callbackUrl: `${FRONTEND_URL}/manage-restaurant?billing=success`,
      plan: plan.paystackPlanCode,
      metadata: { type: "subscription", restaurantId: restaurant._id.toString(), planId: plan.id },
    });

    res.json({ url: session.authorization_url });
  } catch (error) {
    console.error("Error subscribing to plan:", error);
    res.status(500).json({ message: "Unable to start subscription checkout" });
  }
};

const cancelSubscription = async (req: Request, res: Response) => {
  try {
    const restaurant = await Restaurant.findOne({ user: req.userId });
    if (!restaurant) {
      return res.status(404).json({ message: "restaurant not found" });
    }

    const { paystackSubscriptionCode, paystackEmailToken } = restaurant.subscription || {};
    if (paystackSubscriptionCode && paystackEmailToken) {
      await Paystack.disableSubscription(paystackSubscriptionCode, paystackEmailToken);
    }

    restaurant.subscription = { ...restaurant.subscription, status: "cancelled" };
    await restaurant.save();

    res.json(restaurant.subscription);
  } catch (error) {
    console.error("Error cancelling subscription:", error);
    res.status(500).json({ message: "Unable to cancel subscription" });
  }
};

export default {
  getPlans,
  validateDiscountCode,
  getMySubscription,
  startOnboardingPlan,
  subscribeToPlan,
  cancelSubscription,
};
