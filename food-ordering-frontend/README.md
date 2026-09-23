# Munchmap Frontend

Vite + React + TypeScript + Tailwind + shadcn/ui. Customer-facing ordering app and the restaurant-owner dashboard (same app, role-based views). See the [root README](../README.md) for architecture and current build status.

## Setup

```bash
npm install
npm run dev   # http://localhost:5173
```

Set `VITE_API_BASE_URL` in a `.env` file if the backend isn't at `http://localhost:5000` (see `src/lib/api-client.ts`).

## Key places to look

- `src/pages/DetailPage.tsx` — restaurant menu + cart + collection/delivery fulfillment choice
- `src/components/OrderSummary.tsx` — cart, fee breakdown, Paystack test-card hints
- `src/pages/ManageRestaurantPage.tsx` — restaurant-owner dashboard entry point; branches between the onboarding wizard and the full tabbed dashboard based on verification status
- `src/components/onboarding/OnboardingWizard.tsx` — the KYC/KYB → documents → payouts → plan flow described in the root README
- `src/components/PayoutsForm.tsx` / `src/components/BillingTab.tsx` — bank details and subscription management, both reused inside the wizard and in the post-approval dashboard
- `src/config/order-status-config.ts` — the order lifecycle statuses and which ones apply to collection vs. delivery
- `src/global.css` / `tailwind.config.js` — Munchmap brand palette + safe-area (iPhone notch/home-indicator) utilities

## Testing without live third-party keys

You can register, create a restaurant, and walk the onboarding wizard's UI right up to the external redirect (Didit / Paystack) without any keys configured — those calls fail with a visible error rather than crashing. To see the full post-approval dashboard without configuring Didit/Paystack, manually set on the restaurant document in MongoDB: `verification.overallStatus: "approved"`, `verification.isLive: true`.
