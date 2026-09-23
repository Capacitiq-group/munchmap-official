import mongoose from "mongoose";

const menuItemSchema = new mongoose.Schema({
  _id: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    default: () => new mongoose.Types.ObjectId(),
  },
  name: { type: String, required: true },
  price: { type: Number, required: true },
});

export type MenuItemType = {
  _id: mongoose.Types.ObjectId;
  name: string;
  price: number;
};

const restaurantSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  restaurantName: { type: String, required: true },
  // SEO-friendly URL segment, e.g. "mamas-kitchen-cape-town". Set once at
  // creation and never changed afterward — stable URLs are an SEO best
  // practice, and this is what /r/:slug resolves against (see RestaurantController).
  slug: { type: String, unique: true, sparse: true, index: true },
  // Free-text description shown on the restaurant's page and used as the
  // meta description / JSON-LD description for search engines. Optional
  // so existing restaurants created before this field don't break, but
  // the SEO assistant (frontend) nudges owners to fill it in.
  description: { type: String, maxlength: 500 },

  // Public contact details — distinct from the owner's own login email,
  // since a restaurant may want a different email/number for customers.
  phoneNumber: { type: String },
  email: { type: String },

  // Real street address, separate from the coarse `city` field used for
  // search/filtering. This also fixes a real gap: DeliveryService was
  // previously using `city` alone as the Uber Direct pickup address,
  // which is not an actual pickup point.
  address: {
    streetAddress: String,
    postalCode: String,
  },

  socialLinks: {
    website: String,
    instagram: String,
    facebook: String,
    twitter: String,
    whatsapp: String,
  },

  // Keyed by lowercase day name. Every day defaults to closed so a
  // restaurant that hasn't set hours yet doesn't accidentally show as
  // open 24/7.
  openingHours: {
    monday: { isOpen: { type: Boolean, default: false }, open: String, close: String },
    tuesday: { isOpen: { type: Boolean, default: false }, open: String, close: String },
    wednesday: { isOpen: { type: Boolean, default: false }, open: String, close: String },
    thursday: { isOpen: { type: Boolean, default: false }, open: String, close: String },
    friday: { isOpen: { type: Boolean, default: false }, open: String, close: String },
    saturday: { isOpen: { type: Boolean, default: false }, open: String, close: String },
    sunday: { isOpen: { type: Boolean, default: false }, open: String, close: String },
  },

  // Storage only — no email-sending provider is wired into this codebase
  // yet, so these toggles don't trigger anything on their own today. See
  // the root README for what's needed to make them do something.
  notificationPreferences: {
    newOrderEmail: { type: Boolean, default: true },
    reviewEmail: { type: Boolean, default: true },
    payoutEmail: { type: Boolean, default: true },
  },
  city: { type: String, required: true },
  country: { type: String, required: true },
  deliveryPrice: { type: Number, required: true },
  estimatedDeliveryTime: { type: Number, required: true },
  cuisines: { type: [String], required: true },
  menuItems: { type: [menuItemSchema], required: true },
  imageUrl: { type: String, required: true },
  lastUpdated: { type: Date, required: true },

  // Denormalized review aggregates — recomputed from the Review
  // collection whenever a review is created or its visibility changes
  // (see ReviewController), never incremented in place, to avoid drift.
  averageRating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 },

  // Temporary "stop taking orders" toggle — see utils/busyMode.ts for how
  // busyUntil self-expires without needing a scheduled job.
  busyMode: {
    isBusy: { type: Boolean, default: false },
    busyUntil: Date, // undefined = indefinite, until manually turned off
    message: String, // e.g. "Kitchen is slammed — back in 30 minutes!"
  },

  // Banking details for Paystack payouts. subaccountCode is only set once
  // the restaurant's account has been verified and a Paystack subaccount
  // created — orders split-pay into it automatically from then on.
  bankDetails: {
    bankName: String,
    bankCode: String,
    accountNumber: String,
    accountName: String, // resolved from Paystack, not user-entered
    subaccountCode: String,
    subaccountId: Number, // numeric Paystack subaccount id — required to query the Settlement API
    verifiedAt: Date,
  },

  // Restaurant's Munchmap SaaS subscription (separate from customer order
  // payments). Defaults every restaurant onto the free Starter tier.
  // Business KYC/KYB + food-safety document verification, and the
  // pre-authorized subscription charge that only actually gets captured
  // once everything below passes. See VerificationController /
  // AdminController for the flow. `isLive` is the single gate that both
  // public search (RestaurantController) and checkout (OrderController)
  // check — nothing else about a restaurant matters for visibility.
  verification: {
    traderType: { type: String, enum: ["sole_trader", "registered_business"] },
    overallStatus: {
      type: String,
      enum: ["not_started", "in_progress", "pending_review", "approved", "rejected"],
      default: "not_started",
    },
    rejectionReason: String,

    // Didit KYC (sole trader) / KYB (registered business) session
    diditSessionId: String,
    diditSessionKind: { type: String, enum: ["user", "business"] },
    diditStatus: String, // mirrors Didit's own status string, e.g. "Approved"
    diditDecision: mongoose.Schema.Types.Mixed, // raw decision payload, for admin review

    // Certificate of Acceptability (food-safety) + premises photos —
    // reviewed manually by a Munchmap admin; a Didit "Approved" alone
    // does NOT approve these.
    documents: [
      {
        type: {
          type: String,
          enum: ["certificate_of_acceptability", "premises_photo"],
          required: true,
        },
        url: { type: String, required: true },
        status: {
          type: String,
          enum: ["pending", "approved", "rejected"],
          default: "pending",
        },
        rejectionReason: String,
        uploadedAt: { type: Date, default: Date.now },
        reviewedAt: Date,
        reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      },
    ],

    // The onboarding subscription charge: held via Paystack Card
    // Preauthorization at plan-selection time, captured only on final
    // admin approval, released if verification is rejected.
    pendingPlanId: { type: String, enum: ["starter", "growth", "pro"] },
    paystackPreauthReference: String,
    paystackPreauthStatus: {
      type: String,
      enum: ["pending", "authorized", "captured", "released", "failed"],
    },

    submittedAt: Date, // when payout + plan selection were both completed
    isLive: { type: Boolean, default: false },
  },

  subscription: {
    planId: {
      type: String,
      enum: ["starter", "growth", "pro"],
      default: "starter",
    },
    status: {
      type: String,
      enum: ["active", "past_due", "cancelled"],
      default: "active",
    },
    paystackCustomerCode: String,
    paystackSubscriptionCode: String,
    paystackEmailToken: String, // required by Paystack to disable a subscription
    currentPeriodEnd: Date,
    // Set when the restaurant paid a discounted first month via a launch
    // promo code rather than subscribing to a full-price recurring Plan.
    // See config/discountCodes.ts for how this gets converted to normal
    // billing once promoAppliesUntil passes (manual/ops step today).
    isPromoPeriod: { type: Boolean, default: false },
    promoCode: String,
    promoAppliesUntil: Date,
  },
});

export type RestaurantType = mongoose.InferSchemaType<typeof restaurantSchema>;

const Restaurant = mongoose.model("Restaurant", restaurantSchema);
export default Restaurant;
