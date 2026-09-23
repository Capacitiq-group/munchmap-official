import { DeliveryQuote, FulfillmentType, Order } from "@/types";
import { useMutation, useQuery } from "react-query";
import { toast } from "sonner";
import { axiosInstance } from "@/lib/api-client";

export const useGetMyOrders = () => {
  const getMyOrdersRequest = async (): Promise<Order[]> => {
    const res = await axiosInstance.get("/api/order");
    return res.data;
  };

  const { data: orders, isLoading } = useQuery(
    "fetchMyOrders",
    getMyOrdersRequest,
    {
      enabled: !!localStorage.getItem("session_id"),
      refetchInterval: 5000,
    }
  );

  return { orders, isLoading };
};

type CheckoutSessionRequest = {
  cartItems: { menuItemId: string; name: string; quantity: string }[];
  deliveryDetails: { email: string; name: string; addressLine1: string; city: string };
  restaurantId: string;
  fulfillmentType: FulfillmentType;
};

export const useCreateCheckoutSession = () => {
  const createCheckoutSessionRequest = async (
    req: CheckoutSessionRequest
  ) => {
    const res = await axiosInstance.post(
      "/api/order/checkout/create-checkout-session",
      req
    );
    return res.data;
  };

  const { mutateAsync: createCheckoutSession, isLoading, error, reset } =
    useMutation(createCheckoutSessionRequest);

  if (error) {
    toast.error((error as Error).toString());
    reset();
  }

  return { createCheckoutSession, isLoading };
};

type DeliveryQuoteRequest = {
  restaurantId: string;
  addressLine1: string;
  city: string;
};

/**
 * Fetches a live delivery fee/ETA from the active on-demand delivery
 * provider (Uber Direct first). Used when the customer selects "Delivery"
 * at checkout so they see a real courier fee rather than a flat estimate.
 */
export const useGetDeliveryQuote = () => {
  const getDeliveryQuoteRequest = async (
    req: DeliveryQuoteRequest
  ): Promise<DeliveryQuote> => {
    const res = await axiosInstance.post("/api/delivery/quote", req);
    return res.data;
  };

  const {
    mutateAsync: getDeliveryQuote,
    isLoading,
    data: deliveryQuote,
    reset: resetDeliveryQuote,
  } = useMutation(getDeliveryQuoteRequest);

  return { getDeliveryQuote, deliveryQuote, isLoading, resetDeliveryQuote };
};

type CreateRefundRequest = { orderId: string; amount?: number; reason: string };

/** Restaurant owner (their own order) or admin can call this. */
export const useCreateRefund = () => {
  const createRefundRequest = async ({ orderId, ...body }: CreateRefundRequest) => {
    const res = await axiosInstance.post(`/api/order/${orderId}/refund`, body);
    return res.data;
  };

  const { mutateAsync: createRefund, isLoading, error, reset } = useMutation(
    createRefundRequest,
    {
      onSuccess: () => toast.success("Refund requested"),
    }
  );

  if (error) {
    toast.error((error as any).response?.data?.message || "Unable to process refund");
    reset();
  }

  return { createRefund, isLoading };
};
