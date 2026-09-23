import { Request, Response } from "express";
import Restaurant from "../models/restaurant";
import Order from "../models/order";
import * as Paystack from "../services/payments/PaystackClient";
import { generateOrderReference, generateCollectionReference } from "../utils/reference";
import { isRestaurantCurrentlyBusy } from "../utils/busyMode";
import {
  CURRENCY,
  calculateLowOrderFee,
  calculateDeliveryFacilitationFee,
} from "../config/fees";

const FRONTEND_URL = process.env.FRONTEND_URL as string;

const ACTIVE_STATUSES = [
  "pending",
  "accepted",
  "preparing",
  "readyForCollection",
  "readyForDelivery",
  "collected",
  "outForDelivery",
  "delivered",
  "completed",
];

const getMyOrders = async (req: Request, res: Response) => {
  try {
    const orders = await Order.find({
      user: req.userId,
      status: { $in: ACTIVE_STATUSES },
    })
      .populate("restaurant")
      .populate("user")
      .populate("delivery")
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "something went wrong" });
  }
};

type CheckoutSessionRequest = {
  cartItems: {
    menuItemId: string;
    name: string;
    quantity: string;
  }[];
  deliveryDetails: {
    email: string;
    name: string;
    phoneNumber?: string;
    addressLine1: string;
    city: string;
  };
  restaurantId: string;
  // "delivery" (default) uses an on-demand courier provider (Uber Direct
  // first). "collection" skips delivery/courier fees entirely.
  fulfillmentType?: "collection" | "delivery";
};

/**
 * Creates the order (unpaid) and a Paystack checkout session for it. Order
 * payments split automatically to the restaurant's Paystack subaccount
 * when one is configured (see BankController) — Munchmap's commission
 * percentage is baked into the subaccount, not recalculated per-order.
 */
const createCheckoutSession = async (req: Request, res: Response) => {
  try {
    const checkoutSessionRequest: CheckoutSessionRequest = req.body;
    const fulfillmentType = checkoutSessionRequest.fulfillmentType || "delivery";

    const restaurant = await Restaurant.findById(
      checkoutSessionRequest.restaurantId
    );

    if (!restaurant) {
      throw new Error("Restaurant not found");
    }

    if (!restaurant.verification?.isLive) {
      return res.status(403).json({
        message: "This restaurant isn't accepting orders yet — verification is still in progress",
      });
    }

    if (isRestaurantCurrentlyBusy(restaurant.busyMode)) {
      return res.status(403).json({
        message:
          restaurant.busyMode?.message ||
          "This restaurant isn't taking new orders right now — please try again shortly.",
        busyUntil: restaurant.busyMode?.busyUntil,
      });
    }

    const menuItems = restaurant.menuItems as Array<{ _id: unknown; price: number }>;
    let subtotalAmount = 0;
    for (const cartItem of checkoutSessionRequest.cartItems) {
      const menuItem = menuItems.find(
        (m) => String(m._id) === String(cartItem.menuItemId)
      );
      const price = menuItem ? menuItem.price : 0;
      subtotalAmount += price * parseInt(String(cartItem.quantity), 10);
    }

    const deliveryFee =
      fulfillmentType === "delivery" ? Number(restaurant.deliveryPrice) : 0;
    const lowOrderFee = calculateLowOrderFee(subtotalAmount);
    const deliveryFacilitationFee = calculateDeliveryFacilitationFee(fulfillmentType);
    const totalAmount =
      subtotalAmount + deliveryFee + lowOrderFee + deliveryFacilitationFee;

    const orderReference = generateOrderReference();

    const newOrder = new Order({
      restaurant: restaurant,
      user: req.userId,
      orderReference,
      fulfillmentType,
      collectionReference:
        fulfillmentType === "collection" ? generateCollectionReference() : undefined,
      status: "pending",
      paymentStatus: "unpaid",
      deliveryDetails: checkoutSessionRequest.deliveryDetails,
      cartItems: checkoutSessionRequest.cartItems,
      subtotalAmount,
      deliveryFee,
      lowOrderFee,
      deliveryFacilitationFee,
      totalAmount,
      createdAt: new Date(),
    });

    const session = await Paystack.initializeTransaction({
      email: checkoutSessionRequest.deliveryDetails.email,
      amountKobo: totalAmount,
      currency: CURRENCY.toUpperCase(),
      reference: orderReference,
      callbackUrl: `${FRONTEND_URL}/order-status?success=true`,
      subaccount: restaurant.bankDetails?.subaccountCode,
      bearer: "account", // Munchmap absorbs Paystack's own transaction fee
      metadata: {
        type: "order",
        orderId: newOrder._id.toString(),
        restaurantId: restaurant._id.toString(),
      },
    });

    newOrder.paymentReference = session.reference;
    await newOrder.save();

    res.json({ url: session.authorization_url });
  } catch (error: any) {
    console.log(error);
    res.status(500).json({ message: error.message || "Error creating checkout session" });
  }
};

export default {
  getMyOrders,
  createCheckoutSession,
};
