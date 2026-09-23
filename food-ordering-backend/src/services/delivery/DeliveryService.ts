import { Request } from "express";
import Delivery, { DeliveryProviderName } from "../../models/delivery";
import Order from "../../models/order";
import { DeliveryProvider, DeliveryAddress } from "./types";
import UberDirectProvider from "./providers/UberDirectProvider";
import MockOnDemandProvider from "./providers/MockOnDemandProvider";

// This is the "Delivery Service Layer" from the Munchmap delivery
// strategy: Munchmap Order -> Delivery Service Layer -> Provider -> Courier.
// Controllers and the order lifecycle should only ever talk to this class,
// never to a provider directly, so Munchmap is never technically locked
// into one courier network.

const providers: DeliveryProvider[] = [new UberDirectProvider(), new MockOnDemandProvider()];

/** Priority order: prefer Uber Direct, fall back to whatever else is configured. */
const PROVIDER_PRIORITY: DeliveryProviderName[] = ["uber_direct", "lalamove", "mock"];

const getActiveProvider = (): DeliveryProvider => {
  const forced = process.env.DELIVERY_PROVIDER as DeliveryProviderName | undefined;
  if (forced) {
    const match = providers.find((p) => p.name === forced);
    if (match) return match;
  }

  for (const name of PROVIDER_PRIORITY) {
    const candidate = providers.find((p) => p.name === name && p.isConfigured());
    if (candidate) return candidate;
  }

  // Always resolves: MockOnDemandProvider.isConfigured() is always true.
  return providers[providers.length - 1];
};

const getProviderByName = (name: DeliveryProviderName): DeliveryProvider | undefined =>
  providers.find((p) => p.name === name);

const buildAddresses = (order: InstanceType<typeof Order>) => {
  // restaurant is populated by the caller before this is invoked.
  const restaurant = order.restaurant as any;

  const pickup: DeliveryAddress = {
    name: restaurant?.restaurantName || "Restaurant",
    // Real street address when the restaurant has set one (Manage
    // Restaurant > Settings) — falls back to just the city, which is not
    // an actual pickup point and will produce a poor/failed Uber Direct
    // quote. Restaurants should be encouraged to fill this in.
    addressLine1: restaurant?.address?.streetAddress || restaurant?.city || "",
    city: restaurant?.city || "",
    phoneNumber: restaurant?.phoneNumber || undefined,
  };

  const dropoff: DeliveryAddress = {
    name: order.deliveryDetails.name,
    addressLine1: order.deliveryDetails.addressLine1,
    city: order.deliveryDetails.city,
    phoneNumber: (order.deliveryDetails as any).phoneNumber || undefined,
  };

  return { pickup, dropoff };
};

/** Get a delivery quote for a not-yet-created order (used at checkout). */
export const quoteDelivery = async (params: {
  pickup: DeliveryAddress;
  dropoff: DeliveryAddress;
}) => {
  const provider = getActiveProvider();
  const quote = await provider.getQuote(params);
  return { provider: provider.name, ...quote };
};

/**
 * Request a courier for a paid order. Creates the internal Delivery record
 * and links it back onto the Order. Idempotent: if the order already has a
 * delivery, it is returned rather than duplicated.
 */
export const createDeliveryForOrder = async (orderId: string) => {
  const order = await Order.findById(orderId).populate("restaurant");
  if (!order) throw new Error("Order not found");
  if (order.fulfillmentType !== "delivery") {
    throw new Error("Order is not a delivery order");
  }
  if (order.delivery) {
    return Delivery.findById(order.delivery);
  }

  const provider = getActiveProvider();
  const { pickup, dropoff } = buildAddresses(order);

  const result = await provider.createDelivery({
    orderId: order._id.toString(),
    orderReference: order.orderReference || order._id.toString(),
    pickup,
    dropoff,
    manifestItems: order.cartItems.map((item) => ({
      name: item.name,
      quantity: item.quantity,
    })),
  });

  const delivery = await Delivery.create({
    order: order._id,
    provider: provider.name,
    providerDeliveryId: result.providerDeliveryId,
    pickupAddress: pickup,
    customerAddress: dropoff,
    deliveryFee: result.fee,
    status: result.status,
    trackingUrl: result.trackingUrl,
    eta: result.eta,
  });

  order.delivery = delivery._id;
  await order.save();

  return delivery;
};

export const cancelDeliveryForOrder = async (orderId: string, reason: string) => {
  const order = await Order.findById(orderId);
  if (!order?.delivery) return;

  const delivery = await Delivery.findById(order.delivery);
  if (!delivery) return;

  const provider = getProviderByName(delivery.provider as DeliveryProviderName);
  if (provider) {
    await provider.cancelDelivery(delivery.providerDeliveryId as string, reason);
  }

  delivery.status = "cancelled";
  delivery.cancellationState = { cancelled: true, reason, cancelledAt: new Date() };
  await delivery.save();
};

/**
 * Handle an inbound webhook for a given provider name (from the route
 * path, e.g. /api/delivery/webhook/uber_direct). Verifies the signature,
 * normalises the event, and syncs it onto the internal Delivery + Order.
 */
export const handleProviderWebhook = async (
  providerName: DeliveryProviderName,
  req: Request
) => {
  const provider = getProviderByName(providerName);
  if (!provider) throw new Error(`Unknown delivery provider: ${providerName}`);

  if (!provider.verifyWebhook(req)) {
    const err: any = new Error("Invalid webhook signature");
    err.statusCode = 401;
    throw err;
  }

  const event = provider.parseWebhookEvent(req);
  if (!event) return; // event we don't need to act on

  const delivery = await Delivery.findOne({
    provider: providerName,
    providerDeliveryId: event.providerDeliveryId,
  });
  if (!delivery) return;

  delivery.status = event.status;
  if (event.courier) delivery.courier = event.courier as any;
  if (event.trackingUrl) delivery.trackingUrl = event.trackingUrl;
  if (event.proofOfDeliveryUrl) delivery.proofOfDeliveryUrl = event.proofOfDeliveryUrl;
  if (event.status === "failed") {
    delivery.failureState = {
      failed: true,
      reason: event.failureReason,
      failedAt: new Date(),
    };
  }
  delivery.webhookEvents.push({
    provider: providerName,
    eventType: event.eventType,
    status: event.status,
    payload: event.raw,
  } as any);
  await delivery.save();

  // Reflect courier-confirmed milestones back onto the order lifecycle.
  const order = await Order.findById(delivery.order);
  if (order) {
    if (event.status === "picked_up" || event.status === "en_route_to_dropoff") {
      order.status = "outForDelivery";
    } else if (event.status === "delivered") {
      order.status = "delivered";
    } else if (event.status === "failed" || event.status === "cancelled") {
      order.status = "disputed";
    }
    await order.save();
  }

  return delivery;
};

export default {
  quoteDelivery,
  createDeliveryForOrder,
  cancelDeliveryForOrder,
  handleProviderWebhook,
};
