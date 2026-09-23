import { Request, Response } from "express";
import Order from "../models/order";
import Restaurant from "../models/restaurant";
import * as Paystack from "../services/payments/PaystackClient";

/**
 * "Available" vs "pending" balance, reconciled from two independent
 * sources:
 *  - totalEarned: our own ledger — sum of restaurantShareAmount (net of
 *    any refunds, which come out of the restaurant's share first, matching
 *    how Paystack itself reverses subaccount splits) across every paid order.
 *  - settledAmount: what Paystack's Settlement API reports as actually
 *    paid into the restaurant's bank account so far.
 *  - pendingAmount: the difference — money Munchmap has recorded as owed
 *    but Paystack hasn't settled yet (still in Paystack's own T+1/weekly/
 *    monthly settlement cycle for that subaccount).
 *
 * This is a reconciliation approximation, not a guarantee: Paystack's
 * settlement totals can include their own fee adjustments this ledger
 * doesn't model. Treat a persistent, large mismatch as a signal to check
 * the Paystack dashboard directly, not as this endpoint being wrong.
 */
const computeBalance = async (restaurant: any) => {
  const paidOrders = await Order.find({
    restaurant: restaurant._id,
    paymentStatus: { $in: ["paid", "partially_refunded", "refunded"] },
  }).select("restaurantShareAmount totalRefundedAmount");

  const totalEarned = paidOrders.reduce((sum, order) => {
    const net = Math.max(0, (order.restaurantShareAmount || 0) - (order.totalRefundedAmount || 0));
    return sum + net;
  }, 0);

  let settledAmount = 0;
  if (restaurant.bankDetails?.subaccountId) {
    try {
      const settlements = await Paystack.listSettlements({
        subaccountId: restaurant.bankDetails.subaccountId,
        status: "success",
      });
      settledAmount = settlements.reduce((sum, s) => sum + s.total_amount, 0);
    } catch (error) {
      console.error("Error fetching settlements for balance:", error);
      // Fall through with settledAmount = 0 rather than failing the whole
      // request — the totalEarned figure is still useful on its own.
    }
  }

  return {
    totalEarned,
    settledAmount,
    pendingAmount: Math.max(0, totalEarned - settledAmount),
    hasPayoutAccount: !!restaurant.bankDetails?.subaccountId,
  };
};

const getMyBalance = async (req: Request, res: Response) => {
  try {
    const restaurant = await Restaurant.findOne({ user: req.userId });
    if (!restaurant) {
      return res.status(404).json({ message: "restaurant not found" });
    }
    res.json(await computeBalance(restaurant));
  } catch (error) {
    console.error("Error computing balance:", error);
    res.status(500).json({ message: "Unable to compute balance" });
  }
};

const getMyPayouts = async (req: Request, res: Response) => {
  try {
    const restaurant = await Restaurant.findOne({ user: req.userId });
    if (!restaurant) {
      return res.status(404).json({ message: "restaurant not found" });
    }
    if (!restaurant.bankDetails?.subaccountId) {
      return res.json([]);
    }
    const settlements = await Paystack.listSettlements({
      subaccountId: restaurant.bankDetails.subaccountId,
    });
    res.json(settlements);
  } catch (error) {
    console.error("Error fetching payouts:", error);
    res.status(500).json({ message: "Unable to fetch payout records" });
  }
};

// ---- Admin equivalents ----

const getRestaurantBalanceAdmin = async (req: Request, res: Response) => {
  try {
    const restaurant = await Restaurant.findById(req.params.restaurantId);
    if (!restaurant) {
      return res.status(404).json({ message: "restaurant not found" });
    }
    res.json(await computeBalance(restaurant));
  } catch (error) {
    console.error("Error computing balance:", error);
    res.status(500).json({ message: "Unable to compute balance" });
  }
};

const getRestaurantPayoutsAdmin = async (req: Request, res: Response) => {
  try {
    const restaurant = await Restaurant.findById(req.params.restaurantId);
    if (!restaurant) {
      return res.status(404).json({ message: "restaurant not found" });
    }
    if (!restaurant.bankDetails?.subaccountId) {
      return res.json([]);
    }
    const settlements = await Paystack.listSettlements({
      subaccountId: restaurant.bankDetails.subaccountId,
    });
    res.json(settlements);
  } catch (error) {
    console.error("Error fetching payouts:", error);
    res.status(500).json({ message: "Unable to fetch payout records" });
  }
};

export default {
  getMyBalance,
  getMyPayouts,
  getRestaurantBalanceAdmin,
  getRestaurantPayoutsAdmin,
};
