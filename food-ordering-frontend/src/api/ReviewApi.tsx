import { Review } from "@/types";
import { useMutation, useQuery, useQueryClient } from "react-query";
import { toast } from "sonner";
import { axiosInstance } from "@/lib/api-client";

export const useGetRestaurantReviews = (restaurantId?: string) => {
  const getReviewsRequest = async (): Promise<Review[]> => {
    const res = await axiosInstance.get(`/api/reviews/restaurant/${restaurantId}`);
    return res.data;
  };

  const { data: reviews, isLoading } = useQuery(
    ["fetchRestaurantReviews", restaurantId],
    getReviewsRequest,
    { enabled: !!restaurantId }
  );

  return { reviews: reviews ?? [], isLoading };
};

export const useGetReviewForOrder = (orderId?: string) => {
  const getReviewRequest = async (): Promise<Review | null> => {
    const res = await axiosInstance.get(`/api/reviews/order/${orderId}`);
    return res.data;
  };

  const { data: review, isLoading } = useQuery(
    ["fetchReviewForOrder", orderId],
    getReviewRequest,
    { enabled: !!orderId && !!localStorage.getItem("session_id") }
  );

  return { review, isLoading };
};

type CreateReviewRequest = { orderId: string; rating: number; comment?: string };

export const useCreateReview = () => {
  const queryClient = useQueryClient();

  const createReviewRequest = async (req: CreateReviewRequest) => {
    const res = await axiosInstance.post("/api/reviews", req);
    return res.data as Review;
  };

  const { mutateAsync: createReview, isLoading, error, reset } = useMutation(
    createReviewRequest,
    {
      onSuccess: (_, variables) => {
        toast.success("Thanks for the review!");
        queryClient.invalidateQueries(["fetchReviewForOrder", variables.orderId]);
      },
    }
  );

  if (error) {
    toast.error((error as any).response?.data?.message || "Unable to submit review");
    reset();
  }

  return { createReview, isLoading };
};

export const useReplyToReview = () => {
  const queryClient = useQueryClient();

  const replyRequest = async ({ reviewId, text }: { reviewId: string; text: string }) => {
    const res = await axiosInstance.post(`/api/reviews/${reviewId}/reply`, { text });
    return res.data;
  };

  const { mutateAsync: replyToReview, isLoading, error, reset } = useMutation(replyRequest, {
    onSuccess: () => {
      toast.success("Reply posted");
      queryClient.invalidateQueries("fetchRestaurantReviews");
    },
  });

  if (error) {
    toast.error("Unable to post reply");
    reset();
  }

  return { replyToReview, isLoading };
};
