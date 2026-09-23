import { Request } from "express";
import { DeliveryProviderName, DeliveryStatus } from "../../models/delivery";

export type DeliveryAddress = {
  name: string;
  phoneNumber?: string;
  addressLine1: string;
  city: string;
  notes?: string;
};

export type QuoteRequest = {
  pickup: DeliveryAddress;
  dropoff: DeliveryAddress;
};

export type QuoteResult = {
  quoteId?: string;
  feeCents: number;
  currency: string;
  estimatedPickupAt?: Date;
  estimatedDropoffAt?: Date;
  raw?: unknown;
};

export type CreateDeliveryRequest = {
  orderId: string;
  orderReference: string;
  quoteId?: string;
  pickup: DeliveryAddress;
  dropoff: DeliveryAddress;
  manifestItems: { name: string; quantity: number }[];
};

export type CreateDeliveryResult = {
  providerDeliveryId: string;
  status: DeliveryStatus;
  fee: number;
  trackingUrl?: string;
  eta?: Date;
  raw?: unknown;
};

export type NormalizedWebhookEvent = {
  providerDeliveryId: string;
  eventType: string;
  status: DeliveryStatus;
  courier?: {
    name?: string;
    phoneNumber?: string;
    vehicleType?: string;
    location?: { lat: number; lng: number };
  };
  trackingUrl?: string;
  proofOfDeliveryUrl?: string;
  failureReason?: string;
  raw: unknown;
};

/**
 * Every on-demand delivery provider (Uber Direct, Lalamove, Bob Go, ...)
 * implements this interface. Nothing outside DeliveryService should ever
 * import a concrete provider directly -- that is the whole point of the
 * abstraction layer described in the Munchmap delivery strategy: Munchmap
 * should not be technically dependent on any single courier network.
 */
export interface DeliveryProvider {
  readonly name: DeliveryProviderName;

  /** Whether this provider is configured/usable in the current environment. */
  isConfigured(): boolean;

  /** Get a price/ETA quote before the customer commits to delivery. */
  getQuote(request: QuoteRequest): Promise<QuoteResult>;

  /** Actually request a courier for a paid order. */
  createDelivery(request: CreateDeliveryRequest): Promise<CreateDeliveryResult>;

  /** Cancel a delivery that hasn't completed yet. */
  cancelDelivery(providerDeliveryId: string, reason: string): Promise<void>;

  /**
   * Verify an inbound webhook came from this provider (signature/HMAC
   * check) before any internal state is allowed to change because of it.
   */
  verifyWebhook(req: Request): boolean;

  /** Turn a provider-specific webhook payload into Munchmap's shape. */
  parseWebhookEvent(req: Request): NormalizedWebhookEvent | null;
}
