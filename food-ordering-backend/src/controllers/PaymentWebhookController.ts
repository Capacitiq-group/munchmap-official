import { Request, Response } from "express";
import mongoose from "mongoose";
import Order from "../models/order";
import Restaurant from "../models/restaurant";
import * as Paystack from "../services/payments/PaystackClient";
import DeliveryService from "../services/delivery/DeliveryService";
import { PLATFORM_COMMISSION_PERCENTAGE } from "../config/fees";

// Every restaurant-order payment and every subscription billing event
// arrives here as one Paystack webhook stream. This route is mounted with
// express.raw() upstream so `req.body` is the exact bytes Paystack signed.

const handleChargeSuccessForOrder = async (data: any) => {
  const orderId = data.metadata?.orderId;
  if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
    console.error(`Paystack charge.success missing/invalid orderId in metadata: ${orderId}`);
    return;
  }

  const order = await Order.findById(orderId).populate("restaurant");
  if (!order) {
    console.error(`Order not found for Paystack charge: ${orderId}`);
    return;
  }

  // Idempotency: Paystack may resend webhooks.
  if (order.paymentStatus === "paid") return;

  order.totalAmount = data.amount ?? order.totalAmount;
  order.paymentStatus = "paid";
  order.paymentReference = data.reference;
  order.status = "pending"; // paid, awaiting restaurant confirmation

  // Record the internal reconciliation split. Paystack's own subaccount
  // split works on the whole transaction amount by percentage_charge —
  // mirror that exact math here so this ledger entry matches what
  // Paystack will actually settle, rather than re-deriving it from our
  // subtotal/fee breakdown (which Paystack's split has no visibility into).
  const restaurant = order.restaurant as any;
  if (restaurant?.bankDetails?.subaccountCode) {
    const commissionPct = PLATFORM_COMMISSION_PERCENTAGE;
    order.platformShareAmount = Math.round((order.totalAmount || 0) * (commissionPct / 100));
    order.restaurantShareAmount = (order.totalAmount || 0) - order.platformShareAmount;
  } else {
    // No payout account set up yet — the whole charge sat in Munchmap's
    // main balance and needs manual settlement once they configure one.
    order.platformShareAmount = order.totalAmount || 0;
    order.restaurantShareAmount = 0;
  }

  await order.save();

  if (order.fulfillmentType === "delivery") {
    try {
      await DeliveryService.createDeliveryForOrder(order._id.toString());
    } catch (deliveryError) {
      console.error(`Failed to create delivery for order ${orderId}:`, deliveryError);
    }
  }
};

const handleChargeSuccessForSubscription = async (data: any) => {
  const restaurantId = data.metadata?.restaurantId;
  const planId = data.metadata?.planId;
  const promoCode = data.metadata?.promoCode;
  if (!restaurantId || !mongoose.Types.ObjectId.isValid(restaurantId)) {
    console.error(`Paystack subscription charge missing/invalid restaurantId: ${restaurantId}`);
    return;
  }

  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) return;

  restaurant.subscription = {
    ...restaurant.subscription,
    planId: planId || restaurant.subscription?.planId || "starter",
    status: "active",
    paystackCustomerCode: data.customer?.customer_code || restaurant.subscription?.paystackCustomerCode,
    // A promo-code charge is a one-off transaction, not a Paystack `plan`
    // subscription, so there's no subscription.create webhook coming for
    // it — mark the promo window here instead.
    ...(promoCode
      ? {
          isPromoPeriod: true,
          promoCode,
          promoAppliesUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        }
      : { isPromoPeriod: false }),
  };
  await restaurant.save();
};

/** subscription.create carries the actual subscription_code/email_token we need to later cancel it. */
const handleSubscriptionCreate = async (data: any) => {
  const customerCode = data.customer?.customer_code;
  if (!customerCode) return;

  const restaurant = await Restaurant.findOne({
    "subscription.paystackCustomerCode": customerCode,
  });
  if (!restaurant) {
    console.error(`No restaurant found for Paystack customer ${customerCode}`);
    return;
  }

  restaurant.subscription = {
    ...restaurant.subscription,
    status: "active",
    paystackSubscriptionCode: data.subscription_code,
    paystackEmailToken: data.email_token,
    currentPeriodEnd: data.next_payment_date ? new Date(data.next_payment_date) : undefined,
  };
  await restaurant.save();
};

const handleSubscriptionDisable = async (data: any) => {
  const subscriptionCode = data.subscription_code;
  if (!subscriptionCode) return;

  const restaurant = await Restaurant.findOne({
    "subscription.paystackSubscriptionCode": subscriptionCode,
  });
  if (!restaurant) return;

  restaurant.subscription = { ...restaurant.subscription, status: "cancelled" };
  await restaurant.save();
};

const handleInvoicePaymentFailed = async (data: any) => {
  const customerCode = data.customer?.customer_code;
  if (!customerCode) return;

  const restaurant = await Restaurant.findOne({
    "subscription.paystackCustomerCode": customerCode,
  });
  if (!restaurant) return;

  restaurant.subscription = { ...restaurant.subscription, status: "past_due" };
  await restaurant.save();
};

/**
 * ONBOARDING PREAUTH FLOW — these three events replace charge.success for
 * the onboarding plan-selection step (see SubscriptionController.startOnboardingPlan).
 * Reaching "reserve.success" means the restaurant has completed every
 * onboarding step (profile, KYC/KYB started, payout details, plan+card) —
 * that's the moment they become visible to admin review, NOT the moment
 * they're charged.
 */
const handlePreauthReserveSuccess = async (data: any) => {
  const restaurantId = data.metadata?.restaurantId;
  if (!restaurantId || !mongoose.Types.ObjectId.isValid(restaurantId)) return;

  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) return;

  restaurant.verification = {
    ...restaurant.verification,
    paystackPreauthStatus: "authorized",
    overallStatus:
      restaurant.verification?.overallStatus === "rejected"
        ? "pending_review" // a resubmission after rejection
        : "pending_review",
    submittedAt: restaurant.verification?.submittedAt || new Date(),
  };
  await restaurant.save();
};

const handlePreauthReserveFailed = async (data: any) => {
  const restaurantId = data.metadata?.restaurantId;
  if (!restaurantId || !mongoose.Types.ObjectId.isValid(restaurantId)) return;

  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) return;

  restaurant.verification = { ...restaurant.verification, paystackPreauthStatus: "failed" };
  await restaurant.save();
};

/** Fired once AdminController.approveRestaurant calls capturePreauthorization. */
const handlePreauthCaptureSuccess = async (data: any) => {
  const restaurant = await Restaurant.findOne({
    "verification.paystackPreauthReference": data.reference,
  });
  if (!restaurant) return;

  restaurant.verification.paystackPreauthStatus = "captured";
  restaurant.verification.isLive = true;
  restaurant.verification.overallStatus = "approved";

  restaurant.subscription = {
    ...restaurant.subscription,
    planId: restaurant.verification.pendingPlanId || "starter",
    status: "active",
    paystackCustomerCode: data.customer?.customer_code,
  };

  await restaurant.save();
};

const handlePreauthCaptureFailed = async (data: any) => {
  const restaurant = await Restaurant.findOne({
    "verification.paystackPreauthReference": data.reference,
  });
  if (!restaurant) return;

  restaurant.verification.paystackPreauthStatus = "failed";
  restaurant.verification.overallStatus = "rejected";
  restaurant.verification.rejectionReason =
    "We approved your verification, but the payment hold could not be charged. Please update your card and try again.";
  await restaurant.save();
};

/** Fired when AdminController.rejectRestaurant releases the hold instead of capturing it. */
const handlePreauthReleaseSuccess = async (data: any) => {
  const restaurant = await Restaurant.findOne({
    "verification.paystackPreauthReference": data.reference,
  });
  if (!restaurant) return;

  restaurant.verification.paystackPreauthStatus = "released";
  await restaurant.save();
};

/**
 * Refunds are async on Paystack's side — RefundController only ever marks
 * a refund "pending" when it's requested; these webhooks are the source
 * of truth for whether it actually went through.
 */
const handleRefundProcessed = async (data: any) => {
  const order = await Order.findOne({ "refunds.paystackRefundId": data.id });
  if (!order) return;

  const refund = order.refunds.find((r: any) => r.paystackRefundId === data.id);
  if (!refund || refund.status === "processed") return; // idempotency

  refund.status = "processed";
  refund.processedAt = new Date();

  order.totalRefundedAmount = order.refunds
    .filter((r: any) => r.status === "processed")
    .reduce((sum: number, r: any) => sum + r.amount, 0);

  order.paymentStatus =
    order.totalRefundedAmount >= (order.totalAmount || 0) ? "refunded" : "partially_refunded";

  await order.save();
};

const handleRefundFailed = async (data: any) => {
  const order = await Order.findOne({ "refunds.paystackRefundId": data.id });
  if (!order) return;

  const refund = order.refunds.find((r: any) => r.paystackRefundId === data.id);
  if (!refund) return;

  refund.status = "failed";
  await order.save();
};

const receiveWebhook = async (req: Request, res: Response) => {
  const signature = req.headers["x-paystack-signature"] as string | undefined;
  const rawBody: Buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body));

  if (!Paystack.verifyWebhookSignature(rawBody, signature)) {
    return res.status(401).json({ message: "Invalid webhook signature" });
  }

  let event: { event: string; data: any };
  try {
    event = JSON.parse(rawBody.toString("utf8"));
  } catch {
    return res.status(400).json({ message: "Invalid webhook payload" });
  }

  try {
    switch (event.event) {
      case "charge.success":
        if (event.data.metadata?.type === "subscription") {
          await handleChargeSuccessForSubscription(event.data);
        } else {
          await handleChargeSuccessForOrder(event.data);
        }
        break;
      case "subscription.create":
        await handleSubscriptionCreate(event.data);
        break;
      case "subscription.disable":
        await handleSubscriptionDisable(event.data);
        break;
      case "invoice.payment_failed":
        await handleInvoicePaymentFailed(event.data);
        break;
      case "preauthorization.reserve.success":
        await handlePreauthReserveSuccess(event.data);
        break;
      case "preauthorization.reserve.failed":
        await handlePreauthReserveFailed(event.data);
        break;
      case "preauthorization.capture.success":
        await handlePreauthCaptureSuccess(event.data);
        break;
      case "preauthorization.capture.failed":
        await handlePreauthCaptureFailed(event.data);
        break;
      case "preauthorization.release.success":
        await handlePreauthReleaseSuccess(event.data);
        break;
      case "refund.processed":
        await handleRefundProcessed(event.data);
        break;
      case "refund.failed":
        await handleRefundFailed(event.data);
        break;
      default:
        // Unhandled event types are fine to ignore.
        break;
    }
  } catch (error) {
    console.error(`Error processing Paystack webhook (${event.event}):`, error);
    // Still 200 — Paystack retries on non-2xx, and we've logged for follow-up.
  }

  res.status(200).send();
};

export default { receiveWebhook };
