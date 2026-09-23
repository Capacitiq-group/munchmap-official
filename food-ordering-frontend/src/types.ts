export type SavedAddress = {
  _id: string;
  label?: string;
  addressLine1: string;
  city: string;
  country: string;
  isDefault?: boolean;
};

export type NotificationPreferences = {
  orderUpdates: boolean;
  marketingEmails: boolean;
};

export type User = {
  _id: string;
  email: string;
  name: string;
  authProvider?: "email" | "google";
  phoneNumber?: string;
  addressLine1: string;
  city: string;
  country: string;
  addresses?: SavedAddress[];
  notificationPreferences?: NotificationPreferences;
};

export type MenuItem = {
  _id: string;
  name: string;
  price: number;
};

export type Refund = {
  _id: string;
  amount: number;
  reason: string;
  status: "pending" | "processed" | "failed";
  initiatedAt: string;
};

export type Review = {
  _id: string;
  order: string;
  restaurant: string;
  user: { _id: string; name: string } | string;
  rating: number;
  comment?: string;
  restaurantReply?: { text: string; repliedAt: string };
  isHidden?: boolean;
  hiddenReason?: string;
  createdAt: string;
};

export type RestaurantBalance = {
  totalEarned: number;
  settledAmount: number;
  pendingAmount: number;
  hasPayoutAccount: boolean;
};

export type PayoutRecord = {
  id: number;
  status: "success" | "processing" | "pending" | "failed";
  currency: string;
  total_amount: number;
  settlement_date: string;
};

export type TraderType = "sole_trader" | "registered_business";

export type VerificationDocument = {
  _id: string;
  type: "certificate_of_acceptability" | "premises_photo";
  url: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  uploadedAt: string;
};

export type RestaurantVerification = {
  traderType?: TraderType;
  overallStatus: "not_started" | "in_progress" | "pending_review" | "approved" | "rejected";
  rejectionReason?: string;
  diditSessionId?: string;
  diditStatus?: string;
  documents: VerificationDocument[];
  pendingPlanId?: PlanId;
  paystackPreauthStatus?: "pending" | "authorized" | "captured" | "released" | "failed";
  submittedAt?: string;
  isLive: boolean;
};

export type BankDetails = {
  bankName?: string;
  bankCode?: string;
  accountNumber?: string;
  accountName?: string;
  subaccountCode?: string;
  verifiedAt?: string;
};

export type PlanId = "starter" | "growth" | "pro";

export type RestaurantSubscription = {
  planId: PlanId;
  status: "active" | "past_due" | "cancelled";
  paystackCustomerCode?: string;
  paystackSubscriptionCode?: string;
  currentPeriodEnd?: string;
  isPromoPeriod?: boolean;
  promoCode?: string;
  promoAppliesUntil?: string;
};

export type SubscriptionPlan = {
  id: PlanId;
  name: string;
  priceCents: number;
  interval: "monthly";
  features: string[];
  maxMenuItems: number | null;
  analyticsAccess: boolean;
};

export type Restaurant = {
  _id: string;
  user: string;
  restaurantName: string;
  slug?: string;
  description?: string;
  phoneNumber?: string;
  email?: string;
  address?: {
    streetAddress?: string;
    postalCode?: string;
  };
  socialLinks?: {
    website?: string;
    instagram?: string;
    facebook?: string;
    twitter?: string;
    whatsapp?: string;
  };
  openingHours?: {
    [day in "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday"]?: {
      isOpen: boolean;
      open?: string;
      close?: string;
    };
  };
  notificationPreferences?: {
    newOrderEmail: boolean;
    reviewEmail: boolean;
    payoutEmail: boolean;
  };
  city: string;
  country: string;
  deliveryPrice: number;
  estimatedDeliveryTime: number;
  cuisines: string[];
  menuItems: MenuItem[];
  imageUrl: string;
  lastUpdated: string;
  bankDetails?: BankDetails;
  averageRating?: number;
  reviewCount?: number;
  busyMode?: {
    isBusy?: boolean;
    busyUntil?: string;
    message?: string;
  };
  /** Computed server-side (accounts for busyUntil expiry) — use this, not busyMode.isBusy directly. */
  isBusy?: boolean;
  subscription?: RestaurantSubscription;
  verification?: RestaurantVerification;
};

export type OrderStatus =
  | "pending"
  | "accepted"
  | "preparing"
  | "readyForCollection"
  | "readyForDelivery"
  | "collected"
  | "outForDelivery"
  | "delivered"
  | "completed"
  | "cancelled"
  | "disputed";

export type FulfillmentType = "collection" | "delivery";

export type DeliveryQuote = {
  provider: string;
  quoteId?: string;
  feeCents: number;
  currency: string;
  estimatedDropoffAt?: string;
};

export type Delivery = {
  _id: string;
  provider: "uber_direct" | "lalamove" | "mock";
  providerDeliveryId?: string;
  deliveryFee: number;
  status:
    | "quoted"
    | "requested"
    | "courier_assigned"
    | "en_route_to_pickup"
    | "arrived_at_pickup"
    | "picked_up"
    | "en_route_to_dropoff"
    | "arrived_at_dropoff"
    | "delivered"
    | "cancelled"
    | "failed";
  eta?: string;
  courier?: {
    name?: string;
    phoneNumber?: string;
    vehicleType?: string;
  };
  trackingUrl?: string;
  proofOfDeliveryUrl?: string;
};

export type Order = {
  _id: string;
  restaurant: Restaurant;
  user: User;
  orderReference?: string;
  collectionReference?: string;
  fulfillmentType: FulfillmentType;
  cartItems: {
    menuItemId: string;
    name: string;
    quantity: string;
  }[];
  deliveryDetails: {
    name: string;
    phoneNumber?: string;
    addressLine1: string;
    city: string;
    email: string;
  };
  subtotalAmount?: number;
  deliveryFee?: number;
  lowOrderFee?: number;
  deliveryFacilitationFee?: number;
  totalAmount?: number;
  paymentStatus?: "unpaid" | "paid" | "refunded" | "partially_refunded";
  refunds?: Refund[];
  totalRefundedAmount?: number;
  status: OrderStatus;
  delivery?: Delivery;
  createdAt: string;
  restaurantId: string;
};

export type RestaurantSearchResponse = {
  data: Restaurant[];
  pagination: {
    total: number;
    page: number;
    pages: number;
  };
};
