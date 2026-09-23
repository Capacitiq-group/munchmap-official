import crypto from "crypto";

// Didit (didit.me) is Munchmap's identity-verification provider: KYC for
// sole traders, KYB for registered businesses. One session API handles
// both — which kind of session you get is determined entirely by which
// workflow_id you pass (a KYC-typed workflow vs a KYB-typed workflow,
// configured once in the Didit console).
//
// Docs: https://docs.didit.me/sessions-api/overview
//
// NB: verify the exact webhook status strings and signature algorithm
// against current Didit docs before going live — different parts of
// Didit's own documentation described this inconsistently (title-cased
// "In Review" vs uppercase "IN_REVIEW") at the time this was written.
// This client follows the canonical docs.didit.me status enum
// (title-cased, e.g. "Approved", "In Review", "Declined").

const API_BASE = "https://verification.didit.me";

const apiKey = () => {
  const key = process.env.DIDIT_API_KEY;
  if (!key) throw new Error("DIDIT_API_KEY is not configured");
  return key;
};

export type DiditSessionKind = "user" | "business"; // "user" = KYC, "business" = KYB

export type DiditStatus =
  | "Not Started"
  | "In Progress"
  | "In Review"
  | "Approved"
  | "Declined"
  | "Abandoned"
  | "Expired"
  | "Resubmitted"
  | "Kyc Expired";

export const createSession = async (params: {
  workflowId: string;
  vendorData: string; // our own restaurant id, so we can match the webhook back up
  metadata?: Record<string, unknown>;
}) => {
  const res = await fetch(`${API_BASE}/v3/session/`, {
    method: "POST",
    headers: {
      "x-api-key": apiKey(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      workflow_id: params.workflowId,
      vendor_data: params.vendorData,
      metadata: params.metadata,
    }),
  });

  if (!res.ok) {
    throw new Error(`Didit session creation failed: ${res.status} ${await res.text()}`);
  }

  return (await res.json()) as {
    session_id: string;
    session_number: number;
    session_kind: DiditSessionKind;
    url: string; // hosted verification link to redirect the restaurant to
  };
};

export const getSessionDecision = async (sessionId: string) => {
  const res = await fetch(`${API_BASE}/v3/session/${sessionId}/decision/`, {
    headers: { "x-api-key": apiKey() },
  });

  if (!res.ok) {
    throw new Error(`Didit decision fetch failed: ${res.status} ${await res.text()}`);
  }

  return (await res.json()) as {
    session_id: string;
    session_kind: DiditSessionKind;
    status: DiditStatus;
    vendor_data?: string;
    decision?: unknown; // full per-feature verification results
  };
};

/**
 * Didit signs webhooks with X-Signature-V2: HMAC-SHA256 of the payload
 * after recursively sorting object keys and truncating trailing float
 * zeros, then JSON.stringify-ing the result — NOT a plain raw-body HMAC.
 * Re-derive that same canonical string here so the signature matches.
 */
const canonicalize = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value !== null && typeof value === "object") {
    return Object.keys(value as Record<string, unknown>)
      .sort()
      .reduce((acc: Record<string, unknown>, key) => {
        acc[key] = canonicalize((value as Record<string, unknown>)[key]);
        return acc;
      }, {});
  }
  if (typeof value === "number" && !Number.isInteger(value)) {
    // "shortenFloats" — truncate trailing zeros after the decimal point.
    return parseFloat(value.toString());
  }
  return value;
};

export const verifyWebhookSignature = (
  parsedBody: unknown,
  signatureHeader: string | undefined
): boolean => {
  const secret = process.env.DIDIT_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;

  const canonical = JSON.stringify(canonicalize(parsedBody));
  const expected = crypto.createHmac("sha256", secret).update(canonical).digest("hex");

  const a = Buffer.from(expected);
  const b = Buffer.from(signatureHeader);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

export default { createSession, getSessionDecision, verifyWebhookSignature };
