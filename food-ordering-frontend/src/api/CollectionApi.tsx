import { useMutation, useQuery } from "react-query";
import { axiosInstance } from "@/lib/api-client";

type CollectionPreview = {
  orderReference?: string;
  restaurantName: string;
  customerName: string;
  cartItems: { name: string; quantity: string }[];
  status: string;
  alreadyCollected: boolean;
};

export const useVerifyCollectionCode = (orderId?: string, code?: string) => {
  const verifyRequest = async (): Promise<CollectionPreview> => {
    const res = await axiosInstance.get(`/api/order/collect/${orderId}/verify`, {
      params: { code },
    });
    return res.data;
  };

  const { data, isLoading, error, refetch } = useQuery(
    ["verifyCollectionCode", orderId, code],
    verifyRequest,
    { enabled: !!orderId && !!code, retry: false }
  );

  return { preview: data, isLoading, error, refetch };
};

export const useConfirmCollection = () => {
  const confirmRequest = async ({ orderId, code }: { orderId: string; code: string }) => {
    const res = await axiosInstance.post(`/api/order/collect/${orderId}`, { code });
    return res.data;
  };

  const { mutateAsync: confirmCollection, isLoading, error } = useMutation(confirmRequest);

  return { confirmCollection, isLoading, error };
};
