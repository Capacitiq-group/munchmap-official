import mongoose from "mongoose";

// Munchmap does not run its own courier fleet. This model is the internal,
// provider-agnostic representation of "a delivery" described in the
// Delivery Provider Abstraction Layer: Munchmap Order -> Delivery Service
// Layer -> Provider (Uber Direct / Lalamove / ...) -> Courier.
//
// Every provider adapter reads/writes this shape. Nothing else in the app
// should need to know which provider fulfilled a given delivery.

export type DeliveryProviderName = "uber_direct" | "lalamove" | "mock";

export type DeliveryStatus =
  | "quoted"
  | "requested"
  | "courier_assigned"
  | "en_route_to_pickup"
  | "arrived_at_pickup"
  | "picked_up"
  | "en_route_to_dropoff"
  | "arrived_at_dropoff"
  | "delivered"
  | "cancelled"
  | "failed";

const addressSchema = new mongoose.Schema(
  {
    name: String,
    phoneNumber: String,
    addressLine1: { type: String, required: true },
    city: { type: String, required: true },
    notes: String,
  },
  { _id: false }
);

const webhookEventSchema = new mongoose.Schema(
  {
    provider: { type: String, required: true },
    eventType: { type: String, required: true },
    status: String,
    receivedAt: { type: Date, default: Date.now },
    payload: mongoose.Schema.Types.Mixed,
  },
  { _id: false }
);

const deliverySchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true,
    },
    provider: {
      type: String,
      enum: ["uber_direct", "lalamove", "mock"],
      required: true,
    },
    providerDeliveryId: { type: String, index: true },
    pickupAddress: { type: addressSchema, required: true },
    customerAddress: { type: addressSchema, required: true },
    deliveryFee: { type: Number, default: 0 }, // integer cents, courier's own fee
    status: {
      type: String,
      enum: [
        "quoted",
        "requested",
        "courier_assigned",
        "en_route_to_pickup",
        "arrived_at_pickup",
        "picked_up",
        "en_route_to_dropoff",
        "arrived_at_dropoff",
        "delivered",
        "cancelled",
        "failed",
      ],
      default: "quoted",
    },
    quoteId: String, // provider quotation reference, when the provider requires one
    eta: Date,
    courier: {
      name: String,
      phoneNumber: String,
      vehicleType: String,
      location: {
        lat: Number,
        lng: Number,
      },
    },
    trackingUrl: String,
    proofOfDeliveryUrl: String,
    cancellationState: {
      cancelled: { type: Boolean, default: false },
      reason: String,
      cancelledAt: Date,
    },
    failureState: {
      failed: { type: Boolean, default: false },
      reason: String,
      failedAt: Date,
    },
    webhookEvents: { type: [webhookEventSchema], default: [] },
  },
  { timestamps: true }
);

const Delivery = mongoose.model("Delivery", deliverySchema);
export default Delivery;
