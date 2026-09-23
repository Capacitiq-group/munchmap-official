import mongoose from "mongoose";

// Order lifecycle per the Munchmap order-lifecycle spec.
export const ORDER_STATUSES = [
  "pending", // created, awaiting/just completed payment; awaiting restaurant confirmation
  "accepted",
  "preparing",
  "readyForCollection",
  "readyForDelivery",
  "collected",
  "outForDelivery",
  "delivered",
  "completed",
  "cancelled",
  "disputed",
] as const;

export type OrderStatusType = (typeof ORDER_STATUSES)[number];

const orderSchema = new mongoose.Schema({
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: "Restaurant" },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

  // Customer-facing references. Never expose the raw Mongo _id as "the"
  // order reference -- this is what support/collection/dispute flows use.
  orderReference: { type: String, unique: true, sparse: true, index: true },

  fulfillmentType: {
    type: String,
    enum: ["collection", "delivery"],
    default: "delivery",
  },

  // Present only for fulfillmentType === "collection". Unique + hard to
  // guess; verified by the restaurant at handover.
  collectionReference: { type: String, sparse: true, index: true },

  deliveryDetails: {
    email: { type: String, required: true },
    name: { type: String, required: true },
    phoneNumber: String, // used as the courier's dropoff contact for delivery orders
    addressLine1: { type: String, required: true },
    city: { type: String, required: true },
  },
  cartItems: [
    {
      menuItemId: { type: String, required: true },
      quantity: { type: Number, required: true },
      name: { type: String, required: true },
    },
  ],

  // Fee breakdown, all integer cents. totalAmount = sum of all of these.
  subtotalAmount: { type: Number, default: 0 },
  deliveryFee: { type: Number, default: 0 }, // courier's own fee, paid by customer
  lowOrderFee: { type: Number, default: 0 },
  deliveryFacilitationFee: { type: Number, default: 0 }, // Munchmap platform fee
  totalAmount: Number,

  // Set once payment succeeds, from totalAmount split by the restaurant's
  // Paystack subaccount commission percentage at the time — this is what
  // Paystack actually splits into the restaurant's settlement vs
  // Munchmap's main balance. Used for the internal reconciliation ledger
  // (PayoutController) independent of what Paystack's Settlement API
  // reports, since that only shows batched settlements, not per-order detail.
  restaurantShareAmount: { type: Number, default: 0 },
  platformShareAmount: { type: Number, default: 0 },

  paymentStatus: {
    type: String,
    enum: ["unpaid", "paid", "refunded", "partially_refunded"],
    default: "unpaid",
  },
  paymentReference: String, // Paystack transaction reference

  // A single order can be partially refunded more than once (goodwill
  // credit now, a second dispute-driven refund later) — kept as a list
  // rather than a single field.
  refunds: [
    {
      paystackRefundId: Number,
      amount: { type: Number, required: true },
      reason: { type: String, required: true },
      status: {
        type: String,
        enum: ["pending", "processed", "failed"],
        default: "pending",
      },
      initiatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      initiatedAt: { type: Date, default: Date.now },
      processedAt: Date,
    },
  ],
  totalRefundedAmount: { type: Number, default: 0 }, // denormalized sum of processed refunds

  status: {
    type: String,
    enum: ORDER_STATUSES,
    default: "pending",
  },

  // Linked internal Delivery record (see models/delivery.ts). Only set
  // once a delivery has actually been requested from a provider.
  delivery: { type: mongoose.Schema.Types.ObjectId, ref: "Delivery" },

  cancellation: {
    cancelled: { type: Boolean, default: false },
    reason: String,
    cancelledAt: Date,
  },

  createdAt: { type: Date, default: Date.now },
});

const Order = mongoose.model("Order", orderSchema);
export default Order;
