import { PayoutRecord, RestaurantBalance } from "@/types";
import { useQuery } from "react-query";
import { axiosInstance } from "@/lib/api-client";

export const useGetMyBalance = (enabled: boolean) => {
  const getBalanceRequest = async (): Promise<RestaurantBalance> => {
    const res = await axiosInstance.get("/api/my/restaurant/balance");
    return res.data;
  };

  const { data: balance, isLoading } = useQuery("fetchMyBalance", getBalanceRequest, {
    enabled: enabled && !!localStorage.getItem("session_id"),
  });

  return { balance, isLoading };
};

export const useGetMyPayouts = (enabled: boolean) => {
  const getPayoutsRequest = async (): Promise<PayoutRecord[]> => {
    const res = await axiosInstance.get("/api/my/restaurant/payouts");
    return res.data;
  };

  const { data: payouts, isLoading } = useQuery("fetchMyPayouts", getPayoutsRequest, {
    enabled: enabled && !!localStorage.getItem("session_id"),
  });

  return { payouts: payouts ?? [], isLoading };
};
