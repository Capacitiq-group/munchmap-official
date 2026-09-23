import crypto from "crypto";

// Munchmap's single point of contact with Paystack. Every payment-related
// feature (one-off order checkout, restaurant payout subaccounts,
// restaurant SaaS subscriptions) goes through this client so there is one
// place that knows about Paystack's HTTP contract, auth, and webhook
// signing scheme.
//
// Docs: https://paystack.com/docs/api/

const API_BASE = "https://api.paystack.co";

const secretKey = () => {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) {
    throw new Error("PAYSTACK_SECRET_KEY is not configured");
  }
  return key;
};

async function request<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      ...init.headers,
      Authorization: `Bearer ${secretKey()}`,
      "Content-Type": "application/json",
    },
  });

  const json = (await res.json()) as { status: boolean; message: string; data: T };

  if (!res.ok || json.status === false) {
    throw new Error(`Paystack error (${path}): ${json.message || res.statusText}`);
  }

  return json.data;
}

// ---- Transactions (one-off order payments & subscription first-charge) ----

export type InitializeTransactionParams = {
  email: string;
  amountKobo: number; // integer smallest currency unit (cents for ZAR)
  currency?: string;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
  /** Restaurant's Paystack subaccount code, for split payouts. */
  subaccount?: string;
  /** Who pays Paystack's own transaction fee. */
  bearer?: "account" | "subaccount";
  /** Recurring billing: attach a plan code to start a subscription on first charge. */
  plan?: string;
};

export const initializeTransaction = (params: InitializeTransactionParams) =>
  request<{ authorization_url: string; access_code: string; reference: string }>(
    "/transaction/initialize",
    {
      method: "POST",
      body: JSON.stringify({
        email: params.email,
        amount: params.amountKobo,
        currency: params.currency || "ZAR",
        reference: params.reference,
        callback_url: params.callbackUrl,
        metadata: params.metadata,
        subaccount: params.subaccount,
        bearer: params.bearer,
        plan: params.plan,
      }),
    }
  );

export const verifyTransaction = (reference: string) =>
  request<{
    status: string;
    reference: string;
    amount: number;
    customer: { customer_code: string; email: string };
    plan_object?: { plan_code: string };
    subaccount?: { subaccount_code: string };
    metadata: Record<string, unknown>;
  }>(`/transaction/verify/${encodeURIComponent(reference)}`);

// ---- Banks & account resolution (needed before creating a subaccount) ----

export const listBanks = (country: string = "south africa") =>
  request<
    { name: string; code: string; slug: string; currency: string }[]
  >(`/bank?country=${encodeURIComponent(country)}&currency=ZAR`);

export const resolveAccountNumber = (accountNumber: string, bankCode: string) =>
  request<{ account_number: string; account_name: string }>(
    `/bank/resolve?account_number=${encodeURIComponent(
      accountNumber
    )}&bank_code=${encodeURIComponent(bankCode)}`
  );

// ---- Subaccounts (restaurant payouts) ----

export type CreateSubaccountParams = {
  businessName: string;
  bankCode: string;
  accountNumber: string;
  /** Percentage of each order Munchmap keeps as commission (the rest settles to the restaurant). */
  platformCommissionPercentage: number;
};

export const createSubaccount = (params: CreateSubaccountParams) =>
  request<{ id: number; subaccount_code: string; account_name: string }>("/subaccount", {
    method: "POST",
    body: JSON.stringify({
      business_name: params.businessName,
      settlement_bank: params.bankCode,
      account_number: params.accountNumber,
      percentage_charge: params.platformCommissionPercentage,
    }),
  });

export const updateSubaccount = (
  subaccountCode: string,
  params: Partial<CreateSubaccountParams>
) =>
  request<{ subaccount_code: string }>(`/subaccount/${subaccountCode}`, {
    method: "PUT",
    body: JSON.stringify({
      business_name: params.businessName,
      settlement_bank: params.bankCode,
      account_number: params.accountNumber,
      percentage_charge: params.platformCommissionPercentage,
    }),
  });

// ---- Refunds ----

export const createRefund = (params: {
  transactionReference: string;
  amountKobo?: number; // omit for a full refund
  merchantNote?: string;
}) =>
  request<{ id: number; status: string; amount: number; currency: string }>("/refund", {
    method: "POST",
    body: JSON.stringify({
      transaction: params.transactionReference,
      amount: params.amountKobo,
      merchant_note: params.merchantNote,
    }),
  });

// ---- Settlements (real payout records — what Paystack has actually paid
// into a restaurant's bank account, queryable per subaccount) ----

export const listSettlements = (params: {
  subaccountId?: number; // numeric subaccount id, NOT the subaccount_code
  status?: "success" | "processing" | "pending" | "failed";
  from?: string; // ISO date
  to?: string;
  perPage?: number;
  page?: number;
}) => {
  const query = new URLSearchParams();
  if (params.subaccountId) query.set("subaccount", String(params.subaccountId));
  if (params.status) query.set("status", params.status);
  if (params.from) query.set("from", params.from);
  if (params.to) query.set("to", params.to);
  query.set("perPage", String(params.perPage ?? 50));
  query.set("page", String(params.page ?? 1));

  return request<
    {
      id: number;
      domain: string;
      status: "success" | "processing" | "pending" | "failed";
      currency: string;
      total_amount: number;
      settlement_date: string;
      settled_by: string | null;
    }[]
  >(`/settlement?${query.toString()}`);
};

// ---- Card Preauthorization (hold now, capture after verification) ----
//
// Onboarding flow: a restaurant picks a plan before verification finishes.
// We place a hold for that plan's price (funds stay in the customer's
// account) and only actually charge it once Didit KYC/KYB *and* manual
// COA/photo review both pass. If verification is rejected, the hold is
// released and nothing is ever charged.
//
// IMPORTANT: Paystack restricts this feature to registered South African
// businesses that have completed Paystack's own go-live process — confirm
// that's done on the Munchmap account before relying on this in production.
// Docs: https://paystack.com/docs/payments/card-preauthorization/

export type InitializePreauthorizationParams = {
  email: string;
  amountKobo: number;
  currency?: string;
  reference?: string;
  callbackUrl?: string;
  metadata?: Record<string, unknown>;
  /** Days until expire_action fires. Paystack allows 1-10 (some docs say up to 30 — 10 is the conservative, confirmed-safe value). */
  expireAfterDays?: number;
  /** What happens automatically if nobody captures/releases before expiry. Default "release" so we never accidentally charge an unverified restaurant. */
  expireAction?: "capture" | "release";
};

export const initializePreauthorization = (params: InitializePreauthorizationParams) =>
  request<{ authorization_url: string; access_code: string; reference: string }>(
    "/preauthorization/initialize",
    {
      method: "POST",
      body: JSON.stringify({
        email: params.email,
        amount: params.amountKobo,
        currency: params.currency || "ZAR",
        reference: params.reference,
        callback_url: params.callbackUrl,
        metadata: params.metadata,
        expire_after_days: params.expireAfterDays ?? 10,
        expire_action: params.expireAction ?? "release",
      }),
    }
  );

export const capturePreauthorization = (params: {
  reference: string;
  amountKobo: number;
  currency?: string;
}) =>
  request<{ status: string; reference: string; authorization?: { authorization_code: string } }>(
    "/preauthorization/capture",
    {
      method: "POST",
      body: JSON.stringify({
        reference: params.reference,
        amount: params.amountKobo,
        currency: params.currency || "ZAR",
      }),
    }
  );

export const releasePreauthorization = (reference: string) =>
  request<{ status: string; reference: string }>("/preauthorization/release", {
    method: "POST",
    body: JSON.stringify({ reference }),
  });

// ---- Subscriptions (restaurant SaaS billing plans) ----

export const disableSubscription = (subscriptionCode: string, emailToken: string) =>
  request<null>("/subscription/disable", {
    method: "POST",
    body: JSON.stringify({ code: subscriptionCode, token: emailToken }),
  });

// ---- Webhook verification ----

/**
 * Paystack signs webhooks with an HMAC-SHA512 of the raw request body,
 * keyed with the secret key, sent in the `x-paystack-signature` header.
 * `rawBody` must be the exact bytes Paystack sent (mount this route with
 * express.raw() before the JSON body parser).
 */
export const verifyWebhookSignature = (rawBody: Buffer, signatureHeader: string | undefined): boolean => {
  if (!signatureHeader) return false;
  const expected = crypto.createHmac("sha512", secretKey()).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signatureHeader);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

export default {
  initializeTransaction,
  verifyTransaction,
  listBanks,
  resolveAccountNumber,
  createSubaccount,
  updateSubaccount,
  createRefund,
  listSettlements,
  initializePreauthorization,
  capturePreauthorization,
  releasePreauthorization,
  disableSubscription,
  verifyWebhookSignature,
};
