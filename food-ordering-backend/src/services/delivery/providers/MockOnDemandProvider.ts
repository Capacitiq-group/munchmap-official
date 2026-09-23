import crypto from "crypto";
import { Request } from "express";
import {
  DeliveryProvider,
  QuoteRequest,
  QuoteResult,
  CreateDeliveryRequest,
  CreateDeliveryResult,
  NormalizedWebhookEvent,
} from "../types";

// Always-available fallback provider used when no real on-demand delivery
// provider is configured yet (local dev, demos, or a restaurant/region
// where Uber Direct isn't live). It fabricates a plausible quote/delivery
// so the rest of the order flow (fees, order lifecycle, tracking UI) can
// be built and tested without real courier credentials.
//
// It also stands in as the template for the *next* provider Munchmap adds
// (Lalamove, Bob Go, ...): implement DeliveryProvider, register it in
// DeliveryService, done — nothing else in the app changes.
export class MockOnDemandProvider implements DeliveryProvider {
  readonly name = "mock" as const;

  isConfigured(): boolean {
    return true;
  }

  async getQuote(_request: QuoteRequest): Promise<QuoteResult> {
    return {
      quoteId: `mock_quote_${crypto.randomUUID()}`,
      feeCents: 2500, // R25 flat mock delivery fee
      currency: "zar",
      estimatedDropoffAt: new Date(Date.now() + 35 * 60 * 1000),
    };
  }

  async createDelivery(request: CreateDeliveryRequest): Promise<CreateDeliveryResult> {
    const id = `mock_del_${crypto.randomUUID()}`;
    return {
      providerDeliveryId: id,
      status: "requested",
      fee: 2500,
      trackingUrl: `https://example.com/track/${id}`,
      eta: new Date(Date.now() + 35 * 60 * 1000),
      raw: { orderReference: request.orderReference },
    };
  }

  async cancelDelivery(): Promise<void> {
    // no-op
  }

  verifyWebhook(_req: Request): boolean {
    return true;
  }

  parseWebhookEvent(_req: Request): NormalizedWebhookEvent | null {
    return null;
  }
}

export default MockOnDemandProvider;
