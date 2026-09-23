import { axiosInstance } from "@/lib/api-client";
import { AdminRestaurant, AdminUser, OverallStatus } from "@/types";

export const login = async (email: string, password: string) => {
  const res = await axiosInstance.post("/api/auth/login", { email, password });
  return res.data as { token: string; user: AdminUser };
};

export const listRestaurants = async (status?: OverallStatus) => {
  const res = await axiosInstance.get("/api/admin/restaurants", {
    params: status ? { status } : undefined,
  });
  return res.data as AdminRestaurant[];
};

export const getRestaurant = async (restaurantId: string) => {
  const res = await axiosInstance.get(`/api/admin/restaurants/${restaurantId}`);
  return res.data as AdminRestaurant;
};

export const reviewDocument = async (
  restaurantId: string,
  documentId: string,
  status: "approved" | "rejected",
  rejectionReason?: string
) => {
  const res = await axiosInstance.patch(
    `/api/admin/restaurants/${restaurantId}/documents/${documentId}`,
    { status, rejectionReason }
  );
  return res.data;
};

export type ApproveResult =
  | { ok: true; message: string }
  | { ok: false; message: string; problems: string[] };

export const approveRestaurant = async (restaurantId: string): Promise<ApproveResult> => {
  try {
    const res = await axiosInstance.post(`/api/admin/restaurants/${restaurantId}/approve`);
    return { ok: true, message: res.data.message };
  } catch (error: any) {
    return {
      ok: false,
      message: error.response?.data?.message || "Unable to approve",
      problems: error.response?.data?.problems || [],
    };
  }
};

export type AdminReview = {
  _id: string;
  restaurant: { _id: string; restaurantName: string };
  user: { _id: string; name: string; email: string };
  rating: number;
  comment?: string;
  isHidden: boolean;
  hiddenReason?: string;
  createdAt: string;
};

export const listReviews = async (params?: { restaurantId?: string; hidden?: boolean }) => {
  const res = await axiosInstance.get("/api/admin/reviews", { params });
  return res.data as AdminReview[];
};

export const setReviewVisibility = async (
  reviewId: string,
  isHidden: boolean,
  reason?: string
) => {
  const res = await axiosInstance.patch(`/api/admin/reviews/${reviewId}/visibility`, {
    isHidden,
    reason,
  });
  return res.data;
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

export const getRestaurantBalance = async (restaurantId: string) => {
  const res = await axiosInstance.get(`/api/admin/restaurants/${restaurantId}/balance`);
  return res.data as RestaurantBalance;
};

export const getRestaurantPayouts = async (restaurantId: string) => {
  const res = await axiosInstance.get(`/api/admin/restaurants/${restaurantId}/payouts`);
  return res.data as PayoutRecord[];
};

export const rejectRestaurant = async (restaurantId: string, reason: string) => {
  const res = await axiosInstance.post(`/api/admin/restaurants/${restaurantId}/reject`, {
    reason,
  });
  return res.data;
};
