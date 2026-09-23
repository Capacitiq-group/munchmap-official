import rateLimit from "express-rate-limit";

// Basic, per-process, in-memory rate limiting (express-rate-limit's default
// store). Good enough for a single backend instance; if this ever runs as
// multiple instances behind a load balancer, swap the store for a shared
// one (e.g. Redis) or these limits become "per instance" rather than
// "per deployment" — noting that rather than pretending otherwise.

/** Applied to all /api routes except webhooks (see index.ts). */
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests, please try again shortly." },
});

/** Login/register — the classic brute-force/credential-stuffing target. */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts, please try again in a few minutes." },
});

/** Checkout — cheap enough to spam, expensive enough (Paystack calls) to matter. */
export const checkoutLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many checkout attempts, please slow down." },
});

/** File uploads — bound both request volume and, indirectly, storage/bandwidth abuse. */
export const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many uploads, please try again later." },
});

/**
 * Public, unauthenticated collection-code endpoints — possession of a
 * correct code is the whole auth model there (see CollectionController),
 * so this is the one thing standing between that and someone brute-forcing
 * codes against a known orderId.
 */
export const collectionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts, please try again shortly." },
});
