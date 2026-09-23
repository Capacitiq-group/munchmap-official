import { Order, Restaurant } from "@/types";
import { useMutation, useQuery, useQueryClient } from "react-query";
import { toast } from "sonner";
import { useEffect } from "react";
import { axiosInstance } from "@/lib/api-client";
import {
  showOrderStatusToast,
  showOrderErrorToast,
} from "@/components/OrderStatusToast";

export const useGetMyRestaurant = () => {
  const getMyRestaurantRequest = async (): Promise<Restaurant | null> => {
    const res = await axiosInstance.get("/api/my/restaurant");
    return res.data ?? null;
  };

  const { data: restaurant, isLoading } = useQuery(
    "fetchMyRestaurant",
    getMyRestaurantRequest,
    { enabled: !!localStorage.getItem("session_id") }
  );

  return { restaurant: restaurant ?? undefined, isLoading };
};

export const useCreateMyRestaurant = () => {
  const createMyRestaurantRequest = async (
    restaurantFormData: FormData
  ): Promise<Restaurant> => {
    const res = await axiosInstance.post("/api/my/restaurant", restaurantFormData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  };

  const { mutate: createRestaurant, isLoading, isSuccess, error } = useMutation(
    createMyRestaurantRequest
  );

  useEffect(() => {
    if (isSuccess) toast.success("Restaurant created successfully!");
  }, [isSuccess]);
  useEffect(() => {
    if (error) toast.error("Unable to create restaurant");
  }, [error]);

  return { createRestaurant, isLoading };
};

export const useUpdateMyRestaurant = () => {
  const updateRestaurantRequest = async (
    restaurantFormData: FormData
  ): Promise<Restaurant> => {
    const res = await axiosInstance.put("/api/my/restaurant", restaurantFormData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  };

  const { mutate: updateRestaurant, isLoading, error, isSuccess } = useMutation(
    updateRestaurantRequest
  );

  useEffect(() => {
    if (isSuccess) toast.success("Restaurant updated successfully!");
  }, [isSuccess]);
  useEffect(() => {
    if (error) toast.error("Unable to update restaurant");
  }, [error]);

  return { updateRestaurant, isLoading };
};

export const useGetMyRestaurantOrders = (
  hasRestaurant: boolean
) => {
  const getMyRestaurantOrdersRequest = async (): Promise<Order[]> => {
    const res = await axiosInstance.get("/api/my/restaurant/order");
    return res.data ?? [];
  };

  const { data: orders, isLoading, isFetching, refetch } = useQuery(
    "fetchMyRestaurantOrders",
    getMyRestaurantOrdersRequest,
    {
      enabled: !!localStorage.getItem("session_id") && hasRestaurant,
      refetchInterval: hasRestaurant ? 5000 : false,
      refetchOnWindowFocus: hasRestaurant,
      staleTime: 0,
    }
  );

  return { orders: orders ?? [], isLoading, isFetching, refetch };
};

type UpdateOrderStatusRequest = { orderId: string; status: string };

export const useUpdateMyRestaurantOrder = () => {
  const updateMyRestaurantOrder = async (
    req: UpdateOrderStatusRequest
  ) => {
    const res = await axiosInstance.patch(
      `/api/my/restaurant/order/${req.orderId}/status`,
      { status: req.status }
    );
    return res.data;
  };

  const {
    mutateAsync: updateRestaurantStatus,
    isLoading,
    isError,
    isSuccess,
    reset,
    data: updatedOrder,
  } = useMutation(updateMyRestaurantOrder);

  useEffect(() => {
    if (isSuccess && updatedOrder) {
      showOrderStatusToast({
        status: updatedOrder.status,
        customerName: updatedOrder.deliveryDetails.name,
        orderId: updatedOrder._id,
      });
      reset();
    }
  }, [isSuccess, updatedOrder, reset]);

  useEffect(() => {
    if (isError) {
      showOrderErrorToast("Unable to update order status. Please try again.");
      reset();
    }
  }, [isError, reset]);

  return { updateRestaurantStatus, isLoading };
};

type UpdateBusyModeRequest = { isBusy: boolean; durationMinutes?: number; message?: string };

export const useUpdateBusyMode = () => {
  const queryClient = useQueryClient();

  const updateBusyModeRequest = async (req: UpdateBusyModeRequest) => {
    const res = await axiosInstance.patch("/api/my/restaurant/busy-mode", req);
    return res.data;
  };

  const { mutateAsync: updateBusyMode, isLoading, error, reset } = useMutation(
    updateBusyModeRequest,
    {
      onSuccess: () => queryClient.invalidateQueries("fetchMyRestaurant"),
    }
  );

  if (error) {
    toast.error("Unable to update busy mode");
    reset();
  }

  return { updateBusyMode, isLoading };
};

type ProfileSettingsRequest = {
  phoneNumber?: string;
  email?: string;
  address?: { streetAddress?: string; postalCode?: string };
  socialLinks?: {
    website?: string;
    instagram?: string;
    facebook?: string;
    twitter?: string;
    whatsapp?: string;
  };
  openingHours?: Restaurant["openingHours"];
};

export const useUpdateRestaurantProfileSettings = () => {
  const queryClient = useQueryClient();

  const updateRequest = async (req: ProfileSettingsRequest) => {
    const res = await axiosInstance.patch("/api/my/restaurant/profile-settings", req);
    return res.data;
  };

  const { mutateAsync: updateProfileSettings, isLoading, error, reset } = useMutation(
    updateRequest,
    {
      onSuccess: () => {
        toast.success("Settings saved");
        queryClient.invalidateQueries("fetchMyRestaurant");
      },
    }
  );

  if (error) {
    toast.error("Unable to save settings");
    reset();
  }

  return { updateProfileSettings, isLoading };
};

type RestaurantNotificationPreferencesRequest = {
  newOrderEmail: boolean;
  reviewEmail: boolean;
  payoutEmail: boolean;
};

export const useUpdateRestaurantNotificationPreferences = () => {
  const queryClient = useQueryClient();

  const updateRequest = async (req: RestaurantNotificationPreferencesRequest) => {
    const res = await axiosInstance.patch("/api/my/restaurant/notification-preferences", req);
    return res.data;
  };

  const { mutateAsync: updateNotificationPreferences, isLoading, error, reset } = useMutation(
    updateRequest,
    {
      onSuccess: () => {
        toast.success("Notification preferences saved");
        queryClient.invalidateQueries("fetchMyRestaurant");
      },
    }
  );

  if (error) {
    toast.error("Unable to save preferences");
    reset();
  }

  return { updateNotificationPreferences, isLoading };
};
