# Munchmap

A South African food ordering & delivery platform. MERN stack (MongoDB, Express, React, Node/TypeScript). This README reflects the platform's **current, in-progress state** — see "What's built vs. what's left" at the bottom before you assume anything works end-to-end without configuration.

## Monorepo layout

```
food-ordering-backend/    Express + TypeScript API, MongoDB via Mongoose
food-ordering-frontend/   Customer + restaurant-owner web app (Vite + React + TS + Tailwind + shadcn/ui)
food-ordering-admin/      Internal admin panel for restaurant verification review (Vite + React + TS)
```

## What this platform does

Customers browse restaurants, order for collection or on-demand delivery, and pay via Paystack. Restaurants sign up, go through identity verification and a food-safety document check, connect a payout account, and only go live in search once approved. Munchmap takes no commission on food value by default — money comes from a small low-order fee, a delivery facilitation fee, and restaurant SaaS subscriptions (Starter/Growth/Pro).

## Third-party services you need accounts for

| Service | Used for | Required env vars |
|---|---|---|
| MongoDB | primary database | `MONGODB_URI` |
| [Paystack](https://paystack.com) | order payments, restaurant payout subaccounts, SaaS subscriptions, onboarding preauthorization | `PAYSTACK_SECRET_KEY`, `PAYSTACK_PUBLIC_KEY`, `PAYSTACK_PLAN_CODE_GROWTH`, `PAYSTACK_PLAN_CODE_PRO` |
| [Uber Direct](https://developer.uber.com/docs/deliveries) | on-demand courier dispatch (priority delivery provider) | `UBER_DIRECT_CUSTOMER_ID`, `UBER_DIRECT_CLIENT_ID`, `UBER_DIRECT_CLIENT_SECRET`, `UBER_DIRECT_WEBHOOK_SIGNING_KEY` |
| [Didit](https://didit.me) | KYC (sole traders) / KYB (registered businesses) | `DIDIT_API_KEY`, `DIDIT_WEBHOOK_SECRET`, `DIDIT_WORKFLOW_ID_KYC`, `DIDIT_WORKFLOW_ID_KYB` |
| Cloudinary | restaurant images + verification document uploads | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| Google OAuth (optional) | "Sign in with Google" | `GOOGLE_ID`, `GOOGLE_SECRET` |

None of these are hard-required to boot the server, but ordering, delivery, verification and payouts will each fail gracefully (with an error, not a crash) until their section's keys are set. See `food-ordering-backend/.env.example` for the full list with defaults.

⚠️ **Paystack Card Preauthorization** (the hold-now/capture-on-approval flow used during restaurant onboarding) is documented by Paystack as available only to **registered South African businesses that have completed Paystack's own go-live process** — get Munchmap's own Paystack account fully verified before relying on this in production.

## Running locally

```bash
# 1. Backend
cd food-ordering-backend
cp .env.example .env   # fill in what you have; see table above
npm install
npm run dev             # http://localhost:5000

# 2. Frontend
cd food-ordering-frontend
npm install
npm run dev              # http://localhost:5173, proxies API calls to :5000

# 3. Admin panel
cd food-ordering-admin
cp .env.example .env
npm install
npm run dev              # http://localhost:5174 — needs isAdmin: true on your user, see its own README
```

## The restaurant onboarding flow (as built)

1. **Register / login** — email+password or Google
2. **Create restaurant listing shell** — name, city, cuisines (just enough to get an ID; the full menu can be built out later)
3. **Onboarding wizard** (`/manage-restaurant`, shown automatically until verification is submitted):
   - Pick **sole trader** (KYC) or **registered business** (KYB) → redirected to a hosted Didit verification session
   - Upload a **Certificate of Acceptability** (South Africa's food-premises health certificate) and a photo of the premises/kitchen
   - Enter **payout bank details** — resolved against Paystack, a subaccount is created
   - Pick a **subscription plan** (Starter free / Growth R399 / Pro R799 per month) — a launch discount code (`LAUNCH2026`, 50% off first month through Oct 2026) can be applied here. Paid plans place a **Paystack preauthorization hold**, not a charge.
4. Once all four are submitted, the restaurant can build out its full menu while status shows **Pending review** — it is NOT visible in search or orderable yet.
5. An admin reviews the Didit decision + documents in the **Admin Panel** (`food-ordering-admin`) and either:
   - **Approves** → the Paystack hold is captured (this is the only moment the restaurant is actually charged) and the restaurant goes live in search
   - **Rejects**, with a reason → the hold is released, nothing is charged, and the restaurant sees the reason and can fix + resubmit

## What's built vs. what's left

**Built and wired end-to-end:**
- Munchmap branding (palette, name) across the customer/owner app
- Delivery Provider Abstraction Layer — Uber Direct as priority provider, mock fallback for local dev, designed so a second provider (e.g. Lalamove) is a single new file
- Full order lifecycle (pending → accepted → preparing → ready/collected/delivered → completed), collection vs. delivery fulfillment, low-order fee, delivery facilitation fee
- Paystack payments throughout (order checkout, restaurant payout subaccounts with commission split, SaaS subscriptions, onboarding preauthorization) — Stripe fully removed
- Restaurant SaaS subscriptions with a working discount-code mechanism for the October launch offer
- KYC/KYB via Didit, Certificate of Acceptability + premises photo upload, Paystack hold→capture tied to admin approval
- **Admin Panel** (`food-ordering-admin`) — verification review queue, document approve/reject, final approve/reject, reviews moderation, per-restaurant balance/payout view
- Onboarding wizard gating the restaurant dashboard until verification is submitted
- Public search/detail and order checkout both hard-gated on `restaurant.verification.isLive`
- Mobile/iPhone responsiveness pass (safe-area insets, viewport-fit=cover, responsive containers)
- **Refunds** — full or partial, via Paystack's real Refunds API, restaurant-owner or admin initiated, confirmed asynchronously via webhook
- **Payout records & reconciliation** — real Paystack Settlement API per restaurant subaccount, plus an internal earned/settled/pending ledger (documented as a best-effort approximation, not a guarantee — see `PayoutController.ts`)
- **Reviews** — one per completed order, restaurant replies, admin hide/unhide, denormalized rating shown on search cards and restaurant pages
- **QR generation** — a restaurant's printable marketing QR (Manage Restaurant → QR & Links tab), and a per-order collection QR customers show at pickup
- **Short links** — `/s/:code` redirect service backing the marketing QR, so printed codes stay short and are click-tracked
- **Busy mode** — a restaurant can pause new orders for a preset duration (15 min–2 hours, or indefinitely) with an optional customer-facing message; self-expiring (no scheduled job needed) via `utils/busyMode.ts`. Shown on the restaurant's dashboard, the public listing, and search results; blocks checkout server-side too, not just in the UI.
- **SEO** — dynamic sitemap, robots.txt, keyword-friendly restaurant URLs, per-page meta tags + JSON-LD, and a rule-based SEO assistant for restaurant owners. See the dedicated section below for what this does and doesn't achieve given the SPA architecture.
- **Full user & business settings and profiles** — saved addresses, notification preferences, password change (email accounts only) for customers; contact info, real street address, social links, opening hours, and notification preferences for restaurants. See the dedicated section below, including a real delivery-accuracy bug this fixed along the way.
- **Basic security hardening** — rate limiting (login/register, checkout, file uploads, public collection-code endpoints, and a general per-IP ceiling on everything else), `express-validator` chains on every route that accepts a body/query beyond the original template's auth/restaurant forms, `express-mongo-sanitize` + `helmet` globally, and file-upload content validation that checks actual magic bytes rather than trusting the client's claimed filename/mimetype (see `utils/fileSecurity.ts`) — plus a fix for unescaped user input reaching `RegExp()` in restaurant search, which was a real ReDoS/NoSQL-injection-adjacent bug

**Explicitly not built yet:**
- Converting a promo-priced first month onto normal full-price recurring billing after the promo period ends — flagged clearly in `food-ordering-backend/src/config/discountCodes.ts`.
- A second real delivery provider beyond the mock.
- Disputes workflow (the `disputed` order status exists and gets set automatically on delivery failure, but there's no customer-facing way to raise one or an admin resolution queue).
- General admin audit logging (who approved/rejected what, when) — the verification documents themselves do track `reviewedBy`/`reviewedAt`, but there's no cross-cutting log.
- PWA work.

## Full profiles & settings

**User settings** (`/user-profile`, now tabbed):
- Profile — name, phone number, primary address
- Addresses — multiple saved addresses with labels and a default, full CRUD (`/api/my/user/addresses`)
- Notifications — order updates / marketing email toggles (storage only, see caveat below)
- Security — change password, hidden entirely for Google-OAuth accounts (they have a random password they never see, so a "change password" form would be misleading; distinguished via `User.authProvider`)

The saved phone number now actually flows into checkout as the delivery dropoff contact — previously nothing populated it, so couriers had no way to reach a customer.

**Restaurant profile & settings** (new "Settings" tab in the dashboard):
- Contact — public phone/email (separate from the owner's login email), real street address + postal code
- Social links — website, Instagram, Facebook, Twitter, WhatsApp
- Opening hours — per-day toggle + open/close times; shown to customers as a live "Open now" / "Closed" indicator on the restaurant page, and feeds `openingHoursSpecification` in the JSON-LD (Google can show "Open now" in search results for this)
- Notification preferences — new order / new review / payout email toggles (storage only, see caveat below)

**A real bug this fixed along the way**: the restaurant's street address is also what `DeliveryService` sends to Uber Direct as the courier pickup point. Before this, it was just falling back to `city` — not an actual address. Filling in Settings → Contact & address now fixes real delivery-quote accuracy, not just the profile page.

**Important caveat on both notification-preference sections**: these are storage only. No email-sending provider (SendGrid, SES, Postmark, etc.) is wired into this codebase, so toggling these switches saves a preference but doesn't currently trigger any email. They're built and ready for when a provider is added — that's a separate, real piece of infrastructure work, not a settings-page feature.

## SEO (Growth phase)

**Backend infrastructure:**
- `GET /sitemap.xml` — dynamically generated, lists only `verification.isLive` restaurants (never advertises a page that would 403/404)
- `GET /robots.txt`
- `Restaurant.slug` — generated once at creation (e.g. `mamas-kitchen-cape-town`), immutable afterward (stable URLs are an SEO best practice). `/detail/:restaurantId/:slug` is a second route pointing at the same `DetailPage` — the slug is for readability/keywords only, the ID still does the actual lookup, so every existing link (QR codes, short links, bookmarks) keeps working unchanged.
- `Restaurant.description` — new field, surfaced in the restaurant form, used as the meta description and JSON-LD description

**Frontend:**
- `react-helmet-async` for per-page title/meta description/canonical URL
- `RestaurantSeo.tsx` — Open Graph tags, Twitter card tags, and `Restaurant`/`AggregateRating` JSON-LD structured data on every restaurant page
- **SEO assistant** (`SeoAssistant.tsx`, in the dashboard's Growth tab) — a plain rule-based checklist (description length, cuisine tag count, menu size, review count, clean URL) with concrete, actionable tips. Deliberately not a black-box AI score — every check maps to something the restaurant can actually go fix.

**Important limitation, stated plainly:** this app is a client-rendered SPA. Googlebot executes JavaScript and will see everything above, so it genuinely helps Google indexing and rich-result eligibility. It does **not** help link previews on WhatsApp/Twitter/Facebook/Slack, or any crawler that doesn't run JS — those fetch raw HTML and never see anything `react-helmet-async` injects client-side. Fixing that properly means server-side rendering or pre-rendering (e.g. a prerendering service, or migrating `DetailPage` to a framework with SSR) — a real infrastructure change, not something addressable from within the current SPA architecture.

**Also worth knowing:** `robots.txt` and `sitemap.xml` are scoped per-origin. Since this backend typically runs on a different host/port than the frontend in production, your frontend's own domain needs a proxy/rewrite rule forwarding `/robots.txt` and `/sitemap.xml` to this backend for search engines to actually find them at the site's real domain.

## Testing what's here today

Without live third-party keys, you can still: register, create a restaurant, and walk through the onboarding wizard UI up to the point each external call would fire (Didit session creation, Paystack preauthorization) — those will return a clear error rather than crash the app. With sandbox/test keys for Paystack + Didit configured, the full flow (including the hold → admin approval → capture → go-live) works as described above. To manually flip a restaurant live for testing without wiring up Didit/Paystack, set in Mongo: `verification.overallStatus: "approved"`, `verification.isLive: true`.

QR codes render via a public QR-image API (no extra dependency) — nothing to configure for those to work locally. Short links (`/s/:code`) resolve against `SHORT_LINK_BASE_URL` (defaults to `BACKEND_URL`); point a real short domain at the backend in production if you want printed codes to be genuinely short.
