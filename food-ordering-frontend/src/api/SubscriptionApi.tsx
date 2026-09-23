import { RestaurantSubscription, SubscriptionPlan } from "@/types";
import { useMutation, useQuery } from "react-query";
import { toast } from "sonner";
import { axiosInstance } from "@/lib/api-client";

export const useGetPlans = () => {
  const getPlansRequest = async (): Promise<SubscriptionPlan[]> => {
    const res = await axiosInstance.get("/api/subscriptions/plans");
    return res.data;
  };

  const { data: plans, isLoading } = useQuery("fetchSubscriptionPlans", getPlansRequest);

  return { plans: plans ?? [], isLoading };
};

export const useGetMySubscription = (enabled: boolean) => {
  const getMySubscriptionRequest = async (): Promise<{
    subscription: RestaurantSubscription;
    plan: SubscriptionPlan;
  }> => {
    const res = await axiosInstance.get("/api/subscriptions/me");
    return res.data;
  };

  const { data, isLoading, refetch } = useQuery(
    "fetchMySubscription",
    getMySubscriptionRequest,
    { enabled: !!localStorage.getItem("session_id") && enabled }
  );

  return { subscription: data?.subscription, plan: data?.plan, isLoading, refetch };
};

type SubscribeRequest = { planId: string; email: string; discountCode?: string };

/** ONBOARDING step — places a Paystack preauthorization hold, doesn't charge. */
export const useStartOnboardingPlan = () => {
  const startRequest = async (req: SubscribeRequest) => {
    const res = await axiosInstance.post("/api/subscriptions/onboarding/start-plan", req);
    return res.data as { url: string | null; plan: SubscriptionPlan };
  };

  const { mutateAsync: startOnboardingPlan, isLoading, error, reset } = useMutation(startRequest);

  if (error) {
    toast.error("Unable to start plan checkout");
    reset();
  }

  return { startOnboardingPlan, isLoading };
};

/** POST-LAUNCH — normal recurring billing, only works once the restaurant is live. */
export const useSubscribeToPlan = () => {
  const subscribeRequest = async (req: SubscribeRequest) => {
    const res = await axiosInstance.post("/api/subscriptions/subscribe", req);
    return res.data;
  };

  const { mutateAsync: subscribeToPlan, isLoading, error, reset } = useMutation(subscribeRequest);

  if (error) {
    toast.error("Unable to start subscription checkout");
    reset();
  }

  return { subscribeToPlan, isLoading };
};

export type DiscountValidation = {
  valid: boolean;
  percentageOff?: number;
  description?: string;
  discountedPriceCents?: number;
  message?: string;
};

export const useValidateDiscountCode = () => {
  const validateRequest = async (params: {
    code: string;
    planId: string;
  }): Promise<DiscountValidation> => {
    try {
      const res = await axiosInstance.get("/api/subscriptions/discount", { params });
      return res.data;
    } catch (error: any) {
      return { valid: false, message: error?.response?.data?.message || "Invalid code" };
    }
  };

  const { mutateAsync: validateDiscountCode, isLoading, data, reset } = useMutation(validateRequest);

  return { validateDiscountCode, discountResult: data, isLoading, resetDiscountResult: reset };
};

export const useCancelSubscription = () => {
  const cancelRequest = async () => {
    const res = await axiosInstance.post("/api/subscriptions/cancel");
    return res.data;
  };

  const {
    mutateAsync: cancelSubscription,
    isLoading,
    isSuccess,
    error,
    reset,
  } = useMutation(cancelRequest);

  if (isSuccess) {
    toast.success("Subscription cancelled");
    reset();
  }
  if (error) {
    toast.error("Unable to cancel subscription");
    reset();
  }

  return { cancelSubscription, isLoading };
};
