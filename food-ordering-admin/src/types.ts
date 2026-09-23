export type AdminUser = {
  id: string;
  email: string;
  name: string;
  isAdmin: boolean;
};

export type VerificationDocument = {
  _id: string;
  type: "certificate_of_acceptability" | "premises_photo";
  url: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  uploadedAt: string;
  reviewedAt?: string;
};

export type OverallStatus =
  | "not_started"
  | "in_progress"
  | "pending_review"
  | "approved"
  | "rejected";

export type RestaurantVerification = {
  traderType?: "sole_trader" | "registered_business";
  overallStatus: OverallStatus;
  rejectionReason?: string;
  diditSessionId?: string;
  diditSessionKind?: "user" | "business";
  diditStatus?: string;
  diditDecision?: unknown;
  documents: VerificationDocument[];
  pendingPlanId?: "starter" | "growth" | "pro";
  paystackPreauthReference?: string;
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
};

export type RestaurantOwner = {
  _id: string;
  email: string;
  name: string;
};

export type AdminRestaurant = {
  _id: string;
  restaurantName: string;
  city: string;
  country?: string;
  user: RestaurantOwner;
  bankDetails?: BankDetails;
  subscription?: { planId: string; status: string };
  verification: RestaurantVerification;
  lastUpdated: string;
};
