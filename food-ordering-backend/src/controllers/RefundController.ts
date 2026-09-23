import { Request, Response } from "express";
import Order from "../models/order";
import Restaurant from "../models/restaurant";
import User from "../models/user";
import * as Paystack from "../services/payments/PaystackClient";

/**
 * Refund an order, in full or in part. Either the restaurant that owns
 * the order, or a Munchmap admin (for dispute resolution), can trigger
 * this. Paystack refunds are asynchronous — this only ever sets the
 * refund to "pending"; PaymentWebhookController's refund.processed /
 * refund.failed handlers are the actual source of truth.
 *
 * NB: for orders paid with a subaccount split, Paystack refunds from
 * Munchmap's main balance and reverses the subaccount's share where it
 * hasn't already settled. If the restaurant's portion has already been
 * paid out to their bank, Paystack may require manual recovery from the
 * restaurant rather than doing it automatically — that reconciliation
 * step isn't something this endpoint can guarantee, only Paystack's own
 * dashboard/support can confirm it for a given case.
 */
const createRefund = async (req: Request, res: Response) => {
  try {
    const { orderId } = req.params;
    const { amount, reason } = req.body as { amount?: number; reason: string };

    if (!reason) {
      return res.status(400).json({ message: "reason is required" });
    }

    const order = await Order.findById(orderId).populate("restaurant");
    if (!order) {
      return res.status(404).json({ message: "order not found" });
    }

    const requester = await User.findById(req.userId);
    const restaurant = order.restaurant as any;
    const isOwner = restaurant?.user?.toString() === req.userId;
    const isAdmin = requester?.isAdmin;
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "Not authorized to refund this order" });
    }

    if (order.paymentStatus !== "paid" && order.paymentStatus !== "partially_refunded") {
      return res.status(400).json({ message: `Order is ${order.paymentStatus}, nothing to refund` });
    }

    const alreadyRefunded = order.totalRefundedAmount || 0;
    const refundableAmount = (order.totalAmount || 0) - alreadyRefunded;
    const requestedAmount = amount ?? refundableAmount;

    if (requestedAmount <= 0 || requestedAmount > refundableAmount) {
      return res.status(400).json({
        message: `Amount must be between 1 and ${refundableAmount} cents (already refunded: ${alreadyRefunded})`,
      });
    }

    const result = await Paystack.createRefund({
      transactionReference: order.paymentReference as string,
      // Omit amount entirely for a full refund of the original charge —
      // Paystack refunds only the remaining transaction amount either way.
      amountKobo: requestedAmount < refundableAmount ? requestedAmount : undefined,
      merchantNote: reason,
    });

    order.refunds.push({
      paystackRefundId: result.id,
      amount: requestedAmount,
      reason,
      status: "pending",
      initiatedBy: req.userId as any,
      initiatedAt: new Date(),
    } as any);
    await order.save();

    res.json({ message: "Refund requested", refundId: result.id, status: result.status });
  } catch (error: any) {
    console.error("Error creating refund:", error);
    res.status(500).json({ message: error.message || "Unable to process refund" });
  }
};

export default { createRefund };
