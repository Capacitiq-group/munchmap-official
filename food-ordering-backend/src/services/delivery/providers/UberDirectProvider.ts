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
import { DeliveryStatus } from "../../../models/delivery";

// Uber Direct ("Deliveries") API adapter.
//
// Munchmap's V1 delivery strategy names Uber Direct as the priority
// provider: it is built specifically for merchants dispatching couriers
// from their own ordering flow (not Uber Eats marketplace orders), and
// exposes quote -> create -> track -> webhook primitives that map cleanly
// onto the internal Delivery model.
//
// Auth: OAuth2 client_credentials against login.uber.com, scope
// "eats.deliveries". Tokens are cached in-memory and refreshed on expiry.
//
// Endpoints used:
//   POST /v1/customers/{customer_id}/delivery_quotes
//   POST /v1/customers/{customer_id}/deliveries
//   POST /v1/customers/{customer_id}/deliveries/{delivery_id}/cancel
//
// Webhooks are signed with a dedicated per-webhook Signing Key (NOT the
// OAuth client secret), sent as a hex HMAC-SHA256 of the raw request body
// in the `X-Uber-Signature` header.
//
// NB: this is written against Uber's publicly documented contract as of
// this build. Field names on Uber's side can change between API versions —
// confirm against https://developer.uber.com/docs/deliveries before going
// live, particularly the manifest_items shape and webhook event_type enum.

const AUTH_URL = "https://login.uber.com/oauth/v2/token";
const API_BASE = "https://api.uber.com/v1";

type TokenCache = { accessToken: string; expiresAt: number } | null;
let tokenCache: TokenCache = null;

const UBER_STATUS_MAP: Record<string, DeliveryStatus> = {
  pending: "requested",
  pickup: "en_route_to_pickup",
  pickup_complete: "picked_up",
  dropoff: "en_route_to_dropoff",
  delivered: "delivered",
  canceled: "cancelled",
  cancelled: "cancelled",
  returned: "failed",
};

export class UberDirectProvider implements DeliveryProvider {
  readonly name = "uber_direct" as const;

  private get customerId() {
    return process.env.UBER_DIRECT_CUSTOMER_ID;
  }
  private get clientId() {
    return process.env.UBER_DIRECT_CLIENT_ID;
  }
  private get clientSecret() {
    return process.env.UBER_DIRECT_CLIENT_SECRET;
  }
  private get webhookSigningKey() {
    return process.env.UBER_DIRECT_WEBHOOK_SIGNING_KEY;
  }
  /** Address Munchmap's/restaurant's pickup point is dispatched from. */
  private get pickupPhoneFallback() {
    return process.env.UBER_DIRECT_PICKUP_PHONE || "+27000000000";
  }

  isConfigured(): boolean {
    return Boolean(this.customerId && this.clientId && this.clientSecret);
  }

  private async getAccessToken(): Promise<string> {
    if (tokenCache && tokenCache.expiresAt > Date.now() + 30_000) {
      return tokenCache.accessToken;
    }

    const body = new URLSearchParams({
      client_id: this.clientId as string,
      client_secret: this.clientSecret as string,
      grant_type: "client_credentials",
      scope: "eats.deliveries",
    });

    const res = await fetch(AUTH_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });

    if (!res.ok) {
      throw new Error(`Uber Direct auth failed: ${res.status} ${await res.text()}`);
    }

    const json = (await res.json()) as { access_token: string; expires_in: number };
    tokenCache = {
      accessToken: json.access_token,
      expiresAt: Date.now() + json.expires_in * 1000,
    };
    return json.access_token;
  }

  private async request<T>(path: string, init: RequestInit): Promise<T> {
    const token = await this.getAccessToken();
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        ...init.headers,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) {
      throw new Error(
        `Uber Direct request failed (${path}): ${res.status} ${await res.text()}`
      );
    }

    return (await res.json()) as T;
  }

  async getQuote(request: QuoteRequest): Promise<QuoteResult> {
    const payload = {
      pickup_address: JSON.stringify({
        street_address: [request.pickup.addressLine1],
        city: request.pickup.city,
        country: "ZA",
      }),
      dropoff_address: JSON.stringify({
        street_address: [request.dropoff.addressLine1],
        city: request.dropoff.city,
        country: "ZA",
      }),
    };

    const result = await this.request<{
      id: string;
      fee: number; // cents
      currency: string;
      dropoff_eta?: string;
      pickup_duration?: number;
    }>(`/customers/${this.customerId}/delivery_quotes`, {
      method: "POST",
      body: JSON.stringify(payload),
    });

    return {
      quoteId: result.id,
      feeCents: result.fee,
      currency: (result.currency || "zar").toLowerCase(),
      estimatedDropoffAt: result.dropoff_eta ? new Date(result.dropoff_eta) : undefined,
      raw: result,
    };
  }

  async createDelivery(request: CreateDeliveryRequest): Promise<CreateDeliveryResult> {
    const payload = {
      quote_id: request.quoteId,
      pickup_name: request.pickup.name,
      pickup_address: JSON.stringify({
        street_address: [request.pickup.addressLine1],
        city: request.pickup.city,
        country: "ZA",
      }),
      pickup_phone_number: request.pickup.phoneNumber || this.pickupPhoneFallback,
      pickup_notes: request.pickup.notes,
      dropoff_name: request.dropoff.name,
      dropoff_address: JSON.stringify({
        street_address: [request.dropoff.addressLine1],
        city: request.dropoff.city,
        country: "ZA",
      }),
      dropoff_phone_number: request.dropoff.phoneNumber,
      dropoff_notes: request.dropoff.notes,
      manifest_reference: request.orderReference,
      manifest_items: request.manifestItems.map((item) => ({
        name: item.name,
        quantity: item.quantity,
      })),
    };

    const result = await this.request<{
      id: string;
      status: string;
      fee: number;
      tracking_url?: string;
      dropoff_eta?: string;
    }>(`/customers/${this.customerId}/deliveries`, {
      method: "POST",
      body: JSON.stringify(payload),
    });

    return {
      providerDeliveryId: result.id,
      status: UBER_STATUS_MAP[result.status] || "requested",
      fee: result.fee,
      trackingUrl: result.tracking_url,
      eta: result.dropoff_eta ? new Date(result.dropoff_eta) : undefined,
      raw: result,
    };
  }

  async cancelDelivery(providerDeliveryId: string, reason: string): Promise<void> {
    await this.request(
      `/customers/${this.customerId}/deliveries/${providerDeliveryId}/cancel`,
      { method: "POST", body: JSON.stringify({ reason }) }
    );
  }

  verifyWebhook(req: Request): boolean {
    if (!this.webhookSigningKey) return false;

    const signatureHeader = req.headers["x-uber-signature"];
    if (!signatureHeader || typeof signatureHeader !== "string") return false;

    // req.body must be the raw Buffer here — this route is mounted with
    // express.raw() before the JSON body parser, same pattern as Stripe.
    const rawBody: Buffer = Buffer.isBuffer(req.body)
      ? req.body
      : Buffer.from(JSON.stringify(req.body));

    const expected = crypto
      .createHmac("sha256", this.webhookSigningKey)
      .update(rawBody)
      .digest("hex");

    const a = Buffer.from(expected);
    const b = Buffer.from(signatureHeader.toLowerCase());
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }

  parseWebhookEvent(req: Request): NormalizedWebhookEvent | null {
    const rawBody: Buffer = Buffer.isBuffer(req.body)
      ? req.body
      : Buffer.from(JSON.stringify(req.body));

    let payload: any;
    try {
      payload = JSON.parse(rawBody.toString("utf8"));
    } catch {
      return null;
    }

    const status = UBER_STATUS_MAP[payload.status] || "requested";

    return {
      providerDeliveryId: payload.delivery_id || payload.id,
      eventType: payload.kind || payload.event_type || "delivery.status_changed",
      status,
      courier: payload.courier
        ? {
            name: payload.courier.name,
            phoneNumber: payload.courier.phone_number,
            vehicleType: payload.courier.vehicle_type,
            location:
              payload.courier.location?.lat != null
                ? {
                    lat: payload.courier.location.lat,
                    lng: payload.courier.location.lng,
                  }
                : undefined,
          }
        : undefined,
      trackingUrl: payload.tracking_url,
      proofOfDeliveryUrl: payload.proof_of_delivery?.document_url,
      failureReason: status === "failed" ? payload.status_reason : undefined,
      raw: payload,
    };
  }
}

export default UberDirectProvider;
