# Munchmap Admin Panel

Lean internal tool for reviewing restaurant KYC/KYB verification, food-safety documents, and the final approve/reject decision that captures or releases the Paystack payment hold. Vite + React + TypeScript + Tailwind (no shadcn/ui here — deliberately minimal, plain components in `src/components/ui.tsx`, since this is an internal tool, not a customer-facing surface).

## Setup

```bash
cp .env.example .env   # point VITE_API_BASE_URL at your backend if not localhost:5000
npm install
npm run dev              # http://localhost:5174
```

## Getting admin access

There's no self-serve admin signup. Set `isAdmin: true` directly on a User document in MongoDB:

```js
// in mongosh, against your database
db.users.updateOne({ email: "you@munchmap.example" }, { $set: { isAdmin: true } })
```

Then log in on this app with that account's normal email/password.

## What it does

- **Queue** (`/`) — restaurants filtered by verification status (pending review / in progress / approved / rejected / all)
- **Detail** (`/restaurants/:id`) — for each restaurant:
  - Didit KYC/KYB status, with the raw decision payload available to expand (its exact shape depends on your Didit workflow configuration, so it's shown as JSON rather than parsed into specific fields)
  - Every uploaded document (Certificate of Acceptability, premises photos) with an inline preview, and approve/reject with a required reason on rejection
  - Payout details and payment-hold status, read-only here (set up by the restaurant themselves during onboarding)
  - Final **Approve** (only enabled once the backend's own checks pass — Didit approved, every document approved, a payment hold on file; otherwise the specific unmet conditions are shown) or **Reject** (with a reason, releases the hold)

## Notes

- Uses its own token storage (`munchmap_admin_token` in localStorage), separate from the main customer/owner app, so both can be open in the same browser without clobbering each other's session — though since they typically run on different ports/origins this wouldn't collide anyway.
- A 401 response bounces you to `/login`; a 403 (a real, logged-in account that just isn't an admin) shows as an inline error instead, since that's not a "log in again" situation.
- No test suite or CI here yet — it's small enough to review by reading the four page files in `src/pages/`.
