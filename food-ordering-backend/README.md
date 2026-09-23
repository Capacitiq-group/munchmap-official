# Munchmap Backend

Express + TypeScript API, MongoDB via Mongoose. See the [root README](../README.md) for the full architecture, third-party accounts needed, and current build status — this file is just run instructions.

## Setup

```bash
cp .env.example .env   # fill in values — see root README's service table
npm install
npm run dev             # nodemon, http://localhost:5000
```

## Build

```bash
npm run build   # tsc -> dist/
npm start        # node dist/index.js
```

## Structure

```
src/
  controllers/    one file per resource (Order, Restaurant, MyRestaurant, Subscription, Verification, Admin, Delivery, webhooks...)
  routes/         thin route -> controller wiring, auth middleware applied here
  models/         Mongoose schemas (User, Restaurant, Order, Delivery)
  services/
    payments/     PaystackClient.ts — every Paystack API call goes through this
    delivery/     DeliveryProvider interface + DeliveryService facade + provider adapters (Uber Direct, mock)
    verification/ DiditClient.ts — KYC/KYB session creation + webhook signature verification
  config/         fees, subscription plans, discount codes, Didit workflow selection
  middleware/     auth.ts (JWT), adminAuth.ts (isAdmin gate), rateLimiters.ts, validation.ts
  utils/          fileSecurity.ts (upload content validation), sanitize.ts (regex escaping), reference.ts
```

## Security basics

Not enterprise-grade, but real: `helmet` + `express-mongo-sanitize` globally, per-route rate limits (auth, checkout, uploads, and the public collection-code endpoints get their own tighter limits; everything else under `/api` gets a general ceiling), and `express-validator` chains on every route that accepts a body or query beyond what the original template covered.

File uploads (restaurant photos, KYC/KYB documents) are checked by actual content, not by trusting the client's filename or `Content-Type` header — see `utils/fileSecurity.ts`. It verifies magic bytes against an allowlist, explicitly rejects known executable/script signatures, and does a couple of targeted content scans (embedded HTML/script markers near the start of any file; `/JavaScript`, `/OpenAction` and similar red flags anywhere in a PDF). This is a real, meaningful check — not just an extension allowlist — but it's not a malware scanner; treat it as one layer, not the whole defense.

## Webhooks

Two inbound webhook endpoints, both need to be reachable from the internet in any deployed environment (use ngrok or similar for local testing):
- `POST /api/webhooks/paystack` — order payments, subscriptions, onboarding preauthorization hold/capture/release. Mounted with `express.raw()` upstream — signature verification needs the exact bytes Paystack sent.
- `POST /api/webhooks/didit` — KYC/KYB status changes. Uses the normal JSON body parser; Didit's signature scheme re-serializes a canonicalized payload rather than hashing raw bytes.
- `POST /api/delivery/webhook/:provider` — courier status updates (Uber Direct today).

## Admin access

There's no admin signup flow. Set `isAdmin: true` directly on a User document in MongoDB, then that user's JWT (from the normal login endpoint) can call `/api/admin/*`.
